// Contractor Salary: 10.000 USD por mês fechado no Tempo de contrato e o bônus de captura (preço de tabela das
// capturas do mês, com os Waifu Perks que elas tinham quando o mês fechou), junto com o mês do empréstimo, no motor,
// no texto wcb/1 (pt e en), no código da build e na build de colar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, fecharMesDoContrato, valorDoBonusDaCaptura, capturasDoBonus, anosEMeses } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { codigoDaBuild, lerCodigoDaBuild } from '../fonte/saves.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);
const sal = (e) => calcular(e, D).resumo.salario;
const fechar = (e) => fecharMesDoContrato(e, D);
const captura = (nome, obra, tier, extra = {}) => ({ nome, obra, tier, entrada: 'captura', papel: 'companion', ...extra });

function base() {
  const e = estadoVazio();
  e.mundo = 'Mundo Inicial';
  e.dr = 5;
  e.intensity = [];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.chargenEncerrado = true;
  return e;
}

test('valor de tabela: tier normal, tier X pela troca do IMG e Waifu Perks ganhos', () => {
  assert.equal(valorDoBonusDaCaptura({ nome: 'Rias Gremory', tier: 7 }, D), 100);
  assert.equal(valorDoBonusDaCaptura({ nome: 'Megumin', tier: 6 }, D), 50);
  assert.equal(valorDoBonusDaCaptura({ nome: 'Alguém', tier: 'X' }, D), 2000);
  assert.equal(valorDoBonusDaCaptura({ nome: 'Alguém', tier: 'Z' }, D), 10000);
  // Darkness: T6 (50) + 950 = 1000. November Rain: T5 (20) + 2 IMG (2000) - 20 de devolução = 2000.
  assert.equal(valorDoBonusDaCaptura({ nome: 'Konjiki no Yami', tier: 6, waifuPerks: ['Darkness'] }, D), 1000);
  assert.equal(valorDoBonusDaCaptura({ nome: 'Ayanami Rei-3', tier: 5, waifuPerks: ['November Rain'] }, D), 2000);
  assert.equal(valorDoBonusDaCaptura({ nome: 'Sem tier', tier: null }, D), null);
  assert.deepEqual(anosEMeses(54), { anos: 4, meses: 6 });
  assert.deepEqual(anosEMeses(12), { anos: 1, meses: 0 });
});

test('dois meses: cada captura entra no mês em que o mês fechou, e o salário conta os meses', () => {
  let e = base();
  e.companions = [captura('Rias Gremory', 'High School DxD', 7), captura('Megumin', 'KonoSuba', 6)];
  let s = sal(e);
  assert.equal(s.mesesFechados, 0);
  assert.equal(s.salarioUsd, 0);
  assert.equal(s.aberto.usd, 15000);
  assert.deepEqual(s.aberto.capturas.map((c) => c.nome), ['Rias Gremory', 'Megumin']);
  e = fechar(e);
  assert.equal(e.mesesDeContrato, 1);
  assert.deepEqual(e.companions.map((c) => [c.bonusMes, c.bonusValor]), [[1, 100], [1, 50]]);
  // Mês 2: Yami já com Darkness e Ayanami com November Rain; Megumin ganha um perk depois de contada (não entra).
  e.companions.push(captura('Konjiki no Yami', 'To Love-Ru', 6, { waifuPerks: ['Darkness'] }), captura('Ayanami Rei-3', 'Evangelion', 5, { waifuPerks: ['November Rain'] }));
  e.companions[1].waifuPerks = ['Explosion'];
  s = sal(e);
  assert.equal(s.aberto.usd, 300000);
  e = fechar(e);
  s = sal(e);
  assert.equal(s.mesesFechados, 2);
  assert.equal(s.salarioUsd, 20000);
  assert.equal(s.bonusUsd, 315000);
  assert.equal(s.totalUsd, 335000);
  assert.deepEqual(s.meses.map((g) => [g.mes, g.usd, g.nomes]), [[1, 15000, ['Rias Gremory', 'Megumin']], [2, 300000, ['Konjiki no Yami', 'Ayanami Rei-3']]]);
  assert.equal(s.aberto.capturas.length, 0);
  // Mês 3 sem captura: só o salário.
  e = fechar(e);
  s = sal(e);
  assert.equal(s.salarioUsd, 30000);
  assert.equal(s.bonusUsd, 315000);
  assert.equal(s.meses.length, 2);
});

