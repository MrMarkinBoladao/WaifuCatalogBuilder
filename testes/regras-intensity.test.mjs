// Regras de Intensity Options que mudam preço ou limite de compra, Cash Still Rules e Intensity Buybacks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { definirIdioma, tm, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|está|até|cada|aba|informe|comprad[oa]|exige|vezes|alguém|séquito|cópia|cópias|raízes|pessoas|pontos?|soma|só)\b/i;
const linhas = (R) => R.blocos.flatMap((b) => b.linhas).map((l) => ({ ...l, id: l.op && l.op.id }));
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);
const avisosTxt = (R) => R.avisos.map((a) => a.texto).join('\n');

function base(intensity = []) {
  const e = estadoVazio();
  e.dr = 5;
  e.intensity = intensity;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  return e;
}
const cp = (nome, extra = {}) => ({ nome, obra: 'Obra', tier: 3, entrada: 'compra', papel: 'companion', estado: 'no séquito', ...extra });

test('À la carte: Warranty Plan custa 40 por cópia e pode ser comprado várias vezes', () => {
  const e = base(['intensity/a-la-carte']);
  e.compras = [{ id: 'outros-perks/warranty-plan', quantidade: 2 }];
  e.companions = [cp('A'), cp('B'), cp('C')];
  const R = calcular(e, D);
  const l = linhas(R).find((x) => x.id === 'outros-perks/warranty-plan');
  assert.equal(l.custo, 80);
  assert.ok(!erros(R).some((x) => /máximo/.test(x)));
  assert.match(avisosTxt(R), /uma pessoa por cópia; o séquito tem 3 pessoas e há 2 cópias/);
});

test('Expiring Warranty: Warranty Plan custa 20 por cópia; sem a Intensity continua 160 e uma só', () => {
  const e = base(['intensity/expiring-warranty']);
  e.compras = [{ id: 'outros-perks/warranty-plan' }];
  assert.equal(linhas(calcular(e, D)).find((x) => x.id === 'outros-perks/warranty-plan').custo, 20);
  const f = base([]);
  f.compras = [{ id: 'outros-perks/warranty-plan', quantidade: 2 }];
  const R = calcular(f, D);
  assert.equal(linhas(R).find((x) => x.id === 'outros-perks/warranty-plan').custo, 320);
  assert.ok(erros(R).some((x) => /máximo é 1/.test(x)));
});

test('No Skill Framework: Template Stacking I e II começam em 10', () => {
  const e = base(['intensity/no-skill-framework']);
  e.compras = [
    { id: 'outros-perks/template-stacking-i', pessoa: 'contractor', escolha: 'X' },
    { id: 'outros-perks/template-stacking-i', pessoa: 'contractor', escolha: 'Y' },
    { id: 'outros-perks/template-stacking-i', pessoa: 'contractor', escolha: 'Z' },
    { id: 'outros-perks/template-stacking-ii', pessoa: 'contractor', escolha: 'X' },
  ];
  const R = calcular(e, D);
  const ls = linhas(R);
  assert.deepEqual(ls.filter((x) => x.id === 'outros-perks/template-stacking-i').map((x) => x.custo), [10, 20, 40]);
  assert.equal(ls.find((x) => x.id === 'outros-perks/template-stacking-ii').custo, 10);
  assert.deepEqual(erros(R), []);
});

test('One Each: Template Stacking I só uma cópia comprada por pessoa', () => {
  const e = base(['intensity/one-each']);
  e.companions = [cp('Ana')];
  e.compras = [
    { id: 'outros-perks/template-stacking-i', pessoa: 'contractor', escolha: 'Saiyan' },
    { id: 'outros-perks/template-stacking-i', pessoa: 'contractor', escolha: 'Elfo' },
  ];
  assert.ok(erros(calcular(e, D)).some((x) => /One Each: Template Stacking I só uma cópia por pessoa \(contractor tem 2\)/.test(x)));
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const a = calcular(e, D).avisos.find((x) => /One Each/.test(x.texto));
    assert.ok(!PT.test(tm(a.texto)), tm(a.texto));
  } finally {
    definirIdioma('pt');
  }
  // Uma para o contractor e uma para a Ana: cada pessoa tem a sua, sem erro.
  e.compras[1].pessoa = 'Ana';
  assert.ok(!erros(calcular(e, D)).some((x) => /One Each/.test(x)));
});

