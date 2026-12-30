// Sincronização das builds salvas e de Meus personagens entre aparelhos, pela conta Google da pessoa.
// Os dois ficam num arquivo só (wcb-builds.json) na pasta escondida do app no Google Drive (appDataFolder):
// só este site enxerga a pasta, e o resto do Drive fica fora do alcance (escopo drive.appdata).
// Meus personagens seguem as mesmas regras das builds (abaixo), com a própria base e a própria lista de apagados.
//
// Cada aparelho guarda, por build, a versão que viu na conta da última vez ("base": id -> editadoEm).
// Com isso a junção sabe o que mudou de cada lado:
// - só um lado mudou, ou os dois têm o mesmo conteúdo: fica a versão mais nova;
// - os dois mudaram (ou o aparelho nunca sincronizou e o conteúdo difere): fica a mais nova com o id,
//   e a outra continua guardada como cópia, com outro id;
// - apagada num aparelho: some dos outros só se ninguém mexeu nela depois. Nada se perde sem querer.
// Funções puras, exceto o cliente do Drive, que recebe o fetch de fora.

import { limparListaDeSalvamentos, novoId } from './saves.js';
import { registroMeu, conteudoMeu, mesmoMeu, novoIdMeu } from './personagens.js';

export const FORMATO_NUVEM = 'wcb-nuvem/1';
export const ARQUIVO_NUVEM = 'wcb-builds.json';
export const ARQUIVO_RENOVACAO = 'wcb-renovacao.json'; // chave de renovação cifrada, para os outros aparelhos
export const ESCOPO_DRIVE = 'https://www.googleapis.com/auth/drive.appdata';
const DIAS_DE_APAGADOS = 180; // por quanto tempo a conta lembra que uma build foi apagada

const ehObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const isoDe = (agora) => (agora instanceof Date ? agora : new Date(agora)).toISOString();
const ms = (s) => { const n = Date.parse(s); return Number.isNaN(n) ? 0 : n; };

// Quando o conteúdo ou o nome mudou por último. Saves antigos, de antes do campo, usam a atualização ou a criação.
export function revDoSave(s) {
  return (s && (s.editadoEm || s.atualizadoEm || s.criadoEm)) || '';
}

const mesmoConteudo = (a, b) => a.texto === b.texto && a.nome === b.nome && JSON.stringify(a.foto || null) === JSON.stringify(b.foto || null);
const maisNovo = (a, b) => (ms(revDoSave(a)) >= ms(revDoSave(b)) ? a : b);

// Lista de ids apagados: { id: quando }. Junta duas, fica a data mais recente, e esquece as muito antigas.
export function juntarApagados(a, b, agora = new Date()) {
  const limite = (agora instanceof Date ? agora : new Date(agora)).getTime() - DIAS_DE_APAGADOS * 86400000;
  const out = {};
  for (const fonte of [a, b]) {
    if (!ehObj(fonte)) continue;
    for (const [id, quando] of Object.entries(fonte)) {
      if (typeof quando !== 'string' || !ms(quando) || ms(quando) < limite) continue;
      if (!out[id] || ms(quando) > ms(out[id])) out[id] = quando;
    }
  }
  return out;
}

