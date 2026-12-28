// Várias companions de uma vez: linhas com o mesmo que o formulário de uma companion grava (nome, obra, tier, entrada,
// papel, mestre, perk de compra e situação), que viram companions iguais às do formulário. Puro: sem DOM.
//
// Também lê uma lista colada, uma companion por linha, com as partes separadas por ";", "|", tab ou vírgula:
//   Rem; Re:Zero; 6; compra
//   Ram | Re:Zero | T6 | captura | follower | mestre: Rem
// Cada linha leva a entrada e a situação da de cima; papel e mestre só quando a linha diz.
// A primeira parte que não é tier, entrada, papel, situação, perk ou mestre é o nome; a segunda, a obra.

import { ESTADOS_COMPANION, PERKS_DE_COMPRA, normalizarNome } from './motor.js';

export const CAMPOS_DO_LOTE_CP = ['nome', 'obra', 'tier', 'entrada', 'papel', 'de', 'perk', 'estado'];
// O contrato do DR X fica de fora: é um par só, escolhido no próprio formulário.
export const ENTRADAS_DO_LOTE_CP = ['compra', 'captura', 'andamento', 'gratis', 'origem', 'yeet'];
export const PAPEIS_DO_LOTE_CP = ['companion', 'follower', 'familiar', 'figurante'];
export const TIERS_DO_LOTE_CP = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'X', 'Y', 'Z'];
// Papéis que têm mestre (o documento dá o desconto de minion e summon quando o mestre é seu).
export const PAPEIS_COM_MESTRE = ['follower', 'familiar'];

