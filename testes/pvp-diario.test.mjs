// Diário de PvP: prêmios, apostas, capturas, clones, Heritage do Arranged PvP, perdas e o texto da build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, recompensasDePvp, estadoVazio, podarRebates } from '../fonte/motor.js';
import { renderizar, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { premioDeArranjada, apostaDoContractor, calcularValoresPvp } from '../fonte/pvp.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { estadoMedio } from './exemplos.mjs';

const D = carregarDados();
const ORB_VERMELHO = { id: 'servicos-e-missoes/red-eye-orb' };

function base() {
  const e = estadoMedio();
  e.chargenEncerrado = true;
  return e;
}
const bloco = (r) => r.blocos.find((b) => b.categoria === 'batalhas-pvp');
const textos = (r) => r.avisos.map((a) => a.texto);

test('estado novo começa sem lutas, e texto antigo com "Diário de PvP: ligado" ainda importa', () => {
  const e = estadoVazio();
  assert.deepEqual(e.batalhasPvp, []);
  const txt = renderizar(calcular(base(), D), D).replace('## Conferência', '## PvP\nDiário de PvP: ligado\n\n## Conferência');
  const { estado } = importarTexto(txt, D);
  assert.equal(estado.pvp, null);
  assert.ok(!('pvpNaHistoria' in estado));
});

test('só a vitória paga o prêmio; a aposta da partida arranjada sai sempre', () => {
  const e = base();
  const antes = calcular(e, D).conferencia.saldoFinal;
  e.batalhasPvp = [
    { nome: 'Defesa', tipo: 'invadido', resultado: 'vitoria', creditos: 40 },
    { nome: 'Invasão', tipo: 'invasao', resultado: 'derrota', creditos: 90 },
    { nome: 'Arena', tipo: 'arranjada', resultado: 'derrota', aposta: 20, creditos: 120 },
    { nome: 'Ainda lutando', tipo: 'duelo', resultado: 'andamento', aposta: 15, creditos: 50 },
    { nome: 'Aposta fora de lugar', tipo: 'aliado', resultado: 'vitoria', aposta: 99, creditos: 10 },
  ];
  const r = calcular(e, D);
  const b = bloco(r);
  assert.deepEqual(b.linhas.map((l) => [l.ganho, l.aposta]), [[40, 0], [0, 0], [0, 20], [0, 15], [10, 0]]);
  assert.deepEqual(b.subtotal, { gastos: 35, ganhos: 50 });
  assert.equal(r.conferencia.saldoFinal, antes + 50 - 35);
});

test('capturas e clones da vitória entram como companions de graça; derrota não traz ninguém', () => {
  const e = base();
  e.compras.push(ORB_VERMELHO);
  e.batalhasPvp = [
    { nome: 'Defesa', tipo: 'invadido', resultado: 'vitoria' },
    { nome: 'Revanche', tipo: 'contra-invasao', resultado: 'vitoria', creditos: 30, itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6 }] },
    { nome: 'Arena', tipo: 'arranjada', resultado: 'derrota', itens: [{ tipo: 'companion', nome: 'Rias', obra: 'DxD', tier: 7 }] },
  ];
  assert.deepEqual(recompensasDePvp(e).companions.map((c) => c.nome), ['Akeno']);
  const r = calcular(e, D);
  const akeno = r.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Akeno');
  assert.equal(akeno.entrada, 'gratis');
  assert.equal(akeno.gratisDe, 'PvP: Revanche');
  assert.equal(akeno.custo, 0);
  assert.equal(akeno.ganho, 0, 'capturado de outro contractor não paga captura');
  assert.ok(textos(r).some((t) => /Arena: só quem vence fica com capturas e clones/.test(t)));
  assert.ok(!textos(r).some((t) => /Red Eye Orb/.test(t)), 'com o orb não há aviso');
});

