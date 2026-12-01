import test from 'node:test';
import assert from 'node:assert/strict';
import { registroMeu, lerImportacaoMeus, mesclarMeus, backupMeus, lerMeusGuardados, buscarNosMeus, acharNosMeus } from '../fonte/personagens.js';

test('importa o Export do Interactive e o backup do WaifuCatalogBuildFix, com tags por sigla ou por nome', () => {
  const inter = lerImportacaoMeus(JSON.stringify([{ name: 'Ana', world: 'Obra', tier: 12, tags: ['cl', 'Mind', 'dg', 'xx'], uid: 7 }, { tier: 3 }]));
  assert.equal(inter.ignorados, 1);
  assert.deepEqual([inter.registros[0].nome, inter.registros[0].obra, inter.registros[0].tier, inter.registros[0].tags, inter.registros[0].uid], ['Ana', 'Obra', 'Y', ['cl', 'ps', 'dg'], '7']);
  const fix = lerImportacaoMeus(JSON.stringify({ formato: 'wcfix-personagens', personagens: [{ id: 'm:abc', nome: 'Bia', mundo: 'Outra', tier: 5, defesas: ['st'], arquetipos: ['Dragon'] }] }));
  assert.deepEqual([fix.registros[0].id, fix.registros[0].obra, fix.registros[0].tags], ['m:abc', 'Outra', ['st', 'dg']]);
  assert.equal(lerImportacaoMeus('não é json').erro, 'json');
  assert.equal(lerImportacaoMeus('{"a":1}').erro, 'lista');
});

test('importar de novo atualiza sem duplicar, e o backup volta igual', () => {
  const a = [registroMeu({ name: 'Ana', world: 'Obra', tier: 2, uid: 'u1' })];
  const m = mesclarMeus(a, [registroMeu({ name: 'Ana', world: 'Obra', tier: 4, uid: 'u1' }), registroMeu({ nome: 'Cleo', obra: 'X', tier: 1 })]);
  assert.equal(m.adicionados, 1);
  assert.equal(m.atualizados, 1);
  assert.equal(m.lista[0].tier, 4);
  assert.equal(m.lista[0].id, a[0].id);
  const volta = lerImportacaoMeus(backupMeus(m.lista)).registros;
  assert.deepEqual(volta, m.lista);
  assert.deepEqual(lerMeusGuardados(JSON.stringify(m.lista)), m.lista);
});

test('busca e acha nos Meus personagens por nome e obra, sem acento', () => {
  const l = [registroMeu({ nome: 'Lúcia', obra: 'Obra Um' }), registroMeu({ nome: 'Lúcia', obra: 'Obra Dois' })];
  assert.equal(buscarNosMeus(l, 'lucia dois').length, 1);
  assert.equal(acharNosMeus(l, 'lucia', 'obra dois').obra, 'Obra Dois');
  assert.equal(acharNosMeus(l, 'lucia', '').obra, 'Obra Um');
  assert.equal(acharNosMeus(l, 'lucia', 'outra'), null);
});
