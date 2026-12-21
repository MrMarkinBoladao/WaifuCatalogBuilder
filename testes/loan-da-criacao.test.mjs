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
