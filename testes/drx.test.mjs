// Danger Rating X (Basic Rules > Danger Rating X do documento oficial).
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio, verbasDoDrx, intensityAoEscolherDrx } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm, definirTraducaoDeDados, TEXTOS } from '../fonte/idiomas.js';
import { readFileSync } from 'node:fs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|está|até|cada|aba|informe|comprad[oa]|exige|vezes|alguém|séquito|cópia|verba|falta|faltam|desnecessária)\b/i;

function estadoDrx() {
  const e = estadoVazio();
  e.contractor = 'Teste';
  e.mundo = 'Mundo';
  e.drx = true;
  e.dr = 4;
  e.intensity = ['intensity/couples-account-cooperative'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [];
  e.companions = [{ nome: 'Parceira', obra: 'Obra', tier: 'X', entrada: 'drx', papel: 'companion', estado: 'no séquito' }];
  return e;
}
const linhas = (R) => R.blocos.flatMap((b) => b.linhas).map((l) => ({ ...l, id: l.op && l.op.id }));
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);

test('DR X: verbas fixas somam 3035 e Intensity parte de 6', () => {
  const R = calcular(estadoDrx(), D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.conferencia.budgetInicial, 50 + 275 + 500 + 650 + 1560);
  assert.equal(R.resumo.drx.verbas.livre.verba, 1560);
  const semDrx = calcular({ ...estadoDrx(), drx: false, companions: [] }, D);
  assert.equal(R.intensity.conta - semDrx.intensity.conta, 6 - (D.economia.intensity.base || 0));
});

test("DR X: exige Couple's Account e proíbe Cash Still Rules e With a Little Help", () => {
  const e = estadoDrx();
  e.intensity = ['intensity/cash-still-rules'];
  const R = calcular(e, D);
  assert.match(erros(R).join('\n'), /exige Couple.s Account/);
  assert.ok(R.avisos.some((a) => /^Danger Rating X não permite Cash Still Rules; a opção foi ignorada/.test(a.texto)));
});

test('DR X: Heritages Banned, No Bindings e Nomad tiram a verba da seção', () => {
  const v = verbasDoDrx(D.economia.dangerRatingX, ['intensity/heritages-banned', 'intensity/no-bindings', 'intensity/nomad']);
  assert.equal(v.verbas.heritages, 0);
  assert.equal(v.verbas.bindingsELures, 0);
  assert.equal(v.verbas.sanctuaries, 0);
  assert.equal(v.total, 50 + 1560);
  const e = estadoDrx();
  e.intensity.push('intensity/heritages-banned');
  const R = calcular(e, D);
  assert.equal(R.conferencia.budgetInicial, 3035 - 500);
  assert.equal(R.resumo.drx.perdidas[0].chave, 'heritages');
});

test('DR X: Talents, Defenses (2 compras), Sensory Lures e Tune-Ups vêm de graça', () => {
  const R = calcular(estadoDrx(), D);
  const ids = new Set(linhas(R).filter((l) => l.custo === 0).map((l) => l.id));
  for (const op of D.categorias.talents.opcoes) assert.ok(ids.has(op.id), op.id);
  for (const op of D.categorias.defenses.opcoes) {
    const l = linhas(R).find((x) => x.id === op.id);
    assert.equal(l.quantidade, 2, op.id);
  }
  for (const op of D.categorias.lures.opcoes.filter((o) => o.grupo === 'lures-sensory')) assert.ok(ids.has(op.id), op.id);
  assert.ok(ids.has('outros-perks/body-tune-up'));
  assert.ok(ids.has('outros-perks/everlasting-tune-up'));
});

test('DR X: comprar um brinde avisa que é desnecessário', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'talents/athletic-talent' }];
  const R = calcular(e, D);
  assert.ok(R.avisos.some((a) => /já vem de graça no Danger Rating X/.test(a.texto)));
});

test('DR X: a primeira binding de controle sai de graça, as expansões saem da verba de 275', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }];
  const R = calcular(e, D);
  const seal = linhas(R).find((l) => l.id === 'bindings/seal-of-approval');
  assert.equal(seal.custo, 0);
  const tattoo = linhas(R).find((l) => l.id === 'bindings/mystic-tattoo');
  assert.equal(R.resumo.drx.verbas.bindingsELures.gasto, tattoo.custo);
});

test('DR X: o que passa de uma verba sai da livre, e a livre não pode ficar negativa', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'outros-perks/power-swap', custoManual: 200 }];
  let R = calcular(e, D);
  const o = R.resumo.drx.verbas.origem;
  assert.equal(o.gasto, 200);
  assert.equal(o.daLivre, 150);
  assert.equal(R.resumo.drx.livreRestante, 1560 - 150);
  e.compras = [{ id: 'outros-perks/power-swap', custoManual: 5000 }];
  R = calcular(e, D);
  assert.ok(R.resumo.drx.livreRestante < 0);
  assert.ok(erros(R).some((x) => /verba livre/.test(x)));
});