// Junta as builds deste aparelho com as da conta.
// local: salvamentos daqui. nuvem: { salvamentos, apagados } da conta, ou null se a conta ainda não tem o arquivo.
// base: { id: editadoEm visto na conta }. apagadosLocal: { id: quando } apagados aqui.
// emUso: id do salvamento em uso aqui. nomeDaCopia(nome, s): nome da cópia que sobra num conflito.
// Devolve { lista, apagados, base, mudouLocal, mudouNuvem, copias, removidos, recebidos, emUso, emUsoMudou }.
export function juntarComNuvem({ local, nuvem, base = {}, apagadosLocal = {}, emUso = null, agora = new Date(), nomeDaCopia }) {
  const nomeCopia = typeof nomeDaCopia === 'function' ? nomeDaCopia : (nome) => nome + ' (outro aparelho)';
  const L = new Map(limparListaDeSalvamentos(local).map((s) => [s.id, s]));
  const C = new Map(limparListaDeSalvamentos(nuvem && nuvem.salvamentos).map((s) => [s.id, s]));
  const apagadosNuvem = juntarApagados(nuvem && nuvem.apagados, {}, agora);
  const apagadosAqui = juntarApagados(apagadosLocal, {}, agora);
  const b = ehObj(base) ? base : {};
  const resultado = new Map();
  const copias = [];
  const removidos = [];
  const recebidos = [];
  let emUsoNovo = emUso;
  let emUsoMudou = false;
  const ids = new Set([...L.keys(), ...C.keys()]);
  const pendentesDeCopia = [];
  for (const id of ids) {
    const l = L.get(id);
    const c = C.get(id);
    const vista = b[id];
    if (l && c) {
      if (mesmoConteudo(l, c)) { resultado.set(id, maisNovo(l, c)); continue; }
      const mudouAqui = vista === undefined || revDoSave(l) !== vista;
      const mudouLa = vista === undefined || revDoSave(c) !== vista;
      const vence = maisNovo(l, c);
      resultado.set(id, vence);
      if (vence === c) { recebidos.push(id); if (id === emUso) emUsoMudou = true; }
      if (mudouAqui && mudouLa) {
        const perde = vence === l ? c : l;
        pendentesDeCopia.push({ perde, deAqui: perde === l, idOriginal: id });
      }
      continue;
    }
    if (l) {
      // Só aqui. Some se foi apagada na conta e ninguém mexeu nela aqui depois de sincronizar.
      if (apagadosNuvem[id] && vista !== undefined && revDoSave(l) === vista) { removidos.push(id); if (id === emUso) emUsoNovo = null; continue; }
      resultado.set(id, l);
      continue;
    }
    // Só na conta. Fica apagada se foi apagada aqui e ninguém mexeu nela em outro aparelho depois.
    if (apagadosAqui[id] && (vista === undefined ? ms(revDoSave(c)) <= ms(apagadosAqui[id]) : revDoSave(c) === vista)) continue;
    resultado.set(id, c);
    recebidos.push(id);
  }
  // Cópias de conflito: id novo, nome com a marca, data de edição mantida.
  for (const { perde, deAqui, idOriginal } of pendentesDeCopia) {
    const id = novoId([...resultado.values()], new Date(ms(revDoSave(perde)) || Date.now()));
    const copia = { ...perde, id, nome: String(nomeCopia(perde.nome, perde)).slice(0, 80) };
    resultado.set(id, copia);
    copias.push({ id, de: idOriginal, deAqui });
    if (deAqui && idOriginal === emUso) { emUsoNovo = id; emUsoMudou = false; }
    if (!deAqui) recebidos.push(id);
  }
  const lista = limparListaDeSalvamentos([...resultado.values()]);
  const apagados = juntarApagados(apagadosNuvem, apagadosAqui, agora);
  for (const s of lista) delete apagados[s.id];
  const novaBase = {};
  for (const s of lista) novaBase[s.id] = revDoSave(s);
  const assinatura = (arr) => JSON.stringify(limparListaDeSalvamentos(arr).map((s) => [s.id, revDoSave(s), s.nome, s.texto]).sort());
  const mudouLocal = assinatura(local) !== assinatura(lista);
  const mudouNuvem = !nuvem || assinatura(nuvem.salvamentos) !== assinatura(lista) || JSON.stringify(Object.keys(apagadosNuvem).sort()) !== JSON.stringify(Object.keys(apagados).sort());
  return { lista, apagados, base: novaBase, mudouLocal, mudouNuvem, copias, removidos, recebidos: [...new Set(recebidos)], emUso: emUsoNovo, emUsoMudou };
}

// ---------------------------------------------------------------------------
// Meus personagens (fonte/personagens.js). Mesmas regras das builds, com estas diferenças:
// - a versão de cada personagem é o editadoEm (registros antigos, de antes do campo, contam como vazio);
// - o mesmo personagem criado ou importado em dois aparelhos com ids diferentes (mesmo nome e obra, ou mesmo uid
//   do Interactive) vira um só na primeira vez que os dois se encontram, com o id da conta. As builds acham os
//   personagens pelo nome e pela obra, então trocar o id não muda nada nelas;
// - se só um lado mudou desde a última sincronização, fica esse lado, mesmo que o relógio do outro aparelho adiante.

