// Power Swap escolhido pela lista: o tier da pessoa no passo 1a e a situação saem da build, o tier novo do
// personagem escolhido; tier imaginário em IMG; Defense Rebates pelo poder novo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, contextosDoPowerSwap, custoPowerSwap } from '../fonte/motor.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const base = carregarDados();
const PERKS = [{ titulo: 'The Power Wished For', secao: 'Light Novels', waifu: ['Tobiichi Origami'], obra: 'Date A Live', custo: 80, img: 0, de: 5, para: 7 }];
const dados = { ...base, waifuPerks: PERKS };
const PS = 'outros-perks/power-swap';

function build(extra) {
  const e = estadoVazio();
  e.mundo = 'Mundo';
  e.dr = 3;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  return Object.assign(e, extra || {});
}
const linhaPs = (r) => r.blocos.flatMap((b) => b.linhas).filter((l) => l.nome === 'Power Swap');
const origami = (extra) => ({ nome: 'Tobiichi Origami', obra: 'Date A Live', tier: 5, entrada: 'compra', papel: 'companion', estado: 'no séquito', waifuPerks: ['The Power Wished For'], ...extra });

test('T5 que virou T7 por Waifu Perk e quer um poder T10: conta pelo T7 do passo 1a', () => {
  // Na criação: 1000 − 100 = 900.
  let r = calcular(build({ companions: [origami()], compras: [{ id: PS, pessoa: 'Tobiichi Origami', escolha: 'Alguém T10', swap: { para: 10 } }] }), dados);
  let l = linhaPs(r)[0];
  assert.deepEqual(l.swap, { de: 7, para: 10, situacao: 'nova' });
  assert.equal(l.custo, 900);
  assert.equal(l.swapConta.deAuto, true);
  // Depois do chargen, já no séquito: + 20% de 100 = 920.
  r = calcular(build({ chargenEncerrado: true, companions: [origami()], compras: [{ id: PS, pessoa: 'Tobiichi Origami', swap: { para: 10 } }] }), dados);
  l = linhaPs(r)[0];
  assert.equal(l.swap.situacao, 'comprada');
  assert.equal(l.custo, 920);
});

test('a situação sai da entrada: capturada é "não comprada" e não devolve crédito', () => {
  const ctx = contextosDoPowerSwap(build({ companions: [origami({ entrada: 'captura', waifuPerks: [] })], compras: [{ id: PS, pessoa: 'Tobiichi Origami', swap: { para: 2 } }] }), dados);
  const c = [...ctx.porCompra.values()][0];
  assert.deepEqual([c.de, c.situacao], [5, 'outra']);
  const r = calcular(build({ companions: [origami({ entrada: 'captura', waifuPerks: [] })], compras: [{ id: PS, pessoa: 'Tobiichi Origami', swap: { para: 2 } }] }), dados);
  assert.equal(linhaPs(r)[0].custo, 0); // 2 − 20 + 4 = −14, mas quem não foi comprado não devolve
});

test('o contractor usa o tier da origem; o tier e a situação escritos à mão (saves de antes) continuam valendo', () => {
  let r = calcular(build({ tierContractor: 4, compras: [{ id: PS, swap: { para: 10 } }] }), dados);
  assert.equal(linhaPs(r)[0].custo, 990);
  r = calcular(build({ tierContractor: 4, compras: [{ id: PS, escolha: 'Poder de Fulana', swap: { de: 6, para: 2, situacao: 'nova' } }] }), dados);
  assert.equal(linhaPs(r)[0].custo, -48);
});

test('segundo Power Swap na mesma pessoa parte do tier do primeiro', () => {
  const r = calcular(build({ tierContractor: 4, compras: [{ id: PS, pessoa: 'contractor', swap: { para: 6 } }, { id: PS, pessoa: 'contractor', swap: { para: 8 } }] }), dados);
  const [a, b] = linhaPs(r);
  assert.equal(a.custo, 40); // 50 − 10
  assert.equal(b.swap.de, 6);
  assert.equal(b.custo, 150); // 200 − 50
});

test('tier X custa IMG: 2 IMG e devolve o preço do tier antigo em créditos', () => {
  const r = calcular(build({ tierContractor: 5, compras: [{ id: PS, swap: { para: 'X' } }] }), dados);
  const l = linhaPs(r)[0];
  assert.equal(l.custo, -20);
  assert.equal(l.custoImg, 2);
  assert.deepEqual(custoPowerSwap(dados.economia, { para: 'X' }, { de: 5, situacao: 'comprada' }).creditos, -16);
});

test('Defense Rebate de quem recebeu Power Swap vale o preço do tier novo', () => {
  const comp = { nome: 'Fulana', obra: '', tier: 1, entrada: 'compra', papel: 'companion', estado: 'no séquito' };
  const def = { id: 'defenses/mind-defense', rebates: ['Fulana'] };
  const sem = calcular(build({ companions: [comp], compras: [def] }), dados);
  const com = calcular(build({ companions: [comp], compras: [def, { id: PS, pessoa: 'Fulana', swap: { para: 8 } }] }), dados);
  const mind = (r) => r.blocos.flatMap((b) => b.linhas).find((l) => l.nome === 'Mind Defense');
  assert.equal(mind(sem).desconto, 1); // tier 1 = 1 crédito
  assert.equal(mind(com).desconto, 8); // tier 8 = 200, com teto de 40% de 20
});
