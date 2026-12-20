// Tempest Jewelry e Luxury Goods: cada tipo de joia vale uma vez só ("Select an additional jewelry type ...
// This may be repurchased until every jewelry type is available to you"). A lista do Luxury Goods esconde os
// tipos já escolhidos; um save antigo com tipo repetido continua abrindo e mostra o erro para trocar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, indexarDados, gruposSemRepetir } from '../fonte/motor.js';
import { definirIdioma, tm } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const IX = indexarDados(D);
const TJ = 'bindings/tempest-jewelry';
const LG = 'bindings/luxury-goods';
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

function base(compras) {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = compras;
  return e;
}
const repetidas = (R) => R.avisos.filter((a) => /^Escolha repetida/.test(a.texto));

test('Tempest Jewelry e Luxury Goods formam um grupo de escolhas sem repetição', () => {
  assert.deepEqual(IX.porId.get(LG).escolha.semRepetir, [TJ]);
  assert.deepEqual(IX.porId.get(TJ).escolha.semRepetir, [LG]);
  const g = gruposSemRepetir([IX.porId.get(TJ), IX.porId.get(LG)], IX);
  assert.equal(g.length, 1);
  assert.deepEqual([...g[0].ids].sort(), [LG, TJ]);
  assert.deepEqual(g[0].nomes, ['Tempest Jewelry', 'Luxury Goods']);
});

test('tipos diferentes: nenhum aviso', () => {
  const R = calcular(base([{ id: TJ, escolha: 'Choker' }, { id: LG, escolha: 'Ring' }, { id: LG, escolha: 'Headpiece' }]), D);
  assert.deepEqual(repetidas(R), []);
});

test('Luxury Goods com o tipo do Tempest Jewelry: erro que diz qual tipo, sem quebrar a build', () => {
  const R = calcular(base([{ id: TJ, escolha: 'Choker' }, { id: LG, escolha: 'choker' }]), D);
  const r = repetidas(R);
  assert.equal(r.length, 1);
  assert.equal(r[0].etiqueta, 'ERRO');
  assert.match(r[0].texto, /Tempest Jewelry \/ Luxury Goods: Choker \(2 vezes\)/);
  // a compra continua na build e cobrada
  assert.ok(R.blocos.flatMap((b) => b.linhas).some((l) => l.op && l.op.id === LG));
});

test('dois Luxury Goods com o mesmo tipo também avisam; escolha vazia não conta', () => {
  const R = calcular(base([{ id: TJ, escolha: 'Ring' }, { id: LG, escolha: 'Facepiece' }, { id: LG, escolha: 'Facepiece' }, { id: LG, escolha: '' }, { id: LG }]), D);
  assert.equal(repetidas(R).length, 1);
  assert.match(repetidas(R)[0].texto, /Facepiece \(2 vezes\)/);
});

test('o aviso tem tradução em inglês', () => {
  definirIdioma('en');
  try {
    const txt = tm('Escolha repetida em Tempest Jewelry / Luxury Goods: Ring (2 vezes). Cada uma vale uma vez só.');
    assert.equal(txt, 'Repeated choice in Tempest Jewelry / Luxury Goods: Ring (2 times). Each one counts only once.');
  } finally {
    definirIdioma('pt');
  }
});

test('interface: a lista esconde o que outra compra do grupo já escolheu e o Luxury Goods perde o contador', () => {
  assert.match(fonte, /function escolhasTomadas\(op, idx\)/);
  assert.match(fonte, /const semContador = \(tomadas \|\| porPessoa\) && \(c\.quantidade \|\| 1\) <= 1;/);
  assert.match(fonte, /const visiveis = \(e\.opcoes \|\| \[\]\)\.filter\(\(o\) => !tomadas \|\| !tomadas\.has/);
  assert.match(fonte, /t\('op\.repetidaDica'\)/);
});