export function revDoMeu(p) {
  return (p && p.editadoEm) || '';
}

// Lista limpa: registros válidos, sem id repetido (fica o primeiro).
export function limparListaDeMeus(lista) {
  const vistos = new Set();
  const out = [];
  for (const o of Array.isArray(lista) ? lista : []) {
    const r = registroMeu(o);
    if (!r || vistos.has(r.id)) continue;
    vistos.add(r.id);
    out.push(r);
  }
  return out;
}

const maisNovoMeu = (a, b) => (ms(revDoMeu(a)) >= ms(revDoMeu(b)) ? a : b);
const assinaturaDosMeus = (arr) => JSON.stringify(limparListaDeMeus(arr).map((p) => [p.id, revDoMeu(p), conteudoMeu(p)]).sort());

// Junta Meus personagens deste aparelho com os da conta.
// local: personagens daqui. nuvem: { personagens, personagensApagados } da conta, ou null.
// base: { id: editadoEm visto na conta }. apagadosLocal: { id: quando } apagados aqui.
// nomeDaCopia(nome, p): nome da cópia que sobra quando o mesmo personagem mudou nos dois aparelhos.
// Devolve { lista, apagados, base, mudouLocal, mudouNuvem, copias, removidos, recebidos, trocados }.
// trocados: [{ de, para }] ids daqui que viraram o id da conta (o mesmo personagem nos dois aparelhos).
export function juntarPersonagens({ local, nuvem, base = {}, apagadosLocal = {}, agora = new Date(), nomeDaCopia }) {
  const nomeCopia = typeof nomeDaCopia === 'function' ? nomeDaCopia : (nome) => nome + ' (outro aparelho)';
  const listaLocal = limparListaDeMeus(local);
  const listaNuvem = limparListaDeMeus(nuvem && nuvem.personagens);
  const C = new Map(listaNuvem.map((p) => [p.id, p]));
  const apagadosNuvem = juntarApagados(nuvem && nuvem.personagensApagados, {}, agora);
  const apagadosAqui = juntarApagados(apagadosLocal, {}, agora);
  const b = ehObj(base) ? base : {};
  // Personagem que só este aparelho tem e nunca foi para a conta, igual a um que só a conta tem e este aparelho
  // nunca viu: é o mesmo personagem, e fica com o id da conta. De preferência o de conteúdo igual.
  const idsLocais = new Set(listaLocal.map((p) => p.id));
  const usados = new Set();
  const trocados = [];
  const L = new Map();
  for (const p of listaLocal) {
    let q = p;
    if (!C.has(p.id) && b[p.id] === undefined) {
      const candidatos = listaNuvem.filter((c) => !idsLocais.has(c.id) && !usados.has(c.id) && b[c.id] === undefined && !L.has(c.id) && mesmoMeu(c, p));
      const par = candidatos.find((c) => conteudoMeu(c) === conteudoMeu(p)) || candidatos[0];
      if (par) {
        usados.add(par.id);
        trocados.push({ de: p.id, para: par.id });
        q = { ...p, id: par.id };
      }
    }
    L.set(q.id, q);
  }
  const resultado = new Map();
  const copias = [];
  const removidos = [];
  const recebidos = [];
  const pendentesDeCopia = [];
  for (const id of new Set([...L.keys(), ...C.keys()])) {
    const l = L.get(id);
    const c = C.get(id);
    const vista = b[id];
    if (l && c) {
      if (conteudoMeu(l) === conteudoMeu(c)) { resultado.set(id, maisNovoMeu(l, c)); continue; }
      const mudouAqui = vista === undefined || revDoMeu(l) !== vista;
      const mudouLa = vista === undefined || revDoMeu(c) !== vista;
      const vence = mudouAqui && !mudouLa ? l : mudouLa && !mudouAqui ? c : maisNovoMeu(l, c);
      resultado.set(id, vence);
      if (vence === c) recebidos.push(id);
      if (mudouAqui && mudouLa) pendentesDeCopia.push({ perde: vence === l ? c : l, deAqui: vence !== l });
      continue;
    }
    if (l) {
      // Só aqui. Some se foi apagado na conta e ninguém mexeu nele aqui depois de sincronizar.
      if (apagadosNuvem[id] && vista !== undefined && revDoMeu(l) === vista) { removidos.push(id); continue; }
      resultado.set(id, l);
      continue;
    }
    // Só na conta. Fica apagado se foi apagado aqui e ninguém mexeu nele em outro aparelho depois.
    if (apagadosAqui[id] && (vista === undefined ? ms(revDoMeu(c)) <= ms(apagadosAqui[id]) : revDoMeu(c) === vista)) continue;
    resultado.set(id, c);
    recebidos.push(id);
  }
  // Cópias: id novo e o nome com a marca, para não confundir com o personagem que ficou (as builds acham pelo nome).
  for (const { perde, deAqui } of pendentesDeCopia) {
    let id = novoIdMeu();
    while (resultado.has(id)) id = novoIdMeu();
    const copia = { ...perde, id, nome: String(nomeCopia(perde.nome, perde)).slice(0, 120) };
    resultado.set(id, copia);
    copias.push({ id, deAqui });
    if (!deAqui) recebidos.push(id);
  }
  const lista = [...resultado.values()];
  const apagados = juntarApagados(apagadosNuvem, apagadosAqui, agora);
  for (const p of lista) delete apagados[p.id];
  const novaBase = {};
  for (const p of lista) novaBase[p.id] = revDoMeu(p);
  const mudouLocal = assinaturaDosMeus(listaLocal) !== assinaturaDosMeus(lista);
  const mudouNuvem = assinaturaDosMeus(listaNuvem) !== assinaturaDosMeus(lista) || JSON.stringify(Object.keys(apagadosNuvem).sort()) !== JSON.stringify(Object.keys(apagados).sort());
  return { lista, apagados, base: novaBase, mudouLocal, mudouNuvem, copias, removidos, recebidos: [...new Set(recebidos)], trocados };
}

