// Acessibilidade básica achada com o axe-core e o teclado no site montado: contraste das cores, rótulos e foco.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

// Variáveis de cor do tema claro (o primeiro :root) e do escuro (o :root dentro de prefers-color-scheme: dark).
function tema(escuro) {
  const i = escuro ? css.indexOf(':root', css.indexOf('@media (prefers-color-scheme: dark)')) : css.indexOf(':root');
  const bloco = css.slice(i, css.indexOf('}', i));
  return Object.fromEntries([...bloco.matchAll(/(--[\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)].map((m) => [m[1], m[2]]));
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contraste = (a, b) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

for (const escuro of [false, true]) {
  test('contraste mínimo de 4,5:1 nos textos pequenos (tema ' + (escuro ? 'escuro' : 'claro') + ')', () => {
    const c = tema(escuro);
    const pares = [
      ['--text-3', '--bg'], ['--text-3', '--surface'], ['--text-3', '--surface-2'],
      ['--text-2', '--bg'], ['--text-2', '--surface-3'],
      ['--accent', '--surface-2'], // link do pré-requisito na faixa "Para liberar"
      ['--text-2', '--grupo-fundo'], ['--text-3', '--grupo-fundo'], ['--accent', '--grupo-fundo'], // texto, regra e "Ler tudo" na gaveta do grupo aberto
      ['--success', '--success-soft'], ['--info', '--info-soft'], ['--warning', '--warning-soft'], ['--danger', '--danger-soft'],
    ];
    for (const [frente, fundo] of pares) {
      assert.ok(c[frente] && c[fundo], 'achei ' + frente + ' e ' + fundo);
      const r = contraste(c[frente], c[fundo]);
      assert.ok(r >= 4.5, frente + ' sobre ' + fundo + ': ' + r.toFixed(2) + ':1');
    }
  });
}

test('os selects e o botão de remover do PvP arranjado têm rótulo e voltam com o foco', () => {
  assert.match(fonte, /data-a="pvp-op" data-k="forca"[^>]*data-foco="pvp-op:forca:[^>]*aria-label=/);
  assert.match(fonte, /data-a="pvp-op" data-k="habilidade"[^>]*data-foco="pvp-op:habilidade:[^>]*aria-label=/);
  assert.match(fonte, /data-a="pvp-op-remover"[^>]*aria-label=/);
  assert.ok(!fonte.includes("esc(t('pvp.aposta')) + '</th><th></th>"), 'cabeçalho vazio na tabela de oponentes');
});

test('o nome do botão de idioma inclui o texto que aparece nele (PT/EN)', () => {
  assert.match(fonte, /aria-label="' \+ esc\(t\('topo\.idiomaRotulo'\) \+ ': ' \+ atual\.curto\)/);
});

test('o livro-caixa leva o foco para Fechar ao abrir e devolve para a barra ao fechar', () => {
  assert.match(fonte, /case 'abrir-livro':[^\n]*focarSeVisivel\('[^']*fechar-livro/);
  assert.match(fonte, /case 'fechar-livro':[^\n]*focarSeVisivel\('\[data-a="abrir-livro"\]'\)/);
  assert.match(fonte, /class="livro-corpo" tabindex="0"/);
});

test('setas andam pelo menu de idioma', () => {
  assert.match(fonte, /ArrowDown' \|\| ev\.key === 'ArrowUp'\) && menuIdioma/);
});

test('texto só para leitor de tela dentro de tabela rolável não alarga a página', () => {
  // .visualmente-oculto é position: absolute; sem um pai posicionado ele escapa da rolagem da tabela.
  assert.match(css, /\.tabela-rolavel\s*\{[^}]*position:\s*relative/);
});
