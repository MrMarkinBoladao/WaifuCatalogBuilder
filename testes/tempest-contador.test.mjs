// Contador do Tempest Jewelry: "You receive one new piece of jewelry each day, up to a limit of 5 unused pieces at a
// time. This limit increases by one for each member of your retinue, including yourself, currently wearing this
// jewelry." Luxury Goods, Additional Stock e Shackles dão, cada compra, mais uma joia por dia e +5 no limite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, normalizarTempest, contadorTempest, usaJoiaPorPadrao, ID_TEMPEST, formasDeBinding, FORMAS_DE_CAPTURA, indexarDados } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar, linhaTempestColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const LG = 'bindings/luxury-goods';
const AS = 'bindings/additional-stock';
const SH = 'bindings/shackles';
const TIPOS = ['Choker', 'Ring', 'Bracelet and Anklet', 'Armlet and Thighlet', 'Headpiece', 'Facepiece'];
const interfaceJs = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');

function base(compras, extra = {}) {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = compras;
  return Object.assign(e, extra);
}
const tempest = (tipo = 'Choker') => ({ id: ID_TEMPEST, escolha: tipo });
const luxos = (n) => TIPOS.slice(1, 1 + n).map((x) => ({ id: LG, escolha: x }));

test('sem Tempest Jewelry na build: sem contador', () => {
  assert.equal(calcular(base([{ id: 'bindings/seal-of-approval' }]), D).resumo.tempest, null);
  assert.equal(calcular(base([]), D).resumo.tempest, null);
});

test('só o Tempest Jewelry: 1 por dia, limite 5', () => {
  const tp = calcular(base([tempest()]), D).resumo.tempest;
  assert.equal(tp.porDia, 1);
  assert.equal(tp.limite, 5);
  assert.equal(tp.usando.total, 0);
});

test('cada Luxury Goods, Additional Stock e Shackles: +1 por dia e +5 no limite', () => {
  const R = calcular(base([tempest(), ...luxos(5), { id: AS, quantidade: 3 }, { id: SH }]), D);
  const tp = R.resumo.tempest;
  assert.deepEqual(tp.perks.map((p) => p.n), [5, 3, 1]);
  assert.equal(tp.porDia, 1 + 5 + 3 + 1);
  assert.equal(tp.limite, 5 + 5 * 9);
  // os outros perks do grupo não mexem na conta
  const outro = calcular(base([tempest(), ...luxos(1), { id: 'bindings/designer-set' }, { id: 'bindings/jewels-of-discord' }]), D).resumo.tempest;
  assert.equal(outro.porDia, 2);
  assert.equal(outro.limite, 10);
});

test('save antigo com quantidade no Luxury Goods conta cada cópia', () => {
  const tp = calcular(base([tempest(), { id: LG, escolha: 'Ring', quantidade: 2 }]), D).resumo.tempest;
  assert.equal(tp.porDia, 3);
});

test('quem usa joia só muda o limite: contractor marcado e cada pessoa do séquito na lista', () => {
  const companions = [
    { nome: 'A', tier: 3 },
    { nome: 'B', tier: 4, papel: 'follower' },
    { nome: 'C', tier: 2, papel: 'figurante' },
    { nome: 'D', tier: 2, papel: 'familiar' },
    { nome: 'E', tier: 3, entrada: 'yeet' },
    { nome: 'F', tier: 3, estado: 'vendida' },
    { nome: 'G', tier: 3, estado: 'morta' },
  ];
  const sem = calcular(base([tempest()], { companions }), D).resumo.tempest;
  // na lista: quem está no séquito, sem Yeet; o familiar entra, mas sem marca
  assert.deepEqual(sem.usando.pessoas.map((p) => [p.nome, p.usa]), [['A', true], ['B', true], ['C', true], ['D', false]]);
  assert.equal(sem.usando.sequito, 3);
  assert.equal(sem.porDia, 1);
  assert.equal(sem.limite, 5 + 3);
  const com = calcular(base([tempest()], { companions, tempest: { contractor: true } }), D).resumo.tempest;
  assert.equal(com.porDia, 1);
  assert.equal(com.limite, 5 + 4);
  assert.equal(com.usando.contractor, true);
});

