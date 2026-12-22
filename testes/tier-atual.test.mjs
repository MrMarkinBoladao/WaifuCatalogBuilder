// Tier atual (Pessoas e tags): quem subiu de tier na história aparece como "T1 → T5" na build e no texto. É o tier
// efetivo no passo 3, que dá a venda (Sales); captura e compra seguem o tier do cadastro. Saves antigos, sem tier
// atual, mostram só o tier de antes.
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

test('sem venda, o tier atual não muda créditos nem saldo', () => {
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

test('a venda paga pelo tier atual (passo 3); a captura segue o tier do cadastro', () => {
  const vendida = (tierAtual) => {
    const e = estado(null);
    e.companions = [{ nome: 'Sora', obra: 'Kanon', tier: 1, entrada: 'captura', papel: 'companion', estado: 'vendida', ...(tierAtual != null ? { tierAtual } : {}) }];
    e.missoes[0].itens[0].estado = 'vendida';
    if (tierAtual != null) e.missoes[0].itens[0].tierAtual = 6;
    return e;
  };
  const sem = calcular(vendida(null), D);
  const com = calcular(vendida(10), D);
  const cps = (r) => r.blocos.find((b) => b.categoria === 'companions').linhas;
  const [sora, yuki] = cps(com);
  const [sora0, yuki0] = cps(sem);
  assert.equal(sora.ganho, sora0.ganho, 'captura igual');
  assert.equal(sora.tier, 1);
  const base = sora0.venda;
  assert.ok(sora.venda > base, 'venda maior pelo T10: ' + sora.venda + ' > ' + base);
  // Mesma conta que uma companion de tier 10 vendida, sem tier atual.
  const e10 = vendida(null);
  e10.companions[0].tier = 10;
  e10.missoes[0].itens[0].tier = 6;
  const [sora10, yuki6] = cps(calcular(e10, D));
  assert.equal(sora.venda, sora10.venda);
  assert.equal(sora.vendaImg, sora10.vendaImg);
  assert.equal(yuki.venda, yuki6.venda);
  assert.ok(yuki.venda > yuki0.venda);
  assert.equal(com.conferencia.ganhos - sem.conferencia.ganhos, (sora.venda - sora0.venda) + (yuki.venda - yuki0.venda));
  assert.match(gerarBuildColar(com), new RegExp('Sora\\(T1 → T10\\)\\[capture, sold\\] from Kanon \\+' + sora.ganho + ', sold \\+' + sora.venda));
});


// Contractor, parceiro da Couple's Account e equipe de My Friends: tier atual só aparece (passo 3); arquétipo,
// Defense Rebates e PvP usam o passo 1a e o Tier efetivo, como manda a regra.
import { ID_COUPLES_ACCOUNT, ID_MY_FRIENDS } from '../fonte/motor.js';

function estadoContractors(comAtual, extra) {
  const e = estadoMedio();
  e.origem = { id: 'origens/possess', escolha: 'Mika, tier 6', obra: 'Fate' };
  e.arquetipos = ['Angel'];
  if (extra === 'casal') {
    e.intensity.push(ID_COUPLES_ACCOUNT);
    e.origemParceiro = { nome: 'Ana', id: 'origens/possess', escolha: 'Rin, tier 5', obra: 'Fate', ...(comAtual ? { tierAtual: 7 } : {}) };
  }
  if (extra === 'amigos') {
    e.intensity.push(ID_MY_FRIENDS);
    e.equipe = [{ nome: 'Bruno', id: 'origens/possess', escolha: 'Saber, tier 7', obra: 'Fate', ...(comAtual ? { tierAtual: 9 } : {}) }, { nome: 'Caio', id: '', escolha: '' }];
  }
  if (comAtual) e.tierAtualContractor = 8;
  return e;
}

for (const extra of ['sozinho', 'casal', 'amigos']) {
  test('tier atual dos contractors (' + extra + '): aparece na build e no texto, sem mudar valores', () => {
    const sem = calcular(estadoContractors(false, extra), D);
    const com = calcular(estadoContractors(true, extra), D);
    assert.deepEqual(com.conferencia, sem.conferencia);
    assert.deepEqual(com.resumo.descontoArquetipo, sem.resumo.descontoArquetipo);
    assert.deepEqual(com.resumo.tiersDosContractors.contractor, { base: 6, atual: 8 });
    const b = gerarBuildColar(com);
    assert.match(b, /Contractor current tier: T6 → T8/);
    assert.doesNotMatch(gerarBuildColar(sem), /current tier/i);
    const txt = exportarTexto(estadoContractors(true, extra), D);
    const en = exportarTexto(estadoContractors(true, extra), D, { idioma: 'en' });
    assert.match(txt, /Tier atual do contractor: 8/);
    assert.match(en, /Contractor current tier: 8/);
    if (extra === 'casal') {
      assert.deepEqual(com.resumo.tiersDosContractors.parceiro, { base: 5, atual: 7 });
      assert.match(b, /SO current tier: T5 → T7/);
      assert.match(txt, /\| tier-atual 7/);
    }
    if (extra === 'amigos') {
      assert.match(b, /Current tier: T7 → T9/);
      assert.match(txt, /- Bruno \|.*tier-atual 9/);
    }
    for (const t of [txt, en]) {
      const e = importarTexto(t, D).estado;
      assert.equal(e.tierAtualContractor, 8);
      if (extra === 'casal') assert.equal(e.origemParceiro.tierAtual, 7);
      if (extra === 'amigos') { assert.equal(e.equipe[0].tierAtual, 9); assert.equal(e.equipe[1].tierAtual, undefined); }
    }
    const antigo = importarTexto(exportarTexto(estadoContractors(false, extra), D), D).estado;
    assert.equal(antigo.tierAtualContractor, undefined);
  });
}
