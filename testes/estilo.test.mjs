// Regras de CSS que, se voltarem, escondem coisas da interface sem quebrar nenhum outro teste.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Todos os blocos cujo seletor é exatamente o dado (em qualquer @media).
function blocos(seletor) {
  const achados = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css))) {
    const seletores = m[1].split(',').map((s) => s.trim());
    if (seletores.includes(seletor)) achados.push(m[2]);
  }
  return achados;
}

test('o topo não recorta nem prende os elementos de dentro (confirmação de limpar, menu de idioma, aviso)', () => {
  const corpo = blocos('.topo').join('\n');
  assert.ok(corpo.length > 0, 'achei a regra .topo');
  // clip-path e overflow recortam o popover; filter, backdrop-filter, transform, contain e
  // will-change fazem o .topo virar o bloco de referência do #msg-topo, que é position: fixed.
  for (const prop of ['clip-path', 'overflow', 'filter', 'backdrop-filter', 'transform', 'contain', 'will-change', 'perspective']) {
    assert.ok(!new RegExp('(^|[;\\s-])' + prop + '\\s*:').test(corpo), '.topo não pode ter ' + prop);
  }
});

test('[hidden] vence o display dos botões', () => {
  assert.ok(blocos('[hidden]').some((b) => /display:\s*none\s*!important/.test(b)));
});

test('o aviso e a confirmação de limpar continuam visíveis', () => {
  assert.ok(blocos('.msg-topo').some((b) => /position:\s*fixed/.test(b)));
  assert.ok(blocos('.confirmar-limpar').every((b) => !/display:\s*none|visibility:\s*hidden/.test(b)));
});

test('celular: os botões da confirmação de limpar não ficam presos na largura dos ícones do topo', () => {
  // As regras do topo no celular põem largura fixa em todo .btn dentro de .acoes-topo; a confirmação fica lá
  // dentro, e "Sim, limpar" quebrava e vazava do botão. A regra da confirmação tem a mesma força e vem depois.
  const pos = (s) => css.lastIndexOf(s);
  const regra = '.acoes-topo .confirmar-limpar .btn';
  assert.ok(pos(regra) > pos('.acoes-topo .btn:not(.icone)'), 'a regra da confirmação vem depois das do topo');
  const corpo = blocos(regra).join('\n');
  assert.match(corpo, /width:\s*auto/);
  assert.match(corpo, /min-width:\s*0/);
  assert.match(corpo, /height:\s*auto/);
  assert.match(corpo, /white-space:\s*nowrap/);
});

test('cartão da loja em grade: a cabeça some da caixa (display: contents) e o HTML continua o mesmo', () => {
  const loja = '.opcao[class*="estado-"]:not(.alternavel)';
  assert.ok(blocos(loja).some((b) => /display:\s*grid/.test(b)), 'o cartão é uma grade');
  assert.ok(blocos(loja + ' > .opcao-cabeca').some((b) => /display:\s*contents/.test(b)), 'a cabeça vira display: contents');
  assert.ok(blocos(loja + ' > .opcao-cabeca > .opcao-lado').some((b) => /display:\s*contents/.test(b)), 'o lado também');
  // Custo e botão ficam do tamanho do conteúdo, encostados à direita (sem esticar até a largura da coluna).
  assert.ok(blocos(loja + ' .opcao-lado > .preco').some((b) => /justify-self:\s*end/.test(b)));
  assert.ok(blocos(loja + ' .opcao-lado > .btn').some((b) => /justify-self:\s*end/.test(b)));
  // No celular: título e custo em cima, estado e botão embaixo; o título só divide a linha com o custo.
  const i = css.indexOf('@media (max-width: 640px)');
  assert.ok(i >= 0);
  assert.match(css.slice(i), /grid-template-areas:\s*"titulo titulo preco"\s*"marcas acao acao"/);
});

test('toda lista (select) tem borda e fundo próprios, porque a aparência nativa sai para a seta ficar igual em todo lugar', () => {
  const corpo = blocos('select').join('\n');
  assert.match(corpo, /appearance:\s*none/);
  assert.match(corpo, /border:\s*1px solid/);
  assert.match(corpo, /background-color:/);
  assert.match(corpo, /background-image:/);
});

test('a marca de estado do cartão acompanha os cantos arredondados (é borda de uma camada com o raio do cartão, não uma barra reta)', () => {
  const corpo = blocos('.opcao::before').join('\n');
  assert.match(corpo, /inset:\s*-1px/);
  assert.match(corpo, /border-radius:\s*inherit/);
  assert.match(corpo, /border-left:\s*4px solid/);
  assert.ok(!/width:\s*[0-9]+px/.test(corpo), 'sem barra de largura fixa, que ficava reta fora da curva');
  for (const sel of ['.opcao.estado-comprada::before', '.opcao.estado-gratis::before', '.opcao.estado-bloqueada::before', '.opcao.estado-sem-saldo::before']) {
    assert.ok(blocos(sel).some((b) => /border-left-color:/.test(b)), sel + ' pinta a borda, não um fundo');
    assert.ok(!blocos(sel).some((b) => /background/.test(b)), sel + ' sem fundo');
  }
});
