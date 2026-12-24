// Várias missões de uma vez: linhas com o essencial de cada missão (nome, escopo, categoria, situação, créditos, IMG,
// local e notas), que viram missões iguais às do editor de uma missão. Puro: sem DOM.
//
// Também lê uma lista colada, uma missão por linha, com as partes separadas por ";", "|", tab ou vírgula:
//   Missão 1; 10; rápida
//   Missão 2 | 300 | normal | Retrievals | em andamento
// O que não é número, escopo, categoria ou situação vira o nome (a primeira parte) ou nota (as outras).

import { ESCOPOS_MISSAO, SITUACOES_MISSAO, CATEGORIAS_MISSAO } from './motor.js';
import { LIMITES_MISSAO } from './missoes-gerador.js';

export const CAMPOS_DO_LOTE = ['nome', 'escopo', 'categoria', 'situacao', 'creditos', 'img', 'local', 'outras'];

function chaveDoLote(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const PALAVRAS_DE_ESCOPO = {
  quick: ['quick', 'rapida', 'rapido', 'curta', 'curto', 'q'],
  standard: ['standard', 'normal', 'padrao', 'media', 'medio', 's'],
  grand: ['grand', 'grande', 'epica', 'g'],
};
const PALAVRAS_DE_SITUACAO = {
  concluida: ['concluida', 'concluido', 'feita', 'feito', 'completa', 'completed', 'done', 'ok'],
  andamento: ['andamento', 'em andamento', 'aberta', 'aceita', 'ativa', 'in progress', 'ongoing', 'active'],
  falhou: ['falhou', 'falha', 'falhada', 'failed', 'fail'],
};

// Linha nova. Leva escopo, categoria, situação e local da linha de base (a de cima), para não escolher tudo de novo.
export function linhaDeLoteVazia(base) {
  const b = base || {};
  return {
    nome: '',
    escopo: ESCOPOS_MISSAO.includes(b.escopo) ? b.escopo : 'quick',
    categoria: CATEGORIAS_MISSAO.includes(b.categoria) ? b.categoria : '',
    situacao: SITUACOES_MISSAO.includes(b.situacao) ? b.situacao : 'concluida',
    creditos: '',
    img: '',
    local: b.local == null ? '' : String(b.local),
    outras: '',
  };
}

function escopoDaPalavra(k) {
  for (const [e, l] of Object.entries(PALAVRAS_DE_ESCOPO)) if (l.includes(k)) return e;
  return null;
}
function situacaoDaPalavra(k) {
  for (const [s, l] of Object.entries(PALAVRAS_DE_SITUACAO)) if (l.includes(k)) return s;
  return null;
}
function categoriaDaPalavra(k) {
  if (!k) return null;
  for (const c of CATEGORIAS_MISSAO) {
    const ck = chaveDoLote(c);
    if (k === ck || k + 's' === ck || k === ck.replace(/s$/, '')) return c;
  }
  return null;
}

// Uma linha colada vira uma linha do lote. Linha vazia volta null.
export function linhaColadaParaLote(texto, base) {
  const bruto = String(texto == null ? '' : texto).trim();
  if (!bruto) return null;
  const sep = /[;|\t]/.test(bruto) ? /[;|\t]/ : /,/;
  const partes = bruto.split(sep).map((p) => p.trim()).filter(Boolean);
  const l = linhaDeLoteVazia(base);
  const sobras = [];
  let temCreditos = false;
  for (const p of partes) {
    const k = chaveDoLote(p);
    const img = /^\+?\s*(\d[\d.]*)\s*img$/i.exec(p);
    const cr = /^\+?\s*(\d[\d.]*)\s*(cr|c|creditos|créditos|credito|crédito|credits?)?$/i.exec(p);
    const local = /^(?:local|mundo|world|@)\s*:?\s*(.+)$/i.exec(p);
    if (img) l.img = String(parseInt(img[1].replace(/\./g, ''), 10));
    else if (cr && !temCreditos) { l.creditos = String(parseInt(cr[1].replace(/\./g, ''), 10)); temCreditos = true; }
    else if (escopoDaPalavra(k) && sobras.length) l.escopo = escopoDaPalavra(k);
    else if (situacaoDaPalavra(k) && sobras.length) l.situacao = situacaoDaPalavra(k);
    else if (categoriaDaPalavra(k) && sobras.length) l.categoria = categoriaDaPalavra(k);
    else if (local && sobras.length) l.local = local[1].trim();
    else sobras.push(p);
  }
  l.nome = sobras.length ? sobras[0] : '';
  if (sobras.length > 1) l.outras = sobras.slice(1).join('; ');
  return l;
}

// Uma lista colada inteira. Cada linha nova leva o escopo, a categoria, a situação e o local da anterior.
export function linhasColadasParaLote(texto, base) {
  const linhas = [];
  let anterior = base;
  for (const t of String(texto == null ? '' : texto).split(/\r?\n/)) {
    const l = linhaColadaParaLote(t, anterior);
    if (!l) continue;
    linhas.push(l);
    anterior = l;
  }
  return linhas;
}

function numeroDoLote(v) {
  const n = parseInt(String(v == null ? '' : v).replace(/\./g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Uma linha do lote vira missão, no mesmo formato que o editor de uma missão salva. Sem nome volta null.
export function missaoDaLinhaDeLote(l) {
  const nome = String((l && l.nome) || '').trim();
  if (!nome) return null;
  const m = {
    nome,
    local: String(l.local || '').trim(),
    escopo: ESCOPOS_MISSAO.includes(l.escopo) ? l.escopo : 'quick',
    situacao: SITUACOES_MISSAO.includes(l.situacao) ? l.situacao : 'concluida',
    creditos: numeroDoLote(l.creditos),
  };
  if (CATEGORIAS_MISSAO.includes(l.categoria)) m.categoria = l.categoria;
  const img = numeroDoLote(l.img);
  if (img) m.img = img;
  const outras = String(l.outras || '').trim();
  if (outras) m.outras = outras;
  return m;
}

export function missoesDoLote(linhas) {
  return (Array.isArray(linhas) ? linhas : []).map(missaoDaLinhaDeLote).filter(Boolean);
}

// Créditos acima do teto do escopo (Quick 100, Standard 500). O documento chama o teto de guia: é só aviso.
export function passaDoTetoNoLote(l) {
  const teto = LIMITES_MISSAO.teto[ESCOPOS_MISSAO.includes(l && l.escopo) ? l.escopo : 'quick'];
  return teto != null && numeroDoLote(l && l.creditos) > teto ? teto : null;
}

// Resumo do lote: quantas missões têm nome e quanto as concluídas somam.
export function resumoDoLote(linhas) {
  const ms = missoesDoLote(linhas);
  const concl = ms.filter((m) => m.situacao === 'concluida');
  return {
    missoes: ms.length,
    creditos: concl.reduce((a, m) => a + m.creditos, 0),
    img: concl.reduce((a, m) => a + (m.img || 0), 0),
    semNome: (Array.isArray(linhas) ? linhas : []).filter((l) => !String(l.nome || '').trim() && (String(l.creditos || '').trim() || String(l.outras || '').trim())).length,
  };
}
