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
const ROTULO = /^(Waifus?|Waifu\(s\)|Husbando|Required Waifu|Source|Cost|Special|Requires?|Required Perks?|Type)\s*:/i;

// "Cost: 2 IMG, -200 credit refund (T8 → TX)" -> { custo, img, reembolso, de, para }. Custo negativo é devolução.
// Preços que mudam com a pessoa ("400 (Lancer Alter) or 380 (Saber/Saber Alter)") vêm em `opcoes`, uma por pessoa;
// o custo de fora é o da primeira.
export function lerCusto(txt) {
  const t = limpar(txt);
  const r = { custoTexto: t, custo: null, img: 0, reembolso: 0, de: null, para: null };
  const seta = t.match(/(?:→|->|=>)\s*T\s*([0-9]+|[XYZ])\b/i);
  if (seta) {
    r.para = normTier(seta[1]);
    // "(T6 → T10)", "(T6 or T7 → TX)", "(T6 and T7 → TY)", "(T8+ → TX)": com mais de um tier de partida, `de` é uma lista
    const antes = t.slice(0, seta.index).match(/\(([^()]*)$/);
    const de = antes ? [...antes[1].matchAll(/T\s*([0-9]+|[XYZ])\b/gi)].map((x) => normTier(x[1])) : [];
    if (de.length) r.de = de.length > 1 ? de : de[0];
    if (antes && /\+\s*(?:→|->|=>|$)/.test(antes[1])) r.deOuMais = true;
  }
  // tira o parêntese dos tiers (o último que tem a seta)
  const semTiers = seta ? t.replace(/\([^()]*(?:→|->|=>)[^()]*\)\s*$/, ' ').trim() : t;
  const img = semTiers.match(/(\d+)\s*IMG/i);
  if (img) r.img = Number(img[1]);
  const corpo = img ? semTiers.slice(img.index + img[0].length).replace(/^\s*,\s*/, '') : semTiers;
  // valores: "-50 (Leylah) or -100 (Dreamseeker) credit refund", "80 (Sakura) or 50 (Rin)", "950", "-8 refund"
  const valores = [...corpo.matchAll(/(-?\s*\d[\d,]*)\s*(?:\(([^()]*)\))?/g)]
    .filter((m) => !/^\s*$/.test(m[1]))
    .map((m) => ({ v: Number(m[1].replace(/[\s,]/g, '')), rotulo: (m[2] || '').trim() }));
  const ehReembolso = /refund/i.test(corpo);
  const comoCusto = (v) => (ehReembolso ? -Math.abs(v) : v);
  if (valores.length) r.custo = comoCusto(valores[0].v);
  else if (img) r.custo = 0;
  if (r.custo != null && r.custo < 0) r.reembolso = -r.custo;
  if (valores.length > 1 && valores.every((x) => x.rotulo)) {
    r.opcoes = valores.map((x) => ({ rotulo: x.rotulo, custo: comoCusto(x.v) }));
  }
  return r;
}

// Separa nomes por vírgula, "and", "&" e ";", fora de parênteses.
export function partirNomes(txt) {
  const out = [];
  let prof = 0;
  let atual = '';
  const s = String(txt);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(') prof++;
    if (c === ')') prof = Math.max(0, prof - 1);
    if (prof === 0) {
      const resto = s.slice(i);
      const sep = resto.match(/^(?:\s*[,;&]\s*|\s+and\s+)/i);
      if (sep) { out.push(atual); atual = ''; i += sep[0].length - 1; continue; }
    }
    atual += c;
  }
  out.push(atual);
  return out.map((x) => x.trim()).filter(Boolean);
}

// Seções em que o parêntese depois do nome não é a obra, e sim a versão da pessoa ou o perk que ela já tem.
const OBRA_DA_SECAO = { 'Honkai Impact 3rd': 'Honkai Impact 3rd', 'Nasuverse DLC: Mainline Fate': 'Nasuverse', 'Nasuverse DLC: Grand Order': 'Nasuverse', 'Nasuverse DLC: Other': 'Nasuverse' };

// "Yatogami Tohka (Spiritual Inversion) (Date A Live)" -> { waifu: ['Yatogami Tohka (Spiritual Inversion)'], obra: 'Date A Live' }
export function lerWaifu(txt, secao = '') {
  const t = limpar(txt);
  let obra = OBRA_DA_SECAO[secao] || '';
  let nomes = t;
  const requer = [];
  if (!obra) {
    const m = t.match(/^(.*\S)\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)\s*$/);
    if (m) { nomes = m[1]; obra = m[2].trim(); }
  }
  // "Artoria Pendragon (Saber/Saber Alter) w/ The Everdistant Utopia": o "w/" diz o perk que ela já tem
  nomes = nomes.replace(/\s+w\/\s+([^,;&]+)/g, (_, x) => { requer.push(x.trim()); return ''; });
  return { waifuTexto: t, waifu: partirNomes(nomes), obra, requer };
}

