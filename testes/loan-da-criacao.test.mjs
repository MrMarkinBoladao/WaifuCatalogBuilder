// Loans: o empréstimo na criação entra no mesmo saldo devedor do Caderno, pago e cobrado como os outros.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, dividirJuros } from '../fonte/motor.js';
import { tmEn } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function base() {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.emprestimo = 100;
  return e;
}

test('empréstimo na criação entra no saldo devedor e o pagamento do Caderno desconta dele', () => {
  const e = base();
  e.chargenEncerrado = true;
  assert.equal(calcular(e, D).resumo.saldoDevedor, 100);
  e.emprestimos = [{ descricao: 'Pagar empréstimo', valor: -60 }];
  const R = calcular(e, D);
  assert.equal(R.resumo.saldoDevedor, 40);
  assert.equal(R.resumo.emprestimo, 100);
  assert.ok(!R.avisos.some((a) => /passam do que foi emprestado/.test(a.texto)));
});

test('pagamento com o chargen aberto tem aviso próprio, traduzido', () => {
  const e = base();
  e.emprestimos = [{ descricao: 'Pagar empréstimo', valor: -50 }];
  const textos = calcular(e, D).avisos.map((a) => a.texto);
  const aviso = textos.find((x) => /^Pagamento de empréstimo lançado/.test(x));
  assert.ok(aviso);
  assert.ok(!textos.some((x) => /^Empréstimo depois do chargen/.test(x)));
  assert.match(tmEn(aviso), /^Loan payment logged while chargen is still open/);
});

test('juros: do crédito, o que falta vai para o empréstimo até o limite, o resto vira dívida', () => {
  assert.deepEqual(dividirJuros(13, 500, 100, 300), { credito: 13, emprestimo: 0, divida: 0 });
  assert.deepEqual(dividirJuros(13, 5, 100, 300), { credito: 5, emprestimo: 8, divida: 0 });
  assert.deepEqual(dividirJuros(13, 0, 295, 300), { credito: 0, emprestimo: 5, divida: 8 });
  assert.deepEqual(dividirJuros(13, -20, 400, 300), { credito: 0, emprestimo: 0, divida: 13 });
  assert.deepEqual(dividirJuros(13, 0, 100, null), { credito: 0, emprestimo: 13, divida: 0 });
});

test('cada empréstimo aparece com o nome e quanto falta; o pagamento com paga vai para ele', () => {
  const e = base();
  e.emprestimoNome = 'Dívida do castelo';
  e.chargenEncerrado = true;
  e.emprestimos = [
    { descricao: 'Viagem a Fuyuki', valor: 50 },
    { descricao: 'Pagamento: Viagem a Fuyuki', valor: -50, paga: 'Viagem a Fuyuki' },
    { descricao: 'Pagar empréstimo', valor: -30 },
  ];
  const R = calcular(e, D);
  assert.equal(R.resumo.saldoDevedor, 70);
  const ab = R.resumo.emprestimosAbertos;
  assert.deepEqual(ab.map((l) => [l.chave, l.nome, l.valor, l.resta]), [['criacao', 'Dívida do castelo', 100, 70], [0, 'Viagem a Fuyuki', 50, 0]]);
  assert.equal(ab[0].ref, 'Dívida do castelo');
});

test('empréstimo na criação sem nome usa a referência fixa, que não muda com o idioma', () => {
  const e = base();
  e.chargenEncerrado = true;
  e.emprestimos = [{ descricao: 'Bar', valor: 40 }, { descricao: 'Payment: Loan at creation', valor: -100, paga: 'Empréstimo na criação' }];
  const ab = calcular(e, D).resumo.emprestimosAbertos;
  assert.deepEqual(ab.map((l) => l.resta), [0, 40]);
});

test('nome do empréstimo e alvo do pagamento passam pelo texto, em pt e em inglês', async () => {
  const { exportarTexto, importarTexto } = await import('../fonte/texto.js');
  const e = base();
  e.emprestimoNome = 'Dívida do castelo';
  e.chargenEncerrado = true;
  e.emprestimos = [{ descricao: 'Pagamento: Dívida do castelo', valor: -20, paga: 'Dívida do castelo' }];
  const txt = exportarTexto(e, D);
  assert.match(txt, /Nome do empréstimo na criação: Dívida do castelo/);
  const { estado: volta } = importarTexto(txt, D);
  assert.equal(volta.emprestimoNome, 'Dívida do castelo');
  assert.equal(volta.emprestimos[0].paga, 'Dívida do castelo');
  const txtEn = exportarTexto(e, D, { idioma: 'en' });
  assert.match(txtEn, /Chargen loan name: Dívida do castelo/);
  assert.match(txtEn, /pays Dívida do castelo/);
  const { estado: voltaEn } = importarTexto(txtEn, D);
  assert.equal(voltaEn.emprestimoNome, 'Dívida do castelo');
  assert.equal(voltaEn.emprestimos[0].paga, 'Dívida do castelo');
});
