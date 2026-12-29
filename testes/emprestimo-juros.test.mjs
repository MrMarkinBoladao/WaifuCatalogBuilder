// Loans e Interest Enforced: o mês do empréstimo (Passaram 30 dias), a isenção de Loans, o limite, os mundos novos,
// Cash Still Rules (20%, overcap) e as recompras, no motor, no texto wcb/1 e na build de colar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, jurosDoMes, fecharMesDoEmprestimo, mundosNovosVisitados } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { tmEn } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);
const avisos = (R) => R.avisos.filter((a) => a.etiqueta === 'AVISO').map((a) => a.texto);

// Intensity 0-1 (limite 500), DR 5, chargen encerrado e sem compras: o saldo é o budget inicial.
function base(intensity = []) {
  const e = estadoVazio();
  e.mundo = 'Mundo Inicial';
  e.dr = 5;
  e.intensity = intensity;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.chargenEncerrado = true;
  return e;
}
// Aperta "Passaram 30 dias" como a tela faz.
function passar30(e) {
  const R = calcular(e, D);
  const rs = R.resumo;
  const reg = fecharMesDoEmprestimo({ devedor: rs.saldoDevedor, pagoNoMes: rs.pagoNoMes, taxa: rs.jurosPor30Dias, todoMes: rs.jurosTodoMes, saldoCreditos: R.conferencia.saldoFinal, limite: rs.limiteEmprestimoAtual });
  e.emprestimos.push({ descricao: 'Mês ' + (rs.mesesDoEmprestimo + 1) + ' do empréstimo', ...reg });
  return reg;
}

test('juros do mês: 12,5% arredondado para cima; isenção quando é menos da metade do que foi pago', () => {
  assert.deepEqual(jurosDoMes(100, 0, 12.5, false), { juros: 13, isento: false, cobrado: 13 });
  assert.deepEqual(jurosDoMes(70, 30, 12.5, false), { juros: 9, isento: true, cobrado: 0 });
  assert.deepEqual(jurosDoMes(70, 30, 12.5, true), { juros: 9, isento: false, cobrado: 9 });
  // 13 de juros: com 26 pagos, 13 não é menos que 13 (a metade); com 27, é.
  assert.equal(jurosDoMes(100, 26, 12.5, false).isento, false);
  assert.equal(jurosDoMes(100, 27, 12.5, false).isento, true);
  assert.equal(jurosDoMes(100, 0, 20, false).juros, 20);
  assert.equal(jurosDoMes(0, 0, 12.5, false).juros, 0);
});

test('pegou 100: sem pagar, o mês cobra 13 do saldo, com ou sem Interest Enforced', () => {
  for (const ie of [[], ['intensity/interest-enforced']]) {
    const e = base(ie);
    e.emprestimos = [{ descricao: 'Banco', valor: 100 }];
    const antes = calcular(e, D).conferencia.saldoFinal;
    const reg = passar30(e);
    assert.equal(reg.juros, 13);
    assert.equal(reg.credito, 13);
    const R = calcular(e, D);
    assert.equal(R.conferencia.saldoFinal, antes - 13);
    assert.equal(R.resumo.saldoDevedor, 100);
    assert.equal(R.resumo.mesesDoEmprestimo, 1);
    assert.deepEqual(erros(R), []);
  }
});

test('pagou 30 no mês: sem Interest Enforced o mês sai sem juros; com ele, cobra 9', () => {
  const sem = base();
  sem.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  assert.equal(calcular(sem, D).resumo.pagoNoMes, 30);
  const s1 = calcular(sem, D).conferencia.saldoFinal;
  const r1 = passar30(sem);
  assert.equal(r1.isento, true);
  const R1 = calcular(sem, D);
  assert.equal(R1.conferencia.saldoFinal, s1);
  assert.equal(R1.resumo.pagoNoMes, 0);
  assert.deepEqual(avisos(R1).filter((x) => /Mês/.test(x)), []);

  const com = base(['intensity/interest-enforced']);
  com.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  const s2 = calcular(com, D).conferencia.saldoFinal;
  assert.equal(calcular(com, D).resumo.jurosTodoMes, true);
  const r2 = passar30(com);
  assert.equal(r2.isento, false);
  assert.equal(r2.todoMes, true);
  assert.equal(calcular(com, D).conferencia.saldoFinal, s2 - 9);
  // O mês seguinte começa do zero: pagar não conta o que foi pago no mês anterior.
  assert.equal(passar30(com).juros, 9);
});

