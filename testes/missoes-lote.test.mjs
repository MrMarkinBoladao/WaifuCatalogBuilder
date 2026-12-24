import { test } from 'node:test';
import assert from 'node:assert/strict';
import { linhaDeLoteVazia, linhaColadaParaLote, linhasColadasParaLote, missaoDaLinhaDeLote, missoesDoLote, passaDoTetoNoLote, resumoDoLote } from '../fonte/missoes-lote.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { calcular } from '../fonte/motor.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

test('linha nova leva escopo, categoria, situação e local da de cima, mas não nome nem recompensa', () => {
  const l = linhaDeLoteVazia({ nome: 'A', escopo: 'standard', categoria: 'Retrievals', situacao: 'andamento', creditos: '300', local: 'Naruto' });
  assert.deepEqual(l, { nome: '', escopo: 'standard', categoria: 'Retrievals', situacao: 'andamento', creditos: '', img: '', local: 'Naruto', outras: '' });
  assert.equal(linhaDeLoteVazia().escopo, 'quick');
  assert.equal(linhaDeLoteVazia().situacao, 'concluida');
});

test('linha do lote vira missão igual à do editor de uma missão', () => {
  assert.deepEqual(missaoDaLinhaDeLote({ nome: ' Missão 1 ', escopo: 'quick', categoria: '', situacao: 'concluida', creditos: '10', img: '', local: 'Naruto', outras: '' }),
    { nome: 'Missão 1', local: 'Naruto', escopo: 'quick', situacao: 'concluida', creditos: 10 });
  assert.deepEqual(missaoDaLinhaDeLote({ nome: 'M2', escopo: 'standard', categoria: 'Retrievals', situacao: 'andamento', creditos: '300', img: '5', local: '', outras: 'chave' }),
    { nome: 'M2', local: '', escopo: 'standard', situacao: 'andamento', creditos: 300, categoria: 'Retrievals', img: 5, outras: 'chave' });
  assert.equal(missaoDaLinhaDeLote({ nome: '   ', creditos: '10' }), null);
  assert.equal(missaoDaLinhaDeLote({ nome: 'X', escopo: 'zzz', situacao: 'zzz', creditos: '-4' }).escopo, 'quick');
  assert.equal(missaoDaLinhaDeLote({ nome: 'X', creditos: '-4' }).creditos, 0);
});

test('lista colada: nome, créditos, escopo, situação, categoria, IMG, local e notas', () => {
  const l = linhasColadasParaLote('Missão 1; 10; rápida\nMissão 2 | 300 | normal | Retrievals | em andamento\n\nMissão 3\t50\t20 IMG\tlocal: Naruto\tpegar a chave\nMissão 4, 1.000, grande, falhou', { local: 'One Piece' });
  assert.equal(l.length, 4);
  assert.deepEqual(missaoDaLinhaDeLote(l[0]), { nome: 'Missão 1', local: 'One Piece', escopo: 'quick', situacao: 'concluida', creditos: 10 });
  assert.deepEqual(missaoDaLinhaDeLote(l[1]), { nome: 'Missão 2', local: 'One Piece', escopo: 'standard', situacao: 'andamento', creditos: 300, categoria: 'Retrievals' });
  // A 3ª herda escopo, categoria e situação da 2ª.
  assert.deepEqual(missaoDaLinhaDeLote(l[2]), { nome: 'Missão 3', local: 'Naruto', escopo: 'standard', situacao: 'andamento', creditos: 50, categoria: 'Retrievals', img: 20, outras: 'pegar a chave' });
  assert.deepEqual(missaoDaLinhaDeLote(l[3]), { nome: 'Missão 4', local: 'Naruto', escopo: 'grand', situacao: 'falhou', creditos: 1000, categoria: 'Retrievals' });
});

test('lista colada aceita palavras em inglês e categoria no singular', () => {
  const l = linhaColadaParaLote('Rescue; 80; quick; intervention; in progress; world: Bleach');
  assert.equal(l.escopo, 'quick');
  assert.equal(l.categoria, 'Interventions');
  assert.equal(l.situacao, 'andamento');
  assert.equal(l.local, 'Bleach');
  assert.equal(linhaColadaParaLote('Challenge run; 5; challenge run').categoria, 'Challenge Runs');
  assert.equal(linhaColadaParaLote('   '), null);
  // Sem separador, a linha inteira é o nome.
  assert.equal(linhaColadaParaLote('Missão número 1 rápida').nome, 'Missão número 1 rápida');
});

test('aviso de teto e resumo', () => {
  assert.equal(passaDoTetoNoLote({ escopo: 'quick', creditos: '150' }), 100);
  assert.equal(passaDoTetoNoLote({ escopo: 'quick', creditos: '100' }), null);
  assert.equal(passaDoTetoNoLote({ escopo: 'standard', creditos: '600' }), 500);
  assert.equal(passaDoTetoNoLote({ escopo: 'grand', creditos: '99999' }), null);
  const r = resumoDoLote([
    { nome: 'A', situacao: 'concluida', creditos: '10', img: '2' },
    { nome: 'B', situacao: 'andamento', creditos: '300' },
    { nome: '', creditos: '50' },
    { nome: '' },
  ]);
  assert.deepEqual(r, { missoes: 2, creditos: 10, img: 2, semNome: 1 });
});

test('missões do lote entram no saldo como as do editor', () => {
  const D = carregarDados();
  const e = estadoMedio();
  e.chargenEncerrado = true;
  const antes = calcular(e, D).conferencia.saldoFinal;
  e.missoes.push(...missoesDoLote(linhasColadasParaLote('M1; 10; rápida\nM2; 300; normal\nM3; 50; rápida; em andamento')));
  assert.equal(e.missoes.length, 3);
  assert.equal(calcular(e, D).conferencia.saldoFinal - antes, 310);
});

test('textos do lote em português e inglês, sem separador de plural por engano', () => {
  const chaves = Object.keys(TEXTOS.pt).filter((k) => k.startsWith('lote.'));
  assert.ok(chaves.length > 20);
  for (const k of chaves) {
    assert.ok(TEXTOS.en[k], 'falta ' + k + ' em EN');
    assert.equal(TEXTOS.pt[k].split('|').length === TEXTOS.en[k].split('|').length, true, k);
  }
});
