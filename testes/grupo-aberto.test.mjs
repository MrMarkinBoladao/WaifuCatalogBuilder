// Grupo aberto com fundo próprio: o título, o texto do grupo, a regra de escolha e os cartões ficam num bloco
// (<section class="bloco-grupo">) que, aberto, tem fundo e borda, para não se misturarem com o fundo da página.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

const corpo = (nome) => {
  const i = fonte.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, 'achei ' + nome);
  return fonte.slice(i, fonte.indexOf('\n}\n', i));
};
const regra = (seletor) => {
  const i = css.indexOf('\n' + seletor + ' {');
  assert.ok(i >= 0, 'achei a regra ' + seletor);
  return css.slice(i, css.indexOf('}', i));
};

test('o cabeçalho do grupo abre um bloco marcado como aberto ou fechado', () => {
  assert.match(corpo('cabecalhoDeGrupo'), /'<section class="bloco-grupo ' \+ \(fechado \? 'fechado' : 'aberto'\) \+ '"><h2 class="grupo">/);
  assert.match(fonte, /const FIM_DE_GRUPO = '<\/section>';/);
});

test('as duas listas com grupos fecham o bloco depois dos cartões', () => {
  const it = corpo('renderIntensity');
  assert.equal((it.match(/'<\/div>' \+ FIM_DE_GRUPO/g) || []).length, 2, 'Intensity fecha o bloco ao trocar de grupo e no fim');
  const cat = corpo('renderCategoria');
  assert.match(cat, /'<\/div>' \+ \(blocoAberto \? FIM_DE_GRUPO : ''\) \+ cabecalhoDeGrupo\(/);
  assert.match(cat, /html \+= '<\/div>' \+ \(blocoAberto \? FIM_DE_GRUPO : ''\);\n  return html;/);
  // Ninguém mais desenha o cabeçalho sem fechar o bloco.
  const chamadas = [...fonte.matchAll(/cabecalhoDeGrupo\(/g)].length;
  assert.equal(chamadas, 3, 'a função e as duas listas');
});

test('aberto, o bloco tem fundo e borda próprios, e a barra do título continua em cartão', () => {
  const aberto = regra('.bloco-grupo.aberto');
  assert.match(aberto, /background:\s*var\(--grupo-fundo\)/);
  assert.match(aberto, /border:\s*1px solid var\(--grupo-borda\)/);
  assert.match(regra('.bloco-grupo.aberto > .grupo .grupo-botao'), /background:\s*var\(--surface\)/);
  for (const escuro of [false, true]) {
    const i = escuro ? css.indexOf(':root', css.indexOf('@media (prefers-color-scheme: dark)')) : css.indexOf(':root');
    const bloco = css.slice(i, css.indexOf('}', i));
    assert.match(bloco, /--grupo-fundo:\s*#[0-9a-f]{6};/, 'fundo da gaveta no tema ' + (escuro ? 'escuro' : 'claro'));
    assert.match(bloco, /--grupo-borda:\s*#[0-9a-f]{6};/, 'borda da gaveta no tema ' + (escuro ? 'escuro' : 'claro'));
  }
});

test('os cartões dentro da gaveta mantêm a largura da coluna', () => {
  // A gaveta sai para os lados o mesmo tanto que tem de borda + respiro.
  const aberto = regra('.bloco-grupo.aberto');
  assert.match(aberto, /margin-inline:\s*calc\(-1 \* var\(--gaveta\)\)/);
  assert.match(aberto, /padding:\s*0 calc\(var\(--gaveta\) - 1px\) calc\(var\(--gaveta\) - 1px\)/);
  // E nunca mais que o respiro lateral da página em cada largura.
  const gavetas = [...css.matchAll(/\.bloco-grupo\.aberto \{\s*--gaveta:\s*(\d+)px/g)].map((m) => Number(m[1]));
  assert.deepEqual(gavetas, [11, 8, 7]);
  assert.ok(gavetas[0] < 18 && gavetas[1] < 14 && gavetas[2] < 12);
});