test('DR X: a companion do contrato é tier X ou Y, única, e não pode ser vendida', () => {
  const e = estadoDrx();
  e.companions[0].tier = 'Z';
  assert.ok(erros(calcular(e, D)).some((x) => /tier X ou Y/.test(x)));
  e.companions[0].tier = 'Y';
  e.companions[0].estado = 'vendida';
  assert.ok(erros(calcular(e, D)).some((x) => /não pode ser vendida/.test(x)));
  e.companions = [];
  assert.ok(erros(calcular(e, D)).some((x) => /falta o par/.test(x)));
});

test('DR X: entrada de contrato fora do DR X é erro, e a criação não compra companions', () => {
  const e = estadoDrx();
  e.companions.push({ nome: 'Outra', obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' });
  assert.ok(erros(calcular(e, D)).some((x) => /não compra companions/.test(x)));
  const f = estadoDrx();
  f.drx = false;
  assert.ok(erros(calcular(f, D)).length > 0);
});

test('DR X: a origem passa do tier 8 é erro', () => {
  const e = estadoDrx();
  e.origem = { id: 'origens/possess', escolha: 'Alguém, tier 9' };
  assert.ok(erros(calcular(e, D)).some((x) => /até Tier 8/.test(x)));
  e.origem = { id: 'origens/possess', escolha: 'Alguém, tier 8' };
  assert.ok(!erros(calcular(e, D)).some((x) => /até Tier 8/.test(x)));
});

test('DR X: texto wcb/1 sai com "DR: X" e volta igual', () => {
  const e = estadoDrx();
  const txt = exportarTexto(e, D);
  assert.match(txt, /^DR: X$/m);
  assert.match(txt, /^DR do mundo: 4$/m);
  const back = importarTexto(txt, D);
  assert.equal(back.estado.drx, true);
  assert.equal(back.estado.dr, 4);
});

test('DR X: build para colar mostra as verbas', () => {
  const e = estadoDrx();
  const R = calcular(e, D);
  const txt = gerarBuildColar(R);
  // O par do DR X é contractor: vai na seção Origin, ao lado do contractor, sem preço nem saldo, e sai de Companions.
  assert.match(txt, /\nOrigin\nTeste \(Drop-In\) free \[3035\]\nParceira \(Walk-In\) of TX from Obra\n\n/);
  assert.doesNotMatch(txt, /\nCompanions\n/);
  assert.doesNotMatch(txt, /companion/i);
  // Resumo no fim, no padrão do WaifuCatalogBuildFix, com as verbas do documento oficial.
  assert.match(txt, /\nDRX start \(Danger Rating X\) — chargen budgets\nOrigin: 0 of 50 spent, 50 left\nBinding expansions and Lures: 0 of 275 spent, 275 left\nHeritages: 0 of 500 spent, 500 left\nSanctuaries & Strongholds: 0 of 650 spent, 650 left\nDiscretionary: 0 of 1560 spent, 1560 left\n/);
  assert.match(txt, /\nFree with DRX start: a single Binding-type control, all official Sensory Lures, all official Talents, both purchases of all official Defenses, Body Tune-Up, Everlasting Tune-Up and Parceira as Contractor 2 \(Walk-In of TX\)\.\n/);
  assert.match(txt, /\nLeft in the DRX budgets: 3035\. When chargen ends, it goes to the regular account and can only be used after 7 days \(168 hours\)\.\n/);
  assert.match(txt, /\nCouple’s Account \(Cooperative\) — contractors\nContractor 1: Teste — Drop-In\nContractor 2: Parceira \(Obra\) — Walk-In of TX\n\n/);
  assert.doesNotMatch(txt, /Per person/);
  assert.doesNotMatch(txt, /Danger Rating X budgets/);
  // Verba perdida por Intensity aparece como "forfeited".
  const banida = calcular({ ...estadoDrx(), intensity: ['intensity/couples-account-cooperative', 'intensity/heritages-banned'] }, D);
  assert.match(gerarBuildColar(banida), /\nHeritages: forfeited \(Heritages Banned\)\n/);
});

test('DR X: em inglês, avisos saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const e = estadoDrx();
    e.intensity = ['intensity/cash-still-rules', 'intensity/heritages-banned'];
    e.compras = [{ id: 'talents/athletic-talent' }];
    e.companions = [
      { nome: 'A', obra: 'o', tier: 'Z', entrada: 'drx', papel: 'companion', estado: 'vendida' },
      { nome: 'B', obra: 'o', tier: 'X', entrada: 'drx', papel: 'companion', estado: 'no séquito' },
      { nome: 'C', obra: 'o', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito' },
    ];
    const R = calcular(e, D);
    assert.ok(R.avisos.length >= 5);
    for (const a of R.avisos) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
    const semDrx = estadoDrx();
    semDrx.drx = false;
    for (const a of calcular(semDrx, D).avisos) assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
  } finally {
    definirIdioma('pt');
  }
});

test('builds antigas sem drx continuam iguais', () => {
  const e = estadoVazio();
  assert.equal(e.drx, false);
  const velho = { ...estadoDrx(), companions: [] };
  delete velho.drx;
  const R = calcular(velho, D);
  assert.equal(R.resumo.drx, null);
});

// ---------------------------------------------------------------------------
// Tela do Contrato: o DR X é um modo de build à parte, não um valor de DR.

const fonteInterface = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const MODO = ['contrato.modo', 'contrato.modoNormal', 'contrato.modoNormalDica', 'contrato.modoDrx', 'contrato.modoDrxDica'];

test('Contrato: o modo da build (início normal ou DR X) tem textos em PT e EN, e o EN sai sem português', () => {
  for (const k of MODO) {
    assert.ok(TEXTOS.pt[k], 'falta ' + k + ' em PT');
    assert.ok(TEXTOS.en[k], 'falta ' + k + ' em EN');
    assert.ok(!PT.test(TEXTOS.en[k]), TEXTOS.en[k]);
  }
  assert.equal(TEXTOS.pt['contrato.drx'], undefined, 'o "X" saiu da lista de DR');
});

test('Contrato: a lista do DR vai só de 1 a 10, e o DR X é escolhido à parte', () => {
  const contrato = fonteInterface.slice(fonteInterface.indexOf('function renderContrato'), fonteInterface.indexOf('function listaDeMundos'));
  assert.ok(!/value="X"/.test(contrato), 'a lista do DR não tem mais a opção X');
  assert.match(contrato, /type="radio" name="modo-build" data-a="modo-build" value="normal"/);
  assert.match(contrato, /type="radio" name="modo-build" data-a="modo-build" value="drx"/);
  assert.match(fonteInterface, /case 'modo-build': aplicar\(\(e\) => \{\s*e\.drx = v === 'drx';\s*if \(e\.drx\) e\.intensity = intensityAoEscolherDrx\(e\.intensity, D\);/);
  const campoNum = fonteInterface.slice(fonteInterface.indexOf("case 'campo-num'"), fonteInterface.indexOf("case 'modo-build'"));
  assert.ok(!/drx/.test(campoNum), 'mudar o DR do mundo não liga nem desliga o DR X');
});

test('saves antigos com DR X continuam abrindo em DR X, com o DR do mundo guardado', () => {
  // O formato do texto não mudou: um save antigo tem "DR: X" e "DR do mundo: N".
  const e = estadoDrx();
  e.dr = 7;
  const antigo = exportarTexto(e, D);
  assert.match(antigo, /^DR: X$/m);
  const { estado } = importarTexto(antigo, D);
  assert.equal(estado.drx, true);
  assert.equal(estado.dr, 7);
  assert.ok(calcular(estado, D).resumo.drx, 'o resumo do DR X aparece');
  const normal = importarTexto(antigo.replace(/^DR: X$/m, 'DR: 7').replace(/^DR do mundo: 7\n/m, ''), D).estado;
  assert.equal(normal.drx, false);
  assert.equal(normal.dr, 7);
});

// ---------------------------------------------------------------------------
// Ao escolher o DR X, o Couple's Account (obrigatório) é marcado sozinho
// quando nenhuma opção de Team Play está marcada.

const CA = 'intensity/couples-account-cooperative';

test("DR X: com nada de Team Play marcado, escolher o DR X marca o Couple's Account e mantém o resto", () => {
  const antes = ['intensity/snail-mail'];
  const depois = intensityAoEscolherDrx(antes, D);
  assert.deepEqual(depois, ['intensity/snail-mail', CA]);
  assert.deepEqual(antes, ['intensity/snail-mail'], 'não mexe na lista original (o desfazer guarda a de antes)');
  assert.deepEqual(intensityAoEscolherDrx([], D), [CA]);
  const e = estadoDrx();
  e.intensity = intensityAoEscolherDrx([], D);
  assert.ok(!erros(calcular(e, D)).some((x) => /Couple/.test(x)), 'o erro de requisito some');
});

test("DR X: Couple's Account já marcado fica como está, sem duplicar", () => {
  assert.deepEqual(intensityAoEscolherDrx([CA, 'intensity/snail-mail'], D), [CA, 'intensity/snail-mail']);
});

test("DR X: outra opção de Team Play marcada não muda nada, e o erro de requisito continua", () => {
  for (const outra of ['intensity/me-and-my-girlfriend-s-pve', 'intensity/with-a-little-help-from-my-friends-cooperative']) {
    assert.deepEqual(intensityAoEscolherDrx([outra], D), [outra]);
    const e = estadoDrx();
    e.intensity = [outra];
    assert.ok(erros(calcular(e, D)).some((x) => /Couple/.test(x)), outra);
  }
});

test('DR X: abrir um save não marca nada sozinho (só a escolha do modo marca)', () => {
  const e = estadoDrx();
  e.intensity = [];
  const { estado } = importarTexto(exportarTexto(e, D), D);
  assert.equal(estado.drx, true);
  assert.deepEqual(estado.intensity, []);
});

test('Origem: no DR X aparece a dica discreta do limite de Tier 8 e da verba de 50, em PT e EN', () => {
  for (const lingua of ['pt', 'en']) {
    const txt = TEXTOS[lingua]['origem.drxLimite'];
    assert.ok(txt && txt.includes('{0}') && txt.includes('{1}'), lingua);
  }
  assert.ok(!PT.test(TEXTOS.en['origem.drxLimite']), TEXTOS.en['origem.drxLimite']);
  const cfg = D.economia.dangerRatingX;
  assert.equal(cfg.tierMaximoOrigem, 8);
  assert.equal(cfg.verbas.origem, 50);
  const dica = fonteInterface.slice(fonteInterface.indexOf('function dicaOrigemDrx'), fonteInterface.indexOf('function renderOrigem'));
  assert.match(dica, /E\.drx && D\.economia && D\.economia\.dangerRatingX/, 'só aparece no DR X');
  assert.match(dica, /t\('origem\.drxLimite', cfg\.tierMaximoOrigem/, 'usa o teto dos dados, não um número fixo');
  assert.match(fonteInterface, /esc\(t\('origem\.dica'\)\) \+ '<\/p>' \+ dicaOrigemDrx\(\)/);
});

// Texto oficial: "A 50-credit budget for the contractor's Origin, including Power Swap or Specific Waifu Perks. You may
// spend more out of the discretionary budget (below), up to Tier 8."
const PERKS_TESTE = [
  { titulo: 'Darkness', secao: 'Manga', waifu: ['Konjiki no Yami'], obra: 'To Love-Ru', custo: 950, de: 6, para: 10 },
  { titulo: 'Pequeno', secao: 'Manga', waifu: ['Konjiki no Yami'], obra: 'To Love-Ru', custo: 30, de: 6, para: 7 },
  { titulo: 'Ascensão', secao: 'Manga', waifu: ['Parceira'], obra: 'Obra', custo: 100, de: 9, para: 'X' },
];
const DW = { ...D, waifuPerks: PERKS_TESTE };
const yamiDrx = (perk) => {
  const e = estadoDrx();
  e.origem = { id: 'origens/possess', escolha: 'Konjiki no Yami, tier 6', obra: 'To Love-Ru', waifuPerks: [perk] };
  return e;
};

test('DR X: os Waifu Perks do contractor saem da verba da origem, não da livre', () => {
  const R = calcular(yamiDrx('Pequeno'), DW);
  const origem = R.blocos.find((b) => b.categoria === 'origens').linhas[0];
  const v = R.resumo.drx.verbas;
  assert.equal(v.origem.gasto, origem.custo + 30);
  assert.equal(v.livre.gasto, 0);
  assert.equal(v.origem.daLivre, Math.max(0, origem.custo + 30 - 50));
  assert.equal(R.resumo.drx.livreRestante, 1560 - v.origem.daLivre);
  assert.deepEqual(erros(R), []);
  // build para colar: a linha Origin já conta o perk
  assert.match(gerarBuildColar(R), new RegExp('\\nOrigin: ' + (origem.custo + 30) + ' of 50 spent'));
});

test('DR X: o teto de Tier 8 conta os Waifu Perks do contractor', () => {
  const R = calcular(yamiDrx('Darkness'), DW);
  assert.ok(erros(R).some((x) => /até Tier 8 \(com os Waifu Perks, o contractor fica tier 10\)/.test(x)), erros(R).join('\n'));
  assert.ok(!erros(calcular(yamiDrx('Pequeno'), DW)).some((x) => /até Tier 8/.test(x)));
});

test('DR X: os Waifu Perks da companion do contrato saem da livre, e um perk que leva a X vale', () => {
  const e = estadoDrx();
  e.companions[0].tier = 9;
  e.companions[0].waifuPerks = ['Ascensão'];
  const R = calcular(e, DW);
  assert.ok(!erros(R).some((x) => /par do contrato é de tier/.test(x)), erros(R).join('\n'));
  assert.equal(R.resumo.drx.verbas.livre.gasto, 100);
  assert.equal(R.resumo.drx.verbas.origem.gasto, 0);
  assert.match(gerarBuildColar(R), /\nContractor 2: Parceira \(Obra\) — Walk-In of TX\n/);
  assert.match(gerarBuildColar(R), /\nParceira \(Walk-In\) of TX from Obra\n/);
});

test('DR X: Power Swap de outra companion para X ou Y é o da companion do contrato, de graça e fora do teto', () => {
  const e = estadoDrx();
  e.companions[0].tier = 9;
  e.compras = [{ id: 'outros-perks/power-swap', swap: { de: 9, para: 'X', situacao: 'nova' }, custoManual: 300 }];
  const R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  const ps = linhas(R).find((l) => l.id === 'outros-perks/power-swap');
  assert.equal(ps.custo, 0);
  assert.equal(R.resumo.drx.verbas.origem.gasto, 0);
  assert.equal(R.resumo.drx.livreRestante, 1560);
  const txt = gerarBuildColar(R);
  assert.match(txt, /\(T9 → TX, DRX start partner, free\)/);
  assert.match(txt, /Parceira as Contractor 2 \(Walk-In of TX, Power Swapped from T9\)/);
  // sem o Power Swap, tier 9 não vale
  e.compras = [];
  assert.ok(erros(calcular(e, D)).some((x) => /tier 9 não é permitido/.test(x)));
  // Z não vale nem por Power Swap
  e.compras = [{ id: 'outros-perks/power-swap', swap: { de: 9, para: 'Z', situacao: 'nova' } }];
  assert.ok(erros(calcular(e, D)).some((x) => /tier 9 não é permitido|até Tier 8/.test(x)));
  // tier antigo que não é o da companion: aviso
  e.compras = [{ id: 'outros-perks/power-swap', swap: { de: 7, para: 'Y', situacao: 'nova' } }];
  assert.ok(calcular(e, D).avisos.some((a) => /o tier antigo dele \(7\) não é o de Parceira/.test(a.texto)));
});

test('DR X: Power Swap do contractor continua na verba da origem e no teto de Tier 8', () => {
  const e = estadoDrx();
  e.compras = [{ id: 'outros-perks/power-swap', swap: { de: 4, para: 9, situacao: 'nova' } }];
  const R = calcular(e, D);
  assert.ok(erros(R).some((x) => /até Tier 8 na criação \(Power Swap para tier 9\)/.test(x)));
  const ps = linhas(R).find((l) => l.id === 'outros-perks/power-swap');
  assert.equal(R.resumo.drx.verbas.origem.gasto, ps.custo);
});

test('DR X: começar no mundo natal da companion dá o Yoink de graça', () => {
  const e = estadoDrx();
  e.mundo = 'Obra';
  const R = calcular(e, D);
  assert.equal(R.resumo.drx.yoinkGratis, true);
  assert.match(gerarBuildColar(R), /Yoink for Parceira, since the build starts in their homeworld/);
  assert.equal(calcular(estadoDrx(), D).resumo.drx.yoinkGratis, false);
});

test('DR X: avisos novos saem em inglês sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const casos = [yamiDrx('Darkness')];
    const a = estadoDrx();
    a.companions[0].tier = 9;
    casos.push(a);
    const b = estadoDrx();
    b.compras = [{ id: 'outros-perks/power-swap', swap: { de: 7, para: 'Y' } }, { id: 'outros-perks/power-swap', swap: { de: 5, para: 'X' } }];
    casos.push(b);
    for (const e of casos) for (const av of calcular(e, DW).avisos) assert.ok(!PT.test(tm(av.texto)), tm(av.texto));
  } finally {
    definirIdioma('pt');
  }
});

// "all other intensities available for selection outside of Cash Still Rules or With a Little Help From My Friends"
test('DR X: Cash Still Rules e With a Little Help marcadas (save antigo) ficam de fora da conta e dos efeitos', () => {
  const limpo = calcular(estadoDrx(), D);
  const e = estadoDrx();
  e.intensity = [CA, 'intensity/cash-still-rules', 'intensity/with-a-little-help-from-my-friends-cooperative'];
  e.equipe = [{ nome: 'Amigo', id: 'origens/drop-in', escolha: '' }];
  e.compras = [{ id: 'sanctuaries-e-strongholds/pocket-space' }];
  const R = calcular(e, D);
  assert.equal(R.intensity.conta, limpo.intensity.conta, 'o valor das duas não entra na Intensity');
  assert.ok(!R.intensity.linhas.some((l) => /Cash Still|Little Help/.test(l.nome)));
  assert.ok(!R.avisos.some((a) => /viram empréstimo/.test(a.texto)), 'o gasto não vira empréstimo');
  assert.equal(R.conferencia.budgetInicial, limpo.conferencia.budgetInicial);
  assert.equal(R.avisos.filter((a) => /^Danger Rating X não permite .+; a opção foi ignorada/.test(a.texto)).length, 2);
  assert.deepEqual(erros(R), []);
  // fora do DR X continuam valendo
  const normal = calcular({ ...e, drx: false, companions: [] }, D);
  assert.ok(normal.intensity.linhas.some((l) => /Cash Still/.test(l.nome)));
  assert.ok(normal.avisos.some((a) => /viram empréstimo/.test(a.texto)));
});

test('DR X: na tela, as duas opções ficam desativadas com nota, e marcadas num save antigo podem ser desmarcadas', () => {
  const fonteInterface = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.match(fonteInterface, /function proibidaNoDrx\(id\)/);
  assert.match(fonteInterface, /\(sel \? ' checked' : ' disabled'\)/);
  assert.match(fonteInterface, /if \(el\.checked && proibidaNoDrx\(id\)\) \{ el\.checked = false; break; \}/);
  for (const k of ['intensity.proibidaDrx', 'intensity.proibidaDrxMarcada']) {
    assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
    assert.ok(!PT.test(TEXTOS.en[k]), TEXTOS.en[k]);
  }
});

// "Once your build is finalized, any leftover credits will carry forward to your regular account. This remainder may
// not be accessed before seven days (168 hours) have passed, but may be used for any purpose."
function drxDepoisDoChargen() {
  const e = estadoDrx();
  e.chargenEncerrado = true;
  e.foto = JSON.parse(JSON.stringify(e));
  return e;
}

test('DR X, 7 dias: antes do prazo a sobra da criação fica guardada', () => {
  const e = drxDepoisDoChargen();
  let R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.resumo.drx.reservado, 3035);
  assert.equal(R.resumo.drx.livreAgora, 0);
  assert.equal(R.resumo.drx.seteDias, false);
  e.ajustes = [{ descricao: 'Gasto fora do catálogo', valor: -500 }];
  R = calcular(e, D);
  assert.match(erros(R).join('\n'), /sobra da criação \(3035\) só pode ser usada depois de 7 dias \(168 horas\), e os gastos depois do chargen já usam 500 dela/);
  // O que entra depois do chargen paga as compras novas.
  e.missoes = [{ nome: 'Missão', local: 'Mundo', escopo: 'quick', situacao: 'concluida', creditos: 600 }];
  R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.resumo.drx.livreAgora, 100);
});

