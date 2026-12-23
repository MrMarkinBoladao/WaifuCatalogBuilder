// O que já vem de graça não se paga duas vezes (Main Sourcebook: "If you’ve already purchased a perk before getting a
// free copy, you may take a discount on the new purchase equal to the free perk’s value"; Defense Rebates: só as cópias
// grátis que sobram viram desconto; Missions: recompensa do catálogo pode ser recusada por 80% do preço).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { tmEn } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const dados = carregarDados();
function base(compras, extra) {
  const e = estadoVazio();
  e.dr = 3;
  e.intensity = ['intensity/hardcore', 'intensity/interesting-times'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.emprestimo = 100;
  e.compras = compras;
  return Object.assign(e, extra || {});
}
const linhas = (r, nome) => r.blocos.flatMap((b) => b.linhas).filter((l) => l.nome === nome);
const paga = (r, nome) => linhas(r, nome).find((l) => !l.gratisDe);
const avisos = (r) => r.avisos.map((a) => a.texto);
const PT = /\b(você|já|não|graça|compra|recompensa|missão|recusada|créditos|tire|desconto)\b/i;

test('raça Machina: Body Tune-Up comprado não custa a mais (o valor volta como desconto na raça)', () => {
  const so = calcular(base([{ id: 'heritages/its-alive' }]), dados);
  const r = calcular(base([{ id: 'heritages/its-alive' }, { id: 'outros-perks/body-tune-up' }]), dados);
  assert.equal(r.conferencia.saldoFinal, so.conferencia.saldoFinal);
  assert.deepEqual(paga(r, 'Body Tune-Up').brindeViraDesconto, ['IT’S ALIVE']);
  assert.equal(linhas(r, 'Body Tune-Up').length, 1);
});

test('Defense: a cópia grátis da raça é um nível e a compra é o outro, sem perder nenhum', () => {
  const r = calcular(base([{ id: 'heritages/its-alive' }, { id: 'defenses/body-defense' }]), dados);
  const bd = linhas(r, 'Body Defense');
  assert.equal(bd.reduce((n, l) => n + (l.quantidade || 1), 0), 2);
  assert.equal(paga(r, 'IT’S ALIVE').custo, 60);
  // com os dois níveis comprados, a cópia grátis que sobra vira desconto na raça
  const r2 = calcular(base([{ id: 'heritages/its-alive' }, { id: 'defenses/body-defense', quantidade: 2 }]), dados);
  assert.equal(paga(r2, 'IT’S ALIVE').custo, 45);
});

test('Danger Rating X: comprar um Talent que o DR X já dá não custa nada nem dobra a linha', () => {
  const e = base([{ id: 'talents/athletic-talent' }, { id: 'defenses/body-defense' }], { drx: true });
  const r = calcular(e, dados);
  const at = linhas(r, 'Athletic Talent');
  assert.equal(at.length, 1);
  assert.equal(at[0].custo, 0);
  assert.equal(at[0].jaEraGratis, 'Danger Rating X');
  assert.equal(linhas(r, 'Body Defense').reduce((n, l) => n + (l.quantidade || 1), 0), 2);
  assert.ok(linhas(r, 'Body Defense').every((l) => l.custo === 0));
  assert.ok(avisos(r).some((t) => /Athletic Talent já vem de graça no Danger Rating X; a compra não custa nada/.test(t)));
});

test('perk ganho em missão dá os brindes dele (Mystic Tattoo da missão dá o Aesthetic Talent)', () => {
  const e = base([{ id: 'bindings/seal-of-approval' }], { chargenEncerrado: true });
  e.missoes = [{ nome: 'Ruínas', situacao: 'concluida', itens: [{ tipo: 'perk', id: 'bindings/mystic-tattoo' }] }];
  const r = calcular(e, dados);
  const ae = linhas(r, 'Aesthetic Talent');
  assert.equal(ae.length, 1);
  assert.equal(ae[0].custo, 0);
  assert.equal(ae[0].gratisDe, 'Mystic Tattoo (Missão: Ruínas)');
});

test('recompensa de missão que você já tem: sem linha repetida, com aviso para recusar por 80%', () => {
  const e = base([{ id: 'talents/communication-talent' }], { chargenEncerrado: true });
  e.missoes = [{ nome: 'Festa', situacao: 'concluida', itens: [{ tipo: 'perk', id: 'talents/communication-talent' }] }];
  const r = calcular(e, dados);
  assert.equal(linhas(r, 'Communication Talent').length, 1);
  const a = avisos(r).find((t) => /recompensa da missão Festa/.test(t));
  assert.ok(a, avisos(r).join('\n'));
  assert.match(a, /80% do preço \(8 créditos\)/);
  assert.ok(!PT.test(tmEn(a)), tmEn(a));
});

test('comprado depois do chargen o que a raça já dava: a compra sai de graça e a raça fica com o preço cheio', () => {
  const foto = base([{ id: 'heritages/its-alive' }]);
  const e = base([{ id: 'heritages/its-alive' }, { id: 'outros-perks/body-tune-up' }], { chargenEncerrado: true, foto });
  const r = calcular(e, dados);
  assert.equal(paga(r, 'IT’S ALIVE').custo, 60);
  assert.equal(paga(r, 'Body Tune-Up').custo, 0);
  assert.equal(paga(r, 'Body Tune-Up').jaEraGratis, 'IT’S ALIVE');
  // o contrário (Body Tune-Up no chargen, a raça depois) é o caso do documento: desconto na raça
  const e2 = base([{ id: 'outros-perks/body-tune-up' }, { id: 'heritages/its-alive' }], { chargenEncerrado: true, foto: base([{ id: 'outros-perks/body-tune-up' }]) });
  const r2 = calcular(e2, dados);
  assert.equal(paga(r2, 'IT’S ALIVE').custo, 55);
  assert.equal(paga(r2, 'Body Tune-Up').custo, 5);
});

test('em inglês, os avisos novos saem sem português', () => {
  const e = base([{ id: 'talents/aesthetic-talent' }, { id: 'bindings/seal-of-approval' }], { chargenEncerrado: true, drx: false });
  e.missoes = [{ nome: 'Ruínas', situacao: 'concluida', itens: [{ tipo: 'perk', id: 'bindings/mystic-tattoo' }] }];
  const r = calcular(e, dados);
  const a = avisos(r).find((t) => /que viria de graça de/.test(t));
  assert.ok(a, avisos(r).join('\n'));
  assert.ok(!PT.test(tmEn(a)), tmEn(a));
  const d = calcular(base([{ id: 'talents/athletic-talent' }], { drx: true }), dados);
  for (const t of avisos(d).filter((x) => /Danger Rating X; a compra/.test(x))) assert.ok(!PT.test(tmEn(t)), tmEn(t));
  assert.equal(tmEn('já é seu de graça: IT’S ALIVE'), 'already yours for free: IT’S ALIVE');
});
