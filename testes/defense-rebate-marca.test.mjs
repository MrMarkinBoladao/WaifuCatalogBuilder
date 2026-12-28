// Marca "pode ter desconto" nas Defenses: só aparece quando alguém da build pode dar o Defense Rebate dela.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carregarDados } from '../ferramentas/montar.mjs';

const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const D = carregarDados();

test('toda Defense tem o rebate por pessoa do documento', () => {
  for (const op of D.categorias.defenses.opcoes) assert.ok((op.descontos || []).some((d) => d.tipo === 'porMembro'), op.id);
});

test('a marca do rebate depende de quem está na build', () => {
  const corpo = fonte.slice(fonte.indexOf('function quemDaRebate('), fonte.indexOf('function marcasDe('));
  assert.match(corpo, /if \(rebatesDesligados\(\)\) return \[\];/);
  assert.match(corpo, /p\.ativo/);
  assert.match(corpo, /origens\/walk-in/);
  assert.match(corpo, /sugereRebatePessoa\(p, op\.id\)/);
  assert.match(corpo, /c\.rebates/);
  const marcas = fonte.slice(fonte.indexOf('function marcasDe('), fonte.indexOf('function estadoDaOpcao('));
  assert.match(marcas, /if \(d\.tipo === 'porMembro'\) \{\s*const quem = quemDaRebate\(op\);\s*return quem\.length \?/);
});
