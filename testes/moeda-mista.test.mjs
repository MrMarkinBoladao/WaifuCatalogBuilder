// Moeda mista: Sanctuary e Stronghold por 1 IMG para quem já tem o outro; 13ª compra de Pocket Star II.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, precoDaCompra } from '../fonte/motor.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const op = (id) => Object.values(D.categorias).flatMap((c) => c.opcoes).find((o) => o.id === id);
const linhas = (R) => R.blocos.flatMap((b) => b.linhas).map((l) => ({ ...l, id: l.op && l.op.id }));

test('Pocket Star II: a 13ª compra custa 1 IMG e devolve 900 créditos', () => {
  const ps = op('sanctuaries-e-strongholds/pocket-star-ii-voyages');
  assert.deepEqual(precoDaCompra(ps, 13, []), { ok: true, creditos: -900, img: 1 });
  assert.deepEqual(precoDaCompra(ps, 2, []), { ok: true, creditos: 100, img: 0 });
});

test('Sanctuary pago em IMG: 1 IMG na conta e exige o Stronghold', () => {
  const s = op('sanctuaries-e-strongholds/sanctuary');
  const img = s.escolha.opcoes.find((a) => a.custoImg).valor;
  assert.deepEqual(precoDaCompra(s, 1, [img]), { ok: true, creditos: 0, img: 1 });
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [{ id: 'sanctuaries-e-strongholds/sanctuary', escolha: img }];
  let R = calcular(e, D);
  const l = linhas(R).find((x) => x.id === 'sanctuaries-e-strongholds/sanctuary');
  assert.equal(l.custoImg, 1);
  assert.equal(l.custo, 0);
  assert.ok(R.avisos.some((a) => a.etiqueta === 'ERRO' && /exige Stronghold na build/.test(a.texto)));
  e.compras.push({ id: 'sanctuaries-e-strongholds/stronghold', escolha: '15 créditos' });
  R = calcular(e, D);
  assert.ok(!R.avisos.some((a) => /exige Stronghold na build/.test(a.texto)));
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    e.compras.pop();
    const a = calcular(e, D).avisos.find((x) => /Stronghold na build/.test(x.texto));
    assert.equal(tm(a.texto), 'Sanctuary: the price "1 IMG (already has the Stronghold)" requires Stronghold in the build.');
  } finally {
    definirIdioma('pt');
  }
});
