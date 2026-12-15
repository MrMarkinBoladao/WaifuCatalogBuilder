// Talent Sharing: uma compra por Talent do contractor; o que uma Binding ou Heritage já compartilha vem de graça,
// e a compra paga do mesmo Talent volta com reembolso total.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, migrarTalentSharing, talentDoNome, indexarDados } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const IX = indexarDados(D);
const TS = 'outros-perks/talent-sharing';
const PT = /\b(não|com|sem|para|uma|que|do|da|na|está|falta|esse|já|outra|compra|volta|você|tem|qual)\b/i;
const linhas = (R, id) => R.blocos.flatMap((b) => b.linhas).filter((l) => l.op && l.op.id === id);
const pagas = (R) => linhas(R, TS).filter((l) => !l.gratisDe);
const gratis = (R) => linhas(R, TS).filter((l) => l.gratisDe);
const avisos = (R) => R.avisos.map((a) => a.texto);
const doTS = (R) => avisos(R).filter((x) => /^Talent Sharing/.test(x));

function base(compras) {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = compras;
  return e;
}
const lunarian = ['heritages/the-threefold-path', 'heritages/fairest-of-them-all', 'heritages/mother-mighty'].map((id) => ({ id }));

test('cada compra compartilha um Talent seu por 5, e a linha leva o nome do Talent', () => {
  const R = calcular(base([
    { id: 'talents/athletic-talent' }, { id: 'talents/psychic-talent' },
    { id: TS, escolha: 'athletic' }, { id: TS, escolha: 'Psychic Talent' },
  ]), D);
  assert.deepEqual(pagas(R).map((l) => [l.escolha[0], l.custo]), [['Athletic Talent', 5], ['Psychic Talent', 5]]);
  assert.deepEqual(doTS(R), []);
  assert.deepEqual(R.talentSharing.talents.map((t) => t.nome), ['Athletic Talent', 'Psychic Talent']);
});

test('Mother, Mighty compartilha de graça os 11 Talents da Lunarian, cada um com o nome', () => {
  const R = calcular(base(lunarian), D);
  const g = gratis(R);
  assert.equal(g.length, 11);
  assert.ok(g.every((l) => l.custo === 0 && l.gratisDe === 'Mother, Mighty'));
  assert.deepEqual(g.map((l) => l.escolha[0]).sort(), [
    'Administrative Talent', 'Aesthetic Talent', 'Algorithm Talent', 'Athletic Talent', 'Communication Talent', 'Covert Talent',
    'Exploration Talent', 'Land Talent', 'Martial Talent', 'Performance Talent', 'Soul Talent',
  ]);
});

test('comprar Talent Sharing não vira desconto no Mother, Mighty (antes, qualquer compra tirava 55 dele)', () => {
  const sem = calcular(base(lunarian), D);
  const com = calcular(base([...lunarian, { id: 'talents/psychic-talent' }, { id: TS, escolha: 'Psychic Talent' }]), D);
  const mm = (R) => linhas(R, 'heritages/mother-mighty')[0];
  assert.equal(mm(com).custo, mm(sem).custo);
  assert.deepEqual(mm(com).descontos, mm(sem).descontos);
  assert.equal(pagas(com)[0].custo, 5);
});

test('compra paga de um Talent que já vem compartilhado de graça volta com reembolso total', () => {
  const R = calcular(base([...lunarian, { id: TS, escolha: 'Athletic Talent' }]), D);
  const l = pagas(R)[0];
  assert.equal(l.lista, 5);
  assert.equal(l.custo, 0);
  assert.equal(l.reembolsoTotal, 'Mother, Mighty');
  assert.deepEqual(l.descontos, [{ valor: 5, motivo: 'reembolso total: Mother, Mighty já compartilha esse Talent' }]);
  assert.ok(doTS(R).some((x) => /Mother, Mighty já compartilha esse Talent de graça; a compra volta com reembolso total/.test(x)), doTS(R).join('\n'));
  assert.ok(!avisos(R).some((x) => /passam de 80%/.test(x)), 'reembolso total não esbarra no teto de 80%');
});

test('Sacrificed Sheep compartilha Blessed Talent de graça', () => {
  const op = IX.porId.get('heritages/sacrificed-sheep-please-respond');
  assert.ok(op.gratis.some((g) => g.id === TS && g.escolha === 'Blessed Talent'));
});

test('Grand Tapestry dá Talent Sharing de cada Talent que você tem, e de Psychic Talent', () => {
  const R = calcular(base([
    { id: 'talents/martial-talent' }, { id: 'talents/soul-talent' }, { id: 'bindings/grand-tapestry' },
    { id: TS, escolha: 'Martial Talent' },
  ]), D);
  const g = gratis(R).filter((l) => l.gratisDe === 'Grand Tapestry').map((l) => l.escolha[0]).sort();
  assert.deepEqual(g, ['Martial Talent', 'Psychic Talent', 'Soul Talent']);
  assert.equal(pagas(R)[0].custo, 0, 'a compra de Martial volta com reembolso total');
  assert.ok(!R.avisos.some((a) => a.etiqueta === 'NÃO IMPLEMENTADA' && /Grand Tapestry/.test(a.texto)));
});