test('Submissive and Yeetable: compra só por Yeet; Drop-In ainda usa Yoink com aviso', () => {
  const e = base(['intensity/submissive-and-yeetable']);
  e.companions = [cp('Comum'), cp('Solta', { perk: 'yeet' }), cp('Natal', { perk: 'yoink' }), cp('Capturada', { entrada: 'captura' })];
  let R = calcular(e, D);
  assert.deepEqual(erros(R).filter((x) => /só por Yeet/.test(x)), ['Companion Comum: com Submissive and Yeetable, compra de companion só por Yeet.']);
  assert.match(avisosTxt(R), /Companion Natal: com Submissive and Yeetable, o Yoink só vale/);
  e.origem = { id: 'origens/possess', escolha: 'Alguém, tier 3' };
  R = calcular(e, D);
  assert.ok(erros(R).some((x) => /Companion Natal: .*só por Yeet/.test(x)));
});

test('Snail Mail: companion comprada sem Yeet gera aviso sobre o Dominion', () => {
  const e = base(['intensity/snail-mail']);
  e.companions = [cp('A'), cp('B', { perk: 'yeet' })];
  assert.match(avisosTxt(calcular(e, D)), /Snail Mail: sem nenhum Dominion, companion comprada tem de vir por Yeet \(A\)/);
});

test('Ancestral Diversity: uma raiz a mais por Heritage completa, sem contar o capstone de IMG', () => {
  const dragon = D.categorias.heritages.opcoes.filter((o) => o.grupo === 'heritages-dragon');
  const e = base(['intensity/ancestral-diversity']);
  e.compras = [{ id: 'heritages/dragon-heart' }, { id: 'heritages/the-threefold-path' }];
  assert.ok(erros(calcular(e, D)).some((x) => /2 raízes de Heritage, mas só 0 Heritage completa/.test(x)));
  e.compras = dragon.filter((o) => !(o.custo && o.custo.moeda === 'IMG')).map((o) => ({ id: o.id })).concat([{ id: 'heritages/the-threefold-path' }]);
  e.emprestimo = 0;
  const R = calcular(e, D);
  assert.ok(!erros(R).some((x) => /raízes de Heritage/.test(x)), erros(R).join('\n'));
});

test('Only One Heritage: duas árvores na build é erro', () => {
  const e = base(['intensity/only-one-heritage']);
  e.compras = [{ id: 'heritages/dragon-heart' }];
  e.missoes = [{ nome: 'M', situacao: 'concluida', creditos: 0, itens: [{ tipo: 'perk', id: 'heritages/the-threefold-path' }] }];
  e.chargenEncerrado = true;
  const R = calcular(e, D);
  assert.ok(erros(R).some((x) => /Only One Heritage: só uma Heritage na build, e há 2/.test(x)), erros(R).join('\n'));
});

test('Cash Still Rules: o que se gasta do budget vira dívida, com juros de 20%', () => {
  const e = base(['intensity/cash-still-rules']);
  e.compras = [{ id: 'talents/athletic-talent' }, { id: 'outros-perks/body-tune-up' }];
  const R = calcular(e, D);
  const gasto = R.conferencia.gastos;
  assert.ok(gasto > 0);
  assert.equal(R.resumo.bonusEmprestado, Math.min(gasto, R.conferencia.budgetInicial));
  assert.equal(R.resumo.saldoDevedor, R.resumo.bonusEmprestado);
  assert.equal(R.resumo.jurosPor30Dias, 20);
  const sem = calcular(base([]), D);
  assert.equal(sem.resumo.bonusEmprestado, 0);
});