test('sem créditos, os juros entram no empréstimo até o limite e o resto vira dívida', () => {
  const e = base();
  e.dr = 1; // budget pequeno
  e.emprestimos = [{ descricao: 'Banco', valor: 500 }];
  e.ajustes = [{ descricao: 'Gastei tudo', valor: -(calcular(e, D).conferencia.saldoFinal) }];
  const R0 = calcular(e, D);
  assert.equal(R0.conferencia.saldoFinal, 0);
  const reg = passar30(e);
  assert.deepEqual([reg.juros, reg.credito, reg.emprestimo, reg.divida], [63, 0, 0, 63]);
  const R = calcular(e, D);
  assert.equal(R.conferencia.saldoFinal, -63);
  assert.ok(R.conferencia.divida);
  // Com folga no limite, entra no empréstimo.
  const f = base();
  f.dr = 1;
  f.emprestimos = [{ descricao: 'Banco', valor: 100 }];
  f.ajustes = [{ descricao: 'Gastei tudo', valor: -(calcular(f, D).conferencia.saldoFinal) }];
  const rf = passar30(f);
  assert.deepEqual([rf.credito, rf.emprestimo, rf.divida], [0, 13, 0]);
  const Rf = calcular(f, D);
  assert.equal(Rf.resumo.saldoDevedor, 113);
  assert.equal(Rf.conferencia.saldoFinal, 0);
  assert.deepEqual(Rf.resumo.emprestimosAbertos.map((l) => [l.nome, l.resta]), [['Banco', 100], ['Mês 1 do empréstimo', 13]]);
});

test('empréstimo acima do limite é erro; mundo repetido e o mundo inicial não sobem o limite', () => {
  const e = base();
  e.emprestimos = [{ descricao: 'Banco', valor: 501 }];
  assert.ok(erros(calcular(e, D)).some((x) => /^Empréstimo "Banco" passa do limite de empréstimo \(500\): só cabiam 500 créditos\.$/.test(x)));
  e.mundosVisitados = [{ mundo: 'Fuyuki', dr: 3 }, { mundo: 'Fuyuki', dr: 3 }, { mundo: 'Mundo Inicial', dr: 5 }, { mundo: 'Remnant', dr: 6 }];
  assert.equal(mundosNovosVisitados(e), 2);
  const R = calcular(e, D);
  assert.equal(R.resumo.limiteEmprestimoAtual, 700);
  assert.ok(!erros(R).some((x) => /passa do limite/.test(x)));
});

test('mês que não bate mais com a regra (pagamento removido antes dele) gera aviso', () => {
  const e = base();
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  passar30(e);
  e.emprestimos.splice(1, 1);
  const txt = avisos(calcular(e, D)).find((x) => /^Mês 1 do empréstimo:/.test(x));
  assert.ok(txt);
  assert.match(txt, /a regra dá 13 de juros/);
  assert.match(tmEn(txt), /^Loan month 1: with 100 owed and 0 paid that month, the rule gives 13 interest\./);
});

test('Cash Still Rules: 20%, sem empréstimo novo acima do limite; recomprada, volta a 12,5%', () => {
  const e = base(['intensity/cash-still-rules']);
  e.dr = 10;
  e.compras = [{ id: 'outros-perks/template-stacking-i', escolha: ['1ª cópia na pessoa', '2ª cópia na pessoa', '3ª cópia na pessoa', '4ª cópia na pessoa', '5ª cópia na pessoa'] }];
  let R = calcular(e, D);
  const bonus = R.resumo.bonusEmprestado;
  assert.ok(bonus > R.resumo.limiteEmprestimoAtual);
  assert.equal(R.resumo.jurosPor30Dias, 20);
  assert.ok(avisos(R).some((x) => /acima do limite de empréstimo .*sem empréstimo novo/.test(x)));
  // O mês do bonus emprestado: 20% sobre ele; acima do limite, o que não sai do saldo vira dívida.
  const reg = passar30(e);
  assert.equal(reg.juros, Math.ceil(bonus * 0.2));
  e.emprestimos.push({ descricao: 'Novo', valor: 10 });
  assert.ok(erros(calcular(e, D)).some((x) => /^Com o saldo devedor acima do limite de empréstimo, não é possível pegar empréstimo novo \(Novo\)\.$/.test(x)));
  e.emprestimos.pop();
  // Recompra (2 pontos) depois dos 180 dias: a taxa volta ao normal, o empréstimo continua.
  e.passaram180Dias = true;
  e.recompras = [{ id: 'intensity/cash-still-rules', pontos: 2 }];
  R = calcular(e, D);
  assert.equal(R.resumo.jurosPor30Dias, 12.5);
  assert.equal(R.resumo.saldoDevedor, bonus);
  assert.ok(avisos(R).some((x) => /Cash Still Rules recomprada/.test(x)));
  // O mês já fechado guardou os 20% de antes e não vira aviso.
  assert.ok(!avisos(R).some((x) => /^Mês 1/.test(x)));
});