test('o que não é captura fica fora: compra, recompensa de missão, captura em andamento e clone de PvP', () => {
  let e = base();
  e.companions = [
    { nome: 'Comprada', obra: 'X', tier: 5, entrada: 'compra', papel: 'companion' },
    { nome: 'Andando', obra: 'X', tier: 8, entrada: 'andamento', papel: 'companion' },
    captura('Figurante', 'X', 6, { papel: 'figurante', estado: 'vendida' }),
    captura('Morta', 'X', 4, { estado: 'morta' }),
  ];
  e.missoes = [{ nome: 'Resgate', situacao: 'concluida', creditos: 10, itens: [{ tipo: 'companion', nome: 'Da Missão', obra: 'X', tier: 9 }] }];
  e.batalhasPvp = [
    { nome: 'Invasão do Kai', tipo: 'invasao', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6 }] },
    { nome: 'Partida', tipo: 'arranjada', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Clone', obra: 'X', tier: 9 }] },
    { nome: 'Perdida', tipo: 'invasao', resultado: 'derrota', itens: [{ tipo: 'companion', nome: 'Não veio', obra: 'X', tier: 9 }] },
  ];
  assert.deepEqual(capturasDoBonus(e).map((c) => c.nome), ['Figurante', 'Morta', 'Akeno']);
  e = fechar(e);
  assert.equal(e.batalhasPvp[0].itens[0].bonusMes, 1);
  assert.equal(e.batalhasPvp[1].itens[0].bonusMes, undefined);
  assert.equal(e.companions[1].bonusMes, undefined);
  // Figurante 50 + Morta 10 + Akeno 50 = 110 créditos = 11.000 USD.
  assert.equal(sal(e).bonusUsd, 11000);
  // A captura em andamento termina no mês 2 e entra nele.
  e.companions[1].entrada = 'captura';
  e = fechar(e);
  assert.equal(e.companions[1].bonusMes, 2);
  assert.equal(sal(e).bonusUsd, 11000 + 20000);
  assert.deepEqual(erros(calcular(e, D)), []);
});

test('empréstimo e salário no mesmo Fechar o mês, com Interest Enforced, até os 180 dias', () => {
  for (const ie of [[], ['intensity/interest-enforced'], ['intensity/cash-still-rules']]) {
    let e = base();
    e.intensity = ie;
    e.emprestimos = [{ descricao: 'Banco', valor: 100 }];
    e.companions = [captura('Rias Gremory', 'High School DxD', 7)];
    for (let m = 1; m <= 6; m++) {
      const antes = calcular(e, D);
      e = fechar(e);
      const R = calcular(e, D);
      assert.equal(e.mesesDeContrato, m);
      // O mês do empréstimo entrou com o número do mês do contrato, e o saldo de créditos só mudou pelos juros.
      const reg = e.emprestimos.find((l) => l.contrato === m);
      assert.ok(reg, 'mês ' + m + ' do empréstimo');
      assert.equal(R.conferencia.saldoFinal, antes.conferencia.saldoFinal - (reg.credito || 0));
      assert.equal(R.resumo.salario.salarioUsd, m * 10000);
      assert.equal(R.resumo.salario.bonusUsd, m >= 4 ? 15000 : 10000);
      assert.equal(R.resumo.passaram180Dias, m >= 6);
      if (m === 3) e.companions.push(captura('Megumin', 'KonoSuba', 6));
    }
    assert.deepEqual(e.companions.map((c) => c.bonusMes), [1, 4]);
    assert.equal(sal(e).bonusUsd, 15000);
  }
});

test('sem chargen encerrado o Fechar o mês não faz nada; save antigo começa sem meses', () => {
  const e = base();
  e.chargenEncerrado = false;
  e.companions = [captura('Rias Gremory', 'X', 7)];
  assert.equal(fechar(e), e);
  assert.equal(sal(e).mesesFechados, 0);
  // Save antigo: sem mesesDeContrato nem bonusMes. Nada pago ainda, a captura espera o próximo fechamento.
  const antigo = base();
  delete antigo.mesesDeContrato;
  antigo.companions = [captura('Rias Gremory', 'X', 7)];
  const s = sal(antigo);
  assert.equal(s.mesesFechados, 0);
  assert.equal(s.bonusUsd, 0);
  assert.equal(s.aberto.usd, 10000);
  assert.deepEqual(erros(calcular(antigo, D)), []);
});

