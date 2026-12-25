// Ao adicionar uma companion, "Como entrou" começa na última entrada usada ao adicionar (guardada nas preferências
// do aparelho) ou, sem ela, em Captura, o caso mais comum. Editar uma companion mantém a entrada salva dela.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

function trecho(inicio, fim) {
  const i = fonte.indexOf(inicio);
  assert.ok(i >= 0, inicio);
  return fonte.slice(i, fonte.indexOf(fim, i));
}

const corpoInicial = trecho('function entradaInicialDeCompanion()', '\n}\n') + '\n}';
const entradaInicial = (prefs, E) => new Function('prefs', 'E', 'ENTRADA_PADRAO_COMPANION', corpoInicial + '\nreturn entradaInicialDeCompanion();')(prefs, E, 'captura');

test('sem escolha anterior, companion nova começa em Captura', () => {
  assert.match(fonte, /const ENTRADA_PADRAO_COMPANION = 'captura';/);
  assert.equal(entradaInicial({}, {}), 'captura');
  assert.equal(entradaInicial({ entradaCompanion: 'lixo' }, {}), 'captura');
});

test('a última entrada usada ao adicionar volta na próxima companion', () => {
  for (const x of ['compra', 'captura', 'andamento', 'gratis', 'origem', 'yeet']) assert.equal(entradaInicial({ entradaCompanion: x }, {}), x);
  assert.equal(entradaInicial({ entradaCompanion: 'drx' }, { drx: true }), 'drx');
  assert.equal(entradaInicial({ entradaCompanion: 'drx' }, {}), 'captura', 'DR X só vale numa build de DR X');
});

test('o formulário usa a entrada inicial só para companion nova, e salvar ao adicionar guarda a escolha', () => {
  const render = trecho('function renderCompanions()', 'const soYeet');
  assert.match(render, /\.\.\.ed \} : \{[^}]*entrada: entradaInicialDeCompanion\(\)/);
  const salvar = trecho('function salvarCompanion()', '\n}\n');
  assert.match(salvar, /companionEmEdicao == null && v\.entrada[^\n]*\n\s*prefs\.entradaCompanion = v\.entrada;\n\s*gravarLocal\(CHAVE_PREFS, JSON\.stringify\(prefs\)\);/);
  // grava antes de sair do modo de edição
  assert.ok(salvar.indexOf('prefs.entradaCompanion = v.entrada') < salvar.indexOf('companionEmEdicao = null'));
});
