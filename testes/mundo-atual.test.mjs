// Mundo atual: o contractor marca onde está ("Estou aqui" no Caderno). Adicionar um mundo novo não muda o atual; saves
// de antes do botão (sem marca) seguem com o último mundo da lista como atual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, indiceDoMundoAtual } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { contextoDasMissoes } from '../fonte/missoes-gerador.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function build(mundoAtual) {
  const e = estadoVazio();
  e.contractor = 'Marcos';
  e.mundo = 'My Hero Academia';
  e.condicao = 'Start of canon';
  e.dr = 5;
  e.chargenEncerrado = true;
  e.mundosVisitados = [
    { mundo: 'Real Life/History', condicao: '19th century and earlier (no crisis)', dr: 3 },
    { mundo: 'Fairy Tail', condicao: "Hundred Years' Quest", dr: 8 },
    { mundo: 'Akame ga Kill!', condicao: '', dr: 6 },
  ];
  if (mundoAtual !== undefined) e.mundoAtual = mundoAtual;
  return e;
}

// As duas funções do Caderno, tiradas da interface (adicionar um mundo e tirar um da lista).
const fonteUi = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const pegar = (nome) => fonteUi.slice(fonteUi.indexOf('function ' + nome + '('), fonteUi.indexOf('\n}\n', fonteUi.indexOf('function ' + nome + '(')) + 2);
const ui = new Function('indiceDoMundoAtual', pegar('fixarMundoAtual') + pegar('removerMundoVisitado') + 'return { fixarMundoAtual, removerMundoVisitado };')(indiceDoMundoAtual);

test('sem marca (save antigo), o atual é o último mundo da lista; com marca, é o mundo marcado', () => {
  assert.equal(indiceDoMundoAtual(build()), 3);
  assert.equal(calcular(build(), D).resumo.mundoAtual.mundo, 'Akame ga Kill!');
  assert.equal(calcular(build(), D).resumo.mundoAtual.escolhido, false);
  const r = calcular(build(2), D).resumo.mundoAtual;
  assert.deepEqual([r.mundo, r.condicao, r.dr, r.indice, r.escolhido], ['Fairy Tail', "Hundred Years' Quest", 8, 2, true]);
  const ini = calcular(build(0), D).resumo.mundoAtual;
  assert.deepEqual([ini.mundo, ini.inicial, ini.indice], ['My Hero Academia', true, 0]);
  assert.equal(indiceDoMundoAtual(build(9)), 3, 'marca fora da lista vale como sem marca');
});

test('adicionar um mundo não muda o atual; tirar um mundo mantém a marca no mesmo mundo', () => {
  const novo = estadoVazio();
  novo.mundo = 'Kanto';
  ui.fixarMundoAtual(novo);
  novo.mundosVisitados.push({ mundo: 'Johto', condicao: '', dr: 4 });
  assert.equal(calcular(novo, D).resumo.mundoAtual.mundo, 'Kanto', 'build nova continua no mundo inicial');
  const antigo = build();
  ui.fixarMundoAtual(antigo);
  antigo.mundosVisitados.push({ mundo: 'Naruto', condicao: '', dr: 5 });
  assert.equal(calcular(antigo, D).resumo.mundoAtual.mundo, 'Akame ga Kill!', 'save antigo fica onde estava');
  const e = build(2);
  ui.removerMundoVisitado(e, 0);
  assert.equal(calcular(e, D).resumo.mundoAtual.mundo, 'Fairy Tail');
  ui.removerMundoVisitado(e, 0);
  assert.equal(e.mundoAtual, 0, 'tirar o mundo atual põe a marca no de antes (aqui, o inicial)');
});

test('Copiar build: mundo atual e, embaixo, os mundos disponíveis', () => {
  const s = gerarBuildColar(calcular(build(2), D));
  assert.ok(s.includes([
    '',
    'Worlds',
    "Current World: Fairy Tail (Hundred Years' Quest) [DR 8]",
    'Available worlds:',
    '- My Hero Academia (Start of canon) [DR 5] — starting world',
    '- Real Life/History (19th century and earlier (no crisis)) [DR 3]',
    "- Fairy Tail (Hundred Years' Quest) [DR 8]",
    '- Akame ga Kill! [DR 6]',
    '',
    'Final balance ',
  ].join('\n')), s);
  assert.ok(s.startsWith('Contractor: Marcos\nStarting World: My Hero Academia (Start of canon) [DR 5]\nStarting budget '), 'cabeçalho só com o mundo inicial');
  assert.ok(!/worlds visited/.test(s));
  assert.ok(!/Current World|Available worlds/.test(gerarBuildColar(calcular(estadoVazio(), D))), 'sem mundo novo, nada muda');
});