test('capturado em PvP vende pelo valor normal', () => {
  const e = base();
  e.batalhasPvp = [{ nome: 'Revanche', tipo: 'invasao', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6, estado: 'vendida' }] }];
  const r = calcular(e, D);
  const akeno = r.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Akeno');
  assert.ok(akeno.venda > 0);
});

test('avisos: orbs, contra-invasão sem defesa, dívida no Arranged PvP, chargen aberto', () => {
  const e = base();
  e.chargenEncerrado = false;
  e.batalhasPvp = [
    { nome: 'A', tipo: 'contra-invasao', resultado: 'vitoria' },
    { nome: 'B', tipo: 'aliado', resultado: 'vitoria' },
    { nome: 'C', tipo: 'duelo', resultado: 'derrota' },
    { nome: 'D', tipo: 'invadido', resultado: 'derrota' },
  ];
  const t = textos(calcular(e, D));
  assert.ok(t.some((x) => /^PvP A: invadir exige o Red Eye Orb/.test(x)));
  assert.ok(t.some((x) => /^PvP A: contra-invasão é de quem defendeu/.test(x)));
  assert.ok(t.some((x) => /^PvP B: atender um chamado exige o White Eye Orb/.test(x)));
  assert.ok(t.some((x) => /^PvP C: desafiar alguém exige o Blue Eye Orb/.test(x)));
  assert.ok(t.some((x) => /^PvP D: só é alvo de invasão quem tem o Red Eye Orb/.test(x)));
  assert.ok(t.some((x) => /^PvP acontece depois da criação/.test(x)));
  // Nah, I'd Win deixa o mundo como alvo de invasão
  e.intensity = e.intensity.filter((x) => !x.includes('is-there-anybody')).concat(['intensity/nah-id-win']);
  assert.ok(!textos(calcular(e, D)).some((x) => /^PvP D:/.test(x)));
  // dívida antes da partida
  const f = base();
  f.batalhasPvp = [{ nome: 'Primeira', tipo: 'arranjada', resultado: 'derrota', aposta: 500 }, { nome: 'Arena', tipo: 'arranjada', resultado: 'derrota', aposta: 10 }];
  assert.ok(textos(calcular(f, D)).some((x) => /^PvP Arena: em dívida não se entra em Arranged PvP/.test(x)));
});

test('partida arranjada: um clone só, e Heritage no lugar dele só com Ancestral Diversity', () => {
  const e = base();
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'X', tier: 3 }, { tipo: 'perk', id: 'heritages/dragon-heart' }] }];
  const t = textos(calcular(e, D));
  assert.ok(t.some((x) => /fica com um clone só/.test(x)));
  assert.ok(t.some((x) => /exige a Intensity Ancestral Diversity/.test(x)));
});

test('raiz de Heritage ganha no Arranged PvP entra de graça e não conta no limite do Ancestral Diversity', () => {
  const e = base();
  e.intensity.push('intensity/ancestral-diversity');
  e.compras.push({ id: 'heritages/its-alive' });
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', creditos: 10, itens: [{ tipo: 'perk', id: 'heritages/dragon-heart' }] }];
  const r = calcular(e, D);
  const linha = r.blocos.find((b) => b.categoria === 'heritages').linhas.find((l) => l.op && l.op.id === 'heritages/dragon-heart');
  assert.equal(linha.gratisDe, 'PvP: Arena');
  assert.equal(linha.custo, 0);
  assert.ok(!textos(r).some((x) => /raízes de Heritage, mas só/.test(x)), textos(r).join('\n'));
  // comprada, a segunda raiz estoura o limite
  const f = base();
  f.intensity.push('intensity/ancestral-diversity');
  f.compras.push({ id: 'heritages/its-alive' }, { id: 'heritages/dragon-heart' });
  assert.ok(textos(calcular(f, D)).some((x) => /raízes de Heritage, mas só/.test(x)));
});

