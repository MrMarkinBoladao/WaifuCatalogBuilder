// A ordem das companions é a ordem do séquito na aba Companions (setinhas ↑ ↓) e vale para o texto da build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const NOMES = ['Akeno Primeira', 'Rias Segunda', 'Koneko Terceira'];

function comCompanions(nomes) {
  const e = estadoMedio();
  e.companions = nomes.map((nome, k) => ({ nome, obra: 'Obra Exemplo', tier: 3 + k, entrada: 'captura', papel: 'companion', estado: 'no séquito' }));
  return e;
}
const posicoes = (txt, nomes) => nomes.map((n) => txt.indexOf(n));
const crescente = (xs) => xs.every((x, k) => x >= 0 && (k === 0 || x > xs[k - 1]));

test('o texto da build e o Copiar build seguem a ordem do séquito', () => {
  for (const ordem of [NOMES, [NOMES[2], NOMES[0], NOMES[1]]]) {
    const e = comCompanions(ordem);
    const R = calcular(e, D);
    assert.deepEqual(R.blocos.find((b) => b.categoria === 'companions').linhas.map((l) => l.nome), ordem);
    assert.ok(crescente(posicoes(gerarBuildColar(R), ordem)), 'Copiar build na ordem ' + ordem.join(', '));
    const txt = exportarTexto(e, D);
    assert.ok(crescente(posicoes(txt, ordem)), 'texto wcb/1 na ordem ' + ordem.join(', '));
    assert.deepEqual(importarTexto(txt, D).estado.companions.map((c) => c.nome), ordem, 'a ordem volta igual ao importar');
  }
});

test('setinhas de subir e descer em cada cartão do séquito, também nas ganhas em missão ou PvP', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const setas = fonte.slice(fonte.indexOf('function setasDoSequito('), fonte.indexOf('function camposDePapel('));
  assert.ok(setas.includes(`data-a="cp-subir"`) && setas.includes(`(j === 0 ? ' disabled' : '')`), 'subir, desligada na primeira');
  assert.ok(setas.includes(`data-a="cp-descer"`) && setas.includes(`(j === total - 1 ? ' disabled' : '')`), 'descer, desligada na última');
  assert.match(fonte, /case 'cp-subir': case 'cp-descer': moverCompanion\(i,/);
  const cartao = fonte.slice(fonte.indexOf('const setas = setasDoSequito('), fonte.indexOf('data-a="cp-remover"'));
  assert.ok(cartao.indexOf("+ setas + '</div>'") > 0 && cartao.indexOf("+ setas + '</div>'") < cartao.indexOf('<div class="controles">'), 'no cabeçalho, antes de Editar e Remover');
  const ganha = fonte.slice(fonte.indexOf('function cartaoDeCompanionGanha('), fonte.indexOf('// Caderno: missões'));
  assert.ok(ganha.includes("seloDeTierGanho(c, l) + setas + '</div>'"), 'a ganha também tem as setas no cabeçalho');
  const idiomas = readFileSync(new URL('../fonte/idiomas.js', import.meta.url), 'utf8');
  assert.equal((idiomas.match(/'cp\.subir'/g) || []).length, 2);
  assert.equal((idiomas.match(/'cp\.descer'/g) || []).length, 2);
});
