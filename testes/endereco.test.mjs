// Cada aba tem endereço próprio no link (#defenses, #caderno, #pvp/calculadora): o F5 volta à mesma aba e ao mesmo
// ponto da rolagem, e os botões voltar e avançar do navegador andam entre as abas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enderecoDaAba, lerEndereco, lerRolagens } from '../fonte/endereco.js';
import { BLOCOS } from '../fonte/motor.js';
import { MODULOS } from '../ferramentas/montar.mjs';

const ABAS = ['contrato', ...BLOCOS.map((b) => b.categoria), 'companions', 'caderno', 'missoes', 'pessoas', 'pvp', 'meus'];

test('o endereço de cada aba volta para a mesma aba', () => {
  for (const aba of ABAS) {
    const end = enderecoDaAba(aba, 'diario');
    assert.equal(end, '#' + aba);
    assert.deepEqual(lerEndereco(end, ABAS), { aba, vistaPvp: 'diario' });
  }
  assert.equal(enderecoDaAba('defenses'), '#defenses');
  assert.equal(enderecoDaAba('pvp', 'calculadora'), '#pvp/calculadora');
  assert.deepEqual(lerEndereco('#pvp/calculadora', ABAS), { aba: 'pvp', vistaPvp: 'calculadora' });
  assert.equal(enderecoDaAba('defenses', 'calculadora'), '#defenses', 'a vista só vale na aba PvP');
});

test('endereço vazio, desconhecido ou de outros links não troca de aba', () => {
  for (const h of ['', '#', '#conteudo', '#op-defenses/creature-defense', '#nada', '#%E0%A4%A', null, undefined]) assert.equal(lerEndereco(h, ABAS), null, String(h));
});

test('a rolagem guardada aceita só números e ignora lixo', () => {
  assert.deepEqual(lerRolagens('{"#defenses": 1234.4, "#caderno": -5, "#pvp": "x", "#talents": 0}'), { '#defenses': 1234, '#talents': 0 });
  assert.deepEqual(lerRolagens('não é json'), {});
  assert.deepEqual(lerRolagens(null), {});
  assert.deepEqual(lerRolagens('[1,2]'), {});
});

test('a interface lê o link ao abrir, grava ao trocar de aba e segue o voltar do navegador', () => {
  assert.ok(MODULOS.indexOf('endereco.js') >= 0 && MODULOS.indexOf('endereco.js') < MODULOS.indexOf('interface.js'));
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.match(fonte, /window\.addEventListener\('hashchange', aoMudarEndereco\)/);
  assert.match(fonte, /window\.history\.pushState\(null, '', alvo\)/);
  assert.match(fonte, /window\.history\.replaceState\(null, '', alvo\)/);
  assert.match(fonte, /scrollRestoration = 'manual'/);
  // renderizarTudo põe a aba no link depois de desenhar
  const render = fonte.slice(fonte.indexOf('function renderizarTudo()'), fonte.indexOf('function desenharNavegacao()'));
  assert.ok(render.includes('sincronizarEndereco(false)'));
  // a abertura lê o link antes do primeiro desenho e volta à rolagem guardada depois dele
  const inicio = fonte.slice(fonte.indexOf('export function iniciar('));
  assert.ok(inicio.indexOf('lerEndereco(window.location.hash') < inicio.indexOf('montarEstrutura()'));
  assert.ok(inicio.indexOf('renderizarTudo();') < inicio.indexOf('voltarARolagem(enderecoAtual())'));
});
