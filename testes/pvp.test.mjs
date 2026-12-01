// Testes do PvP (Other Contractors do Main Sourcebook) e das tags das pessoas no texto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular } from '../fonte/motor.js';
import { renderizar, importarTexto } from '../fonte/texto.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcularValoresPvp, faixaDeInvasao, premioDeInvasao, faixaDeAliado, partidaArranjada, dentroDe25 } from '../fonte/pvp.js';
import { estadoMedio } from './exemplos.mjs';

const D = carregarDados();

test('PvP Asset e Credit Value da build média', () => {
  const e = estadoMedio();
  const r = calcular(e, D);
  const p = calcularValoresPvp(r, e, D);
  // contractor (Possess, tier 6 = 50) + Sora (T5 = 20); Taro foi vendida e não conta
  assert.equal(p.ativoTotal, 70);
  assert.equal(p.ativoForca, 70);
  // O que veio de graça conta pelo preço de lista (Aesthetic Talent e Mind Defense); Body Defense só o primeiro nível.
  assert.equal(p.controles.total, 80);
  assert.equal(p.talents.total, 15);
  assert.equal(p.defesas.total, 35);
  assert.equal(p.creditValue, 200);
  assert.equal(p.creditValue, p.ativoTotal + p.controles.total + p.talents.total + p.santuarios.total + p.defesas.total);
});

test('quem fica fora da luta, tier efetivo, rides e o contractor', () => {
  const e = estadoMedio();
  e.pvp = { contractor: true, fora: { 'm:sora exemplo': true }, tiers: { contractor: 7 }, rides: 10 };
  const p = calcularValoresPvp(calcular(e, D), e, D);
  assert.equal(p.ativoTotal, 100 + 20 + 10);
  assert.equal(p.ativoForca, 100 + 10);
  e.pvp = { contractor: false };
  const q = calcularValoresPvp(calcular(e, D), e, D);
  assert.equal(q.ativoTotal, 20);
});

test('tier imaginário vale o câmbio do IMG', () => {
  const e = estadoMedio();
  e.companions.push({ nome: 'Xis', obra: 'O', tier: 'X', entrada: 'captura', papel: 'companion', estado: 'no séquito' });
  const p = calcularValoresPvp(calcular(e, D), e, D);
  assert.equal(p.membros.find((m) => m.nome === 'Xis').valor, 2000);
});

test('regras de invasão, aliado e Arranged PvP', () => {
  assert.deepEqual(faixaDeInvasao(100), { min: 80, max: 125 });
  assert.ok(dentroDe25(100, 125));
  assert.ok(!dentroDe25(100, 126));
  const pr = premioDeInvasao({ invasor: 100, aliados: 100, defensor: 120, nAliados: 1 });
  assert.equal(pr.pote, 80);
  assert.equal(pr.cadaDefensor, 40);
  assert.deepEqual(faixaDeAliado(100, 120), { min: 96, max: 125 });
  const a = partidaArranjada(200, [{ forca: 5, habilidade: 'hardcore' }, { forca: 9, habilidade: 'casual' }]);
  assert.equal(a.suaAposta, 20);
  assert.equal(a.oponentes[0].orcamento, 200);
  assert.equal(a.oponentes[0].aposta, 30);
  assert.equal(a.oponentes[1].orcamento, 600);
  assert.equal(a.oponentes[1].aposta, 30);
  assert.equal(a.pote, 80);
  assert.equal(a.premio, 120);
});

test('tags das pessoas e PvP voltam iguais pelo texto', () => {
  const e = estadoMedio();
  e.tagsPessoas = { 'sora exemplo': { nome: 'Sora Exemplo', mais: ['st', 'ps'], menos: ['cl'] } };
  e.pvp = { contractor: false, fora: { 'm:sora exemplo': true }, tiers: { 'm:sora exemplo': 7 }, rides: 30 };
  const txt = renderizar(calcular(e, D), D);
  assert.match(txt, /## Pessoas e tags\n- Sora Exemplo \| mais: Body, Mind \| menos: Stress/);
  assert.match(txt, /## PvP\nContractor no séquito: não\nFora da luta: Sora Exemplo\nTier efetivo: Sora Exemplo = 7\nScanned Rides: 30/);
  const { estado } = importarTexto(txt, D);
  assert.deepEqual(estado.tagsPessoas['sora exemplo'], { nome: 'Sora Exemplo', mais: ['st', 'ps'], menos: ['cl'] });
  assert.deepEqual(estado.pvp, { contractor: false, fora: { 'm:sora exemplo': true }, tiers: { 'm:sora exemplo': 7 }, rides: 30 });
  assert.equal(renderizar(calcular(estado, D), D), txt);
});
