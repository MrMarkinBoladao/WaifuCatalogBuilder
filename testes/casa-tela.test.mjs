// Regras da casa na tela: a aba fica num grupo próprio ("Fora do livro"), fora do progresso da criação e dos botões
// Anterior/Próximo, e todo texto dela existe em português e em inglês. As contas estão em testes/casa.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTOS } from '../fonte/idiomas.js';

const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const corpo = (nome) => {
  const i = fonte.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, 'achei ' + nome);
  return fonte.slice(i, fonte.indexOf('\n}\n', i));
};

test('a aba Regras da casa fica fora da criação (sem passo, sem progresso) e é um endereço válido', () => {
  assert.doesNotMatch(corpo('listaDeAbas'), /casa/, 'a criação não tem a aba da casa');
  assert.match(corpo('abasForaDoLivro'), /id: 'casa'/);
  assert.match(corpo('abasValidas'), /abasForaDoLivro\(\)/);
  assert.match(corpo('renderAbas'), /abasForaDoLivro\(\)\.map\(\(a\) => botao\(a, null, a\.n, 'fora'\)\)/);
  assert.match(corpo('renderPrincipal'), /else if \(aba === 'casa'\) return renderCasa\(\);/, 'sem navegação de passos');
});

test('os avisos da casa ficam num grupo à parte, depois dos do livro', () => {
  const av = corpo('renderAvisos');
  assert.match(av, /const casa = avisosDaCasaNoPainel\(\);/);
  assert.match(av, /'<\/ul>' \+ casa;/);
  assert.match(corpo('avisosDaCasaNoPainel'), /t\('avisos\.casa'\)/);
});

test('todo texto da casa usado na tela existe nos dois idiomas', () => {
  const usadas = new Set([...fonte.matchAll(/t\('((?:casa|aba|trilha|topo|barra|livro|avisos|interactive)\.[\w.]*)'/g)].map((m) => m[1]).filter((k) => /casa|foraDoLivro|foraCasa/i.test(k)));
  // Chaves montadas na hora: pesos, grupos, quem confere, quando vale e o guia das regras do autor.
  for (const o of [0, 1, 2, 4, 8]) usadas.add('casa.peso.' + o);
  for (const g of ['mundo', 'economia', 'sequito', 'inimigos', 'memoria']) usadas.add('casa.grupo.' + g);
  for (const c of ['sim', 'parte', 'nao']) usadas.add('casa.confere.' + c);
  for (const v of ['criacao', 'campanha']) { usadas.add('casa.vale.' + v); usadas.add('casa.proprias.vale.' + v); }
  for (const o of [0, 1, 2, 4]) usadas.add('casa.proprias.guia.' + o);
  for (const k of [...usadas].filter((x) => !/\.$/.test(x))) {
    assert.ok(typeof TEXTOS.pt[k] === 'string' && TEXTOS.pt[k], 'pt: ' + k);
    assert.ok(typeof TEXTOS.en[k] === 'string' && TEXTOS.en[k], 'en: ' + k);
  }
  assert.ok(usadas.size > 60);
});

test('o seletor de bônus guarda só o peso editado: voltar ao padrão apaga o campo', () => {
  const m = corpo('aoMudarCasa');
  assert.match(m, /if \(n === padrao\) delete x\.oitavos;\s*else x\.oitavos = n;/);
});

test('o sorteio só anota na lista quando a regra Mundo sorteado está ligada, e nunca depois do chargen', () => {
  const s = corpo('sortearMundoDaCasa');
  assert.match(s, /if \(!cr \|\| !cr\.ligado \|\| E\.chargenEncerrado\) return;/);
  assert.match(s, /const conta = cr\.regras\.some\(\(r\) => r\.id === ID_SORTEIO\);/);
  assert.match(s, /if \(conta\) \{/);
});
