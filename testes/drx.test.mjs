// Danger Rating X (Basic Rules > Danger Rating X do documento oficial).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, verbasDoDrx } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|está|até|cada|aba|informe|comprad[oa]|exige|vezes|alguém|séquito|cópia|verba|falta|faltam|desnecessária)\b/i;

function estadoDrx() {
  const e = estadoVazio();
  e.contractor = 'Teste';
  e.mundo = 'Mundo';
  e.drx = true;
  e.dr = 4;
  e.intensity = ['intensity/couples-account-cooperative'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [];
  e.companions = [{ nome: 'Parceira', obra: 'Obra', tier: 'X', entrada: 'drx', papel: 'companion', estado: 'no séquito' }];
  return e;
}
const linhas = (R) => R.blocos.flatMap((b) => b.linhas).map((l) => ({ ...l, id: l.op && l.op.id }));
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);

test('DR X: verbas fixas somam 3035 e Intensity parte de 6', () => {
  const R = calcular(estadoDrx(), D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.conferencia.budgetInicial, 50 + 275 + 500 + 650 + 1560);
  assert.equal(R.resumo.drx.verbas.livre.verba, 1560);
  const semDrx = calcular({ ...estadoDrx(), drx: false, companions: [] }, D);
  assert.equal(R.intensity.conta - semDrx.intensity.conta, 6 - (D.economia.intensity.base || 0));
});

test("DR X: exige Couple's Account e proíbe Cash Still Rules e With a Little Help", () => {
  const e = estadoDrx();
  e.intensity = ['intensity/cash-still-rules'];
  const t = erros(calcular(e, D)).join('\n');
  assert.match(t, /exige Couple.s Account/);
  assert.match(t, /não permite Cash Still Rules/);
});

test('DR X: Heritages Banned, No Bindings e Nomad tiram a verba da seção', () => {
  const v = verbasDoDrx(D.economia.dangerRatingX, ['intensity/heritages-banned', 'intensity/no-bindings', 'intensity/nomad']);
  assert.equal(v.verbas.heritages, 0);
  assert.equal(v.verbas.bindingsELures, 0);
  assert.equal(v.verbas.sanctuaries, 0);
  assert.equal(v.total, 50 + 1560);
  const e = estadoDrx();
  e.intensity.push('intensity/heritages-banned');
  const R = calcular(e, D);
  assert.equal(R.conferencia.budgetInicial, 3035 - 500);
  assert.equal(R.resumo.drx.perdidas[0].chave, 'heritages');
});

test('DR X: Talents, Defenses (2 compras), Sensory Lures e Tune-Ups vêm de graça', () => {
  const R = calcular(estadoDrx(), D);
  const ids = new Set(linhas(R).filter((l) => l.custo === 0).map((l) => l.id));
  for (const op of D.categorias.talents.opcoes) assert.ok(ids.has(op.id), op.id);
  for (const op of D.categorias.defenses.opcoes) {
    const l = linhas(R).find((x) => x.id === op.id);
    assert.equal(l.quantidade, 2, op.id);
  }
  for (const op of D.categorias.lures.opcoes.filter((o) => o.grupo === 'lures-sensory')) assert.ok(ids.has(op.id), op.id);
  assert.ok(ids.has('outros-perks/body-tune-up'));
  assert.ok(ids.has('outros-perks/everlasting-tune-up'));
});

test('DR X: comprar um brinde avisa que é desnecessário', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'talents/athletic-talent' }];
  const R = calcular(e, D);
  assert.ok(R.avisos.some((a) => /já vem de graça no Danger Rating X/.test(a.texto)));
});

test('DR X: a primeira binding de controle sai de graça, as expansões saem da verba de 275', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }];
  const R = calcular(e, D);
  const seal = linhas(R).find((l) => l.id === 'bindings/seal-of-approval');
  assert.equal(seal.custo, 0);
  const tattoo = linhas(R).find((l) => l.id === 'bindings/mystic-tattoo');
  assert.equal(R.resumo.drx.verbas.bindingsELures.gasto, tattoo.custo);
});

