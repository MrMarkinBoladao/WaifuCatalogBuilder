// Tira da referência em português (a pasta waifu-catalog-oficial/referencia/ do repositório do autor) a entrada de cada opção
// de dados/ e a abertura de cada grupo, e grava em dados/documento/textos-pt.json. É o texto completo que a interface mostra
// em cada cartão. A referência é um resumo próprio, em português, que não perde número, custo, requisito nem limite.
//
// A referência é um menu: cada seção tem um arquivo com o nome dela (lures-e-outros-controles.md), com o que vale para a seção
// inteira, o texto de cada grupo e um link por opção, e cada opção mora num arquivo próprio, na pasta de mesmo nome
// (lures-e-outros-controles/sticky-fingers.md). Em Negotiations o arquivo é a categoria (negociacoes-intensity/team-play.md),
// com uma seção por opção. O campo "referencia" de cada opção aponta para o menu da seção dela, e o script segue o link.
// A referência antiga, com todas as opções dentro do arquivo da seção, também é lida.
//
// O que não for achado na referência fica com o texto que o arquivo de saída já tem: o script nunca apaga o texto de um cartão.
// Só sai o texto de opção que não existe mais nos dados, ou de grupo que não tem mais título em grupos.json.
// Se faltar a entrada de mais de 10% das opções, o script para sem gravar nada e explica: o formato da referência deve ter mudado.
//
// Uso: node ferramentas/extrair-referencia.mjs "<pasta referencia>" [--saida dados/documento/textos-pt.json] [--dados dados] [--sem-gravar]
//   --sem-gravar: só diz o que mudaria, sem gravar nada.
//   --dados: outra pasta de dados (a de teste); a saída padrão passa a ser o documento/textos-pt.json dela.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, posix } from 'node:path';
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

// Linhas de navegação do topo de um arquivo da referência ("Menu: …", "Expansões: …", "Expansão de …").
// Na página elas não levam a lugar nenhum.
export const LINHA_DE_NAVEGACAO = /^(?:Menu:|Expansões:|Expansão de\b)/;
export const semNavegacao = (texto) => texto.split('\n').filter((l) => !LINHA_DE_NAVEGACAO.test(l)).join('\n');

// Caminho de um link, a partir do arquivo onde ele está, e se ele leva para dentro da pasta de mesmo nome do arquivo
// (lures-e-outros-controles.md -> lures-e-outros-controles/…): é onde moram as opções da seção.
const caminhoDoLink = (arquivo, href) => posix.normalize(posix.join(posix.dirname(arquivo), href));
const naPastaDoMenu = (arquivo, caminho) => caminho.startsWith(arquivo.replace(/\.md$/, '') + '/');