test('Cash Still Rules: acima do limite não há empréstimo novo até pagar', () => {
  const e = base(['intensity/cash-still-rules']);
  e.dr = 10;
  e.compras = [{ id: 'outros-perks/template-stacking-i', escolha: ['1ª cópia na pessoa', '2ª cópia na pessoa', '3ª cópia na pessoa', '4ª cópia na pessoa', '5ª cópia na pessoa'] }];
  e.chargenEncerrado = true;
  e.emprestimos = [{ descricao: 'Novo', valor: 50 }];
  let R = calcular(e, D);
  assert.ok(R.resumo.bonusEmprestado > R.resumo.limiteEmprestimoAtual, 'precisa passar do limite: ' + R.resumo.bonusEmprestado);
  assert.ok(erros(R).some((x) => /não é possível pegar empréstimo novo \(Novo\)/.test(x)));
  e.emprestimos = [{ descricao: 'Pagamento', valor: -R.resumo.bonusEmprestado }, { descricao: 'Novo', valor: 50 }];
  R = calcular(e, D);
  assert.ok(!erros(R).some((x) => /empréstimo novo/.test(x)));
});

test('Intensity Buybacks: 500, 1000, 1500... por ponto, só depois do chargen e até +0', () => {
  const e = base(['intensity/hardcore', 'intensity/snail-mail']);
  e.chargenEncerrado = true;
  e.ajustes = [{ descricao: 'Missões', valor: 10000 }];
  e.passaram180Dias = true;
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 2 }, { id: 'intensity/hardcore', pontos: 1 }];
  let R = calcular(e, D);
  const b = R.blocos.find((x) => x.categoria === 'recompras');
  assert.deepEqual(b.linhas.map((l) => l.custo), [500 + 1000, 1500]);
  assert.equal(b.subtotal.gastos, 3000);
  assert.deepEqual(erros(R), []);
  assert.ok(!/180 dias/.test(avisosTxt(R)));
  assert.ok(erros(calcular({ ...e, passaram180Dias: false }, D)).some((x) => /antes dos 180 dias/.test(x)));
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 4 }];
  assert.ok(erros(calcular(e, D)).some((x) => /no máximo 3 ponto/.test(x)));
  e.recompras = [{ id: 'intensity/a-la-carte', pontos: 1 }];
  assert.ok(erros(calcular(e, D)).some((x) => /não está na Intensity/.test(x)));
  e.chargenEncerrado = false;
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 1 }];
  assert.ok(erros(calcular(e, D)).some((x) => /só existem depois do chargen/.test(x)));
});

test('Intensity Buybacks: texto wcb/1 e build para colar', () => {
  const e = base(['intensity/snail-mail']);
  e.chargenEncerrado = true;
  e.ajustes = [{ descricao: 'Missões', valor: 5000 }];
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 2 }];
  const txt = exportarTexto(e, D);
  assert.match(txt, /## Intensity Buybacks\n- Snail Mail \| pontos 2 \| custo 1500 \| saldo -?\d+/);
  assert.deepEqual(importarTexto(txt, D).estado.recompras, [{ id: 'intensity/snail-mail', pontos: 2 }]);
  assert.match(gerarBuildColar(calcular(e, D)), /\nIntensity Buybacks\nSnail Mail \(2 points\) -1500 \[/);
});

test('em inglês, os avisos das regras de Intensity saem sem português', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const casos = [];
    let e = base(['intensity/submissive-and-yeetable', 'intensity/a-la-carte', 'intensity/cash-still-rules']);
    e.compras = [{ id: 'outros-perks/warranty-plan' }];
    e.companions = [cp('A'), cp('B', { perk: 'yoink' })];
    e.chargenEncerrado = true;
    e.recompras = [{ id: 'intensity/snail-mail', pontos: 1 }, { id: 'intensity/a-la-carte', pontos: 3 }];
    casos.push(e);
    e = base(['intensity/snail-mail', 'intensity/ancestral-diversity']);
    e.companions = [cp('A')];
    e.compras = [{ id: 'heritages/dragon-heart' }, { id: 'heritages/the-threefold-path' }];
    e.recompras = [{ id: 'intensity/snail-mail', pontos: 1 }];
    casos.push(e);
    e = base(['intensity/only-one-heritage']);
    e.compras = [{ id: 'heritages/dragon-heart' }];
    e.chargenEncerrado = true;
    e.missoes = [{ nome: 'M', situacao: 'concluida', creditos: 0, itens: [{ tipo: 'perk', id: 'heritages/the-threefold-path' }] }];
    casos.push(e);
    let n = 0;
    for (const x of casos) for (const a of calcular(x, D).avisos) { n++; assert.ok(!PT.test(tm(a.texto)), tm(a.texto)); }
    assert.ok(n >= 8);
  } finally {
    definirIdioma('pt');
  }
});

