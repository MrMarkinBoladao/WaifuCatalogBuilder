// Paper Trail: cada cópia vale para uma pessoa da build (1/subject); com 10 cópias vale para todo o séquito.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, copiasPorPessoa } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const PT = 'outros-perks/paper-trail';
const linhas = (R) => R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === PT);
const avisos = (R) => R.avisos.filter((a) => /Paper Trail/.test(a.texto)).map((a) => a.texto);

function base() {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.companions = [
    { nome: 'Ana', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' },
    { nome: 'Bia', obra: 'Obra', tier: 2, entrada: 'captura', papel: 'companion', estado: 'no séquito' },
  ];
  return e;
}

test('os dados marcam o Paper Trail como cópia por pessoa, com 10 cópias para todo o séquito', () => {
  const op = JSON.parse(readFileSync(new URL('../dados/outros-perks.json', import.meta.url), 'utf8')).opcoes.find((o) => o.id === PT);
  assert.deepEqual(op.paraPessoa, { todosCom: 10 });
  assert.equal(calcular({ ...base(), compras: [{ id: PT }] }, D).porPessoa[PT].todosCom, 10);
});

test('cada cópia custa 1 e diz para quem é', () => {
  const e = base();
  e.compras = [{ id: PT, pessoa: 'contractor' }, { id: PT, pessoa: 'Ana' }];
  const R = calcular(e, D);
  assert.deepEqual(linhas(R).map((l) => [l.pessoa, l.custo]), [['contractor', 1], ['Ana', 1]]);
  assert.deepEqual(avisos(R), []);
  assert.deepEqual(R.porPessoa[PT].pessoas, [{ chave: 'contractor', n: 1 }, { chave: 'Ana', n: 1 }]);
});

test('cópias sem pessoa (saves de antes) contam no total e pedem dono', () => {
  const e = base();
  e.compras = [{ id: PT, quantidade: 3 }, { id: PT, pessoa: 'Ana' }];
  const R = calcular(e, D);
  const r = R.porPessoa[PT];
  assert.equal(r.total, 4);
  assert.equal(r.semPessoa, 3);
  assert.equal(r.todos, false);
  assert.deepEqual(avisos(R), ['Paper Trail: 3 cópia(s) sem pessoa. Diga para quem é cada uma.']);
  assert.equal(linhas(R).reduce((a, l) => a + l.custo, 0), 4);
});

test('com 10 cópias vale para todos; sem pessoa não pede dono, e o que passa de 10 é avisado', () => {
  const e = base();
  e.compras = [{ id: PT, quantidade: 10 }];
  let R = calcular(e, D);
  assert.equal(R.porPessoa[PT].todos, true);
  assert.deepEqual(avisos(R), []);
  e.compras = [{ id: PT, quantidade: 15 }];
  R = calcular(e, D);
  assert.deepEqual(avisos(R), ['Paper Trail: com 10 cópias já vale para todo o séquito; as 5 cópias a mais não mudam nada.']);
});

test('pessoa repetida e pessoa fora da build são avisadas', () => {
  const e = base();
  e.compras = [{ id: PT, pessoa: 'Ana' }, { id: PT, pessoa: 'ana' }, { id: PT, pessoa: 'Zoe' }];
  const R = calcular(e, D);
  assert.ok(avisos(R).includes('Paper Trail: Ana tem 2 cópias; uma por pessoa basta.'), avisos(R).join('\n'));
  assert.ok(avisos(R).includes('Paper Trail: Zoe não está na build.'));
});

test('copiasPorPessoa junta as cópias de cada pessoa e ignora outras opções', () => {
  const op = { id: PT, nome: 'Paper Trail', paraPessoa: { todosCom: 10 } };
  const r = copiasPorPessoa([{ id: PT, pessoa: 'Ana' }, { id: PT, quantidade: 2 }, { id: 'outros-perks/adoption' }, { id: PT, pessoa: 'ANA' }], op);
  assert.deepEqual([r.total, r.semPessoa, r.pessoas], [4, 2, [{ chave: 'Ana', n: 2 }]]);
});

test('o texto da build leva a pessoa de cada cópia e volta igual', () => {
  const e = base();
  e.compras = [{ id: PT, quantidade: 2 }, { id: PT, pessoa: 'Ana' }, { id: PT, pessoa: 'contractor' }];
  const txt = exportarTexto(e, D);
  assert.ok(/- Paper Trail x2 \|/.test(txt), txt);
  assert.ok(/- Paper Trail \| pessoa Ana \|/.test(txt));
  const volta = importarTexto(txt, D);
  const est = volta.estado || volta;
  assert.deepEqual(est.compras.filter((c) => c.id === PT), e.compras);
});

test('a build para colar diz para quem é cada cópia', () => {
  const e = base();
  e.compras = [{ id: PT, pessoa: 'Ana' }];
  const s = gerarBuildColar(calcular(e, D));
  assert.ok(/Paper Trail \(for Ana\)/.test(s), s);
});

test('avisos do Paper Trail em inglês', () => {
  definirIdioma('en');
  try {
    assert.equal(tm('Paper Trail: 3 cópia(s) sem pessoa. Diga para quem é cada uma.'), 'Paper Trail: 3 copy(ies) with no person. Say who each one is for.');
    assert.equal(tm('Paper Trail: Ana tem 2 cópias; uma por pessoa basta.'), 'Paper Trail: Ana has 2 copies; one per person is enough.');
    assert.equal(tm('Paper Trail: com 10 cópias já vale para todo o séquito; as 5 cópias a mais não mudam nada.'), 'Paper Trail: with 10 copies it already covers the whole retinue; the 5 extra copies change nothing.');
    assert.equal(tm('Paper Trail: Zoe não está na build.'), 'Paper Trail: Zoe is not in the build.');
  } finally {
    definirIdioma('pt');
  }
});

test('Adoption, Bifurcation e Canvas também são cópias por pessoa', () => {
  const e = base();
  e.compras = [
    { id: 'outros-perks/bifurcation', pessoa: 'Ana' },
    { id: 'outros-perks/adoption', pessoa: 'Bia' },
    { id: 'outros-perks/bifurcation', quantidade: 2 },
  ];
  const R = calcular(e, D);
  const bif = R.porPessoa['outros-perks/bifurcation'];
  assert.deepEqual([bif.total, bif.semPessoa, bif.todosCom], [3, 2, 10]);
  assert.equal(R.porPessoa['outros-perks/adoption'].todosCom, null);
  const lb = R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === 'outros-perks/bifurcation');
  assert.deepEqual(lb.map((l) => [l.pessoa, l.custo]).sort(), [[undefined, 30], ['Ana', 15]].sort());
  assert.ok(R.avisos.some((a) => a.texto === 'Bifurcation: 2 cópia(s) sem pessoa. Diga para quem é cada uma.'));
  const canvas = JSON.parse(readFileSync(new URL('../dados/bindings.json', import.meta.url), 'utf8')).opcoes.find((o) => o.id === 'bindings/canvas');
  assert.deepEqual(canvas.paraPessoa, { todosCom: 10 });
});