function chaveDoLoteCp(s) {
  return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const PALAVRAS_DE_ENTRADA = {
  compra: ['compra', 'comprada', 'comprado', 'comprar', 'purchase', 'purchased', 'buy', 'bought'],
  captura: ['captura', 'capturada', 'capturado', 'capture', 'captured'],
  andamento: ['andamento', 'em andamento', 'captura em andamento', 'in progress', 'capture in progress', 'ongoing'],
  gratis: ['gratis', 'de graca', 'free', 'ganha', 'presente'],
  origem: ['origem', 'veio com a origem', 'origin'],
  yeet: ['yeet', 'yeetada', 'yeeted'],
};
const PALAVRAS_DE_PAPEL = {
  companion: ['companion', 'companhia'],
  follower: ['follower', 'seguidor', 'seguidora'],
  familiar: ['familiar'],
  figurante: ['figurante', 'extra', 'capturing extras'],
};
const PALAVRAS_DE_ESTADO = {
  'no séquito': ['no sequito', 'sequito', 'retinue'],
  vendida: ['vendida', 'vendido', 'sold'],
  morta: ['morta', 'morto', 'dead', 'died'],
  exilada: ['exilada', 'exilado', 'exiled'],
  trocada: ['trocada', 'trocado', 'traded', 'swapped'],
  levada: ['levada', 'levado', 'taken'],
};
const PALAVRAS_DE_PERK = {
  'slightly-used': ['slightly used', 'slightly-used', 'usada', 'pouco usada'],
  yoink: ['yoink'],
  'yoink-gratis': ['yoink gratis', 'yoink-gratis', 'free yoink', 'yoink free'],
};

function daPalavra(tabela, k) {
  for (const [v, l] of Object.entries(tabela)) if (l.includes(k)) return v;
  return null;
}

export function tierDoLoteCp(v) {
  const m = /^(?:t|tier)?\s*(10|[1-9]|x|y|z)$/i.exec(String(v == null ? '' : v).trim());
  return m ? m[1].toUpperCase() : null;
}

// Linha nova. Leva entrada, papel, mestre e situação da linha de base (a de cima), para não escolher tudo de novo.
export function linhaDeCompanionVazia(base) {
  const b = base || {};
  const papel = PAPEIS_DO_LOTE_CP.includes(b.papel) ? b.papel : 'companion';
  return {
    nome: '',
    obra: '',
    tier: '1',
    entrada: ENTRADAS_DO_LOTE_CP.includes(b.entrada) ? b.entrada : 'captura',
    papel,
    de: PAPEIS_COM_MESTRE.includes(papel) && b.de ? String(b.de) : '',
    perk: '',
    estado: ESTADOS_COMPANION.includes(b.estado) ? b.estado : 'no séquito',
  };
}

// Uma linha colada vira uma linha do lote. Linha vazia volta null. completar(nome, obra), se vier, procura a pessoa no
// banco de personagens e devolve { obra, tier } para preencher o que a linha não disse.
export function linhaColadaParaCompanion(texto, base, completar) {
  const bruto = String(texto == null ? '' : texto).trim();
  if (!bruto) return null;
  const sep = /[;|\t]/.test(bruto) ? /[;|\t]/ : /,/;
  const partes = bruto.split(sep).map((p) => p.trim()).filter(Boolean);
  // Da linha de cima vêm só a entrada e a situação: papel e mestre valem só quando a própria linha diz.
  const l = linhaDeCompanionVazia({ entrada: base && base.entrada, estado: base && base.estado });
  const sobras = [];
  let tierDado = false;
  for (const p of partes) {
    const k = chaveDoLoteCp(p);
    const mestre = /^(?:mestre|master|de|dono|dona|owner)\s*:\s*(.+)$/i.exec(p);
    const tier = tierDoLoteCp(p);
    if (sobras.length && mestre) l.de = mestre[1].trim();
    else if (sobras.length && tier && !tierDado) { l.tier = tier; tierDado = true; }
    else if (sobras.length && daPalavra(PALAVRAS_DE_PERK, k)) { l.perk = daPalavra(PALAVRAS_DE_PERK, k); l.entrada = 'compra'; }
    else if (sobras.length && daPalavra(PALAVRAS_DE_ENTRADA, k)) l.entrada = daPalavra(PALAVRAS_DE_ENTRADA, k);
    else if (sobras.length && daPalavra(PALAVRAS_DE_PAPEL, k)) l.papel = daPalavra(PALAVRAS_DE_PAPEL, k);
    else if (sobras.length && daPalavra(PALAVRAS_DE_ESTADO, k)) l.estado = daPalavra(PALAVRAS_DE_ESTADO, k);
    else sobras.push(p);
  }
  l.nome = sobras[0] || '';
  l.obra = sobras[1] || '';
  if (!PAPEIS_COM_MESTRE.includes(l.papel)) l.de = '';
  if (l.entrada !== 'compra') l.perk = '';
  if (l.nome && typeof completar === 'function' && (!tierDado || !l.obra)) {
    const achado = completar(l.nome, l.obra);
    if (achado) {
      if (!l.obra && achado.obra) l.obra = String(achado.obra);
      if (!tierDado && tierDoLoteCp(achado.tier)) l.tier = tierDoLoteCp(achado.tier);
    }
  }
  return l;
}

// Uma lista colada inteira. Cada linha nova leva a entrada e a situação da anterior.
export function linhasColadasParaCompanions(texto, base, completar) {
  const linhas = [];
  let anterior = base;
  for (const t of String(texto == null ? '' : texto).split(/\r?\n/)) {
    const l = linhaColadaParaCompanion(t, anterior, completar);
    if (!l) continue;
    linhas.push(l);
    anterior = l;
  }
  return linhas;
}

// Uma linha do lote vira companion, no mesmo formato que o formulário de uma companion grava. Sem nome volta null.
export function companionDaLinhaDeLote(l) {
  const nome = String((l && l.nome) || '').trim();
  if (!nome) return null;
  const t = tierDoLoteCp(l.tier) || '1';
  const entrada = ENTRADAS_DO_LOTE_CP.includes(l.entrada) ? l.entrada : 'captura';
  const papel = PAPEIS_DO_LOTE_CP.includes(l.papel) ? l.papel : 'companion';
  const c = {
    nome,
    obra: String(l.obra || '').trim(),
    tier: ['X', 'Y', 'Z'].includes(t) ? t : parseInt(t, 10),
    entrada,
    papel,
    estado: ESTADOS_COMPANION.includes(l.estado) ? l.estado : 'no séquito',
  };
  const de = String(l.de || '').trim();
  if (de && PAPEIS_COM_MESTRE.includes(papel) && normalizarNome(de) !== normalizarNome(nome)) c.de = de;
  if (entrada === 'compra' && l.perk && PERKS_DE_COMPRA[l.perk]) c.perk = l.perk;
  return c;
}

export function companionsDoLote(linhas) {
  return (Array.isArray(linhas) ? linhas : []).map(companionDaLinhaDeLote).filter(Boolean);
}

// O que impede a linha de entrar, como no formulário de uma companion. soYeet: a Intensity Submissive and Yeetable
// está valendo; perkVale(perk) diz se o perk ainda deixa comprar com ela (Yeet, ou Yoink de quem é do mundo natal).
export function problemaDaLinhaDeCompanion(l, regras) {
  const r = regras || {};
  if (!l || !String(l.nome || '').trim()) return null;
  if (r.soYeet && l.entrada === 'compra' && !(typeof r.perkVale === 'function' && r.perkVale(l.perk || ''))) return 'soYeet';
  return null;
}

// Resumo do lote: quantas têm nome e quantas de cada entrada.
export function resumoDoLoteDeCompanions(linhas) {
  const cs = companionsDoLote(linhas);
  const porEntrada = {};
  for (const c of cs) porEntrada[c.entrada] = (porEntrada[c.entrada] || 0) + 1;
  return { companions: cs.length, porEntrada };
}