test('marca padrão: comprada marcada; capturada marcada só com o Tempest como única forma de binding', () => {
  const companions = [{ nome: 'Comprada', tier: 3, entrada: 'compra' }, { nome: 'Presa', tier: 3, entrada: 'captura' }, { nome: 'Missao', tier: 3, entrada: 'gratis' }];
  const so = calcular(base([tempest()], { companions }), D).resumo.tempest;
  assert.deepEqual(so.formas, [ID_TEMPEST]);
  assert.deepEqual(so.usando.pessoas.map((p) => [p.nome, p.usa, p.padrao]), [['Comprada', true, true], ['Presa', true, true], ['Missao', true, true]]);
  // a mordida do Dragon Thrall é outra forma de captura: a capturada perde a marca padrão
  const comDragao = calcular(base([tempest(), { id: 'heritages/dragon-thrall' }], { companions }), D).resumo.tempest;
  assert.deepEqual(comDragao.formas, [ID_TEMPEST, 'heritages/dragon-thrall']);
  assert.deepEqual(comDragao.usando.pessoas.map((p) => p.usa), [true, false, true]);
  const contagem = new Map([[ID_TEMPEST, 1], ['heritages/dragon-thrall', 1]]);
  const tp = contadorTempest(contagem, [{ nome: 'Presa', entrada: 'captura' }, { nome: 'Comprada', entrada: 'compra' }], null, null, '', formasDeBinding(contagem, indexarDados(D)));
  assert.deepEqual(tp.formas, [ID_TEMPEST, 'heritages/dragon-thrall']);
  assert.deepEqual(tp.usando.pessoas.map((p) => p.usa), [false, true]);
  // as outras formas de captura do documento e as bindings de verdade também contam; Empty Hand e perks de binding não
  const ix = indexarDados(D);
  for (const id of FORMAS_DE_CAPTURA) assert.ok(ix.porId.get(id), id);
  assert.deepEqual(formasDeBinding(new Map([[ID_TEMPEST, 1], ['lures/space-truckin', 1], [LG, 2]]), ix), [ID_TEMPEST, 'lures/space-truckin']);
  assert.deepEqual(formasDeBinding(new Map([[ID_TEMPEST, 1], ['bindings/seal-of-approval', 1]]), ix), [ID_TEMPEST, 'bindings/seal-of-approval']);
  assert.deepEqual(formasDeBinding(new Map([['bindings/empty-hand', 1], [ID_TEMPEST, 0]]), ix), []);
});

test('marca posta à mão vence a padrão; save antigo com o número do séquito marca as primeiras N', () => {
  const companions = [{ nome: 'Ana', tier: 3 }, { nome: 'Bia', tier: 3, entrada: 'captura' }, { nome: 'Cris', tier: 3 }];
  const mao = calcular(base([tempest()], { companions, tempest: { quem: { ana: false, ' BIA ': true } } }), D).resumo.tempest;
  assert.deepEqual(mao.usando.pessoas.map((p) => [p.nome, p.usa, p.manual]), [['Ana', false, true], ['Bia', true, true], ['Cris', true, false]]);
  assert.equal(mao.limite, 7);
  const antigo = calcular(base([tempest()], { companions, tempest: { sequito: 1 } }), D).resumo.tempest;
  assert.equal(antigo.usando.legado, true);
  assert.deepEqual(antigo.usando.pessoas.map((p) => p.usa), [true, false, false]);
  assert.equal(antigo.limite, 6);
  assert.equal(calcular(base([tempest()], { companions, tempest: { sequito: 0 } }), D).resumo.tempest.limite, 5);
  // o número antigo não passa de quem está na lista
  assert.equal(calcular(base([tempest()], { companions, tempest: { sequito: 9 } }), D).resumo.tempest.limite, 8);
  // em branco: a regra padrão
  assert.equal(calcular(base([tempest()], { companions, tempest: { sequito: '' } }), D).resumo.tempest.limite, 8);
});

test("Couple's Account: o parceiro conta como você só se marcado; sem Couple a marca não vale", () => {
  const extra = { intensity: ['intensity/couples-account-cooperative'], origemParceiro: { nome: 'Ana', id: 'origens/drop-in', escolha: '' } };
  const so = calcular(base([tempest()], { ...extra }), D).resumo.tempest;
  assert.equal(so.usando.temParceiro, true);
  assert.equal(so.usando.parceiroNome, 'Ana');
  assert.equal(so.limite, 5);
  const ambos = calcular(base([tempest(), ...luxos(2)], { ...extra, tempest: { contractor: true, parceiro: true } }), D).resumo.tempest;
  assert.equal(ambos.porDia, 3); // a joia é comprada uma vez e serve aos dois: um estoque só
  assert.equal(ambos.limite, 5 + 10 + 2);
  const solo = calcular(base([tempest()], { tempest: { contractor: true, parceiro: true } }), D).resumo.tempest;
  assert.equal(solo.usando.temParceiro, false);
  assert.equal(solo.limite, 6);
});

