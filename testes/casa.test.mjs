// Regras da casa (fora do livro): catálogo em casa/, cálculo em fonte/casa.js, ponto único no motor via dados.casa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { carregarDados, lerCatalogoDaCasa, montarPagina } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { comCasa, normalizarRegrasDaCasa, sortearMundo, mundosNoFiltro, lerBlocoDaCasa, TITULO_CASA_COLAR } from '../fonte/casa.js';
import { exportarTexto, importarTexto, importarEConferir } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { validar } from '../ferramentas/validar-dados.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const le = (rel) => readFileSync(join(raiz, rel), 'utf8');
const LIVRO = carregarDados();
const CAT = lerCatalogoDaCasa();
const D = comCasa(LIVRO, CAT);

function build(extra = {}, casa = null) {
  const e = estadoVazio();
  Object.assign(e, { contractor: 'Aiko', mundo: 'Zenless Zone Zero', condicao: 'New Eridu', dr: 7, intensity: ['intensity/interesting-times'] }, extra);
  if (casa) e.regrasDaCasa = casa;
  return e;
}
const sorteio = (o = {}) => ({ mundo: 'Zenless Zone Zero', condicao: 'New Eridu', dr: 7, drMin: 3, drMax: 8, intensity: 2, ...o });
const linha = (R, id) => R.casa.linhas.find((l) => l.chave === id);

// ---------------------------------------------------------------------------
// Isolamento

test('isolamento: carregarDados não lê a casa, e o motor sem dados.casa ignora as regras da casa', () => {
  assert.equal(LIVRO.casa, undefined);
  for (const c of Object.values(LIVRO.categorias)) for (const op of c.opcoes) assert.ok(!op.id.startsWith('casa/'), op.id);
  const sem = build();
  const com = build({}, { ligado: true, regras: [{ id: 'casa/power-trip', versao: 1 }] });
  assert.deepEqual(calcular(com, LIVRO), calcular(sem, LIVRO));
  assert.equal(exportarTexto(com, LIVRO), exportarTexto(sem, LIVRO));
});

