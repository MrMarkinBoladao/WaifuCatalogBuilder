// A ordem das missões é a ordem da lista na aba Missões (setinhas ↑ ↓) e vale para o texto da build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const NOMES = ['Pétalas', 'Escama', 'Safra do diretor'];

function comMissoes(nomes) {
  const e = estadoMedio();
  e.chargenEncerrado = true;
  e.missoes = nomes.map((nome, k) => ({ nome, local: 'Zero no Tsukaima', escopo: 'quick', situacao: 'concluida', creditos: 10 + k }));
  return e;
}
const posicoes = (txt, nomes) => nomes.map((n) => txt.indexOf(n));
const crescente = (xs) => xs.every((x, k) => x >= 0 && (k === 0 || x > xs[k - 1]));

test('o texto da build e o Copiar build seguem a ordem da lista de missões', () => {
  for (const ordem of [NOMES, [NOMES[2], NOMES[0], NOMES[1]]]) {
    const e = comMissoes(ordem);
    const R = calcular(e, D);
    assert.deepEqual(R.blocos.find((b) => b.categoria === 'missoes').linhas.map((l) => l.nome), ordem);
    assert.ok(crescente(posicoes(gerarBuildColar(R), ordem)), 'Copiar build na ordem ' + ordem.join(', '));
    const txt = exportarTexto(e, D);
    assert.ok(crescente(posicoes(txt, ordem)), 'texto wcb/1 na ordem ' + ordem.join(', '));
    assert.deepEqual(importarTexto(txt, D).estado.missoes.map((m) => m.nome), ordem, 'a ordem volta igual ao importar');
  }
});

test('setinhas de subir e descer em cada missão, com rótulo e sem mexer em Editar/Remover', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.ok(fonte.includes(`data-a="missao-subir"`) && fonte.includes(`(i === 0 ? ' disabled' : '')`), 'subir, desligada na primeira');
  assert.ok(fonte.includes(`data-a="missao-descer"`) && fonte.includes(`(i === E.missoes.length - 1 ? ' disabled' : '')`), 'descer, desligada na última');
  assert.match(fonte, /case 'missao-subir': case 'missao-descer': moverMissao\(i,/);
  // as setas ficam no cabeçalho do cartão, não na linha de Editar e Remover
  const cartao = fonte.slice(fonte.indexOf("const setas = E.missoes.length > 1"), fonte.indexOf("data-a=\"missao-remover\""));
  assert.ok(cartao.indexOf('setas') < cartao.indexOf('<div class="controles">'));
  const idiomas = readFileSync(new URL('../fonte/idiomas.js', import.meta.url), 'utf8');
  assert.equal((idiomas.match(/'missoes\.subir'/g) || []).length, 2);
  assert.equal((idiomas.match(/'missoes\.descer'/g) || []).length, 2);
});