test('a mesma partilha vinda de duas fontes conta uma vez', () => {
  const R = calcular(base([...lunarian, { id: 'bindings/grand-tapestry' }]), D);
  const nomes = gratis(R).map((l) => l.escolha[0]);
  assert.equal(new Set(nomes).size, nomes.length);
  assert.equal(gratis(R).find((l) => l.escolha[0] === 'Athletic Talent').gratisDe, 'Mother, Mighty');
});

test('avisos: Talent fora da build, compra sem Talent e o mesmo Talent duas vezes', () => {
  const R = calcular(base([
    { id: 'talents/athletic-talent' },
    { id: TS, escolha: 'Engineering Talent' }, { id: TS }, { id: TS, escolha: 'Athletic Talent' }, { id: TS, escolha: 'Athletic' },
  ]), D);
  const a = doTS(R);
  assert.ok(a.includes('Talent Sharing (Engineering Talent): esse Talent não está na build; Talent Sharing só compartilha um Talent que você tem.'), a.join('\n'));
  assert.ok(a.includes('Talent Sharing: falta dizer qual Talent é compartilhado.'));
  assert.ok(a.includes('Talent Sharing (Athletic Talent): esse Talent já é compartilhado em outra compra.'));
  assert.ok(!R.avisos.some((x) => x.etiqueta === 'ERRO' && /Talent Sharing/.test(x.texto)));
});

test('Sticky Fingers entra como Tantric Talent', () => {
  assert.deepEqual(talentDoNome('Tantric Talent', IX), { id: 'lures/sticky-fingers', nome: 'Tantric Talent' });
  assert.deepEqual(talentDoNome('Sticky Fingers', IX), { id: 'lures/sticky-fingers', nome: 'Tantric Talent' });
  const R = calcular(base([{ id: 'lures/sticky-fingers' }, { id: TS, escolha: 'Tantric Talent' }]), D);
  assert.deepEqual(R.talentSharing.talents, [{ id: 'lures/sticky-fingers', nome: 'Tantric Talent' }]);
  assert.equal(pagas(R)[0].custo, 5);
  assert.deepEqual(doTS(R), []);
});

test('saves antigos: várias cópias numa compra só viram uma compra por Talent', () => {
  const antigas = [{ id: 'talents/athletic-talent' }, { id: TS, quantidade: 3, escolha: ['Athletic Talent', 'Psychic Talent'] }, { id: TS, escolha: 'Soul Talent' }];
  const novas = migrarTalentSharing(antigas);
  assert.deepEqual(novas, [
    { id: 'talents/athletic-talent' },
    { id: TS, escolha: 'Athletic Talent' }, { id: TS, escolha: 'Psychic Talent' }, { id: TS },
    { id: TS, escolha: 'Soul Talent' },
  ]);
  const semMudar = [{ id: TS, escolha: 'Athletic Talent' }];
  assert.equal(migrarTalentSharing(semMudar), semMudar);
  const R = calcular(base(antigas), D);
  assert.equal(pagas(R).length, 4);
  assert.equal(pagas(R).reduce((a, l) => a + l.custo, 0), 20);
});

test('texto da build: cada Talent numa linha, e volta igual na importação', () => {
  const e = base([{ id: 'talents/athletic-talent' }, { id: 'talents/psychic-talent' }, { id: TS, escolha: 'Athletic Talent' }, { id: TS, escolha: 'Psychic Talent' }]);
  const txt = exportarTexto(e, D);
  assert.ok(txt.includes('- Talent Sharing [Athletic Talent] | custo 5'), txt);
  assert.ok(txt.includes('- Talent Sharing [Psychic Talent] | custo 5'));
  const imp = importarTexto(txt, D);
  const R = calcular(imp.estado, D);
  assert.deepEqual(pagas(R).map((l) => l.escolha[0]), ['Athletic Talent', 'Psychic Talent']);
});

test('build para colar: o reembolso total sai em inglês', () => {
  const R = calcular(base([...lunarian, { id: TS, escolha: 'Athletic Talent' }]), D);
  const s = gerarBuildColar(R);
  assert.match(s, /Talent Sharing: Athletic Talent refunded in full \(already shared for free by Mother, Mighty\)/);
  assert.match(s, /Talent Sharing: Athletic Talent free \(from Mother, Mighty\)/);
});

test('em inglês, os avisos e o motivo do Talent Sharing saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const R = calcular(base([
      ...lunarian, { id: 'talents/psychic-talent' },
      { id: TS, escolha: 'Athletic Talent' }, { id: TS, escolha: 'Engineering Talent' }, { id: TS }, { id: TS, escolha: 'Psychic Talent' }, { id: TS, escolha: 'Psychic' },
    ]), D);
    for (const x of doTS(R)) assert.ok(!PT.test(tm(x)), tm(x));
    const motivo = pagas(R)[0].descontos[0].motivo;
    assert.equal(tm(motivo), 'full refund: Mother, Mighty already shares that Talent');
  } finally {
    definirIdioma('pt');
  }
});
