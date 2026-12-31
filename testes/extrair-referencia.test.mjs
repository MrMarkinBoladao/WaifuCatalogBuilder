// Testes do extrair-referencia.mjs com uma referência inventada (nenhum trecho da referência real), no formato de menu:
// um arquivo por seção com a lista de opções e um arquivo por opção, como a pasta waifu-catalog-oficial/referencia/ do autor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extrairReferencia, juntarComOAtual, textoDoArquivoDaOpcao, linksDoMenu, conferirFormatoDaReferencia } from '../ferramentas/extrair-referencia.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const script = join(raiz, 'ferramentas', 'extrair-referencia.mjs');

const ARQUIVOS = {
  'lures.md': [
    '# Lures — teste',
    '',
    'Resumo inventado. As regras de captura estão em [`regras.md`](regras/captura.md).',
    '',
    '**Como usar:** cada opção tem arquivo próprio.',
    '',
    '---',
    '',
    '## Sensory Lures',
    '',
    '- Abertura inventada do grupo.',
    '',
    '- [Dedo Leve](lures/dedo-leve.md)',
    '',
    '## Space Truckin’',
    '',
    '- Abertura do grupo Space.',
    '',
    '- [Space Truckin’](lures/space-truckin.md)',
    '- [Space Truckin’: Mais Longe](lures/space-truckin-mais-longe.md)',
  ],
  'lures/dedo-leve.md': [
    '# Dedo Leve',
    '',
    'Menu: [Lures — teste](../lures.md) › [Sensory Lures](../lures.md#sensory-lures). O que vale para todas as opções daqui está no menu.',
    'Expansões: [Dedo Leve: Mais](dedo-leve-mais.md).',
    '',
    '- **Custo:** 5.',
    '- Faz uma coisa inventada; ver [Captura](../regras/captura.md).',
    '',
    '## Detalhe',
    '',
    '- Um item do detalhe.',
  ],
  'lures/space-truckin.md': ['# Space Truckin’', '', 'Menu: [Lures — teste](../lures.md).', '', '- **Custo:** 100.', '- Um caminhão inventado.'],
  'lures/space-truckin-mais-longe.md': ['# Space Truckin’: Mais Longe', '', 'Expansão de [Space Truckin’](space-truckin.md).', '', '- **Custo:** 10.'],
  'negociacoes.md': ['# Negociações — teste', '', '## Opções', '', '- [Team Play](negociacoes/team-play.md)'],
  'negociacoes/team-play.md': [
    '# Team Play',
    '',
    'Menu: [Negociações — teste](../negociacoes.md). O que vale para todas as opções daqui está no menu.',
    '',
    '- As duas se excluem.',
    '',
    '## Sozinho',
    '',
    '- **Intensity:** +0.',
    '- Joga sem parceiro.',
    '',
    '## Em Dupla (Cooperative)',
    '',
    '- **Intensity:** -1.',
  ],
  'santuario.md': ['# Santuário — teste', '', '## Opções', '', '- [Mechanic: Laws](santuario/mechanic-laws.md)', '- [Lei Inventada](santuario/lei-inventada.md)'],
  'santuario/mechanic-laws.md': ['# Mechanic: Laws', '', 'Menu: [Santuário — teste](../santuario.md).', '', '- Laws proíbem coisas.', '', '## Consequences', '', '- Um detalhe.'],
  'santuario/lei-inventada.md': ['# Lei Inventada', '', 'Menu: [Santuário — teste](../santuario.md).', '', '- **Custo:** 20.'],
  // A referência antiga: todas as opções dentro do arquivo da seção.
  'antigo.md': ['# Antigo — teste', '', '## Velha', '', '- **Custo:** 1.', '- Texto velho.', '', '## Outra', '', '- **Custo:** 2.'],
  // Mais dez opções simples, para os testes de ponta a ponta terem opções bastantes para a proteção dos 10%.
  'extras.md': ['# Extras — teste', '', '## Opções', '', ...Array.from({ length: 10 }, (_, k) => '- [Extra ' + (k + 1) + '](extras/extra-' + (k + 1) + '.md)')],
  ...Object.fromEntries(Array.from({ length: 10 }, (_, k) => ['extras/extra-' + (k + 1) + '.md', ['# Extra ' + (k + 1), '', 'Menu: [Extras — teste](../extras.md).', '', '- **Custo:** ' + (k + 1) + '.']])),
};

