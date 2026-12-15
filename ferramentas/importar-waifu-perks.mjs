#!/usr/bin/env node
// Gera dados/banco/waifu-perks.json com os Specific Waifu Perks de duas fontes:
//  - oficial: o Waifu Catalog Setting-Specific Supplement (documento oficial ligado ao Main Sourcebook), seção Waifu
//    Perks, do "Anime-Original" até antes de "Setting-Specific Rules". Os Generic Waifu Perks ficam de fora.
//  - interactive: os dados do Waifu Catalog Interactive (assets/index.js do site), só os perks específicos.
// Guarda só nomes, obra, custo e tiers (nenhum texto de descrição), como o resto de dados/.
//
// Uso:
//   node ferramentas/importar-waifu-perks.mjs                       baixa as duas fontes
//   node ferramentas/importar-waifu-perks.mjs --suplemento f.txt    usa um .txt local do suplemento
//   node ferramentas/importar-waifu-perks.mjs --interactive f.js    usa um index.js local do Interactive
// Se uma fonte não baixar, a lista antiga dela é mantida e o motivo é impresso. Se nada mudou, não grava.
// O index.js do Interactive nunca é executado: os objetos são lidos por um leitor de literais (lerLiteral).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SAIDA = join(raiz, 'dados', 'banco', 'waifu-perks.json');
export const URL_SUPLEMENTO =
  'https://docs.google.com/document/d/1_ndLn1PlOQTXJa9VOj_ZOtcCfzF_qLmiQTN0RyDwWSo/export?format=txt';
export const URL_INTERACTIVE = 'https://waifu-catalog.neocities.org/assets/index.js';

const TIER_TXT = { 11: 'X', 12: 'Y', 13: 'Z' };
const normTier = (t) => {
  if (t == null || t === '') return null;
  const s = String(t).trim().toUpperCase();
  if (/^[XYZ]$/.test(s)) return s;
  const n = Number(s);
  if (Number.isInteger(n)) return TIER_TXT[n] || (n >= 0 && n <= 10 ? n : null);
  return null;
};

// ---------------------------------------------------------------------------------------------------------------
// Suplemento oficial (texto exportado do Google Docs)

export const SECOES_ESPECIFICAS = [
  'Anime-Original', 'Manga', 'Light Novels', 'Other Eastern Works', 'Gaming',
  'Western Animation, Comics, Literature', 'Honkai Impact 3rd', 'Nasuverse DLC: Mainline Fate',
  'Nasuverse DLC: Grand Order', 'Nasuverse DLC: Other', 'Magical Girls DLC',
];
const limpar = (s) => String(s).replace(/﻿/g, '').replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
const ROTULO = /^(Waifus?|Waifu\(s\)|Husbando|Required Waifu|Cost|Special|Requires?|Required Perks?|Type)\s*:/i;

// "Cost: 2 IMG, -200 credit refund (T8 → TX)" -> { custo, img, reembolso, de, para }
export function lerCusto(txt) {
  const t = limpar(txt);
  const r = { custoTexto: t, custo: null, img: 0, reembolso: 0, de: null, para: null };
  const tiers = t.match(/\(\s*(?:T\s*([0-9]+|[XYZ])\+?)?\s*(?:→|->|=>|to)\s*T\s*([0-9]+|[XYZ])\s*\)/i);
  if (tiers) { r.de = normTier(tiers[1]); r.para = normTier(tiers[2]); }
  const semTiers = tiers ? t.replace(tiers[0], ' ') : t;
  const img = semTiers.match(/(\d+)\s*IMG/i);
  if (img) r.img = Number(img[1]);
  const reemb = semTiers.match(/-\s*(\d[\d,]*)\s*(?:credits?\s*)?refund/i) || semTiers.match(/refund(?:s|ed)?\s*(?:of\s*)?(\d[\d,]*)/i);
  if (reemb) r.reembolso = Number(reemb[1].replace(/,/g, ''));
  if (!img) {
    const c = semTiers.match(/^(-?\s*\d[\d,]*)\s*(?:credits?|c\b)?/i);
    if (c) r.custo = Number(c[1].replace(/[\s,]/g, ''));
  } else r.custo = reemb ? -r.reembolso : 0;
  if (r.custo != null && r.custo < 0 && !r.reembolso && !img) { r.reembolso = -r.custo; }
  return r;
}

