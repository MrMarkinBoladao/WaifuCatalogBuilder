// Salvamentos por versão e backup completo. Funções puras: a interface cuida do navegador (localStorage, arquivos).
// Um salvamento guarda o texto exportado da build (formato wcb/1): é o mesmo texto que o app importa e que a LLM lê.
// O backup é um JSON com todos os salvamentos, o rascunho atual e o idioma.

import { FORMATO_MEUS, meuCurto, meuDoCurto } from './personagens.js';

export const FORMATO_BACKUP = 'wcb-backup/1';
// Com a sincronização pela conta Google, as builds de todos os aparelhos se juntam aqui; por isso o limite é largo.
export const MAX_SALVAMENTOS = 300;
const CABECALHO = 'WAIFU CATALOG BUILD';

export class ErroDeBackup extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.name = 'ErroDeBackup';
  }
}

const ehObjeto = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const ehTextoDeBuild = (t) => typeof t === 'string' && t.replace(/^﻿/, '').startsWith(CABECALHO);
const iso = (agora) => (agora instanceof Date ? agora : new Date(agora)).toISOString();

function validarSalvamento(s) {
  return (
    ehObjeto(s) &&
    typeof s.id === 'string' && s.id &&
    typeof s.nome === 'string' &&
    typeof s.criadoEm === 'string' && !Number.isNaN(Date.parse(s.criadoEm)) &&
    ehTextoDeBuild(s.texto)
  );
}

function limparSalvamento(s) {
  const out = { id: s.id, nome: s.nome.trim().slice(0, 80), criadoEm: s.criadoEm, texto: s.texto.replace(/^﻿/, '') };
  if (typeof s.atualizadoEm === 'string' && !Number.isNaN(Date.parse(s.atualizadoEm))) out.atualizadoEm = s.atualizadoEm;
  // Quando o conteúdo ou o nome mudou por último. A sincronização (fonte/nuvem.js) usa para saber qual versão é a mais nova.
  if (typeof s.editadoEm === 'string' && !Number.isNaN(Date.parse(s.editadoEm))) out.editadoEm = s.editadoEm;
  // Nome do aparelho onde foi a última mudança ("Celular", "Tablet", "Computador" ou o nome que a pessoa deu).
  if (typeof s.editadoPor === 'string' && s.editadoPor.trim()) out.editadoPor = s.editadoPor.trim().slice(0, 40);
  if (ehObjeto(s.resumo)) {
    const r = {};
    if (typeof s.resumo.contractor === 'string') r.contractor = s.resumo.contractor.slice(0, 80);
    if (typeof s.resumo.mundo === 'string') r.mundo = s.resumo.mundo.slice(0, 120);
    if (Number.isFinite(s.resumo.intensity)) r.intensity = s.resumo.intensity;
    if (Number.isFinite(s.resumo.saldo)) r.saldo = s.resumo.saldo;
    if (Object.keys(r).length) out.resumo = r;
  }
  // Foto do chargen (estado da build no fim da criação), para o Caderno comparar depois.
  if (ehObjeto(s.foto)) out.foto = s.foto;
  return out;
}

const dataDe = (s) => Date.parse(s.atualizadoEm || s.criadoEm);
const porDataDecrescente = (a, b) => dataDe(b) - dataDe(a) || (a.id < b.id ? 1 : -1);

// Identificador novo que não repete nenhum dos que já existem.
export function novoId(existentes, agora = new Date()) {
  const usados = new Set(existentes.map((s) => s.id));
  const base = 's' + (agora instanceof Date ? agora : new Date(agora)).getTime().toString(36);
  if (!usados.has(base)) return base;
  for (let i = 2; ; i++) if (!usados.has(base + '-' + i)) return base + '-' + i;
}

