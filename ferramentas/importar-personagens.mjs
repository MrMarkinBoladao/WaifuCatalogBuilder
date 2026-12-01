// Gera dados/banco/personagens.json a partir do banco de personagens do Waifu Catalog Interactive, como o
// WaifuCatalogBuildFix (do mesmo autor) já mantém em dados/interactive-dados.js.
// Uso: node ferramentas/importar-personagens.mjs [<arquivo interactive-dados.js ou URL>]
// Sem argumento, baixa o arquivo do repositório do BuildFix no GitHub. Se nada mudou, não grava.
// Os tiers são os do Interactive: o Builder os mostra como sugestão, e a pessoa pode mudar o tier da companion.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SAIDA = join(raiz, 'dados', 'banco', 'personagens.json');
export const FONTE_PADRAO = 'https://raw.githubusercontent.com/MrMarkinBoladao/WaifuCatalogBuildFix/main/dados/interactive-dados.js';

// Tags do Interactive que o Builder usa. As de Defense apontam para a Defense do Main Sourcebook com o mesmo traço
// (o Interactive separa Wild e Environmental, e Polymorph e Wyldscape; o Sourcebook junta cada par numa Defense só).
export const TAG_DEFENSE = {
  st: 'defenses/body-defense', hr: 'defenses/environmental-defense', hz: 'defenses/environmental-defense',
  mt: 'defenses/creature-defense', cl: 'defenses/stress-defense', ml: 'defenses/addiction-defense',
  ps: 'defenses/mind-defense', bj: 'defenses/possession-defense', dr: 'defenses/drain-defense',
  id: 'defenses/fatality-defense', pl: 'defenses/polymorph-defense', ur: 'defenses/polymorph-defense',
  cr: 'defenses/corruption-defense', sc: 'defenses/information-defense', di: 'defenses/trace-defense',
  fm: 'defenses/destiny-defense', tm: 'defenses/paradox-defense',
};
export const TAG_ARQUETIPO = { dg: 'Dragon' };
const TIER_DO_INTERACTIVE = { 11: 'X', 12: 'Y', 13: 'Z' };

// Lê o texto do interactive-dados.js (window.WC_DADOS = {...}) como JSON, sem rodar o arquivo.
export function lerDadosDoInteractive(js) {
  const m = /window\.WC_DADOS\s*=\s*/.exec(js);
  if (!m) throw new Error('O arquivo não tem window.WC_DADOS.');
  const d = JSON.parse(js.slice(m.index + m[0].length).trim().replace(/;\s*$/, ''));
  if (!d || !Array.isArray(d.personagens) || !Array.isArray(d.mundos)) throw new Error('O arquivo não tem window.WC_DADOS com personagens e mundos.');
  return d;
}

// Formato compacto: obras numa lista, e cada personagem como [nome, índice da obra, variante, tier, tags].
// Só ficam as tags que o Builder usa; tier 11 a 13 do Interactive vira X, Y e Z.
export function converter(d) {
  const usadas = new Set([...Object.keys(TAG_DEFENSE), ...Object.keys(TAG_ARQUETIPO)]);
  const obras = [];
  const indice = new Map();
  const personagens = [];
  for (const p of d.personagens) {
    const [nome, iMundo, sub, tierBruto, tagsBrutas] = p;
    if (!nome) continue;
    const obra = d.mundos[iMundo] || '';
    if (!indice.has(obra)) { indice.set(obra, obras.length); obras.push(obra); }
    const tier = TIER_DO_INTERACTIVE[tierBruto] || (Number.isInteger(tierBruto) && tierBruto >= 1 && tierBruto <= 10 ? tierBruto : null);
    if (tier == null) continue;
    const tags = String(tagsBrutas || '').split(/\s+/).filter((t) => usadas.has(t)).join(' ');
    personagens.push([nome, indice.get(obra), sub || '', tier, tags]);
  }
  return { fonte: 'Waifu Catalog Interactive (via WaifuCatalogBuildFix)', geradoEm: d.geradoEm || '', obras, personagens };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const origem = process.argv[2] || FONTE_PADRAO;
  let js;
  if (/^https?:/.test(origem)) {
    const resp = await fetch(origem);
    if (!resp.ok) throw new Error('Não consegui baixar ' + origem + ': HTTP ' + resp.status);
    js = await resp.text();
  } else js = readFileSync(origem, 'utf8');
  const novo = JSON.stringify(converter(lerDadosDoInteractive(js))) + '\n';
  if (existsSync(SAIDA) && readFileSync(SAIDA, 'utf8') === novo) {
    console.log('Banco de personagens sem mudança.');
  } else {
    mkdirSync(dirname(SAIDA), { recursive: true });
    writeFileSync(SAIDA, novo);
    const n = JSON.parse(novo).personagens.length;
    console.log('Banco de personagens: ' + n + ' personagens -> ' + SAIDA + ' (' + Math.round(novo.length / 1024) + ' KB)');
  }
}