test('DR X, 7 dias: depois do prazo a sobra pode ser usada', () => {
  const e = drxDepoisDoChargen();
  e.ajustes = [{ descricao: 'Gasto fora do catálogo', valor: -500 }];
  e.drxSeteDias = true;
  const R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.resumo.drx.seteDias, true);
  assert.equal(R.resumo.drx.reservado, 0);
  assert.equal(R.resumo.drx.sobraDaCriacao, 3035);
  assert.equal(R.resumo.drx.livreAgora, 2535);
  const txt = gerarBuildColar(R);
  assert.doesNotMatch(txt, /DRX start \(Danger Rating X\)|locked|unlocks|Free with DRX start|Discretionary/);
  assert.match(txt, new RegExp('\nFinal balance ' + R.conferencia.saldoFinal + '\n'));
});

test('DR X, 7 dias: marcado com o chargen aberto só avisa; save antigo fica desmarcado', () => {
  const e = estadoDrx();
  e.drxSeteDias = true;
  const R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  assert.ok(R.avisos.some((a) => /os 7 dias contam do fim do chargen/.test(a.texto)));
  assert.equal(R.resumo.drx.seteDias, false);
  assert.equal(estadoVazio().drxSeteDias, false);
  const antigo = drxDepoisDoChargen();
  delete antigo.drxSeteDias;
  assert.equal(calcular(antigo, D).resumo.drx.seteDias, false);
});

