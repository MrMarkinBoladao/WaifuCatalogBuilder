// Grupo aberto: o título, o texto do grupo e a regra de escolha ficam num cartão só (.grupo-topo), e uma moldura fina
// contorna o grupo inteiro (<section class="bloco-grupo aberto">) até o último cartão, sem fundo colorido atrás das
// opções. Assim o texto não se mistura com o fundo da página e dá para ver onde o grupo começa e termina.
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

test('o cabeçalho abre o bloco do grupo com o topo (título, texto e regra) num elemento só', () => {
  const c = corpo('cabecalhoDeGrupo');
  assert.match(c, /'<section class="bloco-grupo ' \+ \(fechado \? 'fechado' : 'aberto'\) \+ '"><div class="grupo-topo"><h2 class="grupo">/);
  assert.match(c, /\(fechado \? '' : extra\) \+ '<\/div>';/, 'a regra (extra) entra no topo, e só com o grupo aberto');
  assert.match(fonte, /const FIM_DE_GRUPO = '<\/section>';/);
});

test('a regra de escolha da Intensity vai dentro do topo do grupo', () => {
  assert.match(corpo('renderIntensity'), /cabecalhoDeGrupo\(grupoAtual, [^\n]*, exclusivo \? '<p class="dica regra-grupo">' \+ esc\(t\('intensity\.escolhaUma'\)\) \+ '<\/p>' : ''\) \+ '<div class="opcoes">'/);
});

test('as duas listas com grupos fecham o bloco depois dos cartões', () => {
  const it = corpo('renderIntensity');
  assert.equal((it.match(/'<\/div>' \+ FIM_DE_GRUPO/g) || []).length, 2, 'Intensity fecha o bloco ao trocar de grupo e no fim');
  const cat = corpo('renderCategoria');
  assert.match(cat, /'<\/div>' \+ \(blocoAberto \? FIM_DE_GRUPO : ''\) \+ cabecalhoDeGrupo\(/);
  assert.match(cat, /html \+= '<\/div>' \+ \(blocoAberto \? FIM_DE_GRUPO : ''\);\n  return html;/);
  assert.equal([...fonte.matchAll(/cabecalhoDeGrupo\(/g)].length, 3, 'a função e as duas listas');
});

test('aberto, o grupo tem moldura sem preenchimento e o topo é um cartão', () => {
  const aberto = regra('.bloco-grupo.aberto');
  assert.match(aberto, /border:\s*1px solid var\(--grupo-borda\)/);
  assert.doesNotMatch(aberto, /background/, 'nada de fundo colorido atrás das opções');
  const topo = regra('.bloco-grupo.aberto > .grupo-topo');
  assert.match(topo, /background:\s*var\(--surface\)/);
  assert.match(topo, /border:\s*1px solid var\(--border\)/);
  for (const escuro of [false, true]) {
    const i = escuro ? css.indexOf(':root', css.indexOf('@media (prefers-color-scheme: dark)')) : css.indexOf(':root');
    const bloco = css.slice(i, css.indexOf('}', i));
    assert.match(bloco, /--grupo-borda:\s*#[0-9a-f]{6};/, 'cor da moldura no tema ' + (escuro ? 'escuro' : 'claro'));
  }
});

test('os cartões dentro da moldura mantêm a largura da coluna', () => {
  // A moldura sai para os lados o mesmo tanto que tem de borda + respiro.
  const aberto = regra('.bloco-grupo.aberto');
  assert.match(aberto, /margin-inline:\s*calc\(-1 \* var\(--moldura\)\)/);
  assert.match(aberto, /padding:\s*calc\(var\(--moldura\) - 1px\)/);
  // E nunca mais que o respiro lateral da página em cada largura (24/18, 14 e 12 px).
  const molduras = [...css.matchAll(/\.bloco-grupo\.aberto \{\s*--moldura:\s*(\d+)px/g)].map((m) => Number(m[1]));
  assert.deepEqual(molduras, [9, 7, 6]);
  assert.ok(molduras[0] < 18 && molduras[1] < 14 && molduras[2] < 12);
});