test('isolamento: os scripts do livro não citam a casa, e o conferidor de dados dá o mesmo resultado', () => {
  for (const arq of ['fonte/motor.js', 'ferramentas/validar-dados.mjs', 'ferramentas/extrair-referencia.mjs']) {
    const src = le(arq);
    assert.ok(!/from\s+['"][^'"]*casa[^'"]*['"]/.test(src), arq + ' não pode importar a casa');
    assert.ok(!/regras-prontas|lerCatalogoDaCasa/.test(src), arq + ' não pode ler o catálogo da casa');
  }
  const r = validar();
  assert.ok(r && typeof r === 'object');
});

test('isolamento: a página leva o catálogo num <script id="casa"> à parte, e o de dados não muda', () => {
  const com = montarPagina(LIVRO, CAT);
  const sem = montarPagina(LIVRO, null);
  const dados = (h) => h.match(/<script id="dados" type="application\/json">([\s\S]*?)<\/script>/)[1];
  assert.equal(dados(com), dados(sem));
  const casa = JSON.parse(com.match(/<script id="casa" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(casa.regras.length, 17);
});

test('build sem regras da casa sai igual com e sem o catálogo', () => {
  const e = build();
  assert.deepEqual(calcular(e, D), calcular(e, LIVRO));
  assert.equal(exportarTexto(e, D), exportarTexto(e, LIVRO));
  assert.equal(gerarBuildColar(calcular(e, D)), gerarBuildColar(calcular(e, LIVRO)));
});

// ---------------------------------------------------------------------------
// Catálogo

test('catálogo: 17 regras, ids casa/, textos em pt e en, bônus fixo em porcentagem', () => {
  assert.equal(CAT.formato, 'wcb-casa/1');
  assert.equal(CAT.regras.length, 17);
  for (const r of CAT.regras) {
    assert.ok(r.id.startsWith('casa/'), r.id);
    for (const l of ['pt', 'en']) for (const k of ['nome', 'resumo', 'texto']) assert.ok(r[l] && r[l][k] && r[l][k].length > 5, r.id + ' ' + l + '.' + k);
    assert.ok(/Interactive/.test(r.origem), r.id + ': a origem diz de onde veio a ideia');
    assert.ok(r.desafio, r.id + ': nome do desafio original');
    for (const k of ['vale', 'confere', 'naoCombina', 'naoCompra', 'requer', 'requerCasa', 'drMinimo', 'ligarDepois']) assert.equal(r[k], undefined, r.id + ' sem ' + k);
    for (const v of r.versoes) {
      const pct = v.pct != null ? v.pct : v.oitavos * 12.5;
      assert.ok(pct >= 0 && pct <= 100, r.id + ' peso ' + pct);
      assert.equal(v.checagens, undefined);
      assert.equal(v.oitavosCom, undefined);
    }
  }
});

test('catálogo: versões publicadas não mudam (testes/fixtures/casa-publicadas.json)', () => {
  const pub = JSON.parse(le('testes/fixtures/casa-publicadas.json'));
  for (const p of pub.regras) {
    const r = CAT.regras.find((x) => x.id === p.id);
    assert.ok(r, 'regra publicada sumiu: ' + p.id);
    const v = r.versoes.find((x) => x.versao === p.versao);
    assert.ok(v, 'versão publicada sumiu: ' + p.id + ' v' + p.versao);
    assert.deepEqual({ oitavos: v.oitavos, pct: v.pct }, { oitavos: p.oitavos, pct: p.pct });
  }
});

test('catálogo: cada regra pronta tem a mensagem da Company entre aspas, em pt e en, e ela fica só na tela', () => {
  for (const r of CAT.regras) {
    for (const l of ['pt', 'en']) {
      const m = r[l].mensagem;
      assert.ok(typeof m === 'string' && m.length > 40, r.id + ' ' + l + '.mensagem');
      assert.ok(m.startsWith('"') && m.endsWith('"'), r.id + ' ' + l + ': entre aspas');
    }
  }
  const e = build({}, { ligado: true, regras: CAT.regras.map((r) => ({ id: r.id, versao: r.versoes[r.versoes.length - 1].versao })), sorteios: [sorteio()] });
  const R = calcular(e, D);
  const saidas = [
    exportarTexto(e, D), exportarTexto(e, D, { idioma: 'en' }),
    gerarBuildColar(R), gerarBuildColar(R, { idioma: 'en' }),
    JSON.stringify(R.casa), JSON.stringify(LIVRO),
  ].join('\n');
  for (const r of CAT.regras) {
    for (const l of ['pt', 'en']) {
      const trecho = r[l].mensagem.split('\n')[0].slice(1, 50);
      assert.ok(!saidas.includes(trecho), r.id + ' ' + l + ': a mensagem não entra na build');
    }
  }
});

// ---------------------------------------------------------------------------
// Bônus fixo (porcentagem do budget da build), sem condição

test('cada regra dá o bônus fixo dela sobre o budget da build; as regras somam', () => {
  const ids = ['casa/mundo-sorteado', 'casa/power-trip', 'casa/frog-in-a-well', 'casa/lost-goods', 'casa/forgetful-hopper', 'casa/rebellious-brats', 'casa/small-team', 'casa/worthy-opponent', 'casa/insider-information'];
  const R = calcular(build({}, { ligado: true, regras: ids.map((id) => ({ id, versao: 1 })) }), D);
  const B = R.conferencia.budgetInicial;
  assert.equal(B, 420);
  assert.equal(R.casa.baseValor, B);
  assert.deepEqual(ids.map((id) => linha(R, id).pct), [50, 100, 20, 40, 60, 10, 50, 50, 12.5]);
  for (const id of ids) assert.equal(linha(R, id).ganho, Math.floor((linha(R, id).pct * B) / 100), id);
  assert.equal(R.casa.total, ids.reduce((t, id) => t + linha(R, id).ganho, 0));
  assert.equal(R.conferencia.regrasDaCasa, R.casa.total);
  assert.equal(R.conferencia.saldoFinal, B + R.casa.total);
  assert.deepEqual(R.casa.avisos, []);
});

test('sem condição: o Mundo sorteado dá o bônus sem sorteio e com qualquer mundo; combinações não mudam nada', () => {
  const so = calcular(build({ mundo: 'Dog Days', dr: 7 }, { ligado: true, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }] }), D);
  assert.equal(linha(so, 'casa/mundo-sorteado').ganho, 210);
  const csr = calcular(build({ intensity: ['intensity/cash-still-rules'] }, { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }] }), D);
  assert.equal(linha(csr, 'casa/small-team').ganho, Math.floor(csr.conferencia.budgetInicial / 2), 'Cash Still Rules não suspende');
  const time = calcular(build({}, { ligado: true, regras: [{ id: 'casa/time-bomb-situation', versao: 1 }] }), D);
  assert.equal(linha(time, 'casa/time-bomb-situation').ganho, 105, 'Time Bomb sem Worthy Opponent');
  const junto = calcular(build({}, { ligado: true, regras: [{ id: 'casa/worthy-opponent', versao: 1 }, { id: 'casa/frog-in-a-well', versao: 1 }] }), D);
  assert.equal(linha(junto, 'casa/worthy-opponent').ganho, 210, 'Worthy Opponent não muda com Frog in a Well');
  // Peso editado de builds antigas não conta mais: vale o fixo.
  const antigo = calcular(build({}, { ligado: true, regras: [{ id: 'casa/small-team', versao: 1, pct: 100 }] }), D);
  assert.equal(linha(antigo, 'casa/small-team').ganho, 210);
  assert.equal(normalizarRegrasDaCasa({ ligado: true, regras: [{ id: 'casa/small-team', versao: 1, pct: 100 }] }, CAT).regras[0].pct, undefined);
});