test('DR X, 7 dias: o texto wcb/1 guarda a marca e as mensagens têm tradução', () => {
  const e = drxDepoisDoChargen();
  e.drxSeteDias = true;
  const txt = exportarTexto(e, D);
  assert.match(txt, /^DR X, 7 dias: acabaram$/m);
  assert.equal(importarTexto(txt, D).estado.drxSeteDias, true);
  e.drxSeteDias = false;
  assert.doesNotMatch(exportarTexto(e, D), /7 dias/);
  e.ajustes = [{ descricao: 'Gasto', valor: -10 }];
  definirIdioma('en');
  try {
    for (const a of calcular(e, D).avisos) assert.doesNotMatch(tm(a.texto), PT, a.texto);
    const ab = calcular({ ...estadoDrx(), drxSeteDias: true }, D);
    for (const a of ab.avisos) assert.doesNotMatch(tm(a.texto), PT, a.texto);
  } finally {
    definirIdioma('pt');
  }
  for (const k of ['caderno.drxSeteDias', 'caderno.drxSeteDiasAntes', 'caderno.drxSeteDiasDica', 'caderno.drxSeteDiasFeito']) {
    assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
  }
});

// ---------------------------------------------------------------------------
// Copiar build: o mundo mostra o próprio DR, o modo DR X vai em linha à parte e a base 6 aparece na Intensity.
test('DR X: Copiar build mostra o DR do mundo, o modo à parte e a base da Intensity', () => {
  const e = estadoDrx();
  e.dr = 5;
  e.condicao = 'Canon Start';
  e.intensity = ['intensity/couples-account-cooperative', 'intensity/heritages-banned'];
  const R = calcular(e, D);
  const txt = gerarBuildColar(R);
  assert.match(txt, /^Contractor: Teste\nStarting World: Mundo \(Canon Start\) \[DR 5\]\nStart mode: Danger Rating X \(DRX start\)\n/);
  assert.doesNotMatch(txt, /\[DR X\]/);
  const bloco = txt.split('\n\n').find((b) => b.startsWith('Intensity ['));
  const [cab, base, ...ops] = bloco.split('\n');
  assert.equal(base, 'Danger Rating X base value +6');
  const soma = [base, ...ops].reduce((s, l) => s + Number(l.match(/([-+]?\d+)$/)[1]), 0);
  assert.equal(cab, 'Intensity [' + R.resumo.intensity + ']');
  assert.equal(soma, R.intensity.conta, 'a base e as opções somam a conta');
  // Fora do DR X nada muda.
  const normal = gerarBuildColar(calcular({ ...e, drx: false, companions: [] }, D));
  assert.match(normal, /^Contractor: Teste\nStarting World: Mundo \(Canon Start\) \[DR 5\]\nStarting budget /);
  assert.doesNotMatch(normal, /Start mode|base value/);
});

