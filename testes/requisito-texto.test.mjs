import test from 'node:test';
import assert from 'node:assert/strict';
import { TEXTOS } from '../fonte/idiomas.js';
import { calcular } from '../fonte/motor.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { estadoMedio } from './exemplos.mjs';

// O requisito que o Builder não verifica aparece só como requisito, sem dizer que a pessoa o declarou.
test('marcador de requisito não verificado mostra só o requisito', () => {
  assert.equal(TEXTOS.pt['marca.declarado'], 'requisito: {0}');
  assert.equal(TEXTOS.en['marca.declarado'], 'requirement: {0}');
  for (const l of ['pt', 'en']) assert.ok(!/declar/i.test(TEXTOS[l]['marca.declarado']), l);
});

test('aviso do Arlo não fala em requisito declarado', () => {
  const D = carregarDados();
  const e = estadoMedio();
  e.compras.push({ id: 'lures/arlo', quantidade: 1 });
  const R = calcular(e, D);
  const textos = R.avisos.map((a) => a.texto);
  for (const t of textos) assert.ok(!/declarad|declarou/i.test(t), t);
});
