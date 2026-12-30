// Meus personagens: personagens que você cria ou importa, guardados no navegador.
// Puro: sem DOM. A busca de companions procura aqui antes do banco.
// Registro: { id: 'm:…', nome, obra, sub, tier (1-10 ou 'X'/'Y'/'Z'), tags: ['cl', 'ps', 'dg'], nota, editadoEm }
// editadoEm: quando o personagem foi criado ou mudou por último neste ou em outro aparelho (a sincronização
// pela conta Google, em fonte/nuvem.js, usa para saber qual versão é a mais nova). Registros antigos não têm.
// As tags são as siglas do Interactive, as mesmas do banco de personagens.

export const FORMATO_MEUS = 'wcb-personagens/1';

// Sigla → nome da tag no Interactive (e no backup do WaifuCatalogBuildFix).
export const TAGS_PERSONAGEM = {
  st: 'Body', hr: 'Wild', hz: 'Environmental', mt: 'Creature', cl: 'Stress', ml: 'Addiction', ps: 'Mind',
  bj: 'Possession', dr: 'Drain', id: 'Fatality', pl: 'Polymorph', ur: 'Wyldscape', cr: 'Corruption',
  sc: 'Information', di: 'Trace', fm: 'Destiny', tm: 'Paradox', dg: 'Dragon',
  // Arquétipos de heritage: só Dragon vem do banco do Interactive; os outros você marca à mão.
  lu: 'Lunarian', mc: 'Machina', th: 'Theos',
};
export const TAG_ARQUETIPO = { dg: 'Dragon', lu: 'Lunarian', mc: 'Machina', th: 'Theos' };
const SIGLA_POR_NOME = Object.fromEntries(
  Object.entries(TAGS_PERSONAGEM).flatMap(([s, n]) => [[n.toLowerCase(), s], [(n + ' defense').toLowerCase(), s]])
);

export function siglaDaTag(t) {
  const s = String(t || '').trim();
  if (TAGS_PERSONAGEM[s]) return s;
  return SIGLA_POR_NOME[s.toLowerCase()] || null;
}

export function tierDoPersonagem(v) {
  const s = String(v == null ? '' : v).trim().toUpperCase();
  if (['X', 'Y', 'Z'].includes(s)) return s;
  const n = parseInt(s, 10);
  if (n === 11) return 'X';
  if (n === 12) return 'Y';
  if (n === 13) return 'Z';
  return n >= 1 && n <= 10 ? n : 1;
}

let contadorIdMeu = 0;
export function novoIdMeu() {
  contadorIdMeu++;
  return 'm:' + Date.now().toString(36) + contadorIdMeu.toString(36) + Math.floor(Math.random() * 1296).toString(36);
}

const textoMeu = (v, max = 120) => String(v == null ? '' : v).trim().slice(0, max);

// Aceita um registro deste Builder, um personagem do Export do Interactive ({ name, world, sub, tier, tags, uid })
// ou um registro do backup do WaifuCatalogBuildFix ({ nome, mundo, sub, tier, defesas, arquetipos }).
export function registroMeu(o) {
  if (!o || typeof o !== 'object') return null;
  const nome = textoMeu(o.nome ?? o.name ?? o.n);
  if (!nome) return null;
  const tags = [];
  const por = (t) => { const s = siglaDaTag(t); if (s && !tags.includes(s)) tags.push(s); };
  let bruto = o.tags ?? o.b ?? [];
  if (typeof bruto === 'string') bruto = bruto.split(/[,;\s]+/);
  if (Array.isArray(bruto)) bruto.forEach(por);
  if (Array.isArray(o.defesas)) o.defesas.forEach(por);
  if (Array.isArray(o.arquetipos)) o.arquetipos.forEach(por);
  const uid = o.uidInteractive ?? o.uid ?? o.u ?? null;
  const r = {
    id: typeof o.id === 'string' && /^m:[\w-]+$/.test(o.id) ? o.id : novoIdMeu(),
    nome,
    obra: textoMeu(o.obra ?? o.mundo ?? o.world ?? o.w),
    sub: textoMeu(o.sub ?? o.d),
    tier: tierDoPersonagem(o.tier ?? o.t),
    tags,
    uid: uid == null ? null : String(uid),
    nota: textoMeu(o.nota, 500),
  };
  if (typeof o.editadoEm === 'string' && !Number.isNaN(Date.parse(o.editadoEm))) r.editadoEm = o.editadoEm;
  return r;
}

// O conteúdo de um personagem (sem o id e sem a data), para saber se duas versões são iguais.
export function conteudoMeu(r) {
  return JSON.stringify([
    String(r.nome || ''), String(r.obra || ''), String(r.sub || ''), String(r.tier), (r.tags || []).slice().sort(),
    r.uid == null ? null : String(r.uid), String(r.nota || ''),
  ]);
}

// Lê o que foi colado ou carregado: Export do Interactive, backup deste Builder ou do WaifuCatalogBuildFix.
export function lerImportacaoMeus(conteudo) {
  let d;
  try {
    d = JSON.parse(String(conteudo || '').trim());
  } catch (e) {
    return { erro: 'json' };
  }
  let lista;
  if (Array.isArray(d)) lista = d;
  else if (d && Array.isArray(d.personagens)) lista = d.personagens;
  else if (d && Array.isArray(d.meus)) lista = d.meus;
  else if (d && typeof d === 'object' && (d.name || d.nome)) lista = [d];
  else return { erro: 'lista' };
  const registros = [];
  let ignorados = 0;
  for (const o of lista) {
    const r = registroMeu(o);
    if (r) registros.push(r);
    else ignorados++;
  }
  return { registros, ignorados };
}