test('DR X: o Copiar build volta pelo importador com DR X, o DR do mundo e sem linha perdida na Intensity', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const e = estadoDrx();
  e.dr = 5;
  const res = importarDoInteractive(gerarBuildColar(calcular(e, D)), D);
  assert.equal(res.estado.drx, true);
  assert.equal(res.estado.dr, 5);
  assert.equal(res.estado.condicao, '');
  assert.deepEqual(res.estado.intensity, e.intensity);
  assert.ok(!res.fora.some((f) => f.secao === 'Intensity'), JSON.stringify(res.fora));
  // Texto antigo com "[DR X]" na linha do mundo também liga o DR X.
  const antigo = importarDoInteractive('Starting World: Mundo [DR X]\nStarting budget 3035\n', D).estado;
  assert.equal(antigo.drx, true);
  assert.equal(antigo.mundo, 'Mundo');
});

// "A single 1560-credit discretionary budget for anything else available in this catalog at chargen": as verbas só
// valem na criação. Depois do chargen, o que se compra sai da conta normal e não gasta verba.
test('DR X: depois do chargen as compras novas não contam nas verbas, e a interface para de mostrar a contagem', () => {
  const e = drxDepoisDoChargen();
  e.drxSeteDias = true;
  e.companions.push({ nome: 'Nova 1', obra: 'O', tier: 10, entrada: 'compra', papel: 'companion', estado: 'no séquito' });
  e.companions.push({ nome: 'Nova 2', obra: 'O', tier: 10, entrada: 'compra', papel: 'companion', estado: 'no séquito' });
  const R = calcular(e, D);
  assert.deepEqual(erros(R), []);
  assert.equal(R.resumo.drx.verbas.livre.gasto, 0);
  assert.equal(R.resumo.drx.livreRestante, 1560);
  // Com o chargen aberto, a mesma compra passa da verba livre (e companions não valem na criação).
  const aberto = { ...e, chargenEncerrado: false, foto: null, drxSeteDias: false };
  assert.match(erros(calcular(aberto, D)).join('\n'), /verba livre \(1560\) não cobre/);
  const fonteInterface = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.match(fonteInterface, /const verba = E\.drx && !E\.chargenEncerrado && /);
  assert.match(fonteInterface, /if \(E\.chargenEncerrado\) return '<div class="painel-bloco"><h2>' \+ esc\(t\('contrato\.drxVerbas'\)\)/);
  assert.ok(TEXTOS.pt['contrato.drxVerbasEncerradas'] && TEXTOS.en['contrato.drxVerbasEncerradas']);
  assert.ok(!PT.test(TEXTOS.en['contrato.drxVerbasEncerradas']));
});

