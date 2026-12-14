// Problemas de layout no celular achados com o site aberto num navegador de verdade (360 a 412 px de largura).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { textoDaSequencia } from '../fonte/interface.js';

const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Conteúdo de um @media, pelo cabeçalho exato.
function media(cabecalho) {
  const i = css.indexOf(cabecalho);
  assert.ok(i >= 0, 'achei ' + cabecalho);
  let k = css.indexOf('{', i) + 1;
  let nivel = 1;
  const inicio = k;
  while (nivel > 0 && k < css.length) {
    if (css[k] === '{') nivel++;
    else if (css[k] === '}') nivel--;
    k++;
  }
  return css.slice(inicio, k - 1);
}

// Declarações de um seletor exato dentro de um trecho de CSS, juntando todos os blocos.
function regras(trecho, seletor) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(trecho))) if (m[1].split(',').map((s) => s.trim()).includes(seletor)) out.push(m[2]);
  return out.join(';');
}

test('preço de sequência longa junta os valores repetidos e mostra a compra em IMG entre parênteses', () => {
  const valores = [200, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, -900];
  const imgs = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  assert.equal(textoDaSequencia(valores, imgs), '200 + 11×100 + (1 IMG − 900)');
  // Sequências curtas continuam como antes.
  assert.equal(textoDaSequencia([5, 10, 15]), '5 + 10 + 15');
  assert.equal(textoDaSequencia([0, 10, 10, 20]), '0 + 10 + 10 + 20');
});

test('a grade de cartões não alarga com um preço comprido (Pocket Star II estourava a tela)', () => {
  assert.match(regras(css, '.opcoes'), /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(regras(media('@media (max-width: 640px)'), '.opcao-lado'), /flex-wrap:\s*wrap/);
});

test('no celular a folha do livro-caixa rola inteira, com cabeçalho e abas presos', () => {
  const m = media('@media (max-width: 960px)');
  assert.match(regras(m, '.livro'), /overflow-y:\s*auto/);
  assert.match(regras(m, '.livro-corpo'), /overflow:\s*visible/);
  assert.match(regras(m, '.livro-cabeca'), /position:\s*sticky/);
  assert.match(regras(m, '.livro-abas'), /position:\s*sticky/);
});

test('legenda de grupo com borda fica dentro da caixa, não em cima da borda', () => {
  // A pergunta do desconto (ex.: Creature Defense) quebra em várias linhas no celular;
  // como legenda normal, a borda do fieldset passava pelo meio do texto.
  const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
  const regra = css.match(/\.rebates > legend, \.grupo-campos > legend, \.painel-itens > legend, \.modo-build > legend \{([^}]*)\}/);
  assert.ok(regra, 'regra das legendas existe');
  assert.match(regra[1], /float:\s*left/);
  assert.match(regra[1], /width:\s*100%/);
});
