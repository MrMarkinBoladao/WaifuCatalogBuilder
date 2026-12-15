// Waifu Perks do próprio contractor (e do parceiro na Couple's Account) quando a origem é um personagem.
// Regra oficial (Setting-Specific Supplement): com uma origem compatível, o contractor compra o perk para si,
// mesmo numa build inicial; perk de preço negativo só devolve créditos se a pessoa foi paga com créditos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio, ID_COUPLES_ACCOUNT, pessoaDaOrigem } from '../fonte/motor.js';
import { renderizar, importarEConferir } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { calcularValoresPvp } from '../fonte/pvp.js';
import { definirIdioma, tm } from '../fonte/idiomas.js';
import { dados as dadosBase } from './fixtures/dados-exemplo.mjs';

const real = carregarDados();
const PERKS = [
  { titulo: 'Darkness', secao: 'Manga', waifu: ['Konjiki no Yami'], obra: 'To Love-Ru', custo: 950, de: 6, para: 10 },
  { titulo: 'The Girl in the Tower', secao: 'Western', waifu: ['Salem'], obra: 'RWBY', custo: -50, de: 7, para: 6 },
];
const dados = { ...real, waifuPerks: PERKS };

function base(origem, extra) {
  const e = estadoVazio();
  e.mundo = 'To Love-Ru';
  e.dr = 7;
  e.origem = origem;
  return Object.assign(e, extra || {});
}
const linhas = (r, cat) => (r.blocos.find((b) => b.categoria === cat) || { linhas: [] }).linhas;
const erros = (r) => r.avisos.filter((a) => a.etiqueta === 'ERRO' && !/^Saldo final negativo/.test(a.texto)).map((a) => a.texto);
const yami = () => ({ id: 'origens/possess', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru', waifuPerks: ['Darkness'] });

test('pessoaDaOrigem: Possess, Substitute e Walk-In são personagens; Drop-In não', () => {
  const op = (id) => real.categorias.origens.opcoes.find((o) => o.id === id);
  assert.deepEqual(pessoaDaOrigem(yami(), op('origens/possess')), { nome: 'Konjiki no Yami', tier: 6, obra: 'To Love-Ru' });
  assert.equal(pessoaDaOrigem({ id: 'origens/walk-in', escolha: 'Salem' }, op('origens/walk-in'), 7).tier, 7);
  assert.equal(pessoaDaOrigem({ id: 'origens/drop-in', escolha: '' }, op('origens/drop-in')), null);
});

test('Possess como Konjiki no Yami: Darkness custa 950, vai logo depois da origem e leva a T10', () => {
  const r = calcular(base(yami()), dados);
  const [origem, perk] = linhas(r, 'origens');
  assert.equal(origem.tierFinal, 10);
  assert.equal(perk.tipo, 'waifuPerk');
  assert.equal(perk.nome, 'Darkness');
  assert.equal(perk.custo, 950);
  assert.equal(perk.dono, 'contractor');
  assert.equal(perk.saldo, origem.saldo - 950);
  assert.equal(r.conferencia.gastos, origem.custo + 950);
  assert.deepEqual(linhas(r, 'waifu-perks'), []);
  assert.deepEqual(erros(r), []);
});

test('Walk-In não foi pago com créditos: perk de preço negativo não devolve nada', () => {
  const r = calcular(base({ id: 'origens/walk-in', escolha: 'Salem, tier 7', waifuPerks: ['The Girl in the Tower'] }), dados);
  const perk = linhas(r, 'origens').find((l) => l.tipo === 'waifuPerk');
  assert.equal(perk.custo, 0);
  assert.equal(perk.semDevolucao, true);
  const pago = calcular(base({ id: 'origens/possess', escolha: 'Salem, tier 7', waifuPerks: ['The Girl in the Tower'] }), dados);
  assert.equal(linhas(pago, 'origens').find((l) => l.tipo === 'waifuPerk').custo, -50);
});

test('Drop-In com Waifu Perk dá erro e não cobra', () => {
  const r = calcular(base({ id: 'origens/drop-in', escolha: '', waifuPerks: ['Darkness'] }), dados);
  assert.ok(erros(r).some((t) => /^Contractor: Waifu Perks só valem para uma origem que é um personagem/.test(t)));
  assert.equal(linhas(r, 'origens').filter((l) => l.tipo === 'waifuPerk').length, 0);
});

test('Couple’s Account: o parceiro compra o perk dele; origem não paga não devolve', () => {
  const e = base({ id: 'origens/substitute', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru' }, {
    intensity: [ID_COUPLES_ACCOUNT, 'intensity/hardcore'],
    origemParceiro: { nome: 'Ana', id: 'origens/possess', escolha: 'Salem, tier 7', waifuPerks: ['The Girl in the Tower'] },
  });
  e.origem.waifuPerks = ['Darkness'];
  const r = calcular(e, dados);
  const par = linhas(r, 'origens-parceiro');
  const perkPar = par.find((l) => l.tipo === 'waifuPerk');
  assert.equal(perkPar.dono, 'parceiro');
  assert.equal(par[0].tierFinal, 6);
  // a origem da Ana (T7) é a mais cara e é a paga, então a devolução vale
  assert.equal(perkPar.custo, -50);
  assert.equal(linhas(r, 'origens').find((l) => l.tipo === 'waifuPerk').custo, 950);
  assert.deepEqual(erros(r), []);

  // agora a minha origem (T8) é a paga e a da Ana (T7) sai de graça: o perk dela não devolve
  e.origem.escolha = 'Konjiki no Yami, tier 8';
  e.origem.waifuPerks = [];
  const r2 = calcular(e, dados);
  const perk2 = linhas(r2, 'origens-parceiro').find((l) => l.tipo === 'waifuPerk');
  assert.equal(perk2.custo, 0);
  assert.equal(perk2.semDevolucao, true);
});

test('PvP: o tier do contractor no passo 1a já conta o perk da origem', () => {
  const e = base(yami());
  const r = calcular(e, dados);
  const v = calcularValoresPvp(r, e, dados);
  const eu = v.membros.find((m) => m.tipo === 'contractor');
  assert.equal(eu.tier1a, 10);
});

test('wcb/1: o perk fica no bloco Origin com "contractor" e volta na importação', () => {
  const e = base(yami());
  const r = calcular(e, dados);
  const txt = renderizar(r, e, dados);
  assert.match(txt, /## Origin\n- Possess \[Konjiki no Yami, tier 6\].*\| tier-final 10\n- Darkness \| contractor Konjiki no Yami \| tier 6 > 10 \| custo 950 \| saldo -?\d+\n/);
  const de = importarEConferir(txt, dados);
  assert.deepEqual(de.estado.origem.waifuPerks, ['Darkness']);
  assert.equal(renderizar(calcular(de.estado, dados), de.estado, dados), txt);
});

test('build para colar: "Waifu Perk Darkness(T10)" logo depois da origem, como no BuildFix', () => {
  const r = calcular(base(yami()), dados);
  const s = gerarBuildColar(r);
  assert.match(s, /\nOrigin\nYou as Konjiki no Yami \(Possess\) of T6 from To Love-Ru -\d+ \[(\d+)\]\nWaifu Perk Darkness\(T10\) -950 \[(-?\d+)\]\n/);
  const [, a, b] = s.match(/of T6 from To Love-Ru -\d+ \[(\d+)\]\nWaifu Perk Darkness\(T10\) -950 \[(-?\d+)\]/);
  assert.equal(Number(a) - 950, Number(b));
});

test('Interactive: "Waifu Perk Darkness(T10)" depois da origem vai para o contractor', () => {
  const txt = [
    'Starting World: To Love-Ru', 'Starting budget 1100',
    'You as Konjiki no Yami (Possess) of T6 -50 [1050]',
    'Waifu Perk Darkness(T10) -950 [100]',
  ].join('\n');
  const r = importarDoInteractive(txt, dados);
  assert.deepEqual(r.estado.origem.waifuPerks, ['Darkness']);
  assert.ok(!r.fora.some((f) => /Darkness/.test(f.texto)));
});

test('avisos da origem em inglês', () => {
  definirIdioma('en');
  try {
    assert.match(tm('Contractor Konjiki no Yami: Darkness parte do tier 6, e a pessoa está no tier 5.'), /^Contractor Konjiki no Yami: Darkness starts from tier 6/);
    assert.match(tm('Parceiro Salem: Darkness parte do tier 6, e a pessoa está no tier 5.'), /^Partner Salem: Darkness starts from tier 6/);
    assert.doesNotMatch(tm('Contractor: Waifu Perks só valem para uma origem que é um personagem (Possess, Substitute ou Walk-In); Drop-In não é.'), /só valem/);
  } finally {
    definirIdioma('pt');
  }
});