// ---------------------------------------------------------------------------
// Copiar build: o bloco das verbas do DR X só sai com o chargen aberto. Encerrado e dentro dos 7 dias, a sobra da
// criação aparece travada no saldo final; depois dos 7 dias, nada disso.
test('DR X, Copiar build: chargen aberto mostra o bloco das verbas, sem trava no saldo', () => {
  const txt = gerarBuildColar(calcular(estadoDrx(), D));
  assert.match(txt, /\nDRX start \(Danger Rating X\) — chargen budgets\n/);
  assert.match(txt, /\nLeft in the DRX budgets: 3035\./);
  assert.match(txt, /\nFinal balance 3035\n/);
  assert.doesNotMatch(txt, /locked|unlocks/);
});

test('DR X, Copiar build: encerrado e dentro dos 7 dias, o bloco sai e o saldo mostra a sobra travada', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const e = drxDepoisDoChargen();
  e.missoes = [{ nome: 'Missão', local: 'Mundo', escopo: 'quick', situacao: 'concluida', creditos: 600 }];
  const R = calcular(e, D);
  const txt = gerarBuildColar(R);
  assert.doesNotMatch(txt, /DRX start \(Danger Rating X\)|Free with DRX start|Discretionary|Left in the DRX|Per person/);
  assert.match(txt, /\nFinal balance 3635 \(3035 locked\)\nThe remaining DRX budget \(3035\) unlocks when the 7 days \(168 hours\) pass\.\n/);
  assert.equal(R.conferencia.saldoFinal, 3635);
  assert.match(txt, /\nCouple’s Account \(Cooperative\) — contractors\nContractor 1: .*\nContractor 2: .*\n/);
  // A importação lê a trava: os 7 dias ainda não passaram.
  const res = importarDoInteractive(txt, D);
  assert.equal(res.estado.drx, true);
  assert.equal(res.estado.chargenEncerrado, true);
  assert.equal(res.estado.drxSeteDias, false);
  assert.ok(!res.fora.some((f) => /locked|unlocks/.test(f.texto)), JSON.stringify(res.fora));
});

