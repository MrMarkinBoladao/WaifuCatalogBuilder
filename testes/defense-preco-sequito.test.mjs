// Cartão da Defense ainda não comprada: quanto cada nível sai com os Defense Rebates de quem está na build. A conta é a
// da compra (o motor simula a compra), então vale o que o documento diz: "three full rebates to the same Defense will
// make one stage of it free and then reduce the second stage (if applicable) by 20%, while a total of five full rebates
// will make both stages free", e "The sum of all rebates from the same individual is capped to the list price of the
// individual's effective tier after step 1a".
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, precoDaDefenseComRebates } from '../fonte/motor.js';
import { TEXTOS, t, definirIdioma } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const dados = carregarDados();
const cp = (nome, tier, x) => ({ nome, obra: 'Obra', tier, entrada: 'compra', papel: 'companion', estado: 'no séquito', ...(x || {}) });
function base(companions, compras, extra) {
  const e = estadoVazio();
  e.dr = 3;
  e.intensity = ['intensity/hardcore'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.emprestimo = 400;
  e.tierContractor = 3;
  e.companions = companions;
  e.compras = compras || [];
  return Object.assign(e, extra || {});
}
const nomes = (l) => l.map((x) => x.nome);
const preco = (e, id, rebates, niveis = 2) => precoDaDefenseComRebates(e, dados, id, rebates, niveis);
const precos = (s) => s.niveis.map((x) => [x.preco, x.lista]);

test('grátis: cinco descontos cheios deixam os dois níveis de graça (100%)', () => {
  const sequito = [cp('Ana', 3), cp('Bia', 3), cp('Carla', 3), cp('Dani', 3), cp('Eva', 3)]; // T3 = 5, teto 40% de 10 = 4
  const s = preco(base(sequito), 'defenses/addiction-defense', nomes(sequito));
  assert.deepEqual(precos(s), [[0, 10], [0, 10]]);
  assert.equal(s.percentual, 100);
  assert.deepEqual(s.deram, ['Ana', 'Bia', 'Carla', 'Dani', 'Eva']);
});

test('dois níveis: três descontos cheios deixam o 1º de graça e tiram 20% do 2º (60% da Defense)', () => {
  const sequito = [cp('Ana', 3), cp('Bia', 3), cp('Carla', 3)];
  const s = preco(base(sequito), 'defenses/addiction-defense', nomes(sequito));
  assert.deepEqual(precos(s), [[0, 10], [8, 10]]);
  assert.equal(s.desconto, 12);
  assert.equal(s.percentual, 60);
});

test('parcial: duas pessoas tiram parte do 1º nível e o 2º fica sem desconto', () => {
  const sequito = [cp('Ana', 3), cp('Bia', 3)]; // cada uma dá 5 (o preço do T3), abaixo do teto de 8
  const s = preco(base(sequito), 'defenses/mind-defense', nomes(sequito));
  assert.deepEqual(precos(s), [[10, 20], [20, 20]]);
  assert.equal(s.percentual, 25);
  assert.deepEqual(s.deram, ['Ana', 'Bia']);
});

test('quem já deu desconto em outra Defense comprada só dá o que sobra', () => {
  // Ana T5 = 20: deu 16 (40% de 40) na Paradox Defense; sobram 4 para a Addiction Defense.
  const e = base([cp('Ana', 5)], [{ id: 'defenses/paradox-defense', rebates: ['Ana'] }]);
  const s = preco(e, 'defenses/addiction-defense', ['Ana']);
  assert.deepEqual(precos(s), [[6, 10], [10, 10]]);
  assert.equal(s.percentual, 20);
  assert.deepEqual(s.usadoEmOutras, ['Ana']);
  // Ana T3 = 5: a Paradox Defense já levou tudo. A Stress Defense vem antes no documento e pegaria 2, mas a Paradox
  // perderia os mesmos 2: o saldo baixa o preço cheio, então não há desconto a mostrar.
  const e2 = base([cp('Ana', 3)], [{ id: 'defenses/paradox-defense', rebates: ['Ana'] }]);
  const s2 = preco(e2, 'defenses/stress-defense', ['Ana']);
  assert.deepEqual(precos(s2), [[5, 5], [5, 5]]);
  assert.equal(s2.percentual, 0);
  assert.deepEqual(s2.usadoEmOutras, ['Ana']);
});

test('o preço de cada nível é o que o saldo baixa na compra de verdade, e a simulação não mexe na build', () => {
  const sequito = [cp('Ana', 3), cp('Bia', 2, { perk: 'yeet' }), cp('Carla', 4)];
  const e = base(sequito, [{ id: 'defenses/drain-defense', rebates: ['Ana'] }]);
  const antes = JSON.stringify(e);
  const s = preco(e, 'defenses/information-defense', ['Ana', 'Bia', 'Carla', 'contractor']);
  assert.equal(JSON.stringify(e), antes, 'nada foi gravado');
  const saldo = (compras) => calcular({ ...JSON.parse(antes), compras }, dados).conferencia.saldoFinal;
  const s0 = saldo(e.compras);
  const rebates = ['Ana', 'Bia', 'Carla', 'contractor'];
  const s1 = saldo(e.compras.concat([{ id: 'defenses/information-defense', rebates }]));
  const s2 = saldo(e.compras.concat([{ id: 'defenses/information-defense', quantidade: 2, rebates }]));
  assert.deepEqual(s.niveis.map((x) => x.preco), [s0 - s1, s1 - s2]);
});

test('Walk-In não dá desconto e Defense Rebates Disabled tira todos', () => {
  const walk = base([], [], { origem: { id: 'origens/walk-in', escolha: '' } });
  const s = preco(walk, 'defenses/stress-defense', ['contractor']);
  assert.equal(s.percentual, 0);
  assert.deepEqual(s.deram, []);
  const off = base([cp('Ana', 3)], [], { intensity: ['intensity/hardcore', 'intensity/defense-rebates-disabled'] });
  assert.equal(preco(off, 'defenses/stress-defense', ['Ana']).percentual, 0);
});

test('com um nível já de graça (raça Machina), a conta é só do nível que dá para comprar', () => {
  const e = base([cp('Ana', 3), cp('Bia', 3)], [{ id: 'heritages/its-alive' }]);
  const s = preco(e, 'defenses/body-defense', ['Ana', 'Bia'], 1);
  assert.equal(s.niveis.length, 1);
  const antes = calcular(JSON.parse(JSON.stringify(e)), dados).conferencia.saldoFinal;
  const depois = calcular({ ...JSON.parse(JSON.stringify(e)), compras: e.compras.concat([{ id: 'defenses/body-defense', rebates: ['Ana', 'Bia'] }]) }, dados).conferencia.saldoFinal;
  assert.equal(s.niveis[0].preco, antes - depois);
});

// ---------------------------------------------------------------------------------------------------- cartão

const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const corpo = (nome) => {
  const i = fonte.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, 'achei ' + nome);
  return fonte.slice(i, fonte.indexOf('\n}\n', i));
};

