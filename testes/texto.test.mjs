import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { exportarTexto, importarTexto, importarEConferir, ErroDeImportacao } from '../fonte/texto.js';
import { dados } from './fixtures/dados-exemplo.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';
import { estadoPequeno, estadoMedio } from './exemplos.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const le = (rel) => readFileSync(join(raiz, rel), 'utf8');
// Os exemplos de docs/ são gerados com os dados reais de dados/.
const dadosReais = carregarDados();

test('exemplo pequeno: o texto exportado é o de docs/exemplos/build-pequena.txt', () => {
  assert.equal(exportarTexto(estadoPequeno(), dadosReais), le('docs/exemplos/build-pequena.txt'));
});

test('exemplo médio: o texto exportado é o de docs/exemplos/build-media.txt', () => {
  assert.equal(exportarTexto(estadoMedio(), dadosReais), le('docs/exemplos/build-media.txt'));
});

for (const [nome, arq, fn] of [
  ['pequeno', 'docs/exemplos/build-pequena.txt', estadoPequeno],
  ['médio', 'docs/exemplos/build-media.txt', estadoMedio],
]) {
  test('ida e volta do exemplo ' + nome + ': exportar, importar e exportar dá o mesmo texto', () => {
    const t1 = exportarTexto(fn(), dadosReais);
    const { estado } = importarTexto(t1, dadosReais);
    assert.equal(exportarTexto(estado, dadosReais), t1);
    assert.equal(t1, le(arq));
  });
  test('importar o arquivo de exemplo ' + nome + ' não acusa diferença com o recalculado', () => {
    const r = importarEConferir(le(arq), dadosReais);
    assert.deepEqual(r.diferencas, []);
  });
}