test('quem o invasor levou: aviso enquanto a pessoa continua no séquito, e situação "levada" sem desconto', () => {
  const e = base();
  e.batalhasPvp = [{ nome: 'Defesa', tipo: 'invadido', resultado: 'derrota', perdas: ['Sora Exemplo'] }];
  assert.ok(textos(calcular(e, D)).some((x) => /Sora Exemplo foi levada pelo invasor/.test(x)));
  e.companions[0].estado = 'levada';
  assert.ok(!textos(calcular(e, D)).some((x) => /foi levada pelo invasor/.test(x)));
  // vitória da defesa: as perdas não valem e não avisam
  e.companions[0].estado = 'no séquito';
  e.batalhasPvp[0].resultado = 'vitoria';
  assert.ok(!textos(calcular(e, D)).some((x) => /levada/.test(x)));
});

test('o diário volta igual pelo texto, com as anotações e as quebras de linha', () => {
  const e = base();
  e.batalhasPvp = [
    { nome: 'Defesa | 1', tipo: 'invadido', resultado: 'derrota', local: 'DxD', quando: 'Dia 40', oponente: 'Kai', perdas: ['Sora Exemplo'], aliados: 'Ana', lutaram: 'Sora e eu', baixas: 'Sora', conheceu: 'Kai e Mina', notas: 'Ele usa gelo.\nVolta logo.' },
    { nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', estilo: 'domination', aposta: 20, creditos: 120, itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6 }], outras: 'troféu' },
  ];
  const txt = renderizar(calcular(e, D), D);
  assert.match(txt, /## PvP Rewards\n- Defesa \/ 1 \| tipo invadido \| resultado derrota \| local DxD \| quando Dia 40 \| oponente Kai \| perda Sora Exemplo \| aliados Ana/);
  assert.match(txt, /notas Ele usa gelo\. ¶ Volta logo\./);
  const { estado } = importarTexto(txt, D);
  assert.equal(estado.pvp, null);
  assert.equal(estado.batalhasPvp[0].notas, 'Ele usa gelo.\nVolta logo.');
  assert.deepEqual(estado.batalhasPvp[1].itens, [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6, papel: 'companion' }]);
  assert.ok(!estado.companions.some((c) => c.nome === 'Akeno'), 'o clone vem da linha da luta, não de Companions');
  assert.equal(renderizar(calcular(estado, D), D), txt);
});

test('build de colar: luta em inglês, sem as anotações', () => {
  const e = base();
  e.batalhasPvp = [
    { nome: 'Defesa', tipo: 'invadido', resultado: 'derrota', oponente: 'Kai', local: 'DxD', perdas: ['Sora Exemplo'], notas: 'segredo do autor' },
    { nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', estilo: 'king-of-the-hill', aposta: 20, creditos: 120, itens: [{ tipo: 'companion', nome: 'Akeno', obra: 'DxD', tier: 6 }] },
  ];
  e.companions[0].estado = 'levada';
  const txt = gerarBuildColar(calcular(e, D));
  assert.match(txt, /PvP Rewards\n#1 Invasion of your world by Kai: lost \[\d+\]\n  World: DxD\n  Taken from you: Sora Exemplo\n\n#2 Arena \(Arranged match\): won \[\d+\]\n  Mode: king of the hill\n  Credits: \+120 prize, -20 wager\n  Clone: Akeno\(T6\) from DxD\n/);
  assert.match(txt, /Akeno\(T6\)\[clone\] from DxD free \(from PvP: Arena\) \[\d+\]/);
  assert.match(txt, /Sora Exemplo\(T5\)\[buy, Taken in PvP\]/);
  assert.ok(!txt.includes('segredo do autor'));
});

test('contas do documento: prêmio da partida arranjada e a sua aposta', () => {
  assert.deepEqual(premioDeArranjada(80, 1), { total: 120, cada: 120 });
  assert.deepEqual(premioDeArranjada(85, 2), { total: 127, cada: 63 });
  assert.equal(apostaDoContractor(200), 20);
  assert.equal(apostaDoContractor(233), 25);
});

test('em inglês, os avisos do diário de PvP saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const e = base();
    e.chargenEncerrado = false;
    e.batalhasPvp = [
      { nome: 'G', tipo: 'arranjada', resultado: 'derrota', aposta: 900 },
      { nome: 'A', tipo: 'contra-invasao', resultado: 'vitoria', itens: [{ tipo: 'perk', id: 'heritages/dragon-heart' }] },
      { nome: 'B', tipo: 'aliado', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Z', tier: 3 }], perdas: ['Q'] },
      { nome: 'C', tipo: 'duelo', resultado: 'derrota', itens: [{ tipo: 'companion', nome: 'Y', tier: 3 }] },
      { nome: 'D', tipo: 'invadido', resultado: 'derrota', perdas: ['Sora Exemplo'], itens: [{ tipo: 'companion', nome: 'W', tier: 3 }] },
      { nome: 'E', tipo: 'arranjada', resultado: 'vitoria', aposta: 5, itens: [{ tipo: 'companion', nome: 'V', tier: 3 }, { tipo: 'perk', id: 'heritages/ascension' }] },
      { nome: 'F', tipo: 'outro', resultado: 'vitoria', itens: [{ tipo: 'perk', id: 'talents/athletic-talent' }, { tipo: 'perk', id: 'nao/existe' }] },
    ];
    const R = calcular(e, D);
    const pvp = R.avisos.filter((a) => /PvP/.test(a.texto));
    assert.ok(pvp.length >= 12, pvp.length + ' avisos');
    const PT = /\b(não|só|exige|quem|luta|está|aponta|veio|marque|dívida|séquito)\b/i;
    for (const a of pvp) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
  } finally {
    definirIdioma('pt');
  }
});

test('build de colar: "free" uma vez só, e luta de nome automático sai com o tipo em inglês', () => {
  const e = base();
  e.missoes = [{ nome: 'Salvar a Rias', situacao: 'concluida', creditos: 10, itens: [{ tipo: 'companion', nome: 'Rias', obra: 'DxD', tier: 7 }] }];
  e.companions.push({ nome: 'Gratuita', obra: 'O', tier: 3, entrada: 'gratis', papel: 'companion', estado: 'no séquito' });
  e.batalhasPvp = [
    { nome: 'Arranged PvP (partida pelo app)', tipo: 'arranjada', resultado: 'vitoria', local: 'SCP Foundation', estilo: 'regicide', aposta: 125, creditos: 375, itens: [{ tipo: 'companion', nome: 'Argento Vampir', obra: 'Vampira', tier: 7 }] },
    { nome: 'Defesa contra Kai', tipo: 'invadido', resultado: 'vitoria', oponente: 'Kai' },
    { nome: 'Invasão contra Kai', tipo: 'contra-invasao', resultado: 'vitoria', oponente: 'Kai', itens: [{ tipo: 'companion', nome: 'Mina', obra: 'X', tier: 4 }] },
  ];
  const txt = gerarBuildColar(calcular(e, D));
  assert.match(txt, /Argento Vampir\(T7\)\[clone\] from Vampira free \(from PvP: Arranged match\) \[\d+\]/);
  assert.match(txt, /Mina\(T4\)\[captured\] from X free \(from PvP: Counter-invasion vs Kai\)/);
  assert.match(txt, /Rias\(T7\)\[mission reward\] from DxD free \(from Mission: Salvar a Rias\)/);
  assert.match(txt, /Gratuita\(T3\) from O free \[/);
  assert.match(txt, /\n#1 Arranged match: won \[\d+\]\n  World: SCP Foundation \(regicide\)\n  Credits: \+375 prize, -125 wager\n  Clone: Argento Vampir\(T7\) from Vampira\n/);
  assert.match(txt, /\n#2 Invasion of your world by Kai: won \[\d+\]\n/);
  for (const linha of txt.split('\n')) assert.ok((linha.match(/\bfree\b/g) || []).length <= 1, linha);
  const lutas = txt.slice(txt.indexOf('Companions'), txt.indexOf('Final balance'));
  assert.ok(!/partida|pelo app|contra Kai/.test(lutas), 'nada em português nas lutas: ' + lutas);
});

test('apagar a luta tira o clone dos descontos de Defense, sem erro', () => {
  const e = base();
  e.compras.push({ id: 'defenses/environmental-defense', rebates: ['Argento Vampir'] }, { id: 'defenses/creature-defense', rebates: ['Argento Vampir', 'Sora Exemplo'], rebatesTirados: ['argento vampir'] });
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Argento Vampir', obra: 'X', tier: 7 }] }];
  const pessoas = (est) => ['contractor', ...est.companions.map((c) => c.nome), ...recompensasDePvp(est).companions.map((c) => c.nome)];
  assert.equal(podarRebates(e.compras, pessoas(e)), false, 'com a luta, nada sai');
  e.batalhasPvp = [];
  const erro = (est) => calcular(est, D).avisos.filter((a) => /desconto de Defense de/.test(a.texto));
  assert.equal(erro(e).length, 2);
  assert.equal(podarRebates(e.compras, pessoas(e)), true);
  assert.equal(erro(e).length, 0);
  assert.deepEqual(e.compras.find((c) => c.id === 'defenses/creature-defense').rebates, ['Sora Exemplo']);
  assert.ok(!('rebatesTirados' in e.compras.find((c) => c.id === 'defenses/creature-defense')));
  assert.ok(!('rebates' in e.compras.find((c) => c.id === 'defenses/environmental-defense')));
  // quem só foi levada continua marcada (volta a dar desconto se voltar ao séquito)
  e.companions[0].estado = 'levada';
  assert.equal(podarRebates(e.compras, pessoas(e)), false);
});

test('clone do PvP e companion de missão contam no PvP Asset Value, e vendidos saem', () => {
  const e = base();
  const antes = calcularValoresPvp(calcular(e, D), e, D);
  e.missoes = [{ nome: 'Salvar a Rias', situacao: 'concluida', itens: [{ tipo: 'companion', nome: 'Rias', obra: 'DxD', tier: 7 }] }];
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Argento Vampir', obra: 'X', tier: 7 }] }];
  const p = calcularValoresPvp(calcular(e, D), e, D);
  const t7 = p.membros.find((m) => m.nome === 'Argento Vampir').valor;
  assert.ok(t7 > 0);
  assert.ok(p.membros.some((m) => m.nome === 'Rias' && m.conta));
  assert.equal(p.ativoTotal, antes.ativoTotal + 2 * t7);
  assert.equal(p.creditValue, antes.creditValue + 2 * t7);
  // vendido sai do séquito e do valor; a venda entra no saldo
  e.batalhasPvp[0].itens[0].estado = 'vendida';
  const r = calcular(e, D);
  assert.equal(calcularValoresPvp(r, e, D).ativoTotal, antes.ativoTotal + t7);
  assert.ok(r.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Argento Vampir').venda > 0);
});

test('vender, levar ou soltar quem estava nos descontos de Defense não gera aviso; ao voltar, o desconto volta', () => {
  const e = base();
  e.compras.push({ id: 'defenses/environmental-defense', rebates: ['Argento Vampir'] }, { id: 'defenses/stress-defense', rebates: ['Argento Vampir'] });
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', itens: [{ tipo: 'companion', nome: 'Argento Vampir', obra: 'X', tier: 7 }] }];
  const custo = (r) => r.blocos.find((b) => b.categoria === 'defenses').linhas.reduce((a, l) => a + l.custo, 0);
  const comDesconto = custo(calcular(e, D));
  for (const est of ['vendida', 'levada', 'morta', 'exilada', 'trocada']) {
    e.batalhasPvp[0].itens[0].estado = est;
    const r = calcular(e, D);
    assert.ok(!r.avisos.some((a) => /desconto/.test(a.texto)), est + ': ' + r.avisos.map((a) => a.texto).join(' | '));
    assert.ok(custo(r) > comDesconto, est + ': o desconto sai');
  }
  delete e.batalhasPvp[0].itens[0].estado;
  assert.equal(custo(calcular(e, D)), comDesconto, 'de volta ao séquito, o desconto volta');
});

test('build de colar: muitas lutas ficam em blocos curtos, uma linha em branco entre elas', () => {
  const e = base();
  e.batalhasPvp = Array.from({ length: 10 }, (_, k) => ({ nome: 'Luta ' + (k + 1), tipo: 'arranjada', resultado: k % 2 ? 'derrota' : 'vitoria', local: 'SCP', aposta: 10, creditos: 30 }));
  const txt = gerarBuildColar(calcular(e, D));
  const bloco = txt.slice(txt.indexOf('PvP Rewards\n'), txt.indexOf('\n\nFinal balance'));
  const lutas = bloco.split('\n\n');
  assert.equal(lutas.length, 10);
  for (const [k, l] of lutas.entries()) {
    assert.match(l, new RegExp('#' + (k + 1) + ' Luta ' + (k + 1) + ' \\(Arranged match\\): (won|lost) \\[-?\\d+\\]'));
    for (const linha of l.split('\n')) assert.ok(linha.length <= 70, linha);
  }
});

test('companion ganha editada: tier novo muda a venda, mestre e Waifu Perks vão e voltam pelo texto', () => {
  const e = base();
  e.chargenEncerrado = true;
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', creditos: 50, aposta: 10, itens: [{ tipo: 'companion', nome: 'Asuka', obra: 'Evangelion', tier: 3, papel: 'familiar', de: 'Rei' }] }];
  const venda = (est) => { const r = calcular(est, D); return r.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Asuka'); };
  e.batalhasPvp[0].itens[0].estado = 'vendida';
  const v3 = venda(e).venda;
  e.batalhasPvp[0].itens[0].tier = 7;
  const v7 = venda(e).venda;
  assert.ok(v7 > v3, 'a venda segue o tier novo: ' + v3 + ' → ' + v7);
  delete e.batalhasPvp[0].itens[0].estado;
  e.batalhasPvp[0].itens[0].tier = 3;
  e.batalhasPvp[0].itens[0].waifuPerks = ['Shikinami-Type'];
  const l = venda(e);
  assert.equal(l.tierFinal, 6, 'o Waifu Perk sobe o tier');
  assert.equal(l.de, 'Rei');
  const { estado } = importarTexto(renderizar(calcular(e, D), D), D);
  const it = estado.batalhasPvp[0].itens[0];
  assert.equal(it.de, 'Rei');
  assert.deepEqual(it.waifuPerks, ['Shikinami-Type']);
  assert.equal(estado.companions.length, e.companions.length, 'a ganha não vira companion comum');
});

test('tier com que a companion ganha veio: guardado no item, vai e volta pelo texto e aparece na build de colar', () => {
  const e = base();
  e.batalhasPvp = [{ nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', aposta: 10, creditos: 30, itens: [{ tipo: 'companion', nome: 'Alice', obra: 'Monster Girl Quest', tier: 10, tierOriginal: 9 }] }];
  const r = calcular(e, D);
  const colar = gerarBuildColar(r);
  assert.match(colar, /Clone: Alice\(T9 → T10\) from Monster Girl Quest/);
  const { estado } = importarTexto(renderizar(r, D), D);
  assert.equal(estado.batalhasPvp[0].itens[0].tierOriginal, 9);
  assert.equal(estado.batalhasPvp[0].itens[0].tier, 10);
});

test('dívida no Arranged PvP segue a ordem da história: compras depois do chargen ficam depois das lutas', () => {
  const e = base();
  e.foto = JSON.parse(JSON.stringify(e)); // fim do chargen
  const saldoChargen = calcular(e, D).conferencia.saldoFinal;
  // depois das lutas, compras que levariam o livro a negativo antes delas
  e.compras = e.compras.concat([{ id: 'servicos-e-missoes/red-eye-orb', quantidade: 1 }]);
  e.batalhasPvp = [
    { nome: 'Arena 1', tipo: 'arranjada', resultado: 'vitoria', creditos: 300, aposta: 10 },
    { nome: 'Arena 2', tipo: 'arranjada', resultado: 'vitoria', creditos: 300, aposta: 10 },
  ];
  // muita compra depois do chargen: o livro fica negativo antes das lutas, mas a história não
  e.emprestimo = 0;
  for (const id of ['outros-perks/warranty-plan', 'outros-perks/inexhaustible', 'outros-perks/pursued-by-a-bear']) if (!e.compras.some((c) => c.id === id)) e.compras.push({ id, quantidade: 1 });
  const r = calcular(e, D);
  const antes = r.blocos.filter((b) => b.categoria !== 'batalhas-pvp');
  assert.ok(saldoChargen < 340, 'o exemplo precisa ficar negativo no livro: ' + saldoChargen);
  assert.ok(!textos(r).some((x) => /em dívida não se entra/.test(x)), textos(r).join(' | '));
  // na história de verdade: o chargen terminou sem saldo e a primeira partida perdeu a aposta
  const f = base();
  f.foto = JSON.parse(JSON.stringify(f));
  f.batalhasPvp = [{ nome: 'Perdida', tipo: 'arranjada', resultado: 'derrota', aposta: saldoChargen + 50 }, { nome: 'Depois', tipo: 'arranjada', resultado: 'vitoria', creditos: 100, aposta: 10 }];
  assert.ok(textos(calcular(f, D)).some((x) => /^PvP Depois: em dívida não se entra em Arranged PvP \(saldo -50 /.test(x)), textos(calcular(f, D)).join(' | '));
});

test('build de colar na ordem da história: chargen, lutas, depois o que mudou depois do chargen, sem saldo negativo à toa', () => {
  const e = base();
  e.foto = JSON.parse(JSON.stringify(e));
  for (const id of ['outros-perks/warranty-plan', 'outros-perks/inexhaustible', 'servicos-e-missoes/red-eye-orb']) e.compras.push({ id, quantidade: 1 });
  e.batalhasPvp = [
    { nome: 'Arena', tipo: 'arranjada', resultado: 'vitoria', local: 'SCP', creditos: 315, aposta: 25, itens: [{ tipo: 'companion', nome: 'Tatsumaki', obra: 'One Punch Man', tier: 8, estado: 'vendida' }] },
    { nome: 'Jonas', tipo: 'invasao', resultado: 'vitoria', local: 'SCP', creditos: 1163 },
  ];
  const r = calcular(e, D);
  const txt = gerarBuildColar(r);
  const pos = (x) => txt.indexOf(x);
  assert.ok(pos('PvP Rewards') < pos('After chargen') && pos('After chargen') < pos('Warranty Plan'), txt);
  assert.ok(pos('Warranty Plan') > pos('#2 Jonas'), 'compra depois do chargen sai depois das lutas');
  const corpo = txt.slice(0, pos('Final balance'));
  const saldos = [...corpo.matchAll(/\[(-?\d+)\]/g)].map((m) => Number(m[1]));
  assert.ok(saldos.every((x) => x >= 0), 'nenhum saldo negativo: ' + saldos.join(', '));
  assert.equal(saldos[saldos.length - 1], r.conferencia.saldoFinal);
  assert.match(txt, /Tatsumaki\(T8\)\[clone, sold\].*sold \+\d+ \[\d+\]/);
  // sem foto, o texto fica na ordem do livro, como antes
  delete e.foto;
  assert.ok(!gerarBuildColar(calcular(e, D)).includes('After chargen'));
});