// Links de um menu para os arquivos das opções (e, em Negotiations, das categorias).
// Os outros links do menu (regras básicas, outras seções) não são opções desta seção.
export function linksDoMenu(linhas, arquivo) {
  const links = [];
  for (const l of linhas) {
    for (const m of l.matchAll(/\[([^\]]+)\]\(([^)\s#]+\.md)(?:#[^)\s]*)?\)/g)) {
      const caminho = caminhoDoLink(arquivo, m[2]);
      if (naPastaDoMenu(arquivo, caminho)) links.push({ texto: m[1], arquivo: caminho });
    }
  }
  return links;
}

// Texto de um arquivo que é a própria opção: o título "# Nome" é o dela, e o texto é o arquivo inteiro, sem a navegação.
// Os subtítulos descem um nível ("## Ressonância" vira "### Ressonância"), como eram quando a opção era um "##" dentro do arquivo
// da seção. Na página todo subtítulo aparece igual; assim o texto não muda só por causa da divisão em arquivos.
export function textoDoArquivoDaOpcao(linhas, nome) {
  const k = linhas.findIndex((l) => titulo(l));
  const m = k >= 0 && titulo(linhas[k]);
  if (!m || m[1].length !== 1 || normalizarTitulo(m[2]) !== normalizarTitulo(nome)) return null;
  const corpo = linhas.slice(k + 1).map((l) => (/^#{1,5}\s/.test(l) ? '#' + l : l));
  return semNavegacao(corpo.join('\n')).trim() || null;
}

// A lista de opções de um grupo, no menu, não é texto do grupo: são só os links para os arquivos das opções.
const linhaDeLinkDoMenu = (l, arquivo) => {
  const m = /^\s*[-*]\s+\[[^\]]+\]\(([^)\s#]+\.md)(?:#[^)\s]*)?\)\s*$/.exec(l);
  return !!m && naPastaDoMenu(arquivo, caminhoDoLink(arquivo, m[1]));
};
const soLinksDoMenu = (texto, arquivo) => texto.split('\n').every((l) => !l.trim() || titulo(l) || linhaDeLinkDoMenu(l, arquivo));

// Acha a entrada de uma opção a partir do menu da seção dela. Devolve o texto e o arquivo onde ele estava.
export function acharOpcao(ler, arquivo, nome) {
  const linhas = ler(arquivo);
  if (!linhas) return null;
  const n = normalizarTitulo(nome);
  const links = linksDoMenu(linhas, arquivo);
  // 1. O menu tem um link com o nome da opção: o arquivo dela, ou o da categoria onde ela é uma seção.
  for (const l of links) {
    if (normalizarTitulo(l.texto) !== n) continue;
    const alvo = ler(l.arquivo);
    const s = alvo && (textoDoArquivoDaOpcao(alvo, nome) || secao(alvo, nome));
    if (s) return { texto: s, arquivo: l.arquivo };
  }
  // 2. A opção é uma seção do próprio arquivo (a referência antiga, com todas as opções dentro do arquivo da seção).
  // Um "## Grupo" do menu com o mesmo nome da opção só tem a lista de links: não é a entrada dela.
  const s = secao(linhas, nome);
  if (s && !soLinksDoMenu(s, arquivo)) return { texto: s, arquivo };
  // 3. A opção é uma seção de um arquivo que o menu lista com outro nome (Negotiations: o menu só lista as categorias).
  for (const l of links) {
    const alvo = ler(l.arquivo);
    const s2 = alvo && secao(alvo, nome);
    if (s2) return { texto: s2, arquivo: l.arquivo };
  }
  return null;
}

// Abertura de um grupo: no menu, o texto do "## Grupo" sem a lista de opções; em Negotiations, o topo do arquivo da categoria;
// num grupo que é uma mecânica com arquivo próprio (Mechanic: Laws), o topo desse arquivo, que o menu lista com o nome do grupo.
export function acharAbertura(ler, arquivos, tituloDoGrupo) {
  const n = normalizarTitulo(tituloDoGrupo);
  const doMenu = arquivos.flatMap((a) => (ler(a) ? linksDoMenu(ler(a), a) : []).filter((l) => normalizarTitulo(l.texto) === n).map((l) => l.arquivo));
  for (const arquivo of [...new Set([...arquivos, ...doMenu])]) {
    const linhas = ler(arquivo);
    const s = linhas && secao(linhas, tituloDoGrupo, { soAteSubtitulo: true });
    if (!s) continue;
    const texto = semNavegacao(s.split('\n').filter((l) => !linhaDeLinkDoMenu(l, arquivo)).join('\n')).trim();
    if (!texto) continue;
    // Grupo com o mesmo nome de uma opção (Mystic Tattoo, Shroud of Power, Sanctuary…): a seção achada é a da opção,
    // com custo, e não uma abertura do grupo; ela repetiria o texto do cartão.
    if (/^\s*-?\s*\*\*Custo/.test(limparMarkdown(texto))) continue;
    return texto;
  }
  return null;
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
  const arquivosDoGrupo = new Map();
  for (const info of Object.values(categorias)) {
    for (const op of info.opcoes) {
      const arq = String(op.referencia || '').split('#')[0];
      const achado = arq && acharOpcao(ler, arq, op.nome);
      if (!achado) { faltando.push(op.id); continue; }
      opcoes[op.id] = limparMarkdown(achado.texto);
      // A abertura do grupo fica no arquivo onde a opção estava (o topo da categoria, em Negotiations) ou no menu.
      if (op.grupo && !arquivosDoGrupo.has(op.grupo)) arquivosDoGrupo.set(op.grupo, [...new Set([achado.arquivo, arq])]);
    }
  }
  for (const [grupo, arquivos] of arquivosDoGrupo) {
    const t = titulosDosGrupos[grupo];
    if (!t) continue;
    const s = acharAbertura(ler, arquivos, t);
    if (s) grupos[grupo] = limparMarkdown(s);
  }
  return { opcoes, grupos, faltando };
}

// Proteção contra uma mudança no formato da referência. Quando o script não sabe mais ler a pasta, ele deixa de achar quase
// todas as opções de uma vez (foi o que aconteceu quando a referência virou um menu: 3 de 330). Uma opção nova ou renomeada
// sem entrada é normal; mais de 10% das opções sem entrada não é. Devolve a explicação, ou null quando está tudo bem.
export const LIMITE_SEM_ENTRADA = 0.1;
export function conferirFormatoDaReferencia(semEntrada, total) {
  if (!total || semEntrada / total <= LIMITE_SEM_ENTRADA) return null;
  return 'só ' + (total - semEntrada) + ' de ' + total + ' opções foram achadas. Quando faltam mais de ' + Math.round(LIMITE_SEM_ENTRADA * 100) +
    '%, o mais provável é que o formato da pasta da referência tenha mudado e as ferramentas não saibam mais lê-la. Confira como a referência guarda as opções agora e ajuste ferramentas/extrair-referencia.mjs e ferramentas/validar-dados.mjs; se forem opções novas ou renomeadas, confira o "nome" e a "referencia" delas em dados/.';
}

// Junta o que a referência deu com o que o arquivo de saída já tem. Texto que a referência não deu fica como está.
// Só sai o texto de opção que não existe mais nos dados, ou de grupo que não tem mais título em grupos.json.
export function juntarComOAtual(novo, atual, idsDasOpcoes, gruposComTitulo) {
  const resumo = { mudaram: [], iguais: [], novos: [], mantidos: [], semTexto: [], removidos: [] };
  const juntar = (tipo, novos, antigos, validos) => {
    const out = {};
    for (const id of validos) {
      const antes = antigos[id];
      if (novos[id] !== undefined) {
        out[id] = novos[id];
        if (antes === undefined) resumo.novos.push(tipo + ' ' + id);
        else (antes === novos[id] ? resumo.iguais : resumo.mudaram).push(tipo + ' ' + id);
      } else if (antes !== undefined) {
        out[id] = antes;
        resumo.mantidos.push(tipo + ' ' + id);
      } else if (tipo === 'opção') resumo.semTexto.push(tipo + ' ' + id);
    }
    for (const id of Object.keys(antigos)) if (!validos.has(id)) resumo.removidos.push(tipo + ' ' + id);
    return out;
  };
  const opcoes = juntar('opção', novo.opcoes, (atual && atual.opcoes) || {}, idsDasOpcoes);
  const grupos = juntar('grupo', novo.grupos, (atual && atual.grupos) || {}, gruposComTitulo);
  return { opcoes, grupos, resumo };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const valor = (nome) => (args.indexOf(nome) >= 0 ? args[args.indexOf(nome) + 1] : null);
  const pastaDados = resolve(valor('--dados') || join(raiz, 'dados'));
  const saida = resolve(valor('--saida') || join(pastaDados, 'documento', 'textos-pt.json'));
  const semGravar = args.includes('--sem-gravar');
  const pasta = args.find((a, k) => !a.startsWith('--') && !['--saida', '--dados'].includes(args[k - 1]));
  if (!pasta) {
    console.error('Uso: node ferramentas/extrair-referencia.mjs "<pasta referencia>" [--saida arquivo.json] [--dados pasta] [--sem-gravar]');
    process.exit(2);
  }
  if (!existsSync(resolve(pasta))) {
    console.error('A pasta da referência não existe: ' + resolve(pasta));
    process.exit(2);
  }
  // A página não leva o campo "referencia"; aqui ele é preciso, então os dados são lidos crus.
  const dados = carregarDados(pastaDados, { manterReferencia: true });
  const titulos = JSON.parse(readFileSync(join(pastaDados, 'documento', 'grupos.json'), 'utf8')).grupos;
  const r = extrairReferencia(resolve(pasta), dados.categorias, titulos);
  const ids = new Set(Object.values(dados.categorias).flatMap((c) => c.opcoes.map((o) => o.id)));
  const formato = conferirFormatoDaReferencia(r.faltando.length, ids.size);
  if (formato) {
    console.error('Nada foi gravado: ' + formato);
    process.exit(1);
  }
  const atual = existsSync(saida) ? JSON.parse(readFileSync(saida, 'utf8')) : null;
  const { opcoes, grupos, resumo } = juntarComOAtual(r, atual, ids, new Set(Object.keys(titulos)));
  const lista = (xs) => xs.join(', ');
  console.log('Achados na referência: ' + Object.keys(r.opcoes).length + ' opções e ' + Object.keys(r.grupos).length + ' aberturas de grupo.');
  console.log('Mudam: ' + resumo.mudaram.length + '. Iguais: ' + resumo.iguais.length + '. Novos: ' + resumo.novos.length + '.');
  if (resumo.mudaram.length) console.log('  Mudam: ' + lista(resumo.mudaram));
  if (resumo.novos.length) console.log('  Novos: ' + lista(resumo.novos));
  if (resumo.mantidos.length) console.log('Sem entrada na referência, ficam com o texto que já tinham: ' + lista(resumo.mantidos));
  if (resumo.removidos.length) console.log('Saem, porque não existem mais nos dados: ' + lista(resumo.removidos));
  if (resumo.semTexto.length) console.error('Sem entrada na referência e sem texto: ' + lista(resumo.semTexto));
  if (r.faltando.length) process.exitCode = 1;
  if (semGravar) {
    console.log('Nada foi gravado (--sem-gravar).');
  } else {
    mkdirSync(dirname(saida), { recursive: true });
    const ordenar = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
    writeFileSync(saida, JSON.stringify({ versaoDocumento: dados.versaoDocumento, fonte: 'referência em português do autor (waifu-catalog-oficial/referencia/)', grupos: ordenar(grupos), opcoes: ordenar(opcoes) }, null, 1) + '\n');
    console.log('Textos em português: ' + Object.keys(opcoes).length + ' opções, ' + Object.keys(grupos).length + ' aberturas de grupo -> ' + saida);
  }
}
