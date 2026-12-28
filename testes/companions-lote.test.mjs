import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { linhaDeCompanionVazia, linhaColadaParaCompanion, linhasColadasParaCompanions, companionDaLinhaDeLote, companionsDoLote, problemaDaLinhaDeCompanion, resumoDoLoteDeCompanions, tierDoLoteCp } from '../fonte/companions-lote.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { calcular } from '../fonte/motor.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

test('linha nova leva entrada, papel, mestre e situação da de cima, mas não nome, obra, tier nem perk', () => {
  const l = linhaDeCompanionVazia({ nome: 'Ram', obra: 'Re:Zero', tier: '6', entrada: 'compra', papel: 'familiar', de: 'Emilia', perk: 'yoink', estado: 'vendida' });
  assert.deepEqual(l, { nome: '', obra: '', tier: '1', entrada: 'compra', papel: 'familiar', de: 'Emilia', perk: '', estado: 'vendida' });
  assert.equal(linhaDeCompanionVazia().entrada, 'captura');
  assert.equal(linhaDeCompanionVazia({ papel: 'companion', de: 'X' }).de, '');
  assert.equal(linhaDeCompanionVazia({ entrada: 'drx' }).entrada, 'captura');
});

test('linha do lote vira companion igual à do formulário de uma', () => {
  assert.deepEqual(companionDaLinhaDeLote({ nome: ' Rem ', obra: 'Re:Zero', tier: '6', entrada: 'compra', papel: 'companion', de: '', perk: 'slightly-used', estado: 'no séquito' }),
    { nome: 'Rem', obra: 'Re:Zero', tier: 6, entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'slightly-used' });
  // Perk só com Compra; mestre só para follower e familiar; tier X fica letra.
  assert.deepEqual(companionDaLinhaDeLote({ nome: 'Puck', obra: '', tier: 'X', entrada: 'captura', papel: 'familiar', de: 'Emilia', perk: 'yoink', estado: 'no séquito' }),
    { nome: 'Puck', obra: '', tier: 'X', entrada: 'captura', papel: 'familiar', estado: 'no séquito', de: 'Emilia' });
  assert.equal(companionDaLinhaDeLote({ nome: 'A', papel: 'companion', de: 'B' }).de, undefined);
  assert.equal(companionDaLinhaDeLote({ nome: 'A', papel: 'follower', de: 'a' }).de, undefined);
  assert.equal(companionDaLinhaDeLote({ nome: '  ', tier: '5' }), null);
  const ruim = companionDaLinhaDeLote({ nome: 'A', tier: '99', entrada: 'drx', papel: 'contractor', estado: '?' });
  assert.deepEqual(ruim, { nome: 'A', obra: '', tier: 1, entrada: 'captura', papel: 'companion', estado: 'no séquito' });
});

test('tier aceita 1 a 10, T5, tier 5, X, Y e Z', () => {
  assert.equal(tierDoLoteCp('5'), '5');
  assert.equal(tierDoLoteCp('T10'), '10');
  assert.equal(tierDoLoteCp('tier 3'), '3');
  assert.equal(tierDoLoteCp('x'), 'X');
  assert.equal(tierDoLoteCp('11'), null);
  assert.equal(tierDoLoteCp('Rem'), null);
});

test('lista colada: nome, obra, tier, entrada, papel, mestre, perk e situação', () => {
  const l = linhasColadasParaCompanions('Rem; Re:Zero; 6; compra\nRam | Re:Zero | T6 | captura | follower | mestre: Rem\n\nPuck\tRe:Zero\tfamiliar\tmestre: Emilia\nBeatrice, Re:Zero, 7, compra, slightly used, vendida');
  assert.equal(l.length, 4);
  assert.deepEqual(companionDaLinhaDeLote(l[0]), { nome: 'Rem', obra: 'Re:Zero', tier: 6, entrada: 'compra', papel: 'companion', estado: 'no séquito' });
  assert.deepEqual(companionDaLinhaDeLote(l[1]), { nome: 'Ram', obra: 'Re:Zero', tier: 6, entrada: 'captura', papel: 'follower', estado: 'no séquito', de: 'Rem' });
  // A 3ª herda a entrada da 2ª; o tier não é herdado.
  assert.deepEqual(companionDaLinhaDeLote(l[2]), { nome: 'Puck', obra: 'Re:Zero', tier: 1, entrada: 'captura', papel: 'familiar', estado: 'no séquito', de: 'Emilia' });
  assert.deepEqual(companionDaLinhaDeLote(l[3]), { nome: 'Beatrice', obra: 'Re:Zero', tier: 7, entrada: 'compra', papel: 'companion', estado: 'vendida', perk: 'slightly-used' });
});