// Nome sugerido quando o usuário não escreve um: "<contractor> <data>" ou "Versão <data>".
export function nomeSugerido(resumo, agora = new Date()) {
  const dia = iso(agora).slice(0, 10);
  const quem = resumo && resumo.contractor ? resumo.contractor.trim() : '';
  return (quem ? quem : 'Versão') + ' ' + dia;
}

// Devolve uma lista nova com o salvamento no começo. Recusa texto que não é de build e lista cheia.
export function criarSalvamento(lista, { nome, texto, resumo, foto, aparelho }, agora = new Date()) {
  if (!ehTextoDeBuild(texto)) throw new ErroDeBackup('O texto da build não começa com "' + CABECALHO + '".');
  if (lista.length >= MAX_SALVAMENTOS) throw new ErroDeBackup('Limite de ' + MAX_SALVAMENTOS + ' salvamentos: apague algum antes de salvar outro.');
  const s = limparSalvamento({
    id: novoId(lista, agora),
    nome: (nome && nome.trim()) || nomeSugerido(resumo, agora),
    criadoEm: iso(agora),
    editadoEm: iso(agora),
    editadoPor: aparelho,
    texto,
    resumo,
    foto,
  });
  return [s, ...lista].sort(porDataDecrescente);
}

// Grava a build atual por cima de um salvamento que já existe (o "em uso"), mantendo nome, id e data de criação.
export function atualizarSalvamento(lista, id, { texto, resumo, foto, aparelho }, agora = new Date()) {
  if (!ehTextoDeBuild(texto)) throw new ErroDeBackup('O texto da build não começa com "' + CABECALHO + '".');
  const velho = lista.find((s) => s.id === id);
  if (!velho) throw new ErroDeBackup('Esse salvamento não existe mais.');
  const novo = limparSalvamento({ ...velho, texto, resumo, foto, atualizadoEm: iso(agora), editadoEm: iso(agora), editadoPor: aparelho || velho.editadoPor });
  if (!foto) delete novo.foto;
  return lista.map((s) => (s.id === id ? novo : s)).sort(porDataDecrescente);
}

export function renomearSalvamento(lista, id, nome, agora = new Date(), aparelho) {
  const n = String(nome || '').trim().slice(0, 80);
  if (!n) return lista;
  return lista.map((s) => (s.id === id && s.nome !== n ? limparSalvamento({ ...s, nome: n, editadoEm: iso(agora), editadoPor: aparelho || s.editadoPor }) : s));
}

export function apagarSalvamento(lista, id) {
  return lista.filter((s) => s.id !== id);
}

export function acharSalvamento(lista, id) {
  return lista.find((s) => s.id === id) || null;
}

// Lê a lista guardada no navegador. Entrada inválida ou estragada vira lista vazia; entrada ruim solta é descartada.
export function lerListaGuardada(json) {
  if (typeof json !== 'string' || !json) return [];
  try {
    const bruto = JSON.parse(json);
    if (!Array.isArray(bruto)) return [];
    const vistos = new Set();
    const lista = [];
    for (const s of bruto) {
      if (!validarSalvamento(s) || vistos.has(s.id)) continue;
      vistos.add(s.id);
      lista.push(limparSalvamento(s));
    }
    return lista.sort(porDataDecrescente).slice(0, MAX_SALVAMENTOS);
  } catch (e) {
    return [];
  }
}

// Lista vinda de fora (a cópia da conta Google): só os salvamentos válidos, sem repetir id e sem cortar pelo limite.
export function limparListaDeSalvamentos(bruto) {
  if (!Array.isArray(bruto)) return [];
  const vistos = new Set();
  const lista = [];
  for (const s of bruto) {
    if (!validarSalvamento(s) || vistos.has(s.id)) continue;
    vistos.add(s.id);
    lista.push(limparSalvamento(s));
  }
  return lista.sort(porDataDecrescente);
}

export function guardarLista(lista) {
  return JSON.stringify(lista);
}