test('os blocos de texto de docs/formato-da-build.md são iguais aos arquivos de docs/exemplos/', () => {
  const doc = le('docs/formato-da-build.md');
  const blocos = [...doc.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
  const arqs = [le('docs/exemplos/build-pequena.txt'), le('docs/exemplos/build-media.txt')];
  for (const a of arqs) assert.ok(blocos.includes(a), 'bloco do doc ausente para um dos exemplos');
});

test('importação recusa texto sem o cabeçalho', () => {
  assert.throws(() => importarTexto('olá', dados), ErroDeImportacao);
});

test('importação recusa outro formato e diz qual', () => {
  const t = 'WAIFU CATALOG BUILD\nFormato: wcb/9\n';
  assert.throws(() => importarTexto(t, dados), /wcb\/1/);
});

test('importação recusa bloco repetido', () => {
  const t = exportarTexto(estadoPequeno(), dados).replace('## Talents', '## Talents\n- Athletic Talent | custo 5\n\n## Talents');
  assert.throws(() => importarTexto(t, dados), /repetido/);
});

test('nome desconhecido reabre a build com erro e sem custo; o Builder não adivinha nome parecido', () => {
  const t = exportarTexto(estadoPequeno(), dados).replace('- Athletic Talent |', '- Athletic Talents |');
  const { estado } = importarTexto(t, dados);
  assert.equal(estado.desconhecidas.length, 1);
  const saida = exportarTexto(estado, dados);
  assert.match(saida, /\[ERRO\] Opção desconhecida em Talents: Athletic Talents/);
  assert.ok(!/Athletic Talent \|/.test(saida));
});

test('a comparação de nome ignora maiúsculas, espaços repetidos e apóstrofo reto ou curvo', () => {
  const t = exportarTexto(estadoPequeno(), dados).replace('- Athletic Talent |', '-  athletic   TALENT |');
  const { estado } = importarTexto(t, dados);
  assert.ok(estado.compras.some((c) => c.id === 'talents/athletic-talent'));
});

test('custo errado no texto vira diferença e o recalculado vale', () => {
  const t = exportarTexto(estadoPequeno(), dados).replace('- Athletic Talent | custo 5', '- Athletic Talent | custo 99');
  const r = importarEConferir(t, dados);
  assert.ok(r.diferencas.length >= 1);
  assert.match(r.texto, /- Athletic Talent \| custo 5 \|/);
});

test('texto com CRLF e BOM de colagem é aceito', () => {
  const t = '\uFEFF' + exportarTexto(estadoPequeno(), dados).replace(/\n/g, '\r\n');
  const { estado } = importarTexto(t, dados);
  assert.equal(estado.contractor, 'Aiko Exemplo');
});

test('missões, ajustes, situações do séquito e chargen encerrado vão e voltam pelo texto wcb/1', async () => {
  const { estadoVazio } = await import('../fonte/motor.js');
  const e = estadoVazio();
  e.mundo = 'Mundo';
  e.dr = 3;
  e.chargenEncerrado = true;
  e.companions = [{ nome: 'Ana', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'morta' }];
  e.missoes = [{ nome: 'Salvar a vila', local: 'Mundo', creditos: 40, img: 1, outras: 'Ticket: Silver' }];
  e.ajustes = [{ descricao: 'Suborno', valor: -15 }, { descricao: 'Prêmio', valor: 5 }];
  const txt = exportarTexto(e, dadosReais);
  assert.match(txt, /Chargen: encerrado/);
  assert.match(txt, /## Mission Rewards\n- Salvar a vila \| local Mundo \| ganho 40 \| ganho-img 1 \| outras Ticket: Silver \| saldo -?\d+/);
  assert.match(txt, /## Specific credit modifiers\n- Suborno \| valor -15 \| saldo -?\d+\n- Prêmio \| valor \+5/);
  const volta = importarTexto(txt, dadosReais).estado;
  assert.equal(volta.chargenEncerrado, true);
  assert.deepEqual(volta.missoes, e.missoes);
  assert.deepEqual(volta.ajustes, e.ajustes);
  assert.equal(volta.companions[0].estado, 'morta');
  assert.equal(exportarTexto(volta, dadosReais), txt);
});

test('caderno: missão em andamento não paga, empréstimo depois do chargen, mundos visitados sobem o limite', async () => {
  const { estadoVazio, calcular } = await import('../fonte/motor.js');
  const e = estadoVazio();
  e.mundo = 'Mundo';
  e.dr = 3;
  e.emprestimo = 50;
  e.missoes = [
    { nome: 'Feita', creditos: 40, escopo: 'quick', categoria: 'Retrievals' },
    { nome: 'Aberta', creditos: 300, escopo: 'standard', situacao: 'andamento' },
  ];
  e.emprestimos = [{ descricao: 'Empréstimo no mundo 2', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  e.mundosVisitados = [{ mundo: 'Touhou', condicao: '', dr: 7 }, { mundo: 'Westeros', condicao: 'Peacetime', dr: 3 }];
  const r = calcular(e, dadosReais);
  assert.equal(r.resumo.saldoDevedor, 120);
  assert.equal(r.resumo.limiteEmprestimoAtual, r.resumo.limiteEmprestimo + 200);
  const m = r.blocos.find((b) => b.categoria === 'missoes').linhas;
  assert.equal(m[0].ganho, 40);
  assert.equal(m[1].ganho, 0);
  assert.equal(r.conferencia.saldoFinal, r.conferencia.budgetInicial + 50 + 40 + 70);
  const txt = exportarTexto(e, dadosReais);
  assert.match(txt, /- Aberta \| escopo standard \| situacao andamento \| recompensa 300 \| ganho 0/);
  assert.match(txt, /## Loans\n- Empréstimo no mundo 2 \| valor \+100 \| devedor 150/);
  assert.match(txt, /## Mundos visitados\n- Touhou \| DR 7\n- Westeros \[Peacetime\] \| DR 3/);
  const volta = importarTexto(txt, dadosReais).estado;
  assert.equal(exportarTexto(volta, dadosReais), txt);
});