test('lista colada: papel e mestre não passam para a linha de baixo; follower sem mestre fica sem', () => {
  const l = linhasColadasParaCompanions('Puck; familiar; mestre: Emilia\nOutra; compra\nSeguidor; follower');
  assert.equal(l[1].papel, 'companion');
  assert.equal(l[1].de, '');
  assert.equal(l[2].papel, 'follower');
  assert.equal(l[2].de, '');
  assert.equal(l[2].entrada, 'compra');
  // Mestre dito numa companion comum não é gravado.
  assert.equal(companionDaLinhaDeLote(linhaColadaParaCompanion('A; mestre: B')).de, undefined);
});

test('lista colada aceita palavras em inglês e yoink marca compra', () => {
  const l = linhaColadaParaCompanion('Saber; Fate; tier 8; purchase; extra; dead');
  assert.equal(l.tier, '8');
  assert.equal(l.entrada, 'compra');
  assert.equal(l.papel, 'figurante');
  assert.equal(l.estado, 'morta');
  const y = linhaColadaParaCompanion('Asuna; SAO; yoink', { entrada: 'captura' });
  assert.equal(y.entrada, 'compra');
  assert.equal(y.perk, 'yoink');
  assert.equal(linhaColadaParaCompanion('Rem; Re:Zero; in progress').entrada, 'andamento');
  // O nome vem antes das palavras: "Familiar" sozinho é nome.
  assert.equal(linhaColadaParaCompanion('Familiar; Obra').nome, 'Familiar');
});

test('lista colada completa obra e tier pelo banco quando a linha não diz', () => {
  const banco = (nome, obra) => (nome === 'Rem' && (!obra || obra === 'Re:Zero') ? { obra: 'Re:Zero', tier: 6 } : null);
  assert.deepEqual([linhaColadaParaCompanion('Rem', null, banco).obra, linhaColadaParaCompanion('Rem', null, banco).tier], ['Re:Zero', '6']);
  // O tier dito na linha vence o do banco.
  assert.equal(linhaColadaParaCompanion('Rem; 3', null, banco).tier, '3');
  assert.equal(linhaColadaParaCompanion('Fulana', null, banco).obra, '');
});

test('Submissive and Yeetable: compra sem Yeet (ou Yoink natal) não entra, como no formulário de uma', () => {
  const regras = { soYeet: true, perkVale: (p) => p === 'yeet' };
  assert.equal(problemaDaLinhaDeCompanion({ nome: 'A', entrada: 'compra', perk: '' }, regras), 'soYeet');
  assert.equal(problemaDaLinhaDeCompanion({ nome: 'A', entrada: 'compra', perk: 'yeet' }, regras), null);
  assert.equal(problemaDaLinhaDeCompanion({ nome: 'A', entrada: 'captura', perk: '' }, regras), null);
  assert.equal(problemaDaLinhaDeCompanion({ nome: '', entrada: 'compra' }, regras), null);
  assert.equal(problemaDaLinhaDeCompanion({ nome: 'A', entrada: 'compra' }, {}), null);
});

test('resumo conta as que têm nome e quantas de cada entrada', () => {
  const r = resumoDoLoteDeCompanions([{ nome: 'A', entrada: 'compra' }, { nome: 'B', entrada: 'captura' }, { nome: 'C', entrada: 'captura' }, { nome: '', entrada: 'compra' }]);
  assert.deepEqual(r, { companions: 3, porEntrada: { compra: 1, captura: 2 } });
});

test('companions do lote custam no motor o mesmo que as do formulário de uma', () => {
  const D = carregarDados();
  const linhas = linhasColadasParaCompanions('Rem; Re:Zero; 6; compra\nRam; Re:Zero; 6; captura');
  const pelaLista = { ...estadoMedio(), companions: [...estadoMedio().companions, ...companionsDoLote(linhas)] };
  const aMao = { ...estadoMedio(), companions: [...estadoMedio().companions,
    { nome: 'Rem', obra: 'Re:Zero', tier: 6, entrada: 'compra', papel: 'companion', estado: 'no séquito' },
    { nome: 'Ram', obra: 'Re:Zero', tier: 6, entrada: 'captura', papel: 'companion', estado: 'no séquito' }] };
  const a = calcular(pelaLista, D).conferencia;
  const b = calcular(aMao, D).conferencia;
  assert.equal(a.saldoFinal, b.saldoFinal);
  assert.notEqual(a.saldoFinal, calcular(estadoMedio(), D).conferencia.saldoFinal);
});

test('textos do lote de companions existem em português e em inglês', () => {
  const src = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const chaves = [...new Set([...src.matchAll(/t\('(lcp\.[\w.]+)'/g)].map((m) => m[1]))];
  assert.ok(chaves.length > 10);
  for (const k of chaves) {
    assert.ok(TEXTOS.pt[k], 'falta pt ' + k);
    assert.ok(TEXTOS.en[k], 'falta en ' + k);
  }
});