const OPCOES = [
  { id: 'lures/dedo-leve', nome: 'Dedo Leve', referencia: 'lures.md', grupo: 'lures-sensory' },
  { id: 'lures/space-truckin', nome: "Space Truckin'", referencia: 'lures.md', grupo: 'lures-space-truckin' },
  { id: 'lures/space-truckin-mais-longe', nome: 'Space Truckin’: Mais Longe', referencia: 'lures.md', grupo: 'lures-space-truckin' },
  { id: 'intensity/sozinho', nome: 'Sozinho', referencia: 'negociacoes.md', grupo: 'intensity-team-play' },
  { id: 'intensity/em-dupla', nome: 'Em Dupla (Cooperative)', referencia: 'negociacoes.md', grupo: 'intensity-team-play' },
  { id: 'santuario/lei-inventada', nome: 'Lei Inventada', referencia: 'santuario.md', grupo: 'laws' },
  { id: 'antigo/velha', nome: 'Velha', referencia: 'antigo.md#Velha' },
  { id: 'lures/sumiu', nome: 'Sumiu', referencia: 'lures.md', grupo: 'lures-sensory' },
  { id: 'lures/sem-arquivo', nome: 'Sem Arquivo', referencia: 'nao-existe.md' },
];
const TITULOS = { 'lures-sensory': 'Sensory Lures', 'lures-space-truckin': 'Space Truckin’', 'intensity-team-play': 'Team Play', 'laws': 'Mechanic: Laws' };

function referenciaTemp() {
  const pasta = mkdtempSync(join(tmpdir(), 'wcb-referencia-'));
  for (const [arq, linhas] of Object.entries(ARQUIVOS)) {
    mkdirSync(dirname(join(pasta, arq)), { recursive: true });
    writeFileSync(join(pasta, arq), linhas.join('\n') + '\n');
  }
  return pasta;
}