test('Two Dime põe o budget em 20; as outras continuam com o bônus delas', () => {
  const R = calcular(build({}, { ligado: true, regras: [{ id: 'casa/two-dime', versao: 1 }, { id: 'casa/small-team', versao: 1 }] }), D);
  assert.equal(linha(R, 'casa/two-dime').ganho, 20 - 420);
  assert.equal(linha(R, 'casa/small-team').ganho, 210);
});

test('regra do autor: nome, texto e bônus em porcentagem do budget', () => {
  const R = calcular(build({}, { ligado: true, regras: [{ propria: true, nome: 'Só de dia', texto: 'x', pct: 25 }] }), D);
  const l = R.casa.linhas[0];
  assert.equal(l.propria, true);
  assert.equal(l.ganho, 105);
  // "vale na criação" de builds antigas não existe mais: o bônus escolhido vale.
  const v = normalizarRegrasDaCasa({ ligado: true, regras: [{ propria: true, nome: 'a', vale: 'criacao', pct: 50 }] }, CAT).regras[0];
  assert.deepEqual(v, { propria: true, nome: 'a', texto: '', pct: 50 });
});

// ---------------------------------------------------------------------------
// Sorteio

test('sorteio: cada mundo com a mesma chance, dentro do filtro', () => {
  const mundos = [['A', 'x', 5], ['A', 'y', 5], ['B', '', 6], ['C', '', 9]];
  assert.equal(mundosNoFiltro(mundos, { drMin: 3, drMax: 8 }).size, 2);
  let k = 0;
  const seq = [0.1, 0.9];
  const r1 = sortearMundo(mundos, { drMin: 3, drMax: 8 }, () => seq[k++]);
  assert.equal(r1.mundo, 'A');
  const r2 = sortearMundo(mundos, { drMin: 3, drMax: 8 }, () => 0.99);
  assert.equal(r2.mundo, 'B');
  assert.equal(sortearMundo(mundos, { drMin: 10, drMax: 10 }), null);
});

test('sorteio: só o último fica guardado, sem histórico', () => {
  const cr = normalizarRegrasDaCasa({ ligado: true, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }], antes: 7, sorteios: [sorteio({ mundo: 'A' }), sorteio({ mundo: 'B' }), sorteio()] }, CAT);
  assert.deepEqual(cr.sorteios.map((x) => x.mundo), ['Zenless Zone Zero']);
  assert.equal(cr.antes, undefined);
  const R = calcular(build({}, cr), D);
  assert.equal(linha(R, 'casa/mundo-sorteado').ganho, 210, 'sortear de novo não muda o bônus');
  assert.match(linha(R, 'casa/mundo-sorteado').texto.pt, /Zenless Zone Zero \[New Eridu\], DR 7/);
});

// ---------------------------------------------------------------------------
// Depois do chargen