test('o cartão usa a conta do motor com quem seria marcado sozinho, e só na Defense não comprada', () => {
  const p = corpo('precoComSequito');
  assert.match(p, /!comprasDe\(op\.id\)\.length/);
  assert.match(p, /quemDaRebate\(op\)\.length/);
  assert.match(p, /precoDaDefenseComRebates\(E, D, op\.id, sugeridosParaRebate\(op\)/);
  const s = corpo('sugeridosParaRebate');
  assert.match(s, /if \(rebatesDesligados\(\)\) return \[\];/);
  assert.match(s, /p\.ativo && sugereRebatePessoa\(p, op\.id\)/);
  assert.match(corpo('recalcular'), /precosComSequito = new Map\(\);/, 'a conta se refaz a cada mudança');
  assert.match(corpo('marcasDe'), /t\('marca\.descontoSequito', seq\.percentual\)/);
  assert.match(corpo('marcasDe'), /else if \(!seq && descontos\.length\)/, 'sem a conta, a marca de sempre');
  assert.match(corpo('renderOpcao'), /faixa \+= linhaDoDescontoDoSequito\(op\);/);
  assert.ok(!/precoComSequito|sequito\./.test(readFileSync(new URL('../fonte/texto.js', import.meta.url), 'utf8')), 'nada disso vai para o texto da build');
  assert.ok(!/precoComSequito|sequito\./.test(readFileSync(new URL('../fonte/build-colar.js', import.meta.url), 'utf8')), 'nem para a build de colar');
});

test('as frases do cartão, em português e em inglês', () => {
  definirIdioma('pt');
  assert.equal(t('marca.descontoSequito', 60), '60% de desconto');
  assert.equal(t('sequito.gratis', 'Ana, Bia, Carla'), 'Com o desconto do seu séquito, sai de graça (Ana, Bia, Carla).');
  assert.equal(t('sequito.por', 8, 20, 'Ana, Bia'), 'Com o desconto do seu séquito, sai por 8 créditos em vez de 20 (Ana, Bia).');
  assert.equal(t('sequito.por', 1, 5, 'Ana'), 'Com o desconto do seu séquito, sai por 1 crédito em vez de 5 (Ana).');
  assert.equal(t('sequito.niveis', t('sequito.nivelGratis1'), t('sequito.nivelPor2', 8, 10), 'Ana, Bia, Carla'), 'Com o desconto do seu séquito, 1º nível de graça, 2º por 8 créditos em vez de 10 (Ana, Bia, Carla).');
  definirIdioma('en');
  try {
    assert.equal(t('marca.descontoSequito', 60), '60% off');
    assert.equal(t('sequito.niveis', t('sequito.nivelGratis1'), t('sequito.nivelPor2', 8, 10), 'Ana'), "With your retinue's discount, level 1 free, level 2 for 8 credits instead of 10 (Ana).");
  } finally {
    definirIdioma('pt');
  }
  for (const k of Object.keys(TEXTOS.pt).filter((x) => x.startsWith('sequito.'))) assert.ok(TEXTOS.en[k], 'en: ' + k);
});
