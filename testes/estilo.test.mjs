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