// ---------------------------------------------------------------------------

// Conteúdo do arquivo na conta. personagens e personagensApagados vão junto (Meus personagens).
export function arquivoDaNuvem({ salvamentos, apagados, personagens = [], personagensApagados = {} }, versaoBuilder, agora = new Date()) {
  return JSON.stringify({
    formato: FORMATO_NUVEM, builder: versaoBuilder || '', atualizadoEm: isoDe(agora),
    salvamentos: limparListaDeSalvamentos(salvamentos), apagados: ehObj(apagados) ? apagados : {},
    personagens: limparListaDeMeus(personagens), personagensApagados: ehObj(personagensApagados) ? personagensApagados : {},
  });
}

// Lê o arquivo da conta. Arquivo estragado ou de outro formato vira null (a junção trata como conta vazia
// e o próximo envio grava um arquivo bom; as builds deste aparelho não se perdem).
// Arquivo de antes de Meus personagens irem para a conta (sem o campo): lista vazia. Como só a marca de apagado
// apaga, os personagens dos aparelhos voltam para a conta na sincronização seguinte.
export function lerArquivoDaNuvem(txt) {
  try {
    const j = JSON.parse(String(txt || '').replace(/^\uFEFF/, ''));
    if (!ehObj(j) || j.formato !== FORMATO_NUVEM) return null;
    return {
      salvamentos: limparListaDeSalvamentos(j.salvamentos), apagados: ehObj(j.apagados) ? j.apagados : {},
      personagens: limparListaDeMeus(j.personagens), personagensApagados: ehObj(j.personagensApagados) ? j.personagensApagados : {},
    };
  } catch (e) {
    return null;
  }
}

// Há algo deste aparelho que a conta ainda não tem? rev: versão de cada item (revDoSave ou revDoMeu).
export function temPendenciaParaNuvem(lista, base, apagadosLocal, rev = revDoSave) {
  const b = ehObj(base) ? base : {};
  if ((lista || []).some((s) => b[s.id] !== rev(s))) return true;
  return Object.keys(ehObj(apagadosLocal) ? apagadosLocal : {}).some((id) => b[id] !== undefined);
}

// ---------------------------------------------------------------------------
// Cliente do Google Drive (API REST v3), só na pasta do app.

export class ErroDeNuvem extends Error {
  constructor(codigo, mensagem) {
    super(mensagem || codigo);
    this.name = 'ErroDeNuvem';
    this.codigo = codigo; // 'login' (token vencido ou sem permissão), 'rede' ou 'drive'
  }
}