function buildDeTeste() {
  let e = base();
  e.emprestimos = [{ descricao: 'Banco', valor: 100 }];
  e.companions = [captura('Konjiki no Yami', 'To Love-Ru', 6, { waifuPerks: ['Darkness'] })];
  e.batalhasPvp = [{ nome: 'Invasão do Kai', tipo: 'invasao', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6 }] }];
  for (let i = 0; i < 53; i++) e = fechar(e);
  e.companions.push(captura('Megumin', 'KonoSuba', 6));
  e = fechar(e);
  e.companions.push(captura('Rias Gremory', 'High School DxD', 7)); // aberta: ainda não entrou
  return e;
}

test('texto wcb/1 (pt e en) e código da build guardam os meses e o bônus de cada captura', async () => {
  const e = buildDeTeste();
  const s = sal(e);
  assert.equal(s.mesesFechados, 54);
  assert.equal(s.bonusUsd, (1000 + 50 + 50) * 100);
  const txt = exportarTexto(e, D);
  assert.match(txt, /^Meses de contrato: 54$/m);
  assert.match(txt, /^Salário pago \(USD\): 540000$/m);
  assert.match(txt, /^Bônus de captura \(USD\): 110000$/m);
  assert.match(txt, /^- Konjiki no Yami \|.*\| mes-do-bonus 1 \| bonus 1000 \|/m);
  assert.match(txt, /companion Akeno; DxD; tier 6; companion; no séquito; bonus mês 1: 50/);
  for (const t of [txt, exportarTexto(e, D, { idioma: 'en' })]) {
    const { estado: volta } = importarTexto(t, D);
    assert.equal(volta.mesesDeContrato, 54);
    assert.deepEqual(volta.companions.map((c) => [c.nome, c.bonusMes, c.bonusValor]), [['Konjiki no Yami', 1, 1000], ['Megumin', 54, 50], ['Rias Gremory', undefined, undefined]]);
    assert.deepEqual([volta.batalhasPvp[0].itens[0].bonusMes, volta.batalhasPvp[0].itens[0].bonusValor], [1, 50]);
    assert.deepEqual(sal(volta), s);
  }
  const en = exportarTexto(e, D, { idioma: 'en' });
  assert.match(en, /\| bonus-month 1 \| bonus 1000 \|/);
  assert.match(en, /bonus month 1: 50/);
  assert.match(en, /^Salary paid \(USD\): 540000$/m);
  const doCodigo = await lerCodigoDaBuild(await codigoDaBuild(e));
  assert.deepEqual(sal(doCodigo), s);
});

test('build de colar: o tempo em anos e meses e o salário depois das lutas e antes do empréstimo, sem nomes; com 6 meses ou mais, o chargen fica sem os 180 dias', () => {
  const e = buildDeTeste();
  const colar = gerarBuildColar(calcular(e, D));
  assert.match(colar, /^Chargen finished$/m);
  assert.doesNotMatch(colar, /180\+ days/);
  assert.doesNotMatch(colar, /since chargen/);
  assert.match(colar, /^Contractor Salary: 4 years 6 months of contract\n10,000 USD per month, 54 months paid = 540,000 USD\nCapture bonus so far: 110,000 USD\n\nLoans\nLoan balance: /m);
  assert.doesNotMatch(colar, /bonus month|Megumin\(T6\).*bonus/);
  const im = importarDoInteractive(colar, D).estado || importarDoInteractive(colar, D);
  assert.equal(im.mesesDeContrato, 54);
  // A caixinha dos 180 dias volta pelos meses do bloco do salário.
  assert.equal(calcular(im, D).resumo.passaram180Dias, true);
  // Um ano certo e um mês só.
  const um = base();
  um.mesesDeContrato = 12;
  assert.match(gerarBuildColar(calcular(um, D)), /^Contractor Salary: 1 year of contract\n10,000 USD per month, 12 months paid = 120,000 USD$/m);
  um.mesesDeContrato = 1;
  assert.match(gerarBuildColar(calcular(um, D)), /^Contractor Salary: 1 month of contract\n10,000 USD per month, 1 month paid = 10,000 USD$/m);
  um.mesesDeContrato = 0;
  assert.doesNotMatch(gerarBuildColar(calcular(um, D)), /Contractor Salary/);
  // A build de colar da versão anterior ("Contract month 4 (3 months since chargen)") continua sendo lida.
  const velha = gerarBuildColar(calcular(base(), D)).replace('Chargen finished\n', 'Chargen finished\nContract month 4 (3 months since chargen)\n');
  assert.equal((importarDoInteractive(velha, D).estado || importarDoInteractive(velha, D)).mesesDeContrato, 3);
});