test('Danger Rating X: Tempest como binding grátis conta, e a companion do contrato é a parceira', () => {
  const e = estadoVazio();
  e.drx = true;
  e.dr = 4;
  e.intensity = ['intensity/couples-account-cooperative'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.companions = [{ nome: 'Parceira', obra: 'Obra', tier: 'X', entrada: 'drx' }, { nome: 'A', tier: 3 }];
  e.compras = [tempest(), ...luxos(5), { id: AS }];
  const tp = calcular(e, D).resumo.tempest;
  assert.equal(tp.porDia, 7);
  assert.equal(tp.usando.temParceiro, true);
  assert.equal(tp.usando.parceiroNome, 'Parceira');
  assert.deepEqual(tp.usando.pessoas.map((p) => p.nome), ['A']); // a parceira não entra na lista do séquito
  assert.equal(tp.limite, 5 + 30 + 1);
  e.tempest = { contractor: true, parceiro: true };
  assert.equal(calcular(e, D).resumo.tempest.limite, 5 + 30 + 3);
});

test('Intensity não muda a conta', () => {
  const a = calcular(base([tempest(), ...luxos(1)]), D).resumo.tempest;
  const b = calcular(base([tempest(), ...luxos(1)], { intensity: ['intensity/snail-mail', 'intensity/only-followers'] }), D).resumo.tempest;
  assert.equal(a.porDia, b.porDia);
  assert.equal(a.limite, b.limite);
});

test('normalizarTempest: save antigo sem o campo fica no padrão', () => {
  assert.deepEqual(normalizarTempest(undefined), { contractor: false, parceiro: false, sequito: null, quem: {} });
  assert.deepEqual(normalizarTempest({ contractor: 'sim', sequito: '3' }), { contractor: false, parceiro: false, sequito: 3, quem: {} });
  assert.deepEqual(normalizarTempest({ sequito: -2, quem: { ' Ana ': true, Bia: 'sim', '': false } }), { contractor: false, parceiro: false, sequito: 0, quem: { ana: true } });
  assert.equal(estadoVazio().tempest.sequito, null);
  assert.deepEqual(estadoVazio().tempest.quem, {});
  assert.equal(usaJoiaPorPadrao({ estado: 'no séquito', entrada: 'captura', papel: 'follower' }), true);
  assert.equal(usaJoiaPorPadrao({ estado: 'no séquito', entrada: 'captura', papel: 'follower' }, 2), false);
  assert.equal(usaJoiaPorPadrao({ estado: 'no séquito', entrada: 'compra', papel: 'familiar' }), false);
  assert.equal(contadorTempest(new Map(), [], null, null), null);
});

test('texto da build (wcb/1): quem usa joia vai e volta; no padrão não sai linha', () => {
  const companions = [{ nome: 'Ana', tier: 3 }, { nome: 'Bia', tier: 3, entrada: 'captura' }, { nome: 'Cris', tier: 3 }];
  const padrao = exportarTexto(base([tempest()], { companions }), D);
  assert.doesNotMatch(padrao, /Tempest, quem usa/);
  const e = base([tempest()], {
    companions,
    intensity: ['intensity/couples-account-cooperative'],
    origemParceiro: { nome: 'Rui', id: 'origens/drop-in', escolha: '' },
    tempest: { contractor: true, parceiro: true, quem: { bia: true, ana: false, cris: false } },
  });
  const txt = exportarTexto(e, D);
  assert.match(txt, /^Tempest, quem usa: contractor, parceiro \| com joia: Bia \| sem joia: Ana; Cris$/m);
  const volta = importarTexto(txt, D).estado;
  assert.deepEqual(volta.tempest, { contractor: true, parceiro: true, sequito: null, quem: { bia: true, ana: false, cris: false } });
  assert.equal(exportarTexto(volta, D), txt);
  const so = importarTexto(exportarTexto(base([tempest()], { tempest: { contractor: true } }), D), D).estado;
  assert.deepEqual(so.tempest, { contractor: true, parceiro: false, sequito: null, quem: {} });
  // linha de save antigo: o número do séquito volta e continua valendo
  const antigo = importarTexto(txt.replace(/^Tempest, quem usa: .*$/m, 'Tempest, quem usa: contractor, séquito 2'), D).estado;
  assert.deepEqual(antigo.tempest, { contractor: true, parceiro: false, sequito: 2, quem: {} });
  assert.match(exportarTexto(antigo, D), /^Tempest, quem usa: contractor \| séquito 2$/m);
});

test('Copiar build: uma linha no fim do bloco Bindings, com a conta', () => {
  const R = calcular(base([tempest(), ...luxos(1), { id: SH }], { companions: [{ nome: 'A', tier: 3 }], tempest: { contractor: true } }), D);
  const txt = gerarBuildColar(R);
  assert.match(txt, /^Tempest Jewelry stock: 3 new pieces per day \(1 base \+ 1 Luxury Goods \+ 1 Shackles\); up to 17 unused pieces \(5 base \+ 10 from perks \+ 2 wearing: you, A\)$/m);
  const bindings = txt.split('\n\n').find((b) => b.startsWith('Bindings\n'));
  assert.match(bindings.split('\n').pop(), /^Tempest Jewelry stock:/);
  assert.equal(linhaTempestColar(null), '');
  assert.match(linhaTempestColar(calcular(base([tempest()]), D).resumo.tempest), /1 new piece per day \(1 base\); up to 5 unused pieces \(5 base\)$/);
  // o importador do Interactive pula a linha sem reclamar
  const imp = importarDoInteractive(txt, D);
  assert.ok(!imp.fora.some((f) => /stock/.test(f.texto)));
  // sem Tempest, nada
  assert.doesNotMatch(gerarBuildColar(calcular(base([]), D)), /Tempest Jewelry stock/);
});

test('interface: painel no cartão do Tempest Jewelry, caixas de quem usa e textos nos dois idiomas', () => {
  assert.match(interfaceJs, /if \(op\.id === ID_TEMPEST && R && R\.resumo && R\.resumo\.tempest\) corpo \+= painelTempest\(R\.resumo\.tempest\);/);
  assert.match(interfaceJs, /case 'tempest-usa':/);
  assert.match(interfaceJs, /case 'tempest-pessoa':/);
  assert.match(interfaceJs, /data-a="tempest-pessoa"/);
  assert.doesNotMatch(interfaceJs, /tempest-sequito/);
  assert.match(interfaceJs, /out\.tempest = normalizarTempest\(out\.tempest\);/);
  const chaves = ['tj.titulo', 'tj.porDia', 'tj.limite', 'tj.contaDia', 'tj.contaLimite', 'tj.quemUsa', 'tj.contractor', 'tj.contractorNome', 'tj.parceiro', 'tj.parceiroSemNome', 'tj.sequito', 'tj.pessoasVazio', 'tj.comprada', 'tj.capturada', 'tj.missao', 'tj.familiar', 'tj.pessoasDicaUma', 'tj.pessoasDicaVarias', 'tj.casal'];
  for (const k of chaves) {
    assert.ok(TEXTOS.pt[k], 'pt ' + k);
    assert.ok(TEXTOS.en[k], 'en ' + k);
  }
});

// Mesma regra do "You" no texto da build (formato do BuildFix): no Walk-In o contractor é o próprio personagem
// ("Walked-In as Gawr Gura"); no Possess e no Substitute ele segue "You", ou o nome do campo Contractor.
test('quem usa joia: no Walk-In o contractor aparece pelo personagem, não como "você"', () => {
  const ui = { contractor: true, parceiro: false, sequito: 0 };
  const walk = calcular(base([tempest()], { origem: { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' }, tempest: ui }), D);
  assert.equal(walk.resumo.tempest.usando.contractorNome, 'Gawr Gura');
  assert.match(gerarBuildColar(walk), /\(5 base \+ 1 wearing: Gawr Gura\)$/m);
  // Walk-In tem prioridade sobre o campo Contractor, como na linha da origem.
  assert.equal(calcular(base([tempest()], { contractor: 'Ana', origem: { id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6' }, tempest: ui }), D).resumo.tempest.usando.contractorNome, 'Gawr Gura');
  const pos = calcular(base([tempest()], { origem: { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Madoka Magica' }, tempest: ui }), D);
  assert.equal(pos.resumo.tempest.usando.contractorNome, '');
  assert.match(gerarBuildColar(pos), /\(5 base \+ 1 wearing: you\)$/m);
  const nomeado = calcular(base([tempest()], { contractor: 'Ana', origem: { id: 'origens/substitute', escolha: 'Reimu Hakurei, tier 5' }, tempest: ui }), D);
  assert.match(gerarBuildColar(nomeado), /\(5 base \+ 1 wearing: Ana\)$/m);
  assert.equal(TEXTOS.pt['tj.contractorNome'].replace('{0}', 'Gawr Gura'), 'Gawr Gura (contractor) usa joia');
  assert.match(interfaceJs, /u\.contractorNome \? t\('tj\.contractorNome', u\.contractorNome\) : t\('tj\.contractor'\)/);
});