// Backup completo: todos os salvamentos, o rascunho atual (texto da build, ou null) e o idioma da interface.
export function montarBackup({ salvamentos, rascunho = null, idioma = 'pt', meus = [] }, versaoBuilder, agora = new Date()) {
  return (
    JSON.stringify(
      {
        formato: FORMATO_BACKUP,
        builder: versaoBuilder,
        criadoEm: iso(agora),
        idioma,
        rascunho: ehTextoDeBuild(rascunho) ? rascunho : null,
        salvamentos: salvamentos.filter(validarSalvamento).map(limparSalvamento),
        meus: Array.isArray(meus) ? meus : [],
      },
      null,
      2,
    ) + '\n'
  );
}

export function lerBackup(texto) {
  let j;
  try {
    j = JSON.parse(String(texto).replace(/^﻿/, ''));
  } catch (e) {
    throw new ErroDeBackup('Este arquivo não é um backup do Builder (o JSON não abre).');
  }
  if (!ehObjeto(j) || typeof j.formato !== 'string') throw new ErroDeBackup('Este arquivo não é um backup do Builder (falta o campo "formato").');
  if (j.formato !== FORMATO_BACKUP) throw new ErroDeBackup('Formato de backup desconhecido: "' + j.formato + '" (este Builder lê "' + FORMATO_BACKUP + '").');
  if (!Array.isArray(j.salvamentos)) throw new ErroDeBackup('O backup não tem a lista "salvamentos".');
  const vistos = new Set();
  const salvamentos = [];
  const descartados = [];
  for (const s of j.salvamentos) {
    if (!validarSalvamento(s) || vistos.has(s.id)) {
      descartados.push(ehObjeto(s) && typeof s.nome === 'string' ? s.nome : '(sem nome)');
      continue;
    }
    vistos.add(s.id);
    salvamentos.push(limparSalvamento(s));
  }
  return {
    salvamentos: salvamentos.sort(porDataDecrescente),
    descartados,
    rascunho: ehTextoDeBuild(j.rascunho) ? j.rascunho.replace(/^﻿/, '') : null,
    idioma: j.idioma === 'en' ? 'en' : 'pt',
    meus: Array.isArray(j.meus) ? j.meus : [],
  };
}

// Junta os salvamentos do backup aos atuais. Salvamento que já existe igual (mesmo id e mesmo texto) não duplica;
// mesmo id com texto diferente ganha id novo. Passando do limite, ficam os mais recentes.
export function mesclarSalvamentos(atuais, vindos) {
  const resultado = [...atuais];
  let novos = 0;
  for (const s of vindos) {
    const igual = resultado.find((x) => x.id === s.id);
    if (igual && igual.texto === s.texto) continue;
    const id = igual ? novoId(resultado, new Date(Date.parse(s.criadoEm))) : s.id;
    resultado.push({ ...s, id });
    novos += 1;
  }
  return { lista: resultado.sort(porDataDecrescente).slice(0, MAX_SALVAMENTOS), novos };
}

const tirarAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
const fatia = (s, vazio) => tirarAcento(s).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || vazio;

export function nomeDeArquivoDoSalvamento(s) {
  return 'waifu-catalog-' + fatia(s.nome, 'build') + '.txt';
}

export function nomeDeArquivoDoBackup(agora = new Date()) {
  return 'waifu-catalog-backup-' + iso(agora).slice(0, 10) + '.json';
}

// ---------------------------------------------------------------------------
// Código da build: o estado inteiro (build, caderno, foto do chargen) num texto curto para colar no chat
// e abrir em outro aparelho. "WCB1." + base64url(deflate-raw(JSON)); sem CompressionStream, "WCB0." + base64url(JSON).

const PREFIXO_CODIGO = /^WCB([01])\.([A-Za-z0-9_-]+)$/;