// Liga os perks entre si: "Raiden Mei (Striker Fulminata)" pede o perk Striker Fulminata antes; "Void Drifter" no
// lugar da pessoa quer dizer quem tem esse perk (requer: a mesma pessoa); "Must have Starship Ryo-Ohki" pede o perk em
// alguém do séquito (requerNaBuild).
export function ligarPerks(perks) {
  const chave = (x) => String(x).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
  const porTitulo = new Map(perks.map((p) => [chave(p.titulo), p]));
  for (const p of perks) {
    const requer = new Set(p.requer || []);
    const waifu = [];
    for (const nome of p.waifu) {
      const outro = porTitulo.get(chave(nome));
      if (outro && outro !== p) { requer.add(outro.titulo); waifu.push(...outro.waifu); continue; }
      const q = nome.match(/^(.*?)\s*\(([^()]+)\)$/);
      // "Fu Hua (Wings of Origin)" é o perk "HUA: Wings of Origin"
      const peloFim = (x) => porTitulo.get(chave(x)) || perks.find((o) => chave(o.titulo).endsWith(chave(x)) && chave(x).length > 6);
      if (q && peloFim(q[2]) && peloFim(q[2]) !== p) {
        const o = peloFim(q[2]);
        requer.add(o.titulo);
        waifu.push(...(o.waifu.length ? o.waifu : [q[1]]));
        continue;
      }
      waifu.push(nome);
    }
    const esp = String(p.especial || '').match(/must have (?:the )?(.+?)\.?$/i);
    // "Must have Starship Ryo-Ohki": o perk de outra pessoa do séquito
    if (esp && porTitulo.has(chave(esp[1]))) p.requerNaBuild = [porTitulo.get(chave(esp[1])).titulo];
    p.waifu = [...new Set(waifu)];
    p.requer = [...requer].map((r) => (porTitulo.get(chave(r)) || { titulo: r }).titulo);
    if (!p.requer.length) delete p.requer;
  }
  return perks;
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
    const ehFonte = /^Source\s*:/i.test(l);
    if (!/^(Waifus?|Waifu\(s\)|Husbando)\s*:/i.test(l) && !ehFonte) continue;
    // o título é a linha não vazia anterior que não é rótulo
    let j = i - 1;
    while (j > inicio && (!linhas[j] || ROTULO.test(linhas[j]))) j--;
    const titulo = linhas[j].replace(/^[*●•]\s*/, '');
    // "Source: Nasuverse" + "Requires: Gran Cavallo/Leonardo da Vinci (Rider)": o perk é de quem está no Requires
    const w = ehFonte ? { waifuTexto: '', waifu: [], obra: limpar(l.replace(/^[^:]*:\s*/, '')), requer: [] } : lerWaifu(l.replace(/^[^:]*:\s*/, ''), secao);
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
        else if (ehFonte && /^requires?$/i.test(rot.trim())) { p.waifuTexto = valor; p.waifu = valor.split('/').map((x) => x.trim()).filter(Boolean); }
        else if (/^(special|requires?|required perks?)$/i.test(rot.trim())) p.especial = p.especial ? p.especial + ' ' + valor : valor;
      }
      usados.add(k);
    }
    if (!p.custoTexto) avisos.push(`Sem linha Cost: ${titulo}`);
    if (!p.waifu.length) avisos.push(`Sem pessoa: ${titulo}`);
    if (!p.requer.length) delete p.requer;
    if (!p.especial) delete p.especial;
    perks.push(p);
  }
  for (let i = inicio; i < fim; i++) if (/^Cost\s*:/i.test(linhas[i]) && !usados.has(i)) avisos.push(`Linha Cost sem perk: ${linhas[i]} (antes: ${linhas.slice(Math.max(inicio, i - 6), i).filter(Boolean).map((l) => l.slice(0, 60)).join(' / ')})`);
  if (process.env.WP_DIAGNOSTICO) {
    const rotulos = {};
    for (let i = inicio; i < fim; i++) { const m = linhas[i].match(/^([A-Za-z()' ]{2,24}):/); if (m) rotulos[m[1]] = (rotulos[m[1]] || 0) + 1; }
    avisos.push('Rótulos: ' + JSON.stringify(rotulos));
    avisos.push('Linhas curtas sem rótulo seguidas de linha com rótulo e sem Waifu: ' + linhas.slice(inicio, fim).filter((l, k, a) => l && l.length < 50 && !ROTULO.test(l) && a[k + 1] && /^[A-Za-z ]{2,20}:/.test(a[k + 1]) && !/^(Waifus?|Waifu\(s\)|Husbando|Cost)\s*:/i.test(a[k + 1])).map((l, k) => l).join(' / '));
  }
  return { perks: ligarPerks(perks), avisos };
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