test('Interest Enforced recomprado: a isenção volta; o mês já fechado com ele continua certo', () => {
  const e = base(['intensity/interest-enforced']);
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  assert.equal(passar30(e).isento, false);
  e.passaram180Dias = true;
  e.recompras = [{ id: 'intensity/interest-enforced', pontos: 1 }];
  e.emprestimos.push({ descricao: 'Pagamento', valor: -30 });
  const R = calcular(e, D);
  assert.equal(R.resumo.jurosTodoMes, false);
  assert.ok(!avisos(R).some((x) => /^Mês 1/.test(x)));
  assert.equal(passar30(e).isento, true);
});

test('empréstimo na criação é erro, traduzido; Cash Still Rules segue sem o campo', () => {
  const e = base();
  e.chargenEncerrado = false;
  e.emprestimo = 100;
  const x = erros(calcular(e, D)).find((t) => /^Empréstimo na criação/.test(t));
  assert.ok(x);
  assert.match(tmEn(x), /^Chargen loan \(100\): by the book \(Loans\), loans only exist after chargen\./);
  const c = base(['intensity/cash-still-rules']);
  c.chargenEncerrado = false;
  c.compras = [{ id: 'talents/athletic-talent' }];
  const Rc = calcular(c, D);
  assert.ok(Rc.resumo.bonusEmprestado > 0);
  assert.ok(!erros(Rc).some((t) => /Empréstimo na criação/.test(t)));
});

test('mês do empréstimo no texto wcb/1 (pt e en) e na build de colar', () => {
  const e = base(['intensity/interest-enforced']);
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  passar30(e);
  const sem = base();
  sem.emprestimos = [{ descricao: 'Banco', valor: 100 }, { descricao: 'Pagamento', valor: -30 }];
  passar30(sem);
  for (const est of [e, sem]) {
    const txt = exportarTexto(est, D);
    assert.match(txt, /^- Mês 1 do empréstimo \| mes 1 \| juros 9 \| /m);
    const { estado: volta } = importarTexto(txt, D);
    assert.deepEqual(volta.emprestimos, est.emprestimos);
    assert.equal(exportarTexto(volta, D), txt);
    const txtEn = exportarTexto(est, D, { idioma: 'en' });
    if (txtEn !== txt) {
      assert.match(txtEn, /\| month 1 \| interest 9 \| /);
      assert.deepEqual(importarTexto(txtEn, D).estado.emprestimos, est.emprestimos);
    }
  }
  const colarIe = gerarBuildColar(calcular(e, D));
  assert.match(colarIe, /^Loan month 1: interest 9 \(12\.5%, Interest Enforced; 9 from the balance\) \[\d+\] \(owed 70\)$/m);
  assert.match(colarIe, /^Loan balance: owed 70 of a 400 limit; 12\.5% interest every 30 days on the current amount owed; Interest Enforced: charged every month, even after payments; paid toward the principal this month: 0$/m);
  const colarSem = gerarBuildColar(calcular(sem, D));
  assert.match(colarSem, /^Loan month 1: no interest \(9 waived, 30 paid toward the principal\) \[\d+\] \(owed 70\)$/m);
  assert.match(colarSem, /no interest for a month if it is less than half of what was paid toward the principal that month/);
});