function paraBase64Url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function deBase64Url(txt) {
  const b = txt.replace(/-/g, '+').replace(/_/g, '/');
  const s = atob(b + '==='.slice((b.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function passarPorStream(bytes, stream) {
  const r = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await r.arrayBuffer());
}

export function pareceCodigoDaBuild(txt) {
  return PREFIXO_CODIGO.test(String(txt || '').replace(/\s+/g, ''));
}

export async function codigoDaBuild(estado) {
  const e = JSON.parse(JSON.stringify(estado || {}));
  delete e.desconhecidas;
  const bytes = new TextEncoder().encode(JSON.stringify(e));
  if (typeof CompressionStream === 'function') {
    try { return 'WCB1.' + paraBase64Url(await passarPorStream(bytes, new CompressionStream('deflate-raw'))); } catch (err) { /* sem compressão */ }
  }
  return 'WCB0.' + paraBase64Url(bytes);
}

export async function lerCodigoDaBuild(txt) {
  const m = PREFIXO_CODIGO.exec(String(txt || '').replace(/\s+/g, ''));
  if (!m) throw new ErroDeBackup('Isso não é um código de build: ele começa com WCB1. ou WCB0.');
  let bytes;
  try {
    bytes = deBase64Url(m[2]);
    if (m[1] === '1') {
      if (typeof DecompressionStream !== 'function') throw new ErroDeBackup('Este navegador não abre códigos comprimidos. Atualize o navegador.');
      bytes = await passarPorStream(bytes, new DecompressionStream('deflate-raw'));
    }
    const e = JSON.parse(new TextDecoder().decode(bytes));
    if (!e || typeof e !== 'object' || Array.isArray(e)) throw new Error('formato');
    return e;
  } catch (err) {
    if (err instanceof ErroDeBackup) throw err;
    throw new ErroDeBackup('O código está incompleto ou foi alterado. Copie de novo o código inteiro.');
  }
}

// ---------------------------------------------------------------------------
// Código de Meus personagens: os marcados (ou todos) num texto curto para colar no chat e importar em outro aparelho.
// "WCP1." + base64url(deflate-raw(JSON)); sem CompressionStream, "WCP0." + base64url(JSON).
// O JSON é { f: 'wcb-personagens/1', p: [ { i, n, o, s, t, b, u, x } ] } (id, nome, obra, sub, tier, tags, uid, nota).

const PREFIXO_MEUS = /^WCP([01])\.([A-Za-z0-9_-]+)$/;

export function pareceCodigoDosMeus(txt) {
  return PREFIXO_MEUS.test(String(txt || '').replace(/\s+/g, ''));
}

export async function codigoDosMeus(lista) {
  const bytes = new TextEncoder().encode(JSON.stringify({ f: FORMATO_MEUS, p: (lista || []).map(meuCurto) }));
  if (typeof CompressionStream === 'function') {
    try { return 'WCP1.' + paraBase64Url(await passarPorStream(bytes, new CompressionStream('deflate-raw'))); } catch (err) { /* sem compressão */ }
  }
  return 'WCP0.' + paraBase64Url(bytes);
}

// Devolve { registros, ignorados } ou { erro: 'codigo' | 'navegador' }.
export async function lerCodigoDosMeus(txt) {
  const m = PREFIXO_MEUS.exec(String(txt || '').replace(/\s+/g, ''));
  if (!m) return { erro: 'codigo' };
  try {
    let bytes = deBase64Url(m[2]);
    if (m[1] === '1') {
      if (typeof DecompressionStream !== 'function') return { erro: 'navegador' };
      bytes = await passarPorStream(bytes, new DecompressionStream('deflate-raw'));
    }
    const d = JSON.parse(new TextDecoder().decode(bytes));
    if (!d || !Array.isArray(d.p)) return { erro: 'codigo' };
    const registros = [];
    let ignorados = 0;
    for (const o of d.p) {
      const r = meuDoCurto(o);
      if (r) registros.push(r);
      else ignorados++;
    }
    return { registros, ignorados };
  } catch (err) {
    return { erro: 'codigo' };
  }
}
