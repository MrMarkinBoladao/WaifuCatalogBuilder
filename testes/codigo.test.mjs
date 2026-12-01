// Código da build para levar a outro aparelho.
import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoDaBuild, lerCodigoDaBuild, pareceCodigoDaBuild } from '../fonte/saves.js';
import { estadoMedio } from './exemplos.mjs';

test('o código volta com o estado exato, caderno e foto inclusos', async () => {
  const e = estadoMedio();
  e.missoes = [{ nome: 'Salvar a Rias', local: 'DxD', escopo: 'quick', situacao: 'concluida', creditos: 80 }];
  e.tagsPessoas = { 'sora exemplo': { nome: 'Sora Exemplo', mais: ['st'], menos: [] } };
  e.pvp = { contractor: false, fora: {}, tiers: {}, rides: 10 };
  e.chargenEncerrado = true;
  e.foto = JSON.parse(JSON.stringify(estadoMedio()));
  const c = await codigoDaBuild(e);
  assert.match(c, /^WCB1\.[A-Za-z0-9_-]+$/);
  assert.ok(pareceCodigoDaBuild(c));
  assert.ok(c.length < 2500, 'curto para colar no chat: ' + c.length);
  assert.deepEqual(await lerCodigoDaBuild(c), e);
  // quebras de linha do chat não atrapalham
  assert.deepEqual(await lerCodigoDaBuild(c.slice(0, 40) + '\n' + c.slice(40)), e);
});

test('código estragado dá erro claro', async () => {
  const c = await codigoDaBuild(estadoMedio());
  await assert.rejects(lerCodigoDaBuild(c.slice(0, -10)), /incompleto/);
  await assert.rejects(lerCodigoDaBuild('oi'), /não é um código/);
});