test('Tempo de contrato: meses fechados no texto e na build de colar; o mês do empréstimo leva o mês do contrato', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const e = base();
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }];
  e.mesesDeContrato = 2;
  const reg = passar30(e);
  e.emprestimos[e.emprestimos.length - 1] = { descricao: '', contrato: 3, ...reg };
  e.mesesDeContrato = 3;
  const R = calcular(e, D);
  assert.equal(R.resumo.mesesDeContrato, 3);
  const txt = exportarTexto(e, D);
  assert.match(txt, /^Meses de contrato: 3$/m);
  assert.match(txt, /^- Contract month 3 \| mes 1 \| contrato 3 \| juros 13 \| /m);
  const { estado: volta } = importarTexto(txt, D);
  assert.equal(volta.mesesDeContrato, 3);
  assert.deepEqual(volta.emprestimos, e.emprestimos);
  const en = exportarTexto(e, D, { idioma: 'en' });
  assert.match(en, /^Contract months: 3$/m);
  assert.match(en, /\| month 1 \| contract 3 \| interest 13 \|/);
  assert.equal(importarTexto(en, D).estado.mesesDeContrato, 3);
  const colar = gerarBuildColar(R);
  // O tempo de contrato vai no bloco do salário, perto do saldo; a linha do chargen fica como era.
  assert.match(colar, /^Chargen finished\n/m);
  assert.match(colar, /^Contractor Salary: 3 months of contract\n10,000 USD per month, 3 months paid = 30,000 USD\nCapture bonus so far: 0 USD$/m);
  assert.match(colar, /^Contract month 3: interest 13 \(12\.5%; 13 from the balance\) \[\d+\] \(owed 100\)$/m);
  // A build de colar volta com o tempo de contrato.
  const im = importarDoInteractive(colar, D);
  assert.equal((im.estado || im).mesesDeContrato, 3);
  // Sem chargen encerrado, o tempo de contrato não conta.
  e.chargenEncerrado = false;
  assert.equal(calcular(e, D).resumo.mesesDeContrato, 0);
});

// ---------------------------------------------------------------------------
// Fechar o mês do contrato (fecharMesDoContrato): a função única que o botão chama.

import { fecharMesDoContrato, mesDoEmprestimoAgora } from '../fonte/motor.js';
import { codigoDaBuild, lerCodigoDaBuild } from '../fonte/saves.js';

const fechar = (e, n = 1) => { let x = e; for (let i = 0; i < n; i++) x = fecharMesDoContrato(x, D); return x; };

test('fecharMesDoContrato não mexe no estado recebido e não faz nada antes do chargen', () => {
  const e = base();
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }];
  const copia = JSON.stringify(e);
  const novo = fecharMesDoContrato(e, D);
  assert.equal(JSON.stringify(e), copia);
  assert.equal(novo.mesesDeContrato, 1);
  assert.equal(novo.emprestimos.length, 2);
  assert.equal(novo.emprestimos[1].contrato, 1);
  const aberto = base();
  aberto.chargenEncerrado = false;
  assert.equal(fecharMesDoContrato(aberto, D), aberto);
  // Sem empréstimo, só passa o mês.
  const sem = fecharMesDoContrato(base(), D);
  assert.equal(sem.mesesDeContrato, 1);
  assert.equal(sem.emprestimos.length, 0);
});

test('doze meses seguidos, sem Interest Enforced: os meses em que pagou o bastante saem sem juros, e a conta fecha', () => {
  let e = base();
  e.dr = 8;
  e.emprestimos = [{ descricao: 'Banco', valor: 400 }];
  const pagamentos = [100, 0, 30, 0, 200, 0, 0, 0, 0, 0, 0, 0];
  const esperado = [];
  for (const p of pagamentos) {
    if (p) e.emprestimos.push({ descricao: '', valor: -p });
    const R = calcular(e, D);
    const j = jurosDoMes(R.resumo.saldoDevedor, R.resumo.pagoNoMes, 12.5, false);
    esperado.push(j.isento ? 0 : j.juros);
    e = fecharMesDoContrato(e, D);
  }
  const R = calcular(e, D);
  assert.equal(R.resumo.mesesDeContrato, 12);
  assert.equal(R.resumo.mesesDoEmprestimo, 12);
  assert.equal(R.resumo.passaram180Dias, true);
  assert.deepEqual(avisos(R).filter((x) => /^Mês \d+ do empréstimo/.test(x)), []);
  assert.deepEqual(erros(R), []);
  const meses = e.emprestimos.filter((a) => a.mes);
  assert.deepEqual(meses.map((m) => (m.isento ? 0 : m.juros)), esperado);
  // Mês 1: pagou 100 de 400 (falta 300, juros 38 < 50): sem juros. Mês 3: pagou 30 (juros 38): cobra.
  assert.equal(meses[0].isento, true);
  assert.equal(meses[2].isento, false);
  assert.equal(meses[4].isento, true);
  assert.equal(R.resumo.saldoDevedor, 400 - 330);
  // O saldo de créditos é o budget, mais o empréstimo, menos os pagamentos e os juros cobrados.
  const cobrados = meses.reduce((a, m) => a + m.credito + m.divida, 0);
  assert.equal(R.conferencia.saldoFinal, R.conferencia.budgetInicial + 400 - 330 - cobrados);
});