test('Copiar build volta pela importação com a lista e o mundo atual', () => {
  for (const k of [0, 1, 2, 3]) {
    const im = importarDoInteractive(gerarBuildColar(calcular(build(k), D)), D).estado;
    assert.deepEqual([im.mundo, im.condicao, im.dr], ['My Hero Academia', 'Start of canon', 5]);
    assert.deepEqual(im.mundosVisitados, build().mundosVisitados);
    assert.equal(im.mundoAtual, k);
  }
  // Formato da versão anterior, com as duas linhas no cabeçalho, sem o título Worlds.
  const antes = 'Starting World: My Hero Academia (Start of canon) [DR 5]\nStarting budget 225\nChargen finished\nCurrent World: Fairy Tail (Hundred Years\' Quest) [DR 8]\nAvailable worlds:\n- My Hero Academia (Start of canon) [DR 5] — starting world\n- Real Life/History (19th century and earlier (no crisis)) [DR 3]\n- Fairy Tail (Hundred Years\' Quest) [DR 8]\n- Akame ga Kill! [DR 6]\n\nFinal balance 225\n';
  const ra = importarDoInteractive(antes, D);
  assert.deepEqual(ra.estado.mundosVisitados, build().mundosVisitados);
  assert.equal(ra.estado.mundoAtual, 2);
  assert.deepEqual(ra.fora, []);
  // Formato antigo: a linha do mundo atual só passa (não havia lista), e a build abre igual.
  const velho = 'Contractor: Marcos\nStarting World: My Hero Academia [DR 5]\nStarting budget 225\nChargen finished\nCurrent World: Akame ga Kill! [DR 6] — worlds visited: 4\n\nFinal balance 225\n';
  const r = importarDoInteractive(velho, D);
  assert.equal(r.estado.mundo, 'My Hero Academia');
  assert.deepEqual(r.estado.mundosVisitados, []);
  assert.deepEqual(r.fora, []);
});

test('texto da build (wcb/1): "Mundo atual" só com a marca, e volta igual', () => {
  const comMarca = exportarTexto(build(2), D);
  assert.match(comMarca, /- Akame ga Kill! \| DR 6\nMundo atual: 2\n/);
  const volta = importarTexto(comMarca, D).estado;
  assert.equal(volta.mundoAtual, 2);
  assert.equal(exportarTexto(volta, D), comMarca);
  const semMarca = exportarTexto(build(), D);
  assert.ok(!/Mundo atual:/.test(semMarca));
  assert.equal(importarTexto(semMarca, D).estado.mundoAtual, null);
  assert.match(exportarTexto(build(), D, { idioma: 'en' }), /## Visited worlds\n/);
  assert.match(exportarTexto(build(2), D, { idioma: 'en' }), /\nCurrent world: 2\n/);
  assert.equal(importarTexto(exportarTexto(build(2), D, { idioma: 'en' }), D).estado.mundoAtual, 2);
});

test('gerador de missões usa o mundo marcado como atual', () => {
  const atual = (e) => contextoDasMissoes(e, calcular(e, D), D).atual;
  assert.equal(atual(build()).mundo, 'Akame ga Kill!');
  assert.equal(atual(build(2)).mundo, 'Fairy Tail');
  assert.equal(atual(build(2)).dr, 8);
  assert.equal(atual(build(0)).mundo, 'My Hero Academia');
});

test('Caderno: botão "Estou aqui" em cada mundo e a lista de mundos disponíveis embaixo do atual', () => {
  assert.match(fonteUi, /data-a="visita-aqui" data-i="' \+ k \+ '"/);
  assert.match(fonteUi, /case 'visita-aqui':/);
  assert.match(fonteUi, /fixarMundoAtual\(e\); e\.mundosVisitados\.push/);
  const idiomas = readFileSync(new URL('../fonte/idiomas.js', import.meta.url), 'utf8');
  for (const k of ['caderno.mundosDisponiveis', 'caderno.estouAqui', 'caderno.estouAquiEm', 'caderno.voceEstaAqui']) assert.equal((idiomas.match(new RegExp("'" + k.replace('.', '\\.') + "'", 'g')) || []).length, 2, k);
});
