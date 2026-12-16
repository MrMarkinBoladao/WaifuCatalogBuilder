// Elemental Inkarnation: "Choose one Catalog element ... This perk can be repurchased multiple times, each to gain an
// additional element." O cartão mostra os 12 elementos do Elemental System como botões; cada clique compra um, e o
// que já foi comprado some da lista. Saves antigos (quantidade 3, lista de elementos, elemento repetido) abrem igual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { calcular, estadoVazio, indexarDados, idsCompradosPelaLista, migrarCompraPelaLista } from '../fonte/motor.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { validar } from '../ferramentas/validar-dados.mjs';

const D = carregarDados();
const IX = indexarDados(D);
const EI = 'bindings/elemental-inkarnation';
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const ELEMENTOS = ['Luminal', 'Umbral', 'Volcanic', 'Boreal', 'Xeric', 'Pelagic', 'Storm', 'Bestial', 'Jungle', 'Burial', 'Cyber', 'Astral'];

function base(compras) {
  const e = estadoVazio();
  e.dr = 5;
  e.emprestimo = 500;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }, { id: 'bindings/slave-to-art' }].concat(compras);
  return e;
}
const linhasEI = (R) => R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === EI);
const repetidas = (R) => R.avisos.filter((a) => /^Escolha repetida em Elemental Inkarnation/.test(a.texto));

test('os 12 elementos do Elemental System, comprados pela lista e sem repetir', () => {
  const op = IX.porId.get(EI);
  assert.deepEqual(op.escolha.opcoes.map((o) => o.valor), ELEMENTOS);
  assert.deepEqual(op.escolha.semRepetir, []);
  assert.equal(op.escolha.comprarPelaLista, true);
  assert.equal(op.repeticao.max, ELEMENTOS.length);
  assert.deepEqual([...idsCompradosPelaLista(D)], [EI]);
});

test('uma linha por elemento: o preço segue 60, 30, 40 entre as linhas', () => {
  const R = calcular(base([{ id: EI, escolha: 'Luminal' }, { id: EI, escolha: 'Umbral' }, { id: EI, escolha: 'Volcanic' }]), D);
  assert.deepEqual(linhasEI(R).map((l) => l.custo), [60, 30, 40]);
  assert.deepEqual(repetidas(R), []);
});

test('elemento repetido (save antigo) continua na build e vira erro que diz qual', () => {
  const R = calcular(base([{ id: EI, escolha: 'Luminal' }, { id: EI, escolha: 'luminal' }]), D);
  assert.equal(linhasEI(R).length, 2);
  assert.equal(repetidas(R).length, 1);
  assert.equal(repetidas(R)[0].etiqueta, 'ERRO');
  assert.match(repetidas(R)[0].texto, /Luminal \(2 vezes\)/);
});

test('migração: quantidade 3 com lista de elementos vira três linhas, a que falta fica sem elemento', () => {
  const ids = idsCompradosPelaLista(D);
  const antes = [{ id: 'bindings/slave-to-art' }, { id: EI, quantidade: 3, escolha: ['Luminal', 'Umbral'], descontoManual: 5 }];
  const depois = migrarCompraPelaLista(antes, ids);
  assert.deepEqual(depois, [
    { id: 'bindings/slave-to-art' },
    { id: EI, escolha: 'Luminal', descontoManual: 5 },
    { id: EI, escolha: 'Umbral' },
    { id: EI, escolha: '' },
  ]);
  // o total não muda
  const custo = (compras) => linhasEI(calcular(base(compras), D)).reduce((s, l) => s + l.custo, 0);
  const semDesconto = [{ id: EI, quantidade: 3, escolha: ['Luminal', 'Umbral'] }];
  assert.equal(custo(semDesconto), 130);
  assert.equal(custo(migrarCompraPelaLista(semDesconto, ids)), 130);
});

test('migração: nada a mudar devolve a mesma lista; outras opções não mexem', () => {
  const ids = idsCompradosPelaLista(D);
  const ok = [{ id: EI, escolha: 'Luminal' }, { id: 'bindings/luxury-goods', quantidade: 2, escolha: ['Ring', 'Choker'] }];
  assert.equal(migrarCompraPelaLista(ok, ids), ok);
  assert.deepEqual(migrarCompraPelaLista([{ id: EI, escolha: ['Cyber'] }], ids), [{ id: EI, escolha: 'Cyber' }]);
});

test('conferidor: comprarPelaLista precisa de semRepetir', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'wcb-ei-'));
  try {
    cpSync(new URL('../dados', import.meta.url), pasta, { recursive: true });
    const arq = join(pasta, 'bindings.json');
    const b = JSON.parse(readFileSync(arq, 'utf8'));
    delete b.opcoes.find((o) => o.id === EI).escolha.semRepetir;
    writeFileSync(arq, JSON.stringify(b));
    const erros = validar({ dados: pasta }).erros.map(String);
    assert.ok(erros.some((x) => /comprarPelaLista precisa de escolha\.semRepetir/.test(x)), erros.join('\n'));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test('interface: cartão com os elementos livres como botões, textos em pt e en', () => {
  assert.match(fonte, /function listaDeCompra\(op, compras, fraco\)/);
  assert.match(fonte, /data-a="adicionar-escolha"/);
  assert.match(fonte, /case 'adicionar-escolha':/);
  assert.match(fonte, /migrarCompraPelaLista\(/);
  for (const k of ['op.listaPrimeiro', 'op.listaOutro']) {
    assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
  }
});