const chaveMeu = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// O mesmo personagem (mesmo id, mesmo uid do Interactive, ou mesmo nome e obra) é atualizado, não duplicado.
export function mesclarMeus(atuais, novos) {
  const lista = (atuais || []).map((r) => ({ ...r }));
  let adicionados = 0;
  let atualizados = 0;
  for (const n of novos || []) {
    const i = lista.findIndex((r) => r.id === n.id || (n.uid != null && r.uid === n.uid) || (chaveMeu(r.nome) === chaveMeu(n.nome) && chaveMeu(r.obra) === chaveMeu(n.obra)));
    if (i >= 0) {
      lista[i] = { ...lista[i], ...n, id: lista[i].id };
      atualizados++;
    } else {
      lista.push(n);
      adicionados++;
    }
  }
  return { lista, adicionados, atualizados };
}

// Importar sem conflito: nada que já existe é apagado por engano.
// - Personagem novo entra (com id novo se o id já estiver em uso).
// - O mesmo personagem (mesmo nome e obra, mesmo uid do Interactive, ou mesmo id com o nome ou a obra iguais) com os mesmos dados é pulado.
// - O mesmo personagem com dados diferentes segue o modo: 'manter' (fica o que você já tem), 'substituir' (fica o importado,
//   com o id de antes) ou 'ambos' (o importado entra como outro personagem, com id novo).
export const MODOS_IMPORTAR_MEUS = ['manter', 'substituir', 'ambos'];

const assinaturaMeu = (r) => JSON.stringify([
  chaveMeu(r.nome), chaveMeu(r.obra), chaveMeu(r.sub), String(r.tier), (r.tags || []).slice().sort(),
  r.uid == null ? null : String(r.uid), String(r.nota || '').trim(),
]);

// O id só conta quando o nome ou a obra também batem: um id igual com nome e obra diferentes é outro personagem.
export const mesmoMeu = (r, n) => {
  const nome = chaveMeu(r.nome) === chaveMeu(n.nome);
  const obra = chaveMeu(r.obra) === chaveMeu(n.obra);
  return (nome && obra) || (r.id === n.id && (nome || obra)) || (n.uid != null && r.uid != null && String(r.uid) === String(n.uid));
};

export function importarMeusSemConflito(atuais, novos, modo = 'manter') {
  if (!MODOS_IMPORTAR_MEUS.includes(modo)) modo = 'manter';
  const lista = (atuais || []).map((r) => ({ ...r }));
  const ids = new Set(lista.map((r) => r.id));
  const idLivre = (id) => {
    let novo = id;
    while (!novo || ids.has(novo)) novo = novoIdMeu();
    ids.add(novo);
    return novo;
  };
  // conflitos: os importados que já existiam aqui com outros dados e ficaram de fora (modo 'manter'), para a pessoa decidir depois.
  const r = { lista, adicionados: 0, iguais: 0, mantidos: 0, substituidos: 0, copias: 0, conflitos: [] };
  for (const n0 of novos || []) {
    if (!n0 || !n0.nome) continue;
    const n = { ...n0, tags: (n0.tags || []).slice() };
    const i = lista.findIndex((x) => mesmoMeu(x, n));
    if (i < 0) {
      n.id = idLivre(n.id);
      lista.push(n);
      r.adicionados++;
    } else if (assinaturaMeu(lista[i]) === assinaturaMeu(n)) {
      r.iguais++;
    } else if (modo === 'substituir') {
      lista[i] = { ...n, id: lista[i].id };
      r.substituidos++;
    } else if (modo === 'ambos') {
      n.id = idLivre(null);
      lista.push(n);
      r.copias++;
    } else {
      r.mantidos++;
      r.conflitos.push({ importado: n, atual: lista[i] });
    }
  }
  return r;
}

// Os personagens marcados, na ordem da lista guardada. Sem nada marcado, a lista fica vazia.
export function meusSelecionados(lista, marcados) {
  const set = marcados instanceof Set ? marcados : new Set(marcados || []);
  return (lista || []).filter((p) => set.has(p.id));
}

// Forma curta de um personagem para o código (WCP): só o que tem valor.
export function meuCurto(r) {
  const o = { i: r.id, n: r.nome, t: r.tier };
  if (r.obra) o.o = r.obra;
  if (r.sub) o.s = r.sub;
  if (r.tags && r.tags.length) o.b = r.tags.slice();
  if (r.uid != null) o.u = r.uid;
  if (r.nota) o.x = r.nota;
  return o;
}

export function meuDoCurto(o) {
  if (!o || typeof o !== 'object') return null;
  return registroMeu({ id: o.i, nome: o.n, obra: o.o, sub: o.s, tier: o.t, tags: o.b, uid: o.u, nota: o.x });
}

export function backupMeus(lista) {
  return JSON.stringify({ formato: FORMATO_MEUS, personagens: lista || [] }, null, 2);
}

export function lerMeusGuardados(json) {
  try {
    const d = JSON.parse(json || '[]');
    return (Array.isArray(d) ? d : []).map(registroMeu).filter(Boolean);
  } catch (e) {
    return [];
  }
}

export function buscarNosMeus(lista, q) {
  const termos = chaveMeu(q).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  return (lista || []).filter((p) => {
    const alvo = chaveMeu(p.nome + ' ' + p.obra + ' ' + p.sub);
    return termos.every((t) => alvo.includes(t));
  });
}

export function acharNosMeus(lista, nome, obra) {
  const n = chaveMeu(nome);
  const o = chaveMeu(obra);
  if (!n) return null;
  const mesmos = (lista || []).filter((p) => chaveMeu(p.nome) === n);
  return mesmos.find((p) => !o || chaveMeu(p.obra) === o) || null;
}