test('doze meses seguidos, com Interest Enforced: juros todo mês, mesmo pagando', () => {
  let e = base(['intensity/interest-enforced']);
  e.dr = 8;
  e.emprestimos = [{ descricao: 'Banco', valor: 400 }];
  for (const p of [100, 0, 30, 0, 200, 0, 0, 0, 0, 0, 0, 0]) {
    if (p) e.emprestimos.push({ descricao: '', valor: -p });
    e = fecharMesDoContrato(e, D);
  }
  const meses = e.emprestimos.filter((a) => a.mes);
  assert.equal(meses.length, 12);
  assert.ok(meses.every((m) => !m.isento && m.todoMes && m.juros > 0));
  assert.deepEqual(meses.map((m) => m.juros), [38, 38, 34, 34, 9, 9, 9, 9, 9, 9, 9, 9]);
  const R = calcular(e, D);
  assert.deepEqual(avisos(R).filter((x) => /^Mês \d+ do empréstimo/.test(x)), []);
  assert.deepEqual(erros(R), []);
});

test('Cash Still Rules com Interest Enforced: 20% todo mês; acima do limite o que não sai do saldo vira dívida', () => {
  let e = base(['intensity/cash-still-rules', 'intensity/interest-enforced']);
  e.dr = 10;
  e.compras = [{ id: 'outros-perks/template-stacking-i', escolha: ['1ª cópia na pessoa', '2ª cópia na pessoa', '3ª cópia na pessoa', '4ª cópia na pessoa', '5ª cópia na pessoa'] }];
  const R0 = calcular(e, D);
  const bonus = R0.resumo.bonusEmprestado;
  assert.ok(bonus > R0.resumo.limiteEmprestimoAtual);
  assert.equal(R0.resumo.jurosPor30Dias, 20);
  assert.equal(R0.resumo.jurosTodoMes, true);
  // Paga 100 (continua acima do limite) e gasta o resto dos créditos: os juros não entram no empréstimo, viram dívida.
  e.emprestimos.push({ descricao: '', valor: -100 });
  e.ajustes = [{ descricao: 'Gastos', valor: -(R0.conferencia.saldoFinal - 100) }];
  assert.equal(calcular(e, D).conferencia.saldoFinal, 0);
  e = fechar(e, 3);
  const meses = e.emprestimos.filter((a) => a.mes);
  assert.ok(meses.every((m) => m.taxa === 20 && m.todoMes && m.emprestimo === 0 && m.credito === 0 && m.divida === m.juros));
  const R = calcular(e, D);
  assert.ok(R.conferencia.divida);
  assert.equal(R.conferencia.saldoFinal, -meses.reduce((a, m) => a + m.divida, 0));
  assert.deepEqual(avisos(R).filter((x) => /^Mês \d+ do empréstimo/.test(x)), []);
  // Recomprar as duas (3 pontos) depois dos 180 dias: o próximo mês é de 12,5%, com a isenção de volta.
  e = fechar(e, 3);
  e.passaram180Dias = true;
  e.ajustes.push({ descricao: 'Missões', valor: 20000 });
  e.recompras = [{ id: 'intensity/cash-still-rules', pontos: 2 }, { id: 'intensity/interest-enforced', pontos: 1 }];
  const devedor = calcular(e, D).resumo.saldoDevedor;
  e.emprestimos.push({ descricao: '', valor: -Math.ceil(devedor / 2) });
  e = fechar(e, 1);
  const ult = e.emprestimos[e.emprestimos.length - 1];
  assert.equal(ult.taxa, 12.5);
  assert.equal(ult.todoMes, false);
  assert.equal(ult.isento, true);
  assert.deepEqual(avisos(calcular(e, D)).filter((x) => /^Mês \d+ do empréstimo/.test(x)), []);
});