test('lê o menu novo: segue o link da opção, tira a navegação e os links, e os subtítulos descem um nível', () => {
  const pasta = referenciaTemp();
  try {
    const r = extrairReferencia(pasta, { teste: { opcoes: OPCOES } }, TITULOS);
    assert.equal(r.opcoes['lures/dedo-leve'], '- **Custo:** 5.\n- Faz uma coisa inventada; ver Captura.\n\n### Detalhe\n\n- Um item do detalhe.');
    assert.equal(r.opcoes['lures/space-truckin-mais-longe'], '- **Custo:** 10.');
    assert.equal(r.opcoes['santuario/lei-inventada'], '- **Custo:** 20.');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('grupo e opção com o mesmo nome: a opção vem do arquivo dela, e a abertura, do menu sem a lista de links', () => {
  const pasta = referenciaTemp();
  try {
    const r = extrairReferencia(pasta, { teste: { opcoes: OPCOES } }, TITULOS);
    assert.equal(r.opcoes['lures/space-truckin'], '- **Custo:** 100.\n- Um caminhão inventado.');
    assert.equal(r.grupos['lures-space-truckin'], '- Abertura do grupo Space.');
    assert.equal(r.grupos['lures-sensory'], '- Abertura inventada do grupo.');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('Negotiations: a opção é uma seção do arquivo da categoria, e a abertura do grupo é o topo dele', () => {
  const pasta = referenciaTemp();
  try {
    const r = extrairReferencia(pasta, { teste: { opcoes: OPCOES } }, TITULOS);
    assert.equal(r.opcoes['intensity/sozinho'], '- **Intensity:** +0.\n- Joga sem parceiro.');
    assert.equal(r.opcoes['intensity/em-dupla'], '- **Intensity:** -1.');
    assert.equal(r.grupos['intensity-team-play'], '- As duas se excluem.');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('grupo que é uma mecânica com arquivo próprio: a abertura é o topo do arquivo, até o primeiro subtítulo', () => {
  const pasta = referenciaTemp();
  try {
    const r = extrairReferencia(pasta, { teste: { opcoes: OPCOES } }, TITULOS);
    assert.equal(r.grupos.laws, '- Laws proíbem coisas.');
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('a referência antiga, com as opções dentro do arquivo da seção, continua sendo lida', () => {
  const pasta = referenciaTemp();
  try {
    const r = extrairReferencia(pasta, { teste: { opcoes: OPCOES } }, TITULOS);
    assert.equal(r.opcoes['antigo/velha'], '- **Custo:** 1.\n- Texto velho.');
    assert.deepEqual(r.faltando, ['lures/sumiu', 'lures/sem-arquivo']);
  } finally { rmSync(pasta, { recursive: true, force: true }); }
});

test('linksDoMenu só pega os links para dentro da pasta do menu', () => {
  const links = linksDoMenu(ARQUIVOS['lures.md'], 'lures.md');
  assert.deepEqual(links.map((l) => l.arquivo), ['lures/dedo-leve.md', 'lures/space-truckin.md', 'lures/space-truckin-mais-longe.md']);
  assert.deepEqual(linksDoMenu(['- [X](../outra/x.md)'], 'bindings/mystic-tattoo.md'), []);
  assert.deepEqual(linksDoMenu(['- [Seal](mystic-tattoo/seal.md)'], 'bindings/mystic-tattoo.md').map((l) => l.arquivo), ['bindings/mystic-tattoo/seal.md']);
});

test('textoDoArquivoDaOpcao só aceita o arquivo cujo título é o da opção', () => {
  assert.equal(textoDoArquivoDaOpcao(ARQUIVOS['lures/space-truckin.md'], 'Space Truckin’: Mais Longe'), null);
  assert.equal(textoDoArquivoDaOpcao(ARQUIVOS['negociacoes/team-play.md'], 'Sozinho'), null);
});

test('o que a referência não deu fica com o texto que o site já tem; só sai o que não existe mais nos dados', () => {
  const novo = { opcoes: { a: 'texto novo', b: 'igual' }, grupos: { g1: 'abertura nova' } };
  const atual = { opcoes: { a: 'texto velho', b: 'igual', c: 'texto do site', orfa: 'opção que saiu dos dados' }, grupos: { g1: 'abertura velha', g2: 'abertura do site', g3: 'grupo sem título' } };
  const { opcoes, grupos, resumo } = juntarComOAtual(novo, atual, new Set(['a', 'b', 'c', 'd']), new Set(['g1', 'g2']));
  assert.deepEqual(opcoes, { a: 'texto novo', b: 'igual', c: 'texto do site' });
  assert.deepEqual(grupos, { g1: 'abertura nova', g2: 'abertura do site' });
  assert.deepEqual(resumo.mudaram, ['opção a', 'grupo g1']);
  assert.deepEqual(resumo.iguais, ['opção b']);
  assert.deepEqual(resumo.mantidos, ['opção c', 'grupo g2']);
  assert.deepEqual(resumo.semTexto, ['opção d']);
  assert.deepEqual(resumo.removidos, ['opção orfa', 'grupo g3']);
});

test('rodado contra uma referência que ele não sabe ler, o script para com erro, explica e não grava nada', () => {
  const pasta = referenciaTemp();
  const saida = join(mkdtempSync(join(tmpdir(), 'wcb-saida-')), 'textos-pt.json');
  try {
    const antes = readFileSync(join(raiz, 'dados', 'documento', 'textos-pt.json'), 'utf8');
    writeFileSync(saida, antes);
    const r = spawnSync(process.execPath, [script, pasta, '--saida', saida], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /Nada foi gravado: só 0 de \d+ opções foram achadas/);
    assert.match(r.stderr, /formato da pasta da referência/);
    assert.equal(readFileSync(saida, 'utf8'), antes);
  } finally {
    rmSync(pasta, { recursive: true, force: true });
    rmSync(dirname(saida), { recursive: true, force: true });
  }
});

test('a proteção só para o script quando falta a entrada de mais de 10% das opções', () => {
  assert.equal(conferirFormatoDaReferencia(0, 330), null);
  assert.equal(conferirFormatoDaReferencia(33, 330), null);
  assert.match(conferirFormatoDaReferencia(34, 330), /^só 296 de 330 opções foram achadas/);
  // O defeito que esta proteção pega: a referência virou um menu e o script antigo achava 3 de 330.
  assert.match(conferirFormatoDaReferencia(327, 330), /^só 3 de 330 opções foram achadas/);
  assert.equal(conferirFormatoDaReferencia(0, 0), null);
});

// Uma pasta de dados inventada, com as opções acima e as dez extras, e o textos-pt.json que o site teria antes de rodar.
const EXTRAS = Array.from({ length: 10 }, (_, k) => ({ id: 'extras/extra-' + (k + 1), nome: 'Extra ' + (k + 1), referencia: 'extras.md' }));
const TEXTOS_DO_SITE = {
  versaoDocumento: 'teste',
  fonte: 'teste',
  grupos: { 'lures-sensory': '- Abertura velha.', 'grupo-sem-titulo': '- Grupo que saiu de grupos.json.' },
  opcoes: { 'lures/dedo-leve': '- Texto velho.', 'lures/sumiu': '- Texto que só o site tem.', 'orfa/sumida': '- Opção que saiu dos dados.' },
};
function dadosTemp() {
  const pasta = mkdtempSync(join(tmpdir(), 'wcb-dados-'));
  mkdirSync(join(pasta, 'documento'));
  writeFileSync(join(pasta, 'economia.json'), readFileSync(join(raiz, 'dados', 'economia.json')));
  const opcoes = [...OPCOES.filter((o) => o.id !== 'lures/sem-arquivo'), ...EXTRAS];
  writeFileSync(join(pasta, 'teste.json'), JSON.stringify({ categoria: 'teste', titulo: 'Teste', opcoes }));
  writeFileSync(join(pasta, 'documento', 'grupos.json'), JSON.stringify({ grupos: TITULOS }));
  writeFileSync(join(pasta, 'documento', 'textos-pt.json'), JSON.stringify(TEXTOS_DO_SITE));
  return pasta;
}

test('de ponta a ponta: grava o que achou, mantém o que não achou e só tira o que saiu dos dados', () => {
  const ref = referenciaTemp();
  const dados = dadosTemp();
  try {
    const r = spawnSync(process.execPath, [script, ref, '--dados', dados], { encoding: 'utf8' });
    assert.equal(r.status, 1, 'opção sem entrada na referência sai com código 1: ' + r.stderr);
    assert.match(r.stdout, /ficam com o texto que já tinham: opção lures\/sumiu/);
    assert.match(r.stdout, /Saem, porque não existem mais nos dados: opção orfa\/sumida, grupo grupo-sem-titulo/);
    const j = JSON.parse(readFileSync(join(dados, 'documento', 'textos-pt.json'), 'utf8'));
    assert.equal(Object.keys(j.opcoes).length, 18);
    assert.equal(j.opcoes['lures/sumiu'], '- Texto que só o site tem.');
    assert.equal(j.opcoes['lures/dedo-leve'], '- **Custo:** 5.\n- Faz uma coisa inventada; ver Captura.\n\n### Detalhe\n\n- Um item do detalhe.');
    assert.equal(j.opcoes['extras/extra-3'], '- **Custo:** 3.');
    assert.equal(j.opcoes['orfa/sumida'], undefined);
    assert.equal(j.grupos['lures-sensory'], '- Abertura inventada do grupo.');
    assert.equal(j.grupos['grupo-sem-titulo'], undefined);
  } finally {
    rmSync(ref, { recursive: true, force: true });
    rmSync(dados, { recursive: true, force: true });
  }
});

test('--sem-gravar só diz o que mudaria e não grava nada', () => {
  const ref = referenciaTemp();
  const dados = dadosTemp();
  try {
    const antes = readFileSync(join(dados, 'documento', 'textos-pt.json'), 'utf8');
    const r = spawnSync(process.execPath, [script, ref, '--dados', dados, '--sem-gravar'], { encoding: 'utf8' });
    assert.match(r.stdout, /Mudam: 2\. Iguais: 0\. Novos: 19\./);
    assert.match(r.stdout, /Nada foi gravado \(--sem-gravar\)/);
    assert.equal(readFileSync(join(dados, 'documento', 'textos-pt.json'), 'utf8'), antes);
  } finally {
    rmSync(ref, { recursive: true, force: true });
    rmSync(dados, { recursive: true, force: true });
  }
});