test('Added Potential: cada compra é de uma pessoa, e o mesmo poder em 10 pessoas vale para o resto do séquito', () => {
  const AP = 'outros-perks/added-potential';
  const e = base();
  e.compras = [{ id: AP, escolha: 'Quirk' }, { id: AP, pessoa: 'Ana', escolha: 'Magecraft' }, { id: AP, pessoa: 'ana', escolha: 'magecraft' }];
  let R = calcular(e, D);
  const av = R.avisos.map((a) => a.texto);
  assert.ok(av.includes('Added Potential (Quirk): falta dizer para quem é.'), av.join('\n'));
  assert.ok(av.some((x) => /Added Potential \(Magecraft\): ana já tem esse poder em outra compra/.test(x)), av.join('\n'));
  const nomes = Array.from({ length: 10 }, (_, i) => 'P' + i);
  e.companions = nomes.map((nome) => ({ nome, obra: 'O', tier: 1, entrada: 'captura', papel: 'companion', estado: 'no séquito' }));
  e.compras = nomes.map((pessoa) => ({ id: AP, pessoa, escolha: 'Ki' }));
  R = calcular(e, D);
  assert.ok(R.avisos.some((a) => a.texto === 'Added Potential (Ki): 10 pessoas já têm esse poder, então o resto do séquito ganha de graça.'));
  assert.deepEqual(R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === AP).map((l) => l.pessoa), nomes);
});

test('Power Swap: dá para comprar para mais de uma pessoa, e o texto leva a pessoa', () => {
  const PS = 'outros-perks/power-swap';
  const e = base();
  e.compras = [
    { id: PS, pessoa: 'contractor', escolha: 'Goku, tier 9', swap: { de: 2, para: 9, situacao: 'nova' } },
    { id: PS, pessoa: 'Ana', escolha: 'Rias, tier 7', swap: { de: 3, para: 7, situacao: 'comprada' } },
  ];
  const R = calcular(e, D);
  const ls = R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === PS);
  assert.deepEqual(ls.map((l) => l.pessoa), ['contractor', 'Ana']);
  assert.ok(!R.avisos.some((a) => a.etiqueta === 'ERRO' && /Power Swap/.test(a.texto)), R.avisos.map((a) => a.texto).join('\n'));
  const volta = importarTexto(exportarTexto(e, D), D);
  assert.deepEqual((volta.estado || volta).compras.filter((c) => c.id === PS).map((c) => c.pessoa), ['contractor', 'Ana']);
});

test('Warranty Plan no À la carte e no Expiring Warranty: uma cópia por pessoa, e no Expiring a mesma pessoa pode ter várias', () => {
  const WP = 'outros-perks/warranty-plan';
  const e = base();
  e.intensity = ['intensity/a-la-carte'];
  e.compras = [{ id: WP, pessoa: 'Ana' }, { id: WP, pessoa: 'Ana' }, { id: WP, quantidade: 2 }];
  let R = calcular(e, D);
  const r = R.porPessoa[WP];
  assert.deepEqual([r.total, r.semPessoa, r.todosCom], [4, 2, null]);
  assert.ok(R.avisos.some((a) => a.texto === 'Warranty Plan: Ana tem 2 cópias; uma por pessoa basta.'));
  assert.deepEqual(R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === WP).map((l) => l.custo), [40, 40, 80]);
  e.intensity = ['intensity/expiring-warranty'];
  R = calcular(e, D);
  assert.ok(!R.avisos.some((a) => /uma por pessoa basta/.test(a.texto)));
  const volta = importarTexto(exportarTexto(e, D), D);
  assert.deepEqual((volta.estado || volta).compras.filter((c) => c.id === WP), e.compras);
});