// "Yatogami Tohka (Spiritual Inversion) (Date A Live)" -> { waifu: ['Yatogami Tohka (Spiritual Inversion)'], obra: 'Date A Live' }
export function lerWaifu(txt) {
  const t = limpar(txt);
  let obra = '';
  let nomes = t;
  const m = t.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
  if (m) { nomes = m[1]; obra = m[2].trim(); }
  const waifu = nomes.split(/\s*(?:,|;|\/|&|\band\b|\bor\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  return { waifuTexto: t, waifu, obra };
}

// Acha o começo da lista de perks específicos: a linha "Anime-Original" que vem depois de "Generic Waifu Perks"
// (o sumário também tem essas linhas, mas com o número da página no fim).
export function lerSuplemento(texto) {
  const linhas = String(texto).replace(/\r/g, '').split('\n').map(limpar);
  const ehTitulo = (l, nome) => l.toLowerCase() === nome.toLowerCase();
  let inicio = -1;
  let viuGeneric = false;
  for (let i = 0; i < linhas.length; i++) {
    if (ehTitulo(linhas[i], 'Generic Waifu Perks') && linhas.slice(i + 1, i + 4).some((l) => l && !/\d$/.test(l))) viuGeneric = true;
    if (viuGeneric && ehTitulo(linhas[i], SECOES_ESPECIFICAS[0])) { inicio = i; break; }
  }
  if (inicio < 0) throw new Error('Não achei o começo dos Specific Waifu Perks (Anime-Original depois de Generic Waifu Perks).');
  let fim = linhas.length;
  for (let i = inicio + 1; i < linhas.length; i++) if (ehTitulo(linhas[i], 'Setting-Specific Rules')) { fim = i; break; }

  const perks = [];
  const avisos = [];
  let secao = SECOES_ESPECIFICAS[0];
  const usados = new Set();
  for (let i = inicio; i < fim; i++) {
    const l = linhas[i];
    const sec = SECOES_ESPECIFICAS.find((s) => ehTitulo(l, s));
    if (sec) { secao = sec; continue; }
    if (!/^(Waifus?|Waifu\(s\)|Husbando)\s*:/i.test(l)) continue;
    // o título é a linha não vazia anterior que não é rótulo
    let j = i - 1;
    while (j > inicio && (!linhas[j] || ROTULO.test(linhas[j]))) j--;
    const titulo = linhas[j].replace(/^[*●•]\s*/, '');
    const w = lerWaifu(l.replace(/^[^:]*:\s*/, ''));
    const p = { titulo, secao, ...w, custoTexto: '', custo: null, img: 0, reembolso: 0, de: null, para: null, especial: '' };
    // rótulos logo abaixo (Cost, Special, Requires), até a primeira linha que não é rótulo
    for (let k = i + 1; k < Math.min(fim, i + 6); k++) {
      const lk = linhas[k];
      if (!lk) continue;
      if (!ROTULO.test(lk)) break;
      // "Cost: 30/waifu (300) Requires: Air Shipgirl" vem numa linha só
      for (const parte of lk.split(/\s+(?=(?:Special|Requires?|Required Perks?)\s*:)/i)) {
        const [rot] = parte.split(':');
        const valor = parte.slice(parte.indexOf(':') + 1).trim();
        if (/^cost$/i.test(rot.trim())) Object.assign(p, lerCusto(valor));
        else if (/^(special|requires?|required perks?)$/i.test(rot.trim())) p.especial = p.especial ? p.especial + ' ' + valor : valor;
      }
      usados.add(k);
    }
    if (!p.custoTexto) avisos.push(`Sem linha Cost: ${titulo}`);
    perks.push(p);
  }
  for (let i = inicio; i < fim; i++) if (/^Cost\s*:/i.test(linhas[i]) && !usados.has(i)) avisos.push(`Linha Cost sem perk: ${linhas[i]} (antes: ${linhas.slice(Math.max(inicio, i - 6), i).filter(Boolean).map((l) => l.slice(0, 60)).join(' / ')})`);
  if (process.env.WP_DIAGNOSTICO) {
    const rotulos = {};
    for (let i = inicio; i < fim; i++) { const m = linhas[i].match(/^([A-Za-z()' ]{2,24}):/); if (m) rotulos[m[1]] = (rotulos[m[1]] || 0) + 1; }
    avisos.push('Rótulos: ' + JSON.stringify(rotulos));
    avisos.push('Linhas curtas sem rótulo seguidas de linha com rótulo e sem Waifu: ' + linhas.slice(inicio, fim).filter((l, k, a) => l && l.length < 50 && !ROTULO.test(l) && a[k + 1] && /^[A-Za-z ]{2,20}:/.test(a[k + 1]) && !/^(Waifus?|Waifu\(s\)|Husbando|Cost)\s*:/i.test(a[k + 1])).map((l, k) => l).join(' / '));
  }
  return { perks, avisos };
}

// ---------------------------------------------------------------------------------------------------------------
// Interactive (assets/index.js). Lê objetos literais sem executar nada.

export function lerLiteral(src, pos) {
  let i = pos;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const erro = (m) => { throw new Error(m + ' em ' + i); };
  function valor() {
    ws();
    const c = src[i];
    if (c === '{') return objeto();
    if (c === '[') return lista();
    if (c === '"' || c === "'") return texto(c);
    if (c === '`') return modelo();
    if (c === '!') { i++; const n = src[i]; i++; if (n === '0') return true; if (n === '1') return false; erro('booleano'); }
    const m = /^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(src.slice(i, i + 40));
    if (m) { i += m[0].length; return Number(m[0]); }
    const id = /^(true|false|null|void 0)/.exec(src.slice(i, i + 10));
    if (id) { i += id[0].length; return { true: true, false: false, null: null, 'void 0': undefined }[id[0]]; }
    erro('valor não literal');
  }
  function texto(q) {
    i++;
    let s = '';
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') {
        const n = src[i + 1];
        if (n === 'u') { s += String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)); i += 6; continue; }
        if (n === 'x') { s += String.fromCharCode(parseInt(src.slice(i + 2, i + 4), 16)); i += 4; continue; }
        s += { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', 0: '\0' }[n] ?? n;
        i += 2;
        continue;
      }
      s += src[i++];
    }
    i++;
    return s;
  }
  function modelo() {
    i++;
    let s = '';
    while (i < src.length && src[i] !== '`') {
      if (src[i] === '$' && src[i + 1] === '{') erro('modelo com expressão');
      if (src[i] === '\\') { s += src[i + 1]; i += 2; continue; }
      s += src[i++];
    }
    i++;
    return s;
  }
  function chave() {
    ws();
    if (src[i] === '"' || src[i] === "'") return texto(src[i]);
    const m = /^[A-Za-z_$][\w$]*|^\d+/.exec(src.slice(i, i + 80));
    if (!m) erro('chave');
    i += m[0].length;
    return m[0];
  }
  function objeto() {
    i++;
    const o = {};
    ws();
    while (src[i] !== '}') {
      const k = chave();
      ws();
      if (src[i] !== ':') erro('esperava :');
      i++;
      o[k] = valor();
      ws();
      if (src[i] === ',') { i++; ws(); }
      else if (src[i] !== '}') erro('esperava , ou }');
    }
    i++;
    return o;
  }
  function lista() {
    i++;
    const a = [];
    ws();
    while (src[i] !== ']') {
      a.push(valor());
      ws();
      if (src[i] === ',') { i++; ws(); }
      else if (src[i] !== ']') erro('esperava , ou ]');
    }
    i++;
    return a;
  }
  const v = valor();
  return { valor: v, fim: i };
}

export function lerInteractive(js) {
  const perks = [];
  const avisos = [];
  const vistos = new Set();
  const re = /\{uid:"/g;
  let m;
  while ((m = re.exec(js))) {
    let o;
    try { o = lerLiteral(js, m.index).valor; } catch { continue; }
    if (!o || !Array.isArray(o.waifu) || typeof o.title !== 'string' || !('from' in o)) continue;
    if (vistos.has(o.uid)) continue;
    vistos.add(o.uid);
    perks.push({
      uid: o.uid, titulo: limpar(o.title), obra: limpar(o.from || ''), waifu: o.waifu.map(limpar),
      para: normTier(o.tier), custo: typeof o.cost === 'number' ? o.cost : null,
      reembolso: typeof o.discount === 'number' ? o.discount : 0, img: typeof o.costT === 'number' ? o.costT : 0,
      dlc: o.dlc ? limpar(o.dlc) : '',
    });
  }
  if (!perks.length) avisos.push('Nenhum Specific Waifu Perk achado no index.js do Interactive.');
  return { perks, avisos };
}

// ---------------------------------------------------------------------------------------------------------------

async function baixar(url) {
  const resp = await fetch(url, { redirect: 'follow' });
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  return await resp.text();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (nome) => { const i = process.argv.indexOf(nome); return i > 0 ? process.argv[i + 1] : null; };
  const antigo = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, 'utf8')) : { oficial: [], interactive: [] };
  const hoje = new Date().toISOString().slice(0, 10);
  const novo = { ...antigo };
  let falhou = false;
  try {
    const txt = arg('--suplemento') ? readFileSync(arg('--suplemento'), 'utf8') : await baixar(URL_SUPLEMENTO);
    const r = lerSuplemento(txt);
    for (const a of r.avisos) console.log('Aviso (suplemento): ' + a);
    novo.fonteOficial = 'Waifu Catalog Setting-Specific Supplement (Specific Waifu Perks)';
    novo.oficial = r.perks;
    console.log('Suplemento oficial: ' + r.perks.length + ' perks específicos.');
  } catch (e) { falhou = true; console.log('Suplemento oficial não lido: ' + e.message); }
  try {
    const js = arg('--interactive') ? readFileSync(arg('--interactive'), 'utf8') : await baixar(URL_INTERACTIVE);
    const r = lerInteractive(js);
    for (const a of r.avisos) console.log('Aviso (Interactive): ' + a);
    novo.fonteInteractive = 'Waifu Catalog Interactive (Specific Waifu Perks)';
    novo.interactive = r.perks;
    console.log('Interactive: ' + r.perks.length + ' perks específicos.');
  } catch (e) { falhou = true; console.log('Interactive não lido: ' + e.message); }
  const semData = (o) => JSON.stringify({ ...o, geradoEm: '' });
  if (semData(novo) === semData(antigo)) console.log('Waifu Perks sem mudança.');
  else {
    novo.geradoEm = hoje;
    const ordem = { fonteOficial: novo.fonteOficial, fonteInteractive: novo.fonteInteractive, geradoEm: novo.geradoEm, oficial: novo.oficial, interactive: novo.interactive };
    mkdirSync(dirname(SAIDA), { recursive: true });
    writeFileSync(SAIDA, JSON.stringify(ordem, null, 0).replace(/\},\{/g, '},\n{').replace(/":\[\{/g, '":[\n{') + '\n');
    console.log('Gravado ' + SAIDA);
  }
  if (falhou) process.exitCode = 2;
}