test('save antigo: sem meses de contrato, com o botão de juros de antes e empréstimo na criação, abre e continua', () => {
  const e = base();
  delete e.mesesDeContrato;
  e.emprestimo = 100;
  e.emprestimos = [
    { descricao: 'Pagar empréstimo', valor: -20 },
    { descricao: 'Juros somados ao empréstimo', valor: 10 },
  ];
  e.ajustes = [{ descricao: 'Juros do empréstimo', valor: -13 }];
  const R = calcular(e, D);
  assert.equal(R.resumo.mesesDeContrato, 0);
  assert.equal(R.resumo.saldoDevedor, 90);
  assert.ok(erros(R).some((x) => /^Empréstimo na criação \(100\)/.test(x)));
  const novo = fechar(e, 2);
  assert.equal(novo.mesesDeContrato, 2);
  assert.deepEqual(novo.emprestimos.filter((a) => a.mes).map((m) => m.contrato), [1, 2]);
  // O pagamento de 20 do save antigo conta no primeiro mês: 12 de juros, menos da metade de 20? Não (12 >= 10).
  assert.equal(novo.emprestimos.find((a) => a.mes).isento, false);
  assert.deepEqual(avisos(calcular(novo, D)).filter((x) => /^Mês \d+ do empréstimo/.test(x)), []);
});

test('vários meses passam pelo texto (pt e en), pelo código da build e pela build de colar sem perder nada', async () => {
  let e = base(['intensity/interest-enforced']);
  e.emprestimos = [{ descricao: 'Banco', valor: 300 }];
  for (const p of [50, 0, 120]) {
    if (p) e.emprestimos.push({ descricao: '', valor: -p });
    e = fecharMesDoContrato(e, D);
  }
  e.emprestimos.push({ descricao: 'Viagem', valor: 40 });
  e = fecharMesDoContrato(e, D);
  const txt = exportarTexto(e, D);
  for (const t of [txt, exportarTexto(e, D, { idioma: 'en' })]) {
    const volta = importarTexto(t, D).estado;
    assert.equal(volta.mesesDeContrato, 4);
    assert.deepEqual(volta.emprestimos, e.emprestimos);
    assert.equal(exportarTexto(volta, D), txt);
    // Depois de importar, o próximo mês fecha igual.
    assert.deepEqual(mesDoEmprestimoAgora(calcular(volta, D)), mesDoEmprestimoAgora(calcular(e, D)));
  }
  const codigo = await codigoDaBuild(e);
  const doCodigo = await lerCodigoDaBuild(codigo);
  assert.deepEqual(doCodigo.emprestimos, e.emprestimos);
  assert.equal(doCodigo.mesesDeContrato, 4);
  const colar = gerarBuildColar(calcular(e, D));
  assert.equal((colar.match(/^Contract month \d: interest /gm) || []).length, 4);
  assert.match(colar, /^10,000 USD per month, 4 months paid = 40,000 USD$/m);
});

// ---------------------------------------------------------------------------
// Os 180 dias contam sozinhos com 6 meses fechados, venham do botão, do campo de correção, de save antigo ou da importação.

import { jaPassaram180Dias, passaram180PeloContrato } from '../fonte/motor.js';

test('180 dias: 6 meses fechados marcam sozinhos, de qualquer jeito que a contagem chegue lá', () => {
  // Pelo botão: 5 meses ainda não, o 6º sim.
  let e = base();
  e = fechar(e, 5);
  assert.equal(calcular(e, D).resumo.passaram180Dias, false);
  e = fechar(e, 1);
  assert.equal(calcular(e, D).resumo.passaram180Dias, true);
  assert.equal(e.passaram180Dias, false); // a marca é do contador, não fica guardada
  // Pelo campo de correção (o caso do print: 8 meses fechados) e por save antigo sem a marca.
  const corr = base();
  corr.mesesDeContrato = 8;
  assert.equal(jaPassaram180Dias(corr), true);
  assert.equal(passaram180PeloContrato(corr), true);
  // Intensity Buybacks liberado: pontos pagos não dão o erro dos 180 dias, e a recompra vale nos juros.
  corr.intensity = ['intensity/cash-still-rules'];
  corr.recompras = [{ id: 'intensity/cash-still-rules', pontos: 2 }];
  const R = calcular(corr, D);
  assert.ok(!erros(R).some((x) => /180 dias/.test(x)), erros(R).join('\n'));
  assert.equal(R.resumo.jurosPor30Dias, 12.5);
  // Sem chargen encerrado, não conta.
  corr.chargenEncerrado = false;
  assert.equal(jaPassaram180Dias(corr), false);
});

