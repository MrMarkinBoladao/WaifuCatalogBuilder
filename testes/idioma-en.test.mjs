import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular } from '../fonte/motor.js';
import { definirIdioma, tm, definirTraducaoDeDados, IDIOMAS_INFO, BANDEIRAS } from '../fonte/idiomas.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|está|até|cada|aba|informe|comprad[oa]|exige|vezes|alguém|séquito|cópia)\b/i;

test('seletor de idioma: Português (Brasil) e English (United States), cada um com bandeira', () => {
  assert.deepEqual(IDIOMAS_INFO.map((x) => x.codigo), ['pt', 'en']);
  for (const x of IDIOMAS_INFO) assert.ok(BANDEIRAS[x.bandeira].startsWith('<svg'), x.codigo);
});

test('em inglês, avisos e requisitos do motor saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const e = estadoMedio();
    e.dr = 11; e.emprestimo = 9999;
    e.compras = e.compras.filter((c) => !c.id.includes('seal-of-approval'));
    e.compras.push({ id: 'bindings/tempest-jewelry', quantidade: 1 }, { id: 'bindings/shroud-of-power', quantidade: 1 }, { id: 'outros-perks/power-swap', quantidade: 1 });
    e.missoes = [{ nome: 'M', situacao: 'concluida', creditos: 5 }];
    e.emprestimos = [{ descricao: 'x', valor: -50 }];
    e.companions.push({ nome: 'Z', obra: 'o', tier: 'Q', entrada: 'compra', papel: 'companion', estado: 'no séquito' });
    const R = calcular(e, D);
    assert.ok(R.avisos.length >= 8);
    for (const a of R.avisos) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
    assert.equal(tm('Shroud of Power ou EVE Chip e Luxury Goods comprado 5 vezes'), 'Shroud of Power or EVE Chip and Luxury Goods bought 5 times');
  } finally {
    definirIdioma('pt');
  }
});

test('toda frase dos dados que aparece na interface tem tradução em inglês', () => {
  const faltam = [];
  const ver = (s) => { if (typeof s === 'string' && /[ãõçáéíóúâêôª]|\b(de|do|da|ou|com|sem|na|no)\b/.test(s) && !D.documento.traducaoEn[s]) faltam.push(s); };
  for (const c of Object.values(D.categorias)) {
    for (const op of c.opcoes) {
      if (op.escolha) { ver(op.escolha.rotulo); for (const o of op.escolha.opcoes || []) ver(o.valor); }
      for (const d of op.descontos || []) ver(d.condicao);
      const req = (r) => { if (!r) return; ver(r.declarado); for (const x of r.todos || []) req(x); for (const x of r.qualquerDe || []) req(x); };
      req(op.requisitos);
    }
  }
  assert.deepEqual(faltam, []);
});

test('em português, tm() não mexe no texto', () => {
  definirIdioma('pt');
  assert.equal(tm('Requisito não atendido: A exige B ou C.'), 'Requisito não atendido: A exige B ou C.');
});