test('Intensity Buybacks: sem os 180 dias marcados, pontos pagos dão erro curto que diz como resolver', () => {
  const e = base(['intensity/snail-mail']);
  e.chargenEncerrado = true;
  e.ajustes = [{ descricao: 'Missões', valor: 5000 }];
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 2 }];
  assert.equal(estadoVazio().passaram180Dias, false);
  const de180 = (R) => R.avisos.filter((a) => /180 dias/.test(a.texto));
  let R = calcular(e, D);
  assert.equal(de180(R).length, 1);
  assert.equal(de180(R)[0].etiqueta, 'ERRO');
  assert.equal(de180(R)[0].texto, 'Intensity Buybacks: pontos pagos antes dos 180 dias como contractor. Marque os 180 dias no topo do Caderno ou remova os pontos.');
  e.passaram180Dias = true;
  R = calcular(e, D);
  assert.deepEqual(de180(R), []);
  assert.deepEqual(erros(R), []);
  // A caixinha não muda o custo.
  assert.equal(R.blocos.find((x) => x.categoria === 'recompras').subtotal.gastos, 1500);
  // Save antigo sem o campo: aviso como antes.
  const antigo = { ...e };
  delete antigo.passaram180Dias;
  assert.equal(de180(calcular(antigo, D)).length, 1);
  // Com o chargen aberto, fica só o erro do chargen.
  R = calcular({ ...e, chargenEncerrado: false }, D);
  assert.deepEqual(de180(R), []);
  assert.ok(erros(R).some((x) => /só existem depois do chargen/.test(x)));
  // Sem Intensity Buybacks, nada de aviso, marcada ou não.
  assert.deepEqual(de180(calcular({ ...e, recompras: [], passaram180Dias: false }, D)), []);
});