test('DR X, Copiar build: com IMG Tickets, o saldo travado mostra o IMG também', () => {
  const e = drxDepoisDoChargen();
  e.ajustes = [{ descricao: 'Ganho', valor: 10, img: 2 }];
  const R = calcular(e, D);
  assert.ok(R.conferencia.img.ganhos > 0, 'o ajuste deu IMG');
  assert.match(gerarBuildColar(R), /\nFinal balance 3045 \(3035 locked\) \| IMG 2\n/);
});

test('DR X, Copiar build: depois dos 7 dias a importação marca os 7 dias; textos antigos também', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const e = drxDepoisDoChargen();
  e.drxSeteDias = true;
  const txt = gerarBuildColar(calcular(e, D));
  const res = importarDoInteractive(txt, D);
  assert.equal(res.estado.chargenEncerrado, true);
  assert.equal(res.estado.drxSeteDias, true);
  // Com o chargen aberto a marca fica desligada.
  assert.equal(importarDoInteractive(gerarBuildColar(calcular(estadoDrx(), D)), D).estado.drxSeteDias, false);
  // Builds antigas: a última linha do bloco das verbas dizia se os 7 dias tinham passado.
  const velho = (fim) => 'Starting World: Mundo [DR 4]\nStart mode: Danger Rating X (DRX start)\nStarting budget 3035\nChargen finished\n\nDRX start (Danger Rating X) — chargen budgets, chargen closed\n' + fim + '\n\nFinal balance 3035\n';
  // O formato da versão anterior, com o livre e o travado à parte, também volta travado.
  assert.equal(importarDoInteractive(velho('').replace('Final balance 3035', 'Final balance 0 (+3035 locked)'), D).estado.drxSeteDias, false);
  assert.equal(importarDoInteractive(velho('DRX budget leftover: 3035, in the regular account, usable 7 days (168 hours) after chargen.'), D).estado.drxSeteDias, false);
  assert.equal(importarDoInteractive(velho('DRX budget leftover: 3035, in the regular account; the 7 days (168 hours) have passed, so it can be used now.'), D).estado.drxSeteDias, true);
});

test('Copiar build fora do DR X não muda: sem trava no saldo e sem marca dos 7 dias', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  const e = { ...estadoDrx(), drx: false, companions: [], chargenEncerrado: true };
  const txt = gerarBuildColar(calcular(e, D));
  assert.doesNotMatch(txt, /locked|unlocks|DRX/);
  assert.equal(importarDoInteractive(txt, D).estado.drxSeteDias, false);
});