const API = 'https://www.googleapis.com/drive/v3/files';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';

export function clienteDoDrive(token, buscar) {
  const f = buscar || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  async function pedir(url, opcoes = {}) {
    let r;
    try {
      r = await f(url, { ...opcoes, headers: { Authorization: 'Bearer ' + token, ...(opcoes.headers || {}) } });
    } catch (e) {
      throw new ErroDeNuvem('rede');
    }
    if (r.status === 401) throw new ErroDeNuvem('login');
    if (r.status === 403) {
      let motivo = '';
      try { const j = await r.json(); motivo = ((j.error || {}).errors || [{}])[0].reason || ''; } catch (e) { /* sem corpo */ }
      throw new ErroDeNuvem(/insufficient|forbidden|authError/i.test(motivo) || !motivo ? 'login' : 'drive', motivo);
    }
    if (!r.ok) throw new ErroDeNuvem('drive', 'HTTP ' + r.status);
    return r;
  }
  return {
    async listar(nome = ARQUIVO_NUVEM) {
      const q = encodeURIComponent("name = '" + nome + "' and trashed = false");
      const r = await pedir(API + '?spaces=appDataFolder&q=' + q + '&orderBy=createdTime&pageSize=10&fields=files(id,version,modifiedTime)');
      const j = await r.json();
      return Array.isArray(j.files) ? j.files : [];
    },
    async versao(id) {
      const r = await pedir(API + '/' + encodeURIComponent(id) + '?fields=id,version');
      return (await r.json()).version;
    },
    async baixar(id) {
      const r = await pedir(API + '/' + encodeURIComponent(id) + '?alt=media');
      return r.text();
    },
    async criar(conteudo, nome = ARQUIVO_NUVEM) {
      const limite = 'wcb' + Math.random().toString(36).slice(2);
      const corpo =
        '--' + limite + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
        JSON.stringify({ name: nome, parents: ['appDataFolder'], mimeType: 'application/json' }) +
        '\r\n--' + limite + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + conteudo + '\r\n--' + limite + '--';
      const r = await pedir(UPLOAD + '?uploadType=multipart&fields=id,version', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + limite }, body: corpo });
      return r.json();
    },
    async atualizar(id, conteudo) {
      const r = await pedir(UPLOAD + '/' + encodeURIComponent(id) + '?uploadType=media&fields=id,version', { method: 'PATCH', headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: conteudo });
      return r.json();
    },
    async apagar(id) {
      await pedir(API + '/' + encodeURIComponent(id), { method: 'DELETE' });
    },
    async quemSou() {
      const r = await pedir('https://www.googleapis.com/drive/v3/about?fields=user(displayName,emailAddress)');
      const j = await r.json();
      return { nome: (j.user || {}).displayName || '', email: (j.user || {}).emailAddress || '' };
    },
  };
}

// Assinatura da listagem do arquivo (id e versão de cada um): muda sempre que alguém grava.
export function assinaturaDosArquivos(arquivos) {
  return (arquivos || []).map((a) => a.id + ':' + a.version).join(',');
}

// Chave de renovação na pasta do app. O Google só entrega a chave no primeiro login; os outros aparelhos
// pegam daqui a cópia cifrada (só o servidor consegue usá-la).
export async function lerRenovacaoDaConta(drive) {
  const arqs = await drive.listar(ARQUIVO_RENOVACAO);
  if (!arqs.length) return '';
  try {
    const j = JSON.parse(await drive.baixar(arqs[0].id));
    return typeof j.renovacao === 'string' ? j.renovacao : '';
  } catch (e) {
    return '';
  }
}

export async function gravarRenovacaoNaConta(drive, renovacao) {
  const conteudo = JSON.stringify({ formato: 'wcb-renovacao/1', renovacao });
  const arqs = await drive.listar(ARQUIVO_RENOVACAO);
  if (arqs.length) await drive.atualizar(arqs[0].id, conteudo);
  else await drive.criar(conteudo, ARQUIVO_RENOVACAO);
}

