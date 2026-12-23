// Servidor pequeno (Cloudflare Worker) que mantém o login com Google ligado por meses.
//
// Sites só de navegador recebem do Google um acesso que vale uma hora, e o Google só deixa pedir outro dentro
// de um toque na tela. Este servidor guarda a parte que o navegador não pode guardar (a chave secreta do cliente)
// e troca o código do login por uma "chave de renovação". Com ela, o site pede acessos novos sozinho.
//
// A chave de renovação volta para o navegador CIFRADA (AES-GCM, com uma chave tirada da chave secreta do cliente):
// só este servidor consegue usá-la. O servidor não guarda nada; não tem banco nem registro de quem usa.
//
// Configuração no Cloudflare (Settings > Variables and Secrets):
//   GOOGLE_CLIENT_SECRET  (secret)  a chave secreta do cliente OAuth (o único campo obrigatório)
//   GOOGLE_CLIENT_ID      (texto, opcional) o ID do cliente; padrão: o mesmo de fonte/nuvem-config.js
//   ORIGENS               (texto, opcional) origens aceitas, separadas por vírgula; padrão: o site no GitHub Pages
//
// Rotas (POST, JSON):
//   /trocar   { code }        -> { access_token, expires_in, renovacao? }
//   /renovar  { renovacao }   -> { access_token, expires_in }   ou 401 { erro: 'login' } se o Google recusou

const ORIGEM_PADRAO = 'https://mrmarkinboladao.github.io';
const CLIENT_ID_PADRAO = '1025359069579-sqphuatqsndvnrqfkr46siasur93b40d.apps.googleusercontent.com';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

function origensAceitas(env) {
  return String(env.ORIGENS || ORIGEM_PADRAO).split(',').map((s) => s.trim()).filter(Boolean);
}

function resposta(corpo, status, origem) {
  const h = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', Vary: 'Origin' };
  if (origem) {
    h['Access-Control-Allow-Origin'] = origem;
    h['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type, X-Requested-With';
    h['Access-Control-Max-Age'] = '86400';
  }
  return new Response(corpo === null ? null : JSON.stringify(corpo), { status, headers: h });
}

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function deB64url(txt) {
  const b = String(txt).replace(/-/g, '+').replace(/_/g, '/');
  const s = atob(b + '==='.slice((b.length + 3) % 4));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function chaveDeCifra(env) {
  const bruto = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('wcb-renovacao:' + env.GOOGLE_CLIENT_SECRET));
  return crypto.subtle.importKey('raw', bruto, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

export async function cifrar(texto, env) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await chaveDeCifra(env), new TextEncoder().encode(texto)));
  const tudo = new Uint8Array(iv.length + c.length);
  tudo.set(iv);
  tudo.set(c, iv.length);
  return 'r1.' + b64url(tudo);
}

export async function decifrar(blob, env) {
  const m = /^r1\.([A-Za-z0-9_-]+)$/.exec(String(blob || ''));
  if (!m) return null;
  try {
    const tudo = deB64url(m[1]);
    const p = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: tudo.slice(0, 12) }, await chaveDeCifra(env), tudo.slice(12));
    return new TextDecoder().decode(p);
  } catch (e) {
    return null;
  }
}

async function pedirAoGoogle(campos, buscar) {
  const r = await buscar(TOKEN_URL, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(campos).toString() });
  let j = {};
  try { j = await r.json(); } catch (e) { /* corpo vazio */ }
  return { ok: r.ok, status: r.status, j };
}