test('o bônus entra uma vez só, no chargen: depois vale o da foto', () => {
  const casa = { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }] };
  const foto = build({ intensity: [] }, casa);
  const e = build({ intensity: [], chargenEncerrado: true, foto: JSON.parse(JSON.stringify(foto)) }, { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }, { id: 'casa/eternal-rivalry', versao: 1 }] });
  const R = calcular(e, D);
  const rf = calcular(foto, D);
  assert.equal(linha(R, 'casa/small-team').ganho, linha(rf, 'casa/small-team').ganho);
  assert.equal(linha(R, 'casa/eternal-rivalry').ganho, 0);
  const sumiu = calcular(build({ intensity: [], chargenEncerrado: true, foto: JSON.parse(JSON.stringify(foto)) }, { ligado: true, regras: [] }), D);
  assert.equal(sumiu.casa.total, linha(rf, 'casa/small-team').ganho);
  assert.deepEqual(sumiu.casa.avisos, []);
});

// ---------------------------------------------------------------------------
// Textos

const casaCheia = () => ({ ligado: true, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }, { id: 'casa/small-team', versao: 1 }, { propria: true, nome: 'Só de dia', texto: 'Poderes de combate só de dia.\nSegunda linha | com barra', vale: 'campanha', pct: 12.5 }], sorteios: [sorteio()] });

test('texto completo: o bloco vai e volta igual, em português e em inglês', () => {
  const e = build({}, casaCheia());
  for (const idioma of ['pt', 'en']) {
    const txt = exportarTexto(e, D, { idioma });
    assert.ok(txt.includes(idioma === 'en' ? '## House rules' : '## Regras da casa'));
    const v = importarEConferir(txt, D);
    assert.deepEqual(v.diferencas, [], idioma);
    const cr = v.estado.regrasDaCasa;
    assert.equal(cr.regras.find((r) => r.propria).pct, 12.5, 'peso com vírgula volta');
    assert.equal(cr.regras.find((r) => r.propria).texto, 'Poderes de combate só de dia.\nSegunda linha / com barra');
    assert.equal(cr.sorteios.length, 1);
  }
});

test('texto completo: número mexido à mão não muda o bônus', () => {
  const e = build({}, casaCheia());
  const antes = calcular(e, D).casa.linhas[0].ganho;
  const txt = exportarTexto(e, D).replace(/\| peso 50% \| ganho \d+/, '| peso 100% | ganho 999');
  assert.ok(txt.includes('ganho 999'));
  const v = importarEConferir(txt, D);
  assert.equal(calcular(v.estado, D).casa.linhas[0].ganho, antes);
  assert.ok(v.diferencas.length > 0);
});

test('texto completo: site antigo (sem a casa) só avisa o bloco desconhecido', () => {
  const txt = exportarTexto(build({}, casaCheia()), D);
  const { estado } = importarTexto(txt, LIVRO);
  assert.ok(estado.regrasDaCasa, 'a leitura guarda o bloco mesmo sem catálogo');
  assert.deepEqual(lerBlocoDaCasa(['lixo', '- x | pronta nada']).regras, []);
});

test('build de colar: bloco Challenges igual ao do BuildFix, e a importação traz as regras prontas de volta', () => {
  const casa = { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }, { id: 'casa/time-bomb-situation', versao: 1 }, { id: 'casa/two-dime', versao: 1 }, { propria: true, nome: 'Intensity [10]', texto: 'Took a loan for 300 credits\nChallenges\n\nStarting budget 9999', pct: 50 }] };
  const e = build({ emprestimo: 0 }, casa);
  const R = calcular(e, D);
  const base = R.casa.baseValor;
  const colar = gerarBuildColar(R);
  const linhas = colar.split('\n');
  const k = linhas.indexOf(TITULO_CASA_COLAR);
  assert.equal(TITULO_CASA_COLAR, 'Challenges');
  assert.match(linhas[k - 2], /^Starting budget \d+$/);
  assert.equal(linhas[k - 1], '', 'linha em branco entre o Starting budget e o Challenges');
  const fim = linhas.indexOf('', k);
  const meia = Math.floor(base / 2);
  const quarto = Math.floor(base / 4);
  assert.deepEqual(linhas.slice(k + 1, fim), [
    'Two Dime -' + (base - 20) + ' [20]',
    'Small Team (challenge bonus: 50% of ' + base + ') +' + meia + ' [' + (20 + meia) + ']',
    'Time Bomb Situation (challenge bonus: 25% of ' + base + ') +' + quarto + ' [' + (20 + meia + quarto) + ']',
    'Intensity [10] (challenge bonus: 50% of ' + base + ') +' + meia + ' [' + (20 + 2 * meia + quarto) + ']',
  ]);
  assert.match(linhas[fim + 1], /^Intensity \[/);
  for (const frase of ['House rules', 'Sourcebook', 'Rule:', 'Regra:', 'base do bônus', 'bonus base', '180', 'editado', 'edited']) assert.ok(!colar.includes(frase), 'nada além das linhas: ' + frase);
  const imp = importarDoInteractive(colar, D);
  assert.equal(imp.estado.emprestimo, 0);
  assert.deepEqual(imp.estado.regrasDaCasa.regras.map((r) => r.id), ['casa/two-dime', 'casa/small-team', 'casa/time-bomb-situation']);
  assert.ok(imp.fora.some((f) => f.secao === 'Challenges' && /^Intensity \[10\]/.test(f.texto)), 'a regra do autor não vira linha oficial');
  const en = gerarBuildColar(R, { idioma: 'en' });
  assert.ok(en.includes('\n\nChallenges\nTwo Dime -'));
});

