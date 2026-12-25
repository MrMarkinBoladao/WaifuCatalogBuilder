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
  assert.match(s, /\nOrigin\nYou as Kaname Madoka \(Possess\) of T6 from Puella Magi Madoka Magica -50 \[\d+\]\n/);
});

test('Substitute também mostra a obra; sem obra a linha fica como antes', () => {
  const sub = calcular(base({ id: 'origens/substitute', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' }), dados);
  assert.match(gerarBuildColar(sub), /\nYou as Reimu Hakurei \(Substitute\) of T5 from Touhou Project -\d+ \[\d+\]\n/);
  const sem = calcular(base({ id: 'origens/possess', escolha: 'Kaname Madoka, tier 6' }), dados);
  assert.equal(linhaOrigem(sem).obra, undefined);
  assert.match(gerarBuildColar(sem), /\nYou as Kaname Madoka \(Possess\) of T6 -50 \[\d+\]\n/);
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
// Na build para colar, todas as origens no mesmo molde: "Gawr Gura (Walk-In) of T6 from Hololive -0".
test('Walk-In com nome, obra e tier: custo 0 e build para colar "Gawr Gura (Walk-In) of T6 from ... -0"', () => {
  const r = calcular(base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' }), dados);
  const l = linhaOrigem(r);
  assert.equal(l.custo, 0);
  assert.equal(l.obra, 'Hololive');
  assert.equal(l.companion, undefined);
  assert.match(gerarBuildColar(r), /\nOrigin\nGawr Gura \(Walk-In\) of T6 from Hololive -0 \[\d+\]\n/);
  // O mesmo personagem em tier 10 continua custando 0.
  assert.equal(linhaOrigem(calcular(base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 10', obra: 'Hololive' }), dados)).custo, 0);
});

test('Origens no mesmo molde: sem obra, com nome do contractor, Drop-In e Walk-In sem tier', () => {
  const semObra = calcular(base({ id: 'origens/walk-in', escolha: 'Reimu Hakurei, tier X' }), dados);
  assert.match(gerarBuildColar(semObra), /\nReimu Hakurei \(Walk-In\) of TX -0 \[\d+\]\n/);
  const comNome = base({ id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' });
  comNome.contractor = 'Alex';
  assert.match(gerarBuildColar(calcular(comNome, dados)), /\nGawr Gura \(Walk-In\) of T6 from Hololive -0 \[\d+\]\n/);
  const possessNome = base({ id: 'origens/possess', escolha: 'Kafka, tier 8' });
  possessNome.contractor = 'Alex';
  assert.match(gerarBuildColar(calcular(possessNome, dados)), /\nAlex as Kafka \(Possess\) of T8 -200 \[\d+\]\n/);
  assert.match(gerarBuildColar(calcular(base({ id: 'origens/drop-in', escolha: '' }), dados)), /\nOrigin\nYou \(Drop-In\) free \[\d+\]\n/);
  // Walk-In sem tier, ou sem personagem: o mesmo molde, sem o tier.
  const soNome = calcular(base({ id: 'origens/walk-in', escolha: 'Reimu Hakurei', obra: 'Touhou Project' }), dados);
  assert.match(gerarBuildColar(soNome), /\nReimu Hakurei \(Walk-In\) from Touhou Project -0 \[\d+\]\n/);
  const semNada = calcular(base({ id: 'origens/walk-in', escolha: '' }), dados);
  assert.equal(linhaOrigem(semNada).custo, 0);
  assert.match(gerarBuildColar(semNada), /\nOrigin\nYou \(Walk-In\) -0 \[\d+\]\n/);
});

test('Origens no mesmo molde voltam pelo importador do Interactive', () => {
  for (const origem of [
    { id: 'origens/walk-in', escolha: 'Reimu Hakurei', obra: 'Touhou Project' },
    { id: 'origens/walk-in', escolha: '' },
    { id: 'origens/extra', escolha: 'Padrão (tier 2)' },
    { id: 'origens/extra', escolha: 'Copper-star (tier 4)' },
    { id: 'origens/extra', escolha: 'Silver-star (tier 7)' },
    { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' },
    { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Puella Magi Madoka Magica' },
    { id: 'origens/substitute', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' },
    { id: 'origens/drop-in', escolha: '' },
  ]) {
    const texto = gerarBuildColar(calcular(base(origem), dados));
    assert.deepEqual(importarDoInteractive(texto, dados).estado.origem, origem, origem.id + ' ' + origem.escolha);
  }
});

test('Extra: a linha diz de quem é, o nível e o tier; em inglês o nível sai traduzido', () => {
  const r = calcular(base({ id: 'origens/extra', escolha: 'Copper-star (tier 4)' }), dados);
  assert.match(gerarBuildColar(r), /\nOrigin\nYou \(Extra, Copper-star\) of T4 -10 \[\d+\]\n/);
  const e = base({ id: 'origens/extra', escolha: 'Padrão (tier 2)' });
  e.contractor = 'Amanda Abelae';
  const s = gerarBuildColar(calcular(e, dados));
  assert.match(s, /\nAmanda Abelae \(Extra, Padrão\) of T2 -2 \[\d+\]\n/);
  const en = gerarBuildColar(calcular(e, dados), { idioma: 'en', tmExato: (x) => (x === 'Padrão (tier 2)' ? 'Standard (tier 2)' : x) });
  assert.match(en, /\nAmanda Abelae \(Extra, Standard\) of T2 -2 \[\d+\]\n/);
  // A importação lê o nível em inglês, sem aviso de escolha a refazer.
  const imp = importarDoInteractive(en, dados);
  assert.deepEqual(imp.estado.origem, { id: 'origens/extra', escolha: 'Padrão (tier 2)' });
  assert.equal(imp.estado.contractor, 'Amanda Abelae');
  assert.ok(!imp.avisos.includes('extra'));
});

test('Origens no formato antigo da build de colar continuam voltando pela importação', () => {
  const antigo = (linha) => importarDoInteractive('Starting World: Touhou [DR 7]\nStarting budget 590\n\nOrigin\n' + linha + '\n', dados).estado;
  assert.deepEqual(antigo('Walked-In as Gawr Gura of T6 from Hololive -0 [590]').origem, { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' });
  assert.deepEqual(antigo('Dropped-In free [590]').origem, { id: 'origens/drop-in', escolha: '' });
  const comNome = antigo('Alex: Dropped-In free [590]');
  assert.deepEqual(comNome.origem, { id: 'origens/drop-in', escolha: '' });
  assert.equal(comNome.contractor, 'Alex');
  assert.deepEqual(antigo('Extra: Copper-star (tier 4) -10 [580]').origem, { id: 'origens/extra', escolha: 'Copper-star (tier 4)' });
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
  assert.match(fonte, /op\.personagem === 'semPreco'\) \{\s*extra = camposDePersonagem\('origem', null, E\.origem, true\)( \+ perksDaOrigem\('origem'\))?;/);
  assert.match(fonte, /else if \(op && op\.personagem === 'semPreco'\) html \+= camposDePersonagem\(chave, alvo, o, true\)( \+ \(alvo === 'par' \? perksDaOrigem\('par'\) : ''\))?;/);
});
