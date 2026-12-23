// Uma binding por vez (General Binding Rules): "You can have no more than one binding method at any time." Comprar
// outra binding troca a antiga: ela e as expansões dela saem da build. Na criação a troca não custa nada; depois do
// chargen, "your previous one will be automatically refunded" e "any expansion you bought for the old one will be
// refunded at the standard rate" (80% do preço pago, Refund and Return Policy).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, indexarDados, planoDeTrocaDeBinding, ehBinding, GRUPO_BINDING } from '../fonte/motor.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const IX = indexarDados(D);
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

function base(compras, chargen = false) {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = compras;
  e.chargenEncerrado = chargen;
  return e;
}
const TEMPEST = [
  { id: 'bindings/tempest-jewelry', escolha: 'Bracelet and Anklet' },
  { id: 'bindings/luxury-goods', escolha: 'Facepiece' },
  { id: 'bindings/basic-runes' },
  { id: 'bindings/advanced-runes-body' },
  { id: 'talents/martial-talent' },
];

test('as bindings de verdade são as seis do grupo binding-ativa (o Empty Hand é escolher não ter)', () => {
  const ids = [...IX.porId.values()].filter(ehBinding).map((o) => o.id).sort();
  assert.equal(GRUPO_BINDING, 'binding-ativa');
  assert.deepEqual(ids, ['bindings/empty-hand', 'bindings/seal-of-approval', 'bindings/shroud-of-power', 'bindings/tantric-arts', 'bindings/tempest-jewelry', 'bindings/tormentors-toolbox']);
});

test('na criação: a binding nova tira a antiga e as expansões dela, sem perda', () => {
  const p = planoDeTrocaDeBinding(base(TEMPEST), D, 'bindings/shroud-of-power');
  assert.equal(p.troca, true);
  assert.equal(p.depoisDoChargen, false);
  assert.deepEqual(p.sai.map((x) => x.id), ['bindings/tempest-jewelry']);
  assert.deepEqual(p.saem.map((x) => x.id), ['bindings/tempest-jewelry', 'bindings/luxury-goods', 'bindings/basic-runes', 'bindings/advanced-runes-body']);
  assert.equal(p.pago, 60);
  assert.equal(p.volta, 60);
  assert.equal(p.perda, 0);
  assert.deepEqual(p.compras.map((c) => c.id), ['talents/martial-talent', 'bindings/shroud-of-power']);
  const R = calcular({ ...base(TEMPEST), compras: p.compras }, D);
  assert.ok(!R.avisos.some((a) => /se excluem \(grupo binding-ativa\)/.test(a.texto)));
});

test('depois do chargen: a antiga e as expansões voltam por 80% do que foi pago', () => {
  const p = planoDeTrocaDeBinding(base(TEMPEST, true), D, 'bindings/shroud-of-power');
  assert.equal(p.depoisDoChargen, true);
  assert.deepEqual(p.saem.map((x) => [x.id, x.pago, x.volta]), [
    ['bindings/tempest-jewelry', 10, 8],
    ['bindings/luxury-goods', 5, 4],
    ['bindings/basic-runes', 10, 8],
    ['bindings/advanced-runes-body', 35, 28],
  ]);
  assert.equal(p.pago, 60);
  assert.equal(p.volta, 48);
  assert.equal(p.perda, 12);
  // Com o ajuste de -12, o saldo fica 48 acima do de antes, menos o preço da Shroud.
  const antes = calcular(base(TEMPEST, true), D).conferencia.saldoFinal;
  const e = base(TEMPEST, true);
  e.compras = p.compras;
  e.ajustes = [{ descricao: 'Troca de binding', valor: -p.perda }];
  assert.equal(calcular(e, D).conferencia.saldoFinal, antes + 48 - 40);
});

test('o preço pago conta os descontos: brinde duplicado abate e volta 80% do que foi pago de fato', () => {
  const p = planoDeTrocaDeBinding(base([{ id: 'bindings/tempest-jewelry', escolha: 'Ring' }, { id: 'bindings/basic-runes' }, { id: 'bindings/advanced-runes-body' }, { id: 'talents/athletic-talent' }], true), D, 'bindings/seal-of-approval');
  const body = p.saem.find((x) => x.id === 'bindings/advanced-runes-body');
  assert.deepEqual([body.pago, body.volta], [30, 24]);
});