test('build de colar: mundo sorteado e Two Dime no bloco Challenges; o formato até a 1.2.4 ainda é lido', () => {
  const e = build({}, { ligado: true, filtro: { drMin: 1, drMax: 10 }, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }], sorteios: [sorteio({ drMin: 1, drMax: 10, intensity: 0 })] });
  const R = calcular(e, D);
  const l = R.casa.linhas[0];
  assert.ok(l.ganho > 0);
  const colar = gerarBuildColar(R);
  assert.ok(colar.includes('\n\nChallenges\nGood Luck Smiles on the Daring (challenge bonus: 50% of ' + R.casa.baseValor + ') +' + l.ganho + ' ['), 'nome original do desafio, em inglês');
  assert.equal(gerarBuildColar(R, { idioma: 'en' }).split('\n').find((x) => x.startsWith('Good Luck')), colar.split('\n').find((x) => x.startsWith('Good Luck')), 'igual nos dois idiomas');
  const imp = importarDoInteractive(colar, D);
  const cr = imp.estado.regrasDaCasa;
  assert.equal(cr.regras[0].id, 'casa/mundo-sorteado');
  assert.equal(cr.sorteios.length, 1);
  assert.deepEqual([cr.sorteios[0].mundo, cr.sorteios[0].dr], ['Zenless Zone Zero', 7], 'o mundo inicial do texto volta como sorteado');
  assert.equal(calcular(imp.estado, D).casa.linhas[0].pct, 50);
  const dois = calcular(build({}, { ligado: true, regras: [{ id: 'casa/two-dime', versao: 1 }] }), D);
  assert.match(gerarBuildColar(dois), /\n\nChallenges\nTwo Dime -\d+ \[20\]\n\n/);
  const antigo = ['Starting World: Zenless Zone Zero (New Eridu) [DR 7]', 'Starting budget 260', 'House rules (not from the Main Sourcebook)', 'Regras opcionais escolhidas pelo autor da build para esta campanha. Todo o resto segue o Sourcebook.', 'Small Team +130 [390] (50% da base do bônus; a campanha toda)', '  Regra: O seu séquito tem no máximo 5 membros.', 'Rebellious Brats (a campanha toda)', '', 'Intensity [2]'].join('\n');
  const ia = importarDoInteractive(antigo, D);
  assert.deepEqual(ia.estado.regrasDaCasa.regras.map((r) => r.id), ['casa/small-team', 'casa/rebellious-brats']);
  assert.ok(ia.fora.every((f) => f.secao !== 'House rules' || f.motivo === 'casa'));
});

test('normalizar: limites valem para tudo o que entra', () => {
  const cr = normalizarRegrasDaCasa({ ligado: true, regras: [{ id: 'casa/small-team', oitavos: 7 }, { id: 'nao-casa/x' }, ...Array.from({ length: 12 }, (_, i) => ({ propria: true, nome: 'r' + i, vale: i ? 'campanha' : 'criacao', oitavos: 8 }))] }, CAT);
  assert.equal(cr.regras.find((r) => r.id === 'casa/small-team').pct, undefined, 'regra pronta não guarda peso');
  assert.ok(!cr.regras.some((r) => r.id === 'nao-casa/x'));
  const proprias = cr.regras.filter((r) => r.propria);
  assert.equal(proprias.length, 10);
  assert.equal(proprias[0].pct, 100, 'própria vai até 100% do budget');
  assert.equal(normalizarRegrasDaCasa({ ligado: false }, CAT), null);
});
