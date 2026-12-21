import test from 'node:test';
import assert from 'node:assert/strict';
import { registroMeu, importarMeusSemConflito, meusSelecionados, meuCurto, meuDoCurto } from '../fonte/personagens.js';
import { codigoDosMeus, lerCodigoDosMeus, pareceCodigoDosMeus, pareceCodigoDaBuild, codigoDaBuild } from '../fonte/saves.js';

const ana = registroMeu({ id: 'm:ana', nome: 'Ana', obra: 'Obra', sub: 'Alt', tier: 7, tags: ['cl', 'dg'], uid: 'u1', nota: 'minha nota' });
const bia = registroMeu({ id: 'm:bia', nome: 'Bia', obra: 'Outra', tier: 'X' });
const cleo = registroMeu({ id: 'm:cleo', nome: 'Cleo', obra: 'Terceira', tier: 3, tags: ['ps'] });

test('o código leva só os marcados, com todos os dados, e volta igual', async () => {
  const marcados = meusSelecionados([ana, bia, cleo], new Set(['m:cleo', 'm:ana']));
  assert.deepEqual(marcados.map((x) => x.nome), ['Ana', 'Cleo']);
  const codigo = await codigoDosMeus(marcados);
  assert.match(codigo, /^WCP[01]\.[A-Za-z0-9_-]+$/);
  assert.ok(pareceCodigoDosMeus(codigo));
  assert.ok(!pareceCodigoDaBuild(codigo));
  assert.ok(pareceCodigoDosMeus(codigo.slice(0, 20) + '\n ' + codigo.slice(20)), 'quebra de linha do chat não atrapalha');
  const lido = await lerCodigoDosMeus(codigo);
  assert.equal(lido.ignorados, 0);
  assert.deepEqual(lido.registros, marcados);
  assert.deepEqual(meuDoCurto(meuCurto(bia)), bia);
});

test('código errado ou de build dá erro, não quebra', async () => {
  assert.equal((await lerCodigoDosMeus('WCP1.abc')).erro, 'codigo');
  assert.equal((await lerCodigoDosMeus('oi')).erro, 'codigo');
  const build = await codigoDaBuild({ contractor: 'x' });
  assert.ok(!pareceCodigoDosMeus(build));
});

test('importar sem conflito: novo entra, igual é pulado, diferente fica como estava', () => {
  const celular = [registroMeu({ id: 'm:outra', nome: 'Ana', obra: 'Obra', tier: 2 }), registroMeu({ id: 'm:bia', nome: 'Zoe', obra: 'Z', tier: 1 })];
  const r = importarMeusSemConflito(celular, [ana, bia, cleo]);
  // Ana: mesmo nome e obra, dados diferentes -> mantida. Bia: o id m:bia já é da Zoe (outro nome e outra obra) -> entra com id novo.
  assert.equal(r.mantidos, 1);
  assert.equal(r.adicionados, 2);
  assert.equal(r.lista.length, 4);
  assert.equal(r.lista[0].tier, 2, 'o que já estava não muda');
  assert.deepEqual([r.lista[1].id, r.lista[1].nome], ['m:bia', 'Zoe']);
  const biaNova = r.lista.find((x) => x.nome === 'Bia');
  assert.notEqual(biaNova.id, 'm:bia');
  assert.equal(new Set(r.lista.map((x) => x.id)).size, 4);
  const deNovo = importarMeusSemConflito(r.lista, [cleo, bia]);
  assert.equal(deNovo.iguais, 2, 'importar o mesmo código de novo não duplica');
  assert.equal(deNovo.lista.length, 4);
});

test('substituir mantém o id de antes; guardar os dois cria outro id', () => {
  const celular = [registroMeu({ id: 'm:velha', nome: 'Ana', obra: 'Obra', tier: 2 })];
  const sub = importarMeusSemConflito(celular, [ana], 'substituir');
  assert.equal(sub.substituidos, 1);
  assert.equal(sub.lista.length, 1);
  assert.equal(sub.lista[0].id, 'm:velha');
  assert.equal(sub.lista[0].tier, 7);
  const ambos = importarMeusSemConflito(celular, [ana], 'ambos');
  assert.equal(ambos.copias, 1);
  assert.equal(ambos.lista.length, 2);
  assert.notEqual(ambos.lista[1].id, 'm:velha');
  assert.notEqual(ambos.lista[1].id, ambos.lista[0].id);
  assert.equal(new Set(ambos.lista.map((x) => x.id)).size, 2);
  assert.equal(celular.length, 1, 'não mexe na lista original');
});

test('id repetido de outra pessoa ganha id novo e nada é sobrescrito', () => {
  const celular = [registroMeu({ id: 'm:x', nome: 'Duda', obra: 'D', tier: 4 })];
  const vindo = [registroMeu({ id: 'm:x', nome: 'Eva', obra: 'E' }), registroMeu({ id: 'm:x', nome: 'Fê', obra: 'F' }), registroMeu({ id: 'm:x', nome: 'Duda', obra: 'Nova obra', tier: 9 })];
  const r = importarMeusSemConflito(celular, vindo);
  assert.equal(r.adicionados, 2, 'Eva e Fê entram com ids novos');
  assert.equal(r.mantidos, 1, 'Duda com o mesmo id e o mesmo nome é o mesmo personagem, e fica como estava');
  assert.equal(r.lista[0].tier, 4);
  assert.equal(new Set(r.lista.map((x) => x.id)).size, r.lista.length);
});

test('só os que já existem com outros dados viram conflito, para a pessoa decidir depois', () => {
  const aqui = [registroMeu({ id: 'm:velha', nome: 'Ana', obra: 'Obra', tier: 2 }), cleo];
  const r = importarMeusSemConflito(aqui, [ana, cleo, bia]);
  assert.equal(r.conflitos.length, 1);
  assert.deepEqual([r.conflitos[0].importado.nome, r.conflitos[0].importado.tier, r.conflitos[0].atual.tier], ['Ana', 7, 2]);
  assert.equal(r.iguais, 1);
  assert.equal(r.adicionados, 1);
  const sem = importarMeusSemConflito([], [ana, bia]);
  assert.equal(sem.conflitos.length, 0, 'sem conflito, nada para decidir');
  const resolvido = importarMeusSemConflito(r.lista, r.conflitos.map((c) => c.importado), 'substituir');
  assert.equal(resolvido.substituidos, 1);
  assert.equal(resolvido.lista.find((x) => x.nome === 'Ana').tier, 7);
});
