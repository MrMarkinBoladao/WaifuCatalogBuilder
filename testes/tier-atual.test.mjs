// Tier atual (Pessoas e tags): quem subiu de tier na história aparece como "T1 → T5" na build e no texto, sem mudar
// créditos de captura, compra ou venda. Saves antigos, sem tier atual, mostram só o tier de antes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, rotuloDeTiers, rotuloTierGanho, tierAtualValido } from '../fonte/motor.js';
import { exportarTexto, importarTexto, textoEmIngles } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function estado(tierAtual) {
  const e = estadoMedio();
  e.companions = [
    { nome: 'Sora', obra: 'Kanon', tier: 1, entrada: 'captura', papel: 'companion', estado: 'no séquito', ...(tierAtual != null ? { tierAtual } : {}) },
    { nome: 'Mai', obra: 'Kanon', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito', ...(tierAtual != null ? { tierAtual: 6 } : {}) },
  ];
  e.missoes = [{ nome: 'Resgate', local: 'Kanto', escopo: 'quick', situacao: 'concluida', creditos: 10, itens: [{ tipo: 'companion', nome: 'Yuki', obra: 'Kanon', tier: 2, ...(tierAtual != null ? { tierAtual: 4 } : {}) }] }];
  return e;
}

test('rotuloDeTiers junta os tiers sem repetir', () => {
  assert.equal(rotuloDeTiers(1), 'T1');
  assert.equal(rotuloDeTiers(1, 5), 'T1 → T5');
  assert.equal(rotuloDeTiers(1, 1), 'T1');
  assert.equal(rotuloDeTiers(9, 10, null), 'T9 → T10');
  assert.equal(rotuloDeTiers(9, 10, 'X'), 'T9 → T10 → TX');
  assert.equal(rotuloDeTiers(null), 'T?');
  assert.equal(rotuloTierGanho({ tier: 2, tierAtual: 4 }), 'T2 → T4');
  assert.equal(rotuloTierGanho({ tier: 10, tierOriginal: 9 }), 'T9 → T10');
  assert.equal(tierAtualValido({ tierAtual: 3 }, 3), null);
  assert.equal(tierAtualValido({ tierAtual: '5' }, 1), 5);
});

test('o tier atual não muda créditos nem saldo', () => {
  const sem = calcular(estado(null), D);
  const com = calcular(estado(5), D);
  assert.deepEqual(com.conferencia, sem.conferencia);
  const cps = (r) => r.blocos.find((b) => b.categoria === 'companions').linhas;
  const ls = cps(com);
  const lsSem = cps(sem);
  ls.forEach((l, i) => {
    for (const k of ['ganho', 'ganhoImg', 'custo', 'custoImg', 'venda', 'saldo', 'tier']) assert.equal(l[k], lsSem[i][k], l.nome + ' ' + k);
  });
  assert.equal(ls.find((l) => l.nome === 'Sora').tierAtual, 5);
  assert.equal(lsSem.find((l) => l.nome === 'Sora').tierAtual, undefined);
});

test('a build para colar mostra tier original → atual', () => {
  const b = gerarBuildColar(calcular(estado(5), D));
  assert.match(b, /Sora\(T1 → T5\)/);
  assert.match(b, /Mai\(T3 → T6\)/);
  assert.match(b, /Yuki\(T2 → T4\)/);
  const antiga = gerarBuildColar(calcular(estado(null), D));
  assert.match(antiga, /Sora\(T1\)/);
  assert.doesNotMatch(antiga, /→ T5/);
});

test('o texto completo guarda o tier atual e volta igual, em português e em inglês', () => {
  const txt = exportarTexto(estado(5), D);
  assert.match(txt, /- Sora \|.*\| tier-atual 5/);
  assert.match(txt, /atual T4/);
  const en = exportarTexto(estado(5), D, { idioma: 'en' });
  assert.ok(textoEmIngles(en));
  for (const t of [txt, en]) {
    const e = importarTexto(t, D).estado;
    assert.equal(e.companions.find((c) => c.nome === 'Sora').tierAtual, 5);
    assert.equal(e.companions.find((c) => c.nome === 'Mai').tierAtual, 6);
    assert.equal(e.missoes[0].itens.find((it) => it.nome === 'Yuki').tierAtual, 4);
  }
  assert.match(en, /current-tier 5/);
  assert.match(en, /current T4/);
  const antigo = importarTexto(exportarTexto(estado(null), D), D).estado;
  assert.equal(antigo.companions[0].tierAtual, undefined);
});

test('no texto do Interactive, "Nome(T1 → T5)" volta com tier 1 e tier atual 5; sem seta fica como antes', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const txt = 'Starting World: Kanto [Canon]\nStarting budget 100\n\nCompanions bought -2 [98]\nLevy McGarden(T1 → T5)[buy] from Fairy Tail\nToujou Kirumi(T2)[buy] from Danganronpa\n';
  const e = importarDoInteractive(txt, D).estado;
  assert.equal(e.companions[0].nome, 'Levy McGarden');
  assert.equal(e.companions[0].tier, 1);
  assert.equal(e.companions[0].tierAtual, 5);
  assert.equal(e.companions[0].obra, 'Fairy Tail');
  assert.equal(e.companions[1].tier, 2);
  assert.equal(e.companions[1].tierAtual, undefined);
});
