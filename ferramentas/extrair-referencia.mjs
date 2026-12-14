// Tira da referência em português (a pasta waifu-catalog-oficial/referencia/ do repositório do autor) a entrada de cada opção
// de dados/ e a abertura de cada grupo, e grava em dados/documento/textos-pt.json. É o texto completo que a interface mostra
// em cada cartão. A referência é um resumo próprio, em português, que não perde número, custo, requisito nem limite.
// Uso: node ferramentas/extrair-referencia.mjs "<pasta referencia>" [--saida dados/documento/textos-pt.json]
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { carregarDados } from './montar.mjs';
import { normalizarLinha } from './extrair-textos.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const titulo = (l) => /^(#{1,6})\s+(.*?)\s*$/.exec(l);
const normalizarTitulo = (s) => normalizarLinha(s.replace(/`/g, ''));

// Seção de um arquivo markdown: as linhas depois do título até o próximo título do mesmo nível ou acima, ou um "---".
export function secao(linhas, nome, { soAteSubtitulo = false } = {}) {
  const n = normalizarTitulo(nome);
  // Se o nome aparece em mais de um título (grupo e opção com o mesmo nome), vale o mais fundo; com soAteSubtitulo, o mais alto.
  let i = -1;
  linhas.forEach((l, k) => {
    const m = titulo(l);
    if (!m || normalizarTitulo(m[2]) !== n) return;
    if (i < 0) { i = k; return; }
    const atual = titulo(linhas[i])[1].length;
    if (soAteSubtitulo ? m[1].length < atual : m[1].length > atual) i = k;
  });
  if (i < 0) return null;
  const nivel = titulo(linhas[i])[1].length;
  let k = i + 1;
  while (k < linhas.length) {
    const m = titulo(linhas[k]);
    if (m && (m[1].length <= nivel || soAteSubtitulo)) break;
    if (/^---\s*$/.test(linhas[k])) break;
    k++;
  }
  return linhas.slice(i + 1, k).join('\n').trim();
}

// Nome da seção do documento para cada arquivo da referência citado no texto ("ver shipwright.md").
// Na página o nome do arquivo não diz nada; o nome da seção, sim.
export const SECAO_DO_ARQUIVO = {
  'regras-basicas': 'regras básicas',
  'regras-adicionais': 'regras adicionais',
  'negociacoes-intensity': 'Intensity',
  'origens': 'Origin',
  'heritages/regras-gerais': 'regras gerais de Heritages',
  'bindings/regras-gerais': 'regras gerais de Bindings',
  'bindings/harmonic-union': 'Harmonic Union',
  'lures-e-outros-controles': 'Lures e Other Controls',
  'talents': 'Talents',
  'defenses': 'Defenses',
  'outros-perks': 'Other Perks',
  'demiplane': 'Demiplane',
  'sanctuary': 'Sanctuary',
  'stronghold': 'Stronghold',
  'shipwright': 'Personal Shipwright',
};

export function trocarArquivosPorSecoes(texto) {
  // As seções trocadas ficam marcadas (\u0001…\u0002) só enquanto se tiram as repetições abaixo.
  return texto
    .replace(/(?:\.\.\/)*((?:[a-z0-9-]+\/)*[a-z0-9-]+)\.md\b/g, (m, caminho) => {
      const sem = caminho.replace(/^sanctuaries-e-strongholds\//, '');
      const secao = SECAO_DO_ARQUIVO[sem] || SECAO_DO_ARQUIVO[sem.split('/').pop()];
      return secao ? '\u0001' + secao + '\u0002' : m;
    })
    // "(perk de Other Perks, em Other Perks)" e "simbiontes de Harmonic Union (ver Harmonic Union)": a seção já foi dita.
    .replace(/\b([A-Z][\w]*(?: [A-Z][\w]*)*)\)?, em \u0001\1\u0002\)/g, (m, nome) => nome + ')')
    .replace(/\b([A-Z][\w]*(?: [A-Z][\w]*)*) \(ver \u0001\1\u0002\)/g, '$1')
    .replace(/[\u0001\u0002]/g, '');
}

// Links internos da referência viram só o texto: na página eles não levam a lugar nenhum.
// Nomes de arquivo da referência citados no texto viram o nome da seção.
export function limparMarkdown(md) {
  return trocarArquivosPorSecoes(
    md
      .replace(/\[([^\]]+)\]\((?:[^)(]|\([^)]*\))*\)/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  );
}

export function extrairReferencia(pasta, categorias, titulosDosGrupos) {
  const cache = new Map();
  const ler = (arq) => {
    if (!cache.has(arq)) cache.set(arq, existsSync(join(pasta, arq)) ? readFileSync(join(pasta, arq), 'utf8').replace(/\r/g, '').split('\n') : null);
    return cache.get(arq);
  };
  const opcoes = {};
  const grupos = {};
  const faltando = [];
  const arquivoDoGrupo = new Map();
  for (const info of Object.values(categorias)) {
    for (const op of info.opcoes) {
      const arq = String(op.referencia || '').split('#')[0];
      const linhas = arq && ler(arq);
      const s = linhas && secao(linhas, op.nome);
      if (!s) { faltando.push(op.id); continue; }
      opcoes[op.id] = limparMarkdown(s);
      if (op.grupo && !arquivoDoGrupo.has(op.grupo)) arquivoDoGrupo.set(op.grupo, arq);
    }
  }
  for (const [grupo, arq] of arquivoDoGrupo) {
    const t = titulosDosGrupos[grupo];
    if (!t) continue;
    const s = secao(ler(arq), t, { soAteSubtitulo: true });
    // Grupo com o mesmo nome de uma opção (Mystic Tattoo, Shroud of Power, Sanctuary…): a seção achada é a da opção,
    // com custo, e não uma abertura do grupo; ela repetiria o texto do cartão.
    if (s && !/^\s*-?\s*\*\*Custo/.test(limparMarkdown(s))) grupos[grupo] = limparMarkdown(s);
  }
  return { opcoes, grupos, faltando };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const iSaida = args.indexOf('--saida');
  const saida = iSaida >= 0 ? resolve(args[iSaida + 1]) : join(raiz, 'dados', 'documento', 'textos-pt.json');
  const pasta = args.find((a, k) => !a.startsWith('--') && (iSaida < 0 || k !== iSaida + 1));
  if (!pasta) {
    console.error('Uso: node ferramentas/extrair-referencia.mjs "<pasta referencia>" [--saida arquivo.json]');
    process.exit(2);
  }
  // A página não leva o campo "referencia"; aqui ele é preciso, então os dados são lidos crus.
  const dados = carregarDados(join(raiz, 'dados'), { manterReferencia: true });
  const titulos = JSON.parse(readFileSync(join(raiz, 'dados', 'documento', 'grupos.json'), 'utf8')).grupos;
  const r = extrairReferencia(resolve(pasta), dados.categorias, titulos);
  if (r.faltando.length) {
    console.error('Opções sem entrada na referência: ' + r.faltando.join(', '));
    process.exitCode = 1;
  }
  mkdirSync(dirname(saida), { recursive: true });
  const ordenar = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
  writeFileSync(saida, JSON.stringify({ versaoDocumento: dados.versaoDocumento, fonte: 'referência em português do autor (waifu-catalog-oficial/referencia/)', grupos: ordenar(r.grupos), opcoes: ordenar(r.opcoes) }, null, 1) + '\n');
  console.log('Textos em português: ' + Object.keys(r.opcoes).length + ' opções, ' + Object.keys(r.grupos).length + ' aberturas de grupo -> ' + saida);
}
