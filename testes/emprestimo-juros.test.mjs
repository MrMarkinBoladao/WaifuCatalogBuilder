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
  assert.ok(erros(calcular(e, D)).some((x) => /^Com o saldo devedor acima do limite de empréstimo, não dá para pegar empréstimo novo \(Novo\)\.$/.test(x)));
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
  assert.match(colar, /^Chargen finished\nContract month 4 \(3 months since chargen\)$/m);
  assert.match(colar, /^Contract month 3: interest 13 \(12\.5%; 13 from the balance\) \[\d+\] \(owed 100\)$/m);
  // A build de colar volta com o tempo de contrato.
  const im = importarDoInteractive(colar, D);
  assert.equal((im.estado || im).mesesDeContrato, 3);
  // Sem chargen encerrado, o tempo de contrato não conta.
  e.chargenEncerrado = false;
  assert.equal(calcular(e, D).resumo.mesesDeContrato, 0);
});