export async function tratar(request, env, buscar = fetch) {
  const origem = request.headers.get('Origin') || '';
  const aceita = origensAceitas(env).includes(origem) ? origem : '';
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') return resposta(null, aceita ? 204 : 403, aceita);
  if (request.method === 'GET' && url.pathname === '/') return resposta({ ok: true, servico: 'wcb-renovacao' }, 200, aceita);
  // Diagnóstico sem segredo: confere se a chave secreta está configurada e se o Google a aceita
  // (um código falso deve voltar "invalid_grant"; "invalid_client" quer dizer chave secreta errada).
  if (request.method === 'GET' && url.pathname === '/diagnostico') {
    if (!env.GOOGLE_CLIENT_SECRET) return resposta({ segredo: false }, 200, aceita);
    const g = await pedirAoGoogle({ client_id: env.GOOGLE_CLIENT_ID || CLIENT_ID_PADRAO, client_secret: String(env.GOOGLE_CLIENT_SECRET).trim(), code: 'codigo-de-teste', grant_type: 'authorization_code', redirect_uri: ORIGEM_PADRAO }, buscar);
    const s = String(env.GOOGLE_CLIENT_SECRET);
    return resposta({ segredo: true, tamanho: s.length, espacosOuAspas: s !== s.trim() || /["']/.test(s), comecoCerto: s.trim().startsWith('GOCSPX-'), google: g.j.error || 'ok', descricao: g.j.error_description || '' }, 200, aceita);
  }
  if (!aceita) return resposta({ erro: 'origem' }, 403, '');
  if (request.method !== 'POST') return resposta({ erro: 'metodo' }, 405, aceita);
  if (!env.GOOGLE_CLIENT_SECRET) return resposta({ erro: 'configuracao' }, 500, aceita);
  let corpo;
  try { corpo = await request.json(); } catch (e) { return resposta({ erro: 'corpo' }, 400, aceita); }
  const base = { client_id: env.GOOGLE_CLIENT_ID || CLIENT_ID_PADRAO, client_secret: String(env.GOOGLE_CLIENT_SECRET).trim().replace(/^["']|["']$/g, '') };

  if (url.pathname === '/trocar') {
    // Proteção contra pedido forjado do login em janela (o Google pede este cabeçalho no modo popup).
    if (request.headers.get('X-Requested-With') !== 'XmlHttpRequest') { console.log('trocar sem X-Requested-With'); return resposta({ erro: 'cabecalho' }, 400, aceita); }
    if (typeof corpo.code !== 'string' || !corpo.code) return resposta({ erro: 'corpo' }, 400, aceita);
    // No modo popup o redirect_uri é a origem da página; versões antigas do Google usavam "postmessage".
    let g = await pedirAoGoogle({ ...base, code: corpo.code, grant_type: 'authorization_code', redirect_uri: origem }, buscar);
    if (!g.ok && (g.j.error === 'redirect_uri_mismatch' || g.j.error === 'invalid_grant')) {
      const g2 = await pedirAoGoogle({ ...base, code: corpo.code, grant_type: 'authorization_code', redirect_uri: 'postmessage' }, buscar);
      if (g2.ok || g2.j.error !== 'invalid_grant') g = g2;
    }
    if (!g.ok || !g.j.access_token) {
      console.log('trocar recusado pelo Google', g.status, g.j.error || '', g.j.error_description || '');
      return resposta({ erro: 'google', detalhe: g.j.error || String(g.status) }, 400, aceita);
    }
    const out = { access_token: g.j.access_token, expires_in: g.j.expires_in || 3600, scope: g.j.scope || '' };
    if (g.j.refresh_token) out.renovacao = await cifrar(g.j.refresh_token, env);
    return resposta(out, 200, aceita);
  }

  if (url.pathname === '/renovar') {
    const rt = await decifrar(corpo.renovacao, env);
    if (!rt) return resposta({ erro: 'login' }, 401, aceita);
    const g = await pedirAoGoogle({ ...base, refresh_token: rt, grant_type: 'refresh_token' }, buscar);
    if (!g.ok || !g.j.access_token) {
      // invalid_grant: a pessoa tirou a permissão, trocou a senha ou o app ficou em teste e a chave venceu.
      if (g.j.error === 'invalid_grant' || g.status === 400 || g.status === 401) return resposta({ erro: 'login', detalhe: g.j.error || '' }, 401, aceita);
      return resposta({ erro: 'google', detalhe: g.j.error || String(g.status) }, 502, aceita);
    }
    return resposta({ access_token: g.j.access_token, expires_in: g.j.expires_in || 3600, scope: g.j.scope || '' }, 200, aceita);
  }

  return resposta({ erro: 'rota' }, 404, aceita);
}

export default {
  fetch(request, env) {
    return tratar(request, env);
  },
};