test('180 dias: se a contagem cai abaixo de 6, a marca do contador sai; a marcada à mão fica', () => {
  const e = base();
  e.mesesDeContrato = 7;
  assert.equal(calcular(e, D).resumo.passaram180Dias, true);
  e.mesesDeContrato = 4;
  assert.equal(calcular(e, D).resumo.passaram180Dias, false);
  e.passaram180Dias = true; // à mão
  e.mesesDeContrato = 7;
  e.mesesDeContrato = 2;
  const R = calcular(e, D);
  assert.equal(R.resumo.passaram180Dias, true);
  assert.equal(R.resumo.passaram180Marcado, true);
  assert.equal(R.resumo.passaram180PeloContrato, false);
});

test('180 dias: texto e build de colar voltam iguais (contador sem marca à mão, e marca à mão)', () => {
  const e = base();
  e.mesesDeContrato = 8;
  const txt = exportarTexto(e, D);
  assert.doesNotMatch(txt, /^180 dias como contractor/m);
  const volta = importarTexto(txt, D).estado;
  assert.equal(volta.passaram180Dias, false);
  assert.equal(calcular(volta, D).resumo.passaram180Dias, true);
  assert.equal(exportarTexto(volta, D), txt);
  const colar = gerarBuildColar(calcular(e, D));
  assert.match(colar, /^Chargen finished$/m);
  assert.match(colar, /^Contractor Salary: 8 months of contract$/m);
  // Com recompra paga e o bloco Avisos sem o erro dos 180 dias, o texto antigo não vira marca à mão quando o contador já conta.
  e.intensity = ['intensity/hardcore'];
  e.recompras = [{ id: 'intensity/hardcore', pontos: 1 }];
  const t2 = exportarTexto(e, D);
  assert.equal(importarTexto(t2, D).estado.passaram180Dias, false);
  const m = base();
  m.passaram180Dias = true;
  const t3 = exportarTexto(m, D);
  assert.match(t3, /^180 dias como contractor: passaram$/m);
  assert.equal(importarTexto(t3, D).estado.passaram180Dias, true);
});

test('build de colar: "180+ days have passed" só com a caixinha marcada à mão e menos de 6 meses; importação refaz a caixinha', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const ler = (txt) => { const r = importarDoInteractive(txt, D); return r.estado || r; };
  // À mão, com 2 meses: a frase fica, e a importação marca a caixinha.
  const mao = base();
  mao.passaram180Dias = true;
  mao.mesesDeContrato = 2;
  const c1 = gerarBuildColar(calcular(mao, D));
  assert.match(c1, /^Chargen finished, 180\+ days have passed$/m);
  assert.match(c1, /^Contractor Salary: 2 months of contract$/m);
  const v1 = ler(c1);
  assert.equal(v1.passaram180Dias, true);
  assert.equal(v1.mesesDeContrato, 2);
  // À mão, sem meses: a frase fica.
  mao.mesesDeContrato = 0;
  assert.match(gerarBuildColar(calcular(mao, D)), /^Chargen finished, 180\+ days have passed$/m);
  // À mão e com 6 meses, ou só pelo contador com 9: sem a frase; a importação marca pelos meses.
  for (const [manual, meses] of [[true, 6], [false, 9]]) {
    const e = base();
    e.passaram180Dias = manual;
    e.mesesDeContrato = meses;
    const c = gerarBuildColar(calcular(e, D));
    assert.match(c, /^Chargen finished$/m);
    assert.doesNotMatch(c, /180\+ days/);
    const v = ler(c);
    assert.equal(v.mesesDeContrato, meses);
    assert.equal(calcular(v, D).resumo.passaram180Dias, true);
  }
  // Sem a caixinha e com 5 meses: nada de 180 dias.
  const cinco = base();
  cinco.mesesDeContrato = 5;
  const c5 = gerarBuildColar(calcular(cinco, D));
  assert.match(c5, /^Chargen finished$/m);
  assert.equal(calcular(ler(c5), D).resumo.passaram180Dias, false);
  // Build antiga com a frase e sem bloco do salário continua marcando a caixinha.
  const velha = gerarBuildColar(calcular(base(), D)).replace('Chargen finished\n', 'Chargen finished, 180+ days have passed\n');
  assert.equal(ler(velha).passaram180Dias, true);
});
