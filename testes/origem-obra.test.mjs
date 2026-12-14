// A obra do personagem nas origens que pedem um (Possess e Substitute): motor, build para colar,
// texto do Builder e importação do Interactive. Builds antigas, sem obra, continuam iguais.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { importarDoInteractive } from '../fonte/interactive.js';

const dados = carregarDados();

function base(origem) {
  const e = estadoVazio();
  e.mundo = 'Touhou';
  e.dr = 7;
  e.intensity = ['intensity/me-and-my-girlfriend-s-pve'];
  e.origem = origem;
  return e;
}
const linhaOrigem = (r) => r.blocos.find((b) => b.categoria === 'origens').linhas[0];

test('Possess com obra: a linha da origem leva a obra no motor e na build para colar', () => {
  const r = calcular(base({ id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Puella Magi Madoka Magica' }), dados);
  const l = linhaOrigem(r);
  assert.equal(l.obra, 'Puella Magi Madoka Magica');
  assert.deepEqual(l.companion, { nome: 'Kaname Madoka', tier: 6, obra: 'Puella Magi Madoka Magica' });
  const s = gerarBuildColar(r);
  assert.match(s, /\nOrigin\nPossess: Kaname Madoka, tier 6 from Puella Magi Madoka Magica -50 \[\d+\]\n/);
});

test('Substitute também mostra a obra; sem obra a linha fica como antes', () => {
  const sub = calcular(base({ id: 'origens/substitute', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' }), dados);
  assert.match(gerarBuildColar(sub), /\nSubstitute: Reimu Hakurei, tier 5 from Touhou Project -\d+ \[\d+\]\n/);
  const sem = calcular(base({ id: 'origens/possess', escolha: 'Kaname Madoka, tier 6' }), dados);
  assert.equal(linhaOrigem(sem).obra, undefined);
  assert.match(gerarBuildColar(sem), /\nPossess: Kaname Madoka, tier 6 -50 \[\d+\]\n/);
  assert.doesNotMatch(gerarBuildColar(sem), / from /);
});

test('origens sem personagem ignoram uma obra que sobrou no estado', () => {
  const r = calcular(base({ id: 'origens/drop-in', escolha: '', obra: 'Sobra' }), dados);
  assert.equal(linhaOrigem(r).obra, undefined);
  assert.doesNotMatch(gerarBuildColar(r), /Sobra/);
  assert.doesNotMatch(exportarTexto(base({ id: 'origens/drop-in', escolha: '', obra: 'Sobra' }), dados), /Sobra/);
});

test('texto do Builder: a obra vai e volta, e texto antigo sem obra ainda importa', () => {
  const e = base({ id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Puella Magi Madoka Magica' });
  const t1 = exportarTexto(e, dados);
  assert.match(t1, /- Possess \[Kaname Madoka, tier 6\] \| obra Puella Magi Madoka Magica \| custo 50/);
  const { estado } = importarTexto(t1, dados);
  assert.deepEqual(estado.origem, { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Puella Magi Madoka Magica' });
  assert.equal(exportarTexto(estado, dados), t1);

  const antigo = t1.replace(' | obra Puella Magi Madoka Magica', '');
  const velho = importarTexto(antigo, dados).estado;
  assert.deepEqual(velho.origem, { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6' });
  assert.equal(exportarTexto(velho, dados), antigo);
});

test('Interactive: o "from" do Possess vira a obra da origem', () => {
  const txt = 'Starting World: Touhou [DR 7]\nStarting budget 590\n\nOrigin\nFulana as Kaname Madoka (Possess) of T6 from Puella Magi Madoka Magica -50 [540]\n';
  const r = importarDoInteractive(txt, dados);
  assert.deepEqual(r.estado.origem, { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Puella Magi Madoka Magica' });
});

// Walk-In: o contractor é um personagem canônico. Nome, obra e tier ficam anotados; o tier não tem preço.
test('Walk-In com nome, obra e tier: custo 0 e build para colar "Walked-In as ... of T6 -0"', () => {
  const r = calcular(base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' }), dados);
  const l = linhaOrigem(r);
  assert.equal(l.custo, 0);
  assert.equal(l.obra, 'Hololive');
  assert.deepEqual(l.personagem, { nome: 'Gawr Gura', tier: 6, obra: 'Hololive' });
  assert.equal(l.companion, undefined);
  assert.match(gerarBuildColar(r), /\nWalked-In as Gawr Gura \(from Hololive\) of T6 -0 \[\d+\]\n/);
  // O mesmo personagem em tier 10 continua custando 0.
  assert.equal(linhaOrigem(calcular(base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 10', obra: 'Hololive' }), dados)).custo, 0);
});

test('Walk-In sem tier, sem obra ou sem nada: a linha se ajusta e saves antigos continuam iguais', () => {
  const soNome = calcular(base({ id: 'origens/walk-in', escolha: 'Reimu Hakurei', obra: 'Touhou Project' }), dados);
  assert.match(gerarBuildColar(soNome), /\nWalked-In as Reimu Hakurei \(from Touhou Project\) -0 \[\d+\]\n/);
  const semObra = calcular(base({ id: 'origens/walk-in', escolha: 'Reimu Hakurei, tier X' }), dados);
  assert.match(gerarBuildColar(semObra), /\nWalked-In as Reimu Hakurei of TX -0 \[\d+\]\n/);
  const semNada = calcular(base({ id: 'origens/walk-in', escolha: '' }), dados);
  assert.equal(linhaOrigem(semNada).custo, 0);
  assert.equal(linhaOrigem(semNada).personagem, undefined);
  assert.match(gerarBuildColar(semNada), /\nWalk-In free \[\d+\]\n/);
});

test('Walk-In: texto do Builder leva nome, tier e obra e volta igual; saves antigos continuam abrindo', () => {
  const e = base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' });
  const tx = exportarTexto(e, dados);
  assert.match(tx, /\n- Walk-In \[Gawr Gura, tier 6\] \| obra Hololive \| custo 0 \|/);
  assert.deepEqual(importarTexto(tx, dados).estado.origem, { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' });
  const antigo = exportarTexto(base({ id: 'origens/walk-in', escolha: '' }), dados);
  assert.deepEqual(importarTexto(antigo, dados).estado.origem, { id: 'origens/walk-in', escolha: '' });
  const soNome = exportarTexto(base({ id: 'origens/walk-in', escolha: 'Reimu Hakurei', obra: 'Touhou Project' }), dados);
  assert.deepEqual(importarTexto(soNome, dados).estado.origem, { id: 'origens/walk-in', escolha: 'Reimu Hakurei', obra: 'Touhou Project' });
});

test('Walk-In: obra é ignorada em origem sem personagem (Drop-In continua sem obra)', () => {
  const e = base({ id: 'origens/drop-in', escolha: '' });
  const tx = exportarTexto(e, dados).replace(/(\n- Drop-In[^\n]*?)( \| custo)/, '$1 | obra Qualquer$2');
  assert.equal(importarTexto(tx, dados).estado.origem.obra, undefined);
});

test('Walk-In: a tela da origem usa a busca de personagem, com tier e sem preço', async () => {
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.match(fonte, /op\.personagem === 'semPreco'\) \{\s*extra = camposDePersonagem\('origem', null, E\.origem, true\);/);
  assert.match(fonte, /else if \(op && op\.personagem === 'semPreco'\) html \+= camposDePersonagem\(chave, alvo, o, true\);/);
});