test('DR X: o que passa de uma verba sai da livre, e a livre não pode ficar negativa', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'outros-perks/power-swap', custoManual: 200 }];
  let R = calcular(e, D);
  const o = R.resumo.drx.verbas.origem;
  assert.equal(o.gasto, 200);
  assert.equal(o.daLivre, 150);
  assert.equal(R.resumo.drx.livreRestante, 1560 - 150);
  e.compras = [{ id: 'outros-perks/power-swap', custoManual: 5000 }];
  R = calcular(e, D);
  assert.ok(R.resumo.drx.livreRestante < 0);
  assert.ok(erros(R).some((x) => /verba livre/.test(x)));
});

test('DR X: a companion do contrato é tier X ou Y, única, e não pode ser vendida', () => {
  const e = estadoDrx();
  e.companions[0].tier = 'Z';
  assert.ok(erros(calcular(e, D)).some((x) => /tier X ou Y/.test(x)));
  e.companions[0].tier = 'Y';
  e.companions[0].estado = 'vendida';
  assert.ok(erros(calcular(e, D)).some((x) => /não pode ser vendida/.test(x)));
  e.companions = [];
  assert.ok(erros(calcular(e, D)).some((x) => /falta a companion/.test(x)));
});

test('DR X: entrada de contrato fora do DR X é erro, e a criação não compra companions', () => {
  const e = estadoDrx();
  e.companions.push({ nome: 'Outra', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' });
  assert.ok(erros(calcular(e, D)).some((x) => /não compra companions/.test(x)));
  const f = estadoDrx();
  f.drx = false;
  assert.ok(erros(calcular(f, D)).length > 0);
});

test('DR X: a origem passa do tier 8 é erro', () => {
  const e = estadoDrx();
  e.origem = { id: 'origens/possess', escolha: 'Alguém, tier 9' };
  assert.ok(erros(calcular(e, D)).some((x) => /até Tier 8/.test(x)));
  e.origem = { id: 'origens/possess', escolha: 'Alguém, tier 8' };
  assert.ok(!erros(calcular(e, D)).some((x) => /até Tier 8/.test(x)));
});

test('DR X: texto wcb/1 sai com "DR: X" e volta igual', () => {
  const e = estadoDrx();
  const txt = exportarTexto(e, D);
  assert.match(txt, /^DR: X$/m);
  assert.match(txt, /^DR do mundo: 4$/m);
  const back = importarTexto(txt, D);
  assert.equal(back.estado.drx, true);
  assert.equal(back.estado.dr, 4);
});

test('DR X: build para colar mostra as verbas', () => {
  const e = estadoDrx();
  const R = calcular(e, D);
  const txt = gerarBuildColar(R);
  assert.match(txt, /Danger Rating X budgets/);
  assert.match(txt, /Danger Rating X contract partner/);
});

test('DR X: em inglês, avisos saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const e = estadoDrx();
    e.intensity = ['intensity/cash-still-rules', 'intensity/heritages-banned'];
    e.compras = [{ id: 'talents/athletic-talent' }];
    e.companions = [
      { nome: 'A', obra: 'o', tier: 'Z', entrada: 'drx', papel: 'companion', estado: 'vendida' },
      { nome: 'B', obra: 'o', tier: 'X', entrada: 'drx', papel: 'companion', estado: 'no séquito' },
      { nome: 'C', obra: 'o', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' },
    ];
    const R = calcular(e, D);
    assert.ok(R.avisos.length >= 5);
    for (const a of R.avisos) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
    const semDrx = estadoDrx();
    semDrx.drx = false;
    for (const a of calcular(semDrx, D).avisos) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
  } finally {
    definirIdioma('pt');
  }
});

test('builds antigas sem drx continuam iguais', () => {
  const e = estadoVazio();
  assert.equal(e.drx, false);
  const velho = { ...estadoDrx(), companions: [] };
  delete velho.drx;
  const R = calcular(velho, D);
  assert.equal(R.resumo.drx, null);
});