// Cliente do servidor de renovação (servidor/worker.js no Cloudflare).
export function clienteDoServidor(url, buscar) {
  const f = buscar || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  const base = String(url || '').replace(/\/+$/, '');
  async function pedir(rota, corpo, extra) {
    let r;
    try {
      r = await f(base + rota, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(extra || {}) }, body: JSON.stringify(corpo) });
    } catch (e) {
      throw new ErroDeNuvem('rede');
    }
    let j = {};
    try { j = await r.json(); } catch (e) { /* sem corpo */ }
    if (r.status === 401) throw new ErroDeNuvem('login', j.detalhe || '');
    if (!r.ok || !j.access_token) throw new ErroDeNuvem('servidor', [j.erro || 'HTTP ' + r.status, j.detalhe].filter(Boolean).join(': '));
    return j;
  }
  return {
    trocar: (code) => pedir('/trocar', { code }, { 'X-Requested-With': 'XmlHttpRequest' }),
    renovar: (renovacao) => pedir('/renovar', { renovacao }),
  };
}

// Uma sincronização: lê a conta, junta com este aparelho e grava de volta o que mudou.
// Se outro aparelho gravou no meio do caminho (versão do arquivo mudou), lê e junta de novo (até 3 vezes).
// meus, baseMeus, apagadosMeus, nomeDaCopiaMeu: o mesmo para Meus personagens. Sem meus, os personagens da conta
// ficam como estão. O resultado dos personagens vem em .meus (o de juntarPersonagens).
export async function sincronizarComNuvem({ drive, local, base, apagadosLocal, emUso, versaoBuilder, nomeDaCopia, meus, baseMeus, apagadosMeus, nomeDaCopiaMeu, agora = () => new Date() }) {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const arquivos = await drive.listar();
    let nuvem = null;
    let principal = arquivos[0] || null;
    // Dois aparelhos podem ter criado o arquivo ao mesmo tempo: junta todos no primeiro.
    for (const a of arquivos) {
      const lido = lerArquivoDaNuvem(await drive.baixar(a.id));
      if (!lido) continue;
      nuvem = nuvem
        ? {
          salvamentos: juntarComNuvem({ local: nuvem.salvamentos, nuvem: lido, base: {}, agora: agora() }).lista,
          apagados: juntarApagados(nuvem.apagados, lido.apagados, agora()),
          personagens: juntarPersonagens({ local: nuvem.personagens, nuvem: lido, base: {}, agora: agora() }).lista,
          personagensApagados: juntarApagados(nuvem.personagensApagados, lido.personagensApagados, agora()),
        }
        : lido;
    }
    const r = juntarComNuvem({ local, nuvem, base, apagadosLocal, emUso, agora: agora(), nomeDaCopia });
    const rm = Array.isArray(meus)
      ? juntarPersonagens({ local: meus, nuvem, base: baseMeus, apagadosLocal: apagadosMeus, agora: agora(), nomeDaCopia: nomeDaCopiaMeu })
      : { lista: (nuvem && nuvem.personagens) || [], apagados: (nuvem && nuvem.personagensApagados) || {}, mudouNuvem: false };
    // versao: assinatura do arquivo na conta depois desta sincronização. A interface compara com a de uma
    // listagem leve para saber, sem baixar nada, se outro aparelho gravou depois.
    let versao = assinaturaDosArquivos(arquivos);
    const mudouNuvem = r.mudouNuvem || rm.mudouNuvem;
    if (mudouNuvem || arquivos.length > 1) {
      const conteudo = arquivoDaNuvem({ salvamentos: r.lista, apagados: r.apagados, personagens: rm.lista, personagensApagados: rm.apagados }, versaoBuilder, agora());
      let gravado;
      if (principal) {
        if (String(await drive.versao(principal.id)) !== String(principal.version) && tentativa < 2) continue;
        gravado = await drive.atualizar(principal.id, conteudo);
      } else {
        gravado = principal = await drive.criar(conteudo);
      }
      for (const a of arquivos.slice(1)) { try { await drive.apagar(a.id); } catch (e) { /* fica para a próxima */ } }
      versao = gravado && gravado.id ? assinaturaDosArquivos([gravado]) : '';
    }
    return { ...r, meus: Array.isArray(meus) ? rm : null, enviou: mudouNuvem, versao };
  }
  throw new ErroDeNuvem('drive', 'conflito');
}