test('uma binding grátis que sai não devolve nada; a expansão paga devolve', () => {
  const p = planoDeTrocaDeBinding(base([{ id: 'bindings/tormentors-toolbox' }, { id: 'bindings/all-seeing-eye' }], true), D, 'bindings/tantric-arts');
  assert.deepEqual(p.saem.map((x) => [x.id, x.pago, x.volta]), [['bindings/tormentors-toolbox', 0, 0], ['bindings/all-seeing-eye', 10, 8]]);
  assert.equal(p.perda, 2);
});

test('expansão que a binding nova também atende fica (Canvas com Shroud); a que não atende sai (Canvas com Seal)', () => {
  const compras = [{ id: 'bindings/tempest-jewelry', escolha: 'Ring' }, { id: 'bindings/canvas' }];
  assert.ok(planoDeTrocaDeBinding(base(compras), D, 'bindings/shroud-of-power').compras.some((c) => c.id === 'bindings/canvas'));
  assert.ok(!planoDeTrocaDeBinding(base(compras), D, 'bindings/seal-of-approval').compras.some((c) => c.id === 'bindings/canvas'));
});

test('compra de outra categoria que perde o requisito fica na build e é apontada (Apportation)', () => {
  const p = planoDeTrocaDeBinding(base([{ id: 'bindings/shroud-of-power' }, { id: 'outros-controles/apportation' }]), D, 'bindings/seal-of-approval');
  assert.deepEqual(p.perdemRequisito, ['Apportation']);
  assert.ok(p.compras.some((c) => c.id === 'outros-controles/apportation'));
});

test('sem outra binding, ou comprando uma expansão, não há troca', () => {
  assert.equal(planoDeTrocaDeBinding(base([{ id: 'talents/martial-talent' }]), D, 'bindings/shroud-of-power').troca, false);
  assert.equal(planoDeTrocaDeBinding(base(TEMPEST), D, 'bindings/luxury-goods').troca, false);
  assert.equal(planoDeTrocaDeBinding(base(TEMPEST), D, 'bindings/tempest-jewelry').troca, false);
});

test('save antigo com várias bindings: todas saem na troca, e o erro continua até lá', () => {
  const varias = [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/shroud-of-power' }, { id: 'bindings/tormentors-toolbox' }, { id: 'bindings/tempest-jewelry', escolha: 'Bracelet and Anklet' }, { id: 'bindings/tantric-arts' }];
  assert.ok(calcular(base(varias), D).avisos.some((a) => a.etiqueta === 'ERRO' && /se excluem \(grupo binding-ativa\)/.test(a.texto)));
  const p = planoDeTrocaDeBinding(base(varias), D, 'bindings/empty-hand');
  assert.equal(p.sai.length, 5);
  assert.deepEqual(p.compras.map((c) => c.id), ['bindings/empty-hand']);
});

test('a interface troca a binding ao comprar, mostra o que sai e lança a perda como ajuste depois do chargen', () => {
  assert.match(fonte, /const troca = trocaDeBinding\(op\);/);
  assert.match(fonte, /e\.ajustes\.push\(aj\)/);
  assert.match(fonte, /function fichasDaTrocaDeBinding\(op\)/);
  assert.match(fonte, /cat === 'bindings'/);
  for (const k of ['bind.trocar', 'bind.umaPorVez', 'bind.umaPorVezDepois', 'bind.ajuste', 'ficha.devolucao', 'ficha.devolucaoValor', 'ficha.devolucaoCriacao', 'ficha.perdeRequisito', 'toast.bindingTrocada', 'toast.bindingTrocadaDevolucao', 'toast.bindingSemRequisito']) {
    assert.ok(TEXTOS.pt[k], 'pt: ' + k);
    assert.ok(TEXTOS.en[k], 'en: ' + k);
  }
});
