// Extrai do export em texto do Main Sourcebook o texto de cada opção de dados/ e a introdução de cada grupo.
// Uso: node ferramentas/extrair-textos.mjs "<caminho do .txt do Sourcebook>" [--saida dados/documento/textos.json]
// O .txt não fica neste repositório: ele vem do export do documento (Arquivo > Baixar > Texto simples).
// Os títulos dos grupos ficam em dados/documento/grupos.json; esta ferramenta usa os mesmos títulos para achar onde cada grupo começa.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { carregarDados } from './montar.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const normalizarLinha = (s) =>
  s
    .replace(/^﻿/, '')
    .replace(/\s*\(_+[^)]*\)\s*$/, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

// Recebe o texto do Sourcebook, as categorias (como em carregarDados) e os títulos de grupo.
// Devolve { opcoes: { id: texto }, grupos: { grupo: intro }, faltando: [nomes] }.
export function extrairTextos(textoDoDocumento, categorias, titulosDosGrupos) {
  const L = textoDoDocumento.replace(/\r/g, '').split('\n');
  const NL = L.map(normalizarLinha);

  // Sumário: as primeiras linhas trazem "Título<tab ou espaços>página". Cada título é um fim de seção.
  let fimDoSumario = 0;
  const sumario = new Set();
  for (let k = 0; k < Math.min(L.length, 200); k++) {
    const m = /^(.+?)(?:\s{2,}|\t)\d+\s*$/.exec(L[k]);
    if (m) { sumario.add(normalizarLinha(m[1])); fimDoSumario = k; }
  }

  // Início de cada opção, na ordem do arquivo de dados.
  const inicios = [];
  const faltando = [];
  for (const info of Object.values(categorias)) {
    let anterior = fimDoSumario;
    for (const op of info.opcoes) {
      const n = normalizarLinha(op.nome);
      let i = NL.findIndex((l, k) => k > anterior && l === n);
      if (i < 0) i = NL.findIndex((l, k) => k > fimDoSumario && l === n);
      if (i < 0) { faltando.push(op.id); continue; }
      inicios.push({ op, i });
      anterior = i;
    }
  }

  // Início de cada grupo: a linha com o título do grupo, até 200 linhas antes da primeira opção dele.
  const cabecalhos = new Map(); // linha -> grupo
  const primeiraDoGrupo = new Map();
  for (const { op, i } of inicios) {
    if (op.grupo && (!primeiraDoGrupo.has(op.grupo) || primeiraDoGrupo.get(op.grupo) > i)) primeiraDoGrupo.set(op.grupo, i);
  }
  for (const [grupo, i] of primeiraDoGrupo) {
    const titulo = titulosDosGrupos[grupo];
    if (!titulo) continue;
    const n = normalizarLinha(titulo);
    for (let k = i; k >= Math.max(fimDoSumario + 1, i - 200); k--) {
      if (NL[k] === n) { cabecalhos.set(k, grupo); break; }
    }
  }

  const paradas = new Set([...inicios.map((x) => x.i), ...cabecalhos.keys()]);
  for (let k = fimDoSumario + 1; k < L.length; k++) if (sumario.has(NL[k])) paradas.add(k);
  const ordenadas = [...paradas].sort((a, b) => a - b);
  const ate = (i) => ordenadas.find((s) => s > i) ?? L.length;
  const limpar = (linhas) => {
    const t = linhas.map((l) => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return t;
  };

  const opcoes = {};
  for (const { op, i } of inicios) opcoes[op.id] = limpar(L.slice(i + 1, ate(i)));
  const grupos = {};
  for (const [k, grupo] of cabecalhos) {
    if (primeiraDoGrupo.get(grupo) === k) continue; // o título é a própria opção raiz
    const intro = limpar(L.slice(k + 1, ate(k)));
    if (intro) grupos[grupo] = intro;
  }
  return { opcoes, grupos, faltando };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const iSaida = args.indexOf('--saida');
  const saida = iSaida >= 0 ? resolve(args[iSaida + 1]) : join(raiz, 'dados', 'documento', 'textos.json');
  const origem = args.find((a, k) => !a.startsWith('--') && (iSaida < 0 || k !== iSaida + 1));
  if (!origem) {
    console.error('Uso: node ferramentas/extrair-textos.mjs "<Sourcebook .txt>" [--saida arquivo.json]');
    process.exit(2);
  }
  const dados = carregarDados();
  const titulos = JSON.parse(readFileSync(join(raiz, 'dados', 'documento', 'grupos.json'), 'utf8')).grupos;
  const r = extrairTextos(readFileSync(origem, 'utf8'), dados.categorias, titulos);
  if (r.faltando.length) {
    console.error('Opções sem texto no documento: ' + r.faltando.join(', '));
    process.exitCode = 1;
  }
  mkdirSync(dirname(saida), { recursive: true });
  const ordenar = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  writeFileSync(saida, JSON.stringify({ versaoDocumento: dados.versaoDocumento, grupos: ordenar(r.grupos), opcoes: ordenar(r.opcoes) }, null, 1) + '\n');
  console.log('Textos: ' + Object.keys(r.opcoes).length + ' opções, ' + Object.keys(r.grupos).length + ' introduções de grupo -> ' + saida);
}