test('Intensity Buybacks: os 180 dias no texto e na build de colar, e de volta ao importar', () => {
  const e = base(['intensity/snail-mail']);
  e.chargenEncerrado = true;
  e.ajustes = [{ descricao: 'Missões', valor: 5000 }];
  e.recompras = [{ id: 'intensity/snail-mail', pontos: 2 }];
  const linhas = { pt: '\n180 dias como contractor: passaram\n', en: '\n180 days as contractor: passed\n' };
  for (const idioma of ['pt', 'en']) {
    e.passaram180Dias = true;
    let txt = exportarTexto(e, D, { idioma });
    assert.ok(txt.includes(linhas[idioma]), idioma);
    assert.ok(!/antes dos 180|before the 180/.test(txt), idioma);
    assert.equal(importarTexto(txt, D).estado.passaram180Dias, true, idioma);
    e.passaram180Dias = false;
    txt = exportarTexto(e, D, { idioma });
    assert.ok(!txt.includes(linhas[idioma]), idioma);
    assert.ok(/antes dos 180|before the 180/.test(txt), idioma);
    assert.equal(importarTexto(txt, D).estado.passaram180Dias, false, idioma);
  }
  // Linha logo abaixo de "DR X, 7 dias" / "Chargen" no Resumo.
  e.passaram180Dias = true;
  assert.match(exportarTexto(e, D), /\nChargen: encerrado\n180 dias como contractor: passaram\n/);
  assert.match(gerarBuildColar(calcular(e, D)), /\nChargen finished, 180\+ days have passed\n/);
  assert.equal(gerarBuildColar(calcular(e, D)).match(/180/g).length, 1);
  e.passaram180Dias = false;
  assert.match(gerarBuildColar(calcular(e, D)), /\nChargen finished\n/);
  assert.ok(!/180\+ days/.test(gerarBuildColar(calcular(e, D))));
  // Marcada sem pontos pagos: a linha sai e volta na importação.
  const semPontos = { ...e, recompras: [], passaram180Dias: true };
  assert.match(exportarTexto(semPontos, D), /180 dias como contractor: passaram/);
  assert.equal(importarTexto(exportarTexto(semPontos, D), D).estado.passaram180Dias, true);
  // Com o chargen aberto não sai.
  const aberto = { ...e, chargenEncerrado: false, passaram180Dias: true };
  assert.ok(!/180 dias como contractor/.test(exportarTexto(aberto, D)));
  assert.ok(!/Chargen finished|180/.test(gerarBuildColar(calcular(aberto, D))));
  assert.equal(importarTexto(exportarTexto(aberto, D), D).estado.passaram180Dias, false);
  // Texto da versão anterior (sem a linha): marcada quando o bloco Avisos veio sem o aviso dos 180 dias.
  e.passaram180Dias = true;
  const daVersaoAnterior = exportarTexto(e, D).replace('180 dias como contractor: passaram\n', '');
  assert.ok(!/180 dias como contractor/.test(daVersaoAnterior));
  assert.equal(importarTexto(daVersaoAnterior, D).estado.passaram180Dias, true);
  assert.equal(importarTexto(daVersaoAnterior.split('\n## Avisos')[0], D).estado.passaram180Dias, false);
  const antigo = daVersaoAnterior.replace('## Avisos\n- nenhum', '## Avisos\n- [AVISO] Intensity Buybacks: só depois de 180 dias como contractor; o Builder não confere o tempo.');
  assert.notEqual(antigo, daVersaoAnterior);
  assert.equal(importarTexto(antigo, D).estado.passaram180Dias, false);
  const antigoEn = exportarTexto(e, D, { idioma: 'en' }).replace('180 days as contractor: passed\n', '').replace('## Warnings\n- none', '## Warnings\n- [WARNING] Intensity Buybacks: only after 180 days as a contractor; the Builder does not check the time.');
  assert.ok(antigoEn.includes('the Builder does not check the time'));
  assert.equal(importarTexto(antigoEn, D).estado.passaram180Dias, false);
});

test('Intensity Buybacks: erro dos 180 dias em inglês', () => {
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    const e = base(['intensity/snail-mail']);
    e.chargenEncerrado = true;
    e.recompras = [{ id: 'intensity/snail-mail', pontos: 1 }];
    const a = calcular(e, D).avisos.find((x) => /180/.test(x.texto));
    assert.equal(tm(a.texto), 'Intensity Buybacks: points paid before the 180 days as a contractor. Tick the 180 days at the top of the Notebook or remove the points.');
  } finally {
    definirIdioma('pt');
  }
});

test('Intensity Buybacks: a importação da build de colar lê "Chargen finished, 180+ days have passed"', () => {
  const e = base(['intensity/snail-mail']);
  e.chargenEncerrado = true;
  e.passaram180Dias = true;
  let r = importarDoInteractive(gerarBuildColar(calcular(e, D)), D).estado;
  assert.equal(r.chargenEncerrado, true);
  assert.equal(r.passaram180Dias, true);
  e.passaram180Dias = false;
  r = importarDoInteractive(gerarBuildColar(calcular(e, D)), D).estado;
  assert.equal(r.chargenEncerrado, true);
  assert.equal(r.passaram180Dias, false);
  e.chargenEncerrado = false;
  r = importarDoInteractive(gerarBuildColar(calcular(e, D)), D).estado;
  assert.equal(r.chargenEncerrado, false);
  assert.equal(r.passaram180Dias, false);
  // Colado à mão, com espaço a mais ou maiúsculas diferentes.
  r = importarDoInteractive('Starting World: Kanto [DR 5]\nStarting budget 100\nchargen finished,  180+ days have passed\n', D).estado;
  assert.equal(r.passaram180Dias, true);
});
