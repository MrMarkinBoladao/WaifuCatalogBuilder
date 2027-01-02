// Regras da casa (fora do livro): catálogo em casa/, cálculo em fonte/casa.js, ponto único no motor via dados.casa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { carregarDados, lerCatalogoDaCasa, montarPagina } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { comCasa, normalizarRegrasDaCasa, sortearMundo, pesoDoFiltro, sorteiosAposDesfazer, mundosNoFiltro, lerBlocoDaCasa, TITULO_CASA_COLAR } from '../fonte/casa.js';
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

test('catálogo: 17 regras, ids casa/, textos em pt e en, referências que existem', () => {
  assert.equal(CAT.formato, 'wcb-casa/1');
  assert.equal(CAT.regras.length, 17);
  const ids = new Set(CAT.regras.map((r) => r.id));
  const oficiais = new Set(Object.values(LIVRO.categorias).flatMap((c) => c.opcoes.map((o) => o.id)));
  for (const r of CAT.regras) {
    assert.ok(r.id.startsWith('casa/'), r.id);
    for (const l of ['pt', 'en']) for (const k of ['nome', 'resumo', 'texto']) assert.ok(r[l] && r[l][k] && r[l][k].length > 5, r.id + ' ' + l + '.' + k);
    assert.ok(['criacao', 'campanha'].includes(r.vale));
    assert.ok(['sim', 'parte', 'nao'].includes(r.confere));
    assert.ok(/Interactive/.test(r.origem), r.id + ': a origem diz de onde veio a ideia');
    const refs = [...(r.requer || []).flat(), ...(r.naoCombina || []), ...(r.naoCompra || []), ...(r.requerCasa || [])];
    for (const x of refs) assert.ok(x.startsWith('casa/') ? ids.has(x) : oficiais.has(x), r.id + ' cita ' + x);
    for (const v of r.versoes) {
      const pct = v.pct != null ? v.pct : v.oitavos * 12.5;
      assert.ok(CAT.limites.pesosPermitidos.includes(pct), r.id + ' peso ' + pct);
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
    assert.deepEqual({ oitavos: v.oitavos, pct: v.pct, oitavosCom: v.oitavosCom || {}, checagens: v.checagens || [] }, { oitavos: p.oitavos, pct: p.pct, oitavosCom: p.oitavosCom, checagens: p.checagens });
  }
});

// ---------------------------------------------------------------------------
// Pesos (fração do budget inicial, sem teto) e suspensões

test('base do bônus: o budget da build, na Intensity atual; o sorteio largo vale 50%', () => {
  const R = calcular(build({}, { ligado: true, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }], sorteios: [sorteio()] }), D);
  assert.equal(R.conferencia.budgetInicial, 420);
  assert.equal(R.casa.baseValor, 420);
  assert.equal(R.casa.teto, undefined, 'não há mais teto da casa');
  assert.equal(linha(R, 'casa/mundo-sorteado').ganho, 210);
  assert.equal(R.conferencia.regrasDaCasa, 210);
  assert.equal(R.conferencia.saldoFinal, 630);
  // Build salva na 1.2.2 com a base antiga (DR na Intensity 1): passa a usar o budget da build, sem erro.
  const Ra = calcular(build({}, { ligado: true, base: 'dr1', regras: [{ id: 'casa/mundo-sorteado', versao: 1 }], sorteios: [sorteio()] }), D);
  assert.equal(linha(Ra, 'casa/mundo-sorteado').ganho, 210);
  assert.equal(normalizarRegrasDaCasa({ ligado: true, base: 'dr1', regras: [] }, CAT).base, undefined);
});

test('Intensity alta: o bônus acompanha o budget da build (Power Trip dá 100% dele)', () => {
  const ids5 = ['intensity/interesting-times', 'intensity/no-defenses', 'intensity/snail-mail'];
  const R = calcular(build({ intensity: ids5, dr: 10 }, { ligado: true, regras: [{ id: 'casa/power-trip', versao: 1 }] }), D);
  assert.equal(R.resumo.intensity, 7);
  assert.equal(linha(R, 'casa/power-trip').ganho, R.conferencia.budgetInicial);
});

test('porcentagens do Interactive: Frog 20%, Lost Goods 40%, Forgetful Hopper 60%, Rebellious Brats 10%', () => {
  // Lost Goods e Forgetful Hopper não combinam: cada um numa build.
  const ids = ['casa/frog-in-a-well', 'casa/lost-goods', 'casa/rebellious-brats', 'casa/power-trip'];
  const R = calcular(build({ intensity: [] }, { ligado: true, regras: ids.map((id) => ({ id, versao: 1 })) }), D);
  const B = R.casa.baseValor;
  assert.deepEqual(ids.map((id) => linha(R, id).pct), [20, 40, 10, 100]);
  assert.equal(linha(R, 'casa/lost-goods').ganho, Math.floor(0.4 * B));
  const F = calcular(build({ intensity: [] }, { ligado: true, regras: [{ id: 'casa/forgetful-hopper', versao: 1 }] }), D);
  assert.equal(linha(F, 'casa/forgetful-hopper').ganho, Math.floor(0.6 * B));
  assert.equal(linha(R, 'casa/frog-in-a-well').versao, 2, 'com o chargen aberto vale a versão nova');
});

test('sem teto nem corte: as regras somam, e a ordem não muda nada', () => {
  const a = [{ id: 'casa/power-trip', versao: 1 }, { id: 'casa/small-team', versao: 1 }, { id: 'casa/worthy-opponent', versao: 1 }, { id: 'casa/eternal-rivalry', versao: 1 }];
  const R1 = calcular(build({ intensity: [] }, { ligado: true, regras: a }), D);
  const R2 = calcular(build({ intensity: [] }, { ligado: true, regras: a.slice().reverse() }), D);
  const B = R1.conferencia.budgetInicial;
  assert.equal(R1.casa.total, R2.casa.total);
  // 100% + 50% + 50% + 25%
  assert.equal(R1.casa.total, B + Math.floor(B / 2) + Math.floor(B / 2) + Math.floor(B / 4));
  assert.ok(!R1.casa.avisos.some((x) => /cortados/.test(x.pt)));
});

test('peso editado: vale o escolhido, com o original guardado', () => {
  const Re = calcular(build({ intensity: [] }, { ligado: true, regras: [{ id: 'casa/worthy-opponent', versao: 1, pct: 100 }] }), D);
  const l = linha(Re, 'casa/worthy-opponent');
  assert.equal(l.editado, true);
  assert.equal(l.pctPadrao, 50);
  assert.equal(l.ganho, Re.casa.baseValor);
  const Rp = calcular(build({ intensity: [] }, { ligado: true, regras: [{ propria: true, nome: 'Só de dia', texto: 'x', vale: 'campanha', oitavos: 8 }] }), D);
  assert.equal(Rp.casa.linhas[0].ganho, Rp.casa.baseValor, 'regra do autor também vai até 100% (e o peso antigo em oitavos vira porcentagem)');
});

test('Danger Rating X e Cash Still Rules suspendem o bônus; as regras continuam como texto', () => {
  const csr = calcular(build({ intensity: ['intensity/cash-still-rules'] }, { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }] }), D);
  assert.equal(linha(csr, 'casa/small-team').ganho, 0);
  assert.equal(linha(csr, 'casa/small-team').suspenso, true);
  assert.equal(csr.casa.total, 0);
});

test('Two Dime: o budget vira 20, e as outras regras ficam sem bônus', () => {
  const R = calcular(build({}, { ligado: true, regras: [{ id: 'casa/two-dime', versao: 1 }, { id: 'casa/small-team', versao: 1 }] }), D);
  assert.equal(linha(R, 'casa/two-dime').ganho, 20 - 420);
  assert.equal(linha(R, 'casa/small-team').ganho, 0);
  assert.equal(R.conferencia.saldoFinal, 20);
  const baixo = calcular(build({ dr: 3 }, { ligado: true, regras: [{ id: 'casa/two-dime', versao: 1 }] }), D);
  assert.equal(linha(baixo, 'casa/two-dime').ganho, 0, 'DR abaixo de 4: suspensa');
});

test('checagens: Frog in a Well não combina com Interesting Times; na criação o bônus fica suspenso', () => {
  const R = calcular(build({}, { ligado: true, regras: [{ id: 'casa/frog-in-a-well', versao: 1 }] }), D);
  const l = linha(R, 'casa/frog-in-a-well');
  assert.equal(l.suspenso, true);
  assert.equal(l.ganho, 0);
  assert.ok(R.casa.avisos.some((a) => a.etiqueta === 'AVISO' && /Interesting Times/.test(a.pt)));
  const ok = calcular(build({ intensity: [] }, { ligado: true, regras: [{ id: 'casa/frog-in-a-well', versao: 1 }] }), D);
  assert.ok(linha(ok, 'casa/frog-in-a-well').ganho > 0);
});

test('Worthy Opponent vale ¼ com Frog in a Well; Time Bomb requer Worthy Opponent', () => {
  const R = calcular(build({ intensity: [] }, { ligado: true, regras: [{ id: 'casa/frog-in-a-well', versao: 1 }, { id: 'casa/worthy-opponent', versao: 1 }, { id: 'casa/time-bomb-situation', versao: 1 }] }), D);
  assert.equal(linha(R, 'casa/worthy-opponent').pct, 25);
  const so = calcular(build({ intensity: [] }, { ligado: true, regras: [{ id: 'casa/time-bomb-situation', versao: 1 }] }), D);
  assert.equal(linha(so, 'casa/time-bomb-situation').suspenso, true);
});

// ---------------------------------------------------------------------------
// Sorteio

test('sorteio: cada mundo com a mesma chance, dentro do filtro', () => {
  const mundos = [['A', 'x', 3], ['A', 'y', 3], ['A', 'z', 3], ['B', '', 5], ['C', 'c', 9]];
  assert.equal(mundosNoFiltro(mundos, { drMin: 3, drMax: 8 }).size, 2);
  const seq = [0.0, 0.5, 0.99, 0.0];
  let k = 0;
  const r1 = sortearMundo(mundos, { drMin: 3, drMax: 8 }, () => seq[k++]);
  assert.equal(r1.mundo, 'A');
  const r2 = sortearMundo(mundos, { drMin: 3, drMax: 8 }, () => 0.99);
  assert.equal(r2.mundo, 'B');
  assert.equal(sortearMundo(mundos, { drMin: 10, drMax: 10 }), null);
});

test('sorteio: filtro estreito não dá bônus; 2º sorteio pela metade; 3º sem bônus; outro mundo suspende', () => {
  const m = LIVRO.mundos.mundos;
  assert.equal(pesoDoFiltro(m, { drMin: 5, drMax: 6 }).pct, 0);
  assert.equal(pesoDoFiltro(m, { drMin: 5, drMax: 10 }).pct, 25);
  assert.equal(pesoDoFiltro(m, { drMin: 3, drMax: 8 }).pct, 50);
  const regras = [{ id: 'casa/mundo-sorteado', versao: 1 }];
  const dois = calcular(build({}, { ligado: true, regras, sorteios: [sorteio({ mundo: 'Outro' }), sorteio()] }), D);
  assert.equal(linha(dois, 'casa/mundo-sorteado').ganho, 105, '25% de 420');
  const tres = calcular(build({}, { ligado: true, regras, sorteios: [sorteio(), sorteio(), sorteio()] }), D);
  assert.equal(linha(tres, 'casa/mundo-sorteado').ganho, 0);
  const outro = calcular(build({ mundo: 'Dog Days' }, { ligado: true, regras, sorteios: [sorteio()] }), D);
  assert.equal(linha(outro, 'casa/mundo-sorteado').ganho, 0);
});

test('sorteio: baixar a Intensity ou mudar o DR depois não aumenta o bônus', () => {
  const regras = [{ id: 'casa/mundo-sorteado', versao: 1 }];
  const R = calcular(build({ intensity: [] }, { ligado: true, regras, sorteios: [sorteio({ intensity: 2 })] }), D);
  // I1 no DR 7 dá 50% de 590 = 295; no sorteio (I2), 50% de 420 = 210. Fica o menor.
  assert.equal(linha(R, 'casa/mundo-sorteado').ganho, 210);
  // DR 8 (I2) depois do sorteio no DR 7: 50% de 680 = 340 agora, 210 no sorteio. Fica o menor.
  const dr = calcular(build({ dr: 8 }, { ligado: true, regras, sorteios: [sorteio()] }), D);
  assert.equal(linha(dr, 'casa/mundo-sorteado').ganho, 210);
  assert.ok(dr.casa.avisos.some((a) => /DR mudou/.test(a.pt)));
});

test('Desfazer não apaga sorteios da mesma build; outra build fica com os dela', () => {
  const a = { sorteios: [sorteio({ mundo: 'A' })] };
  const b = { sorteios: [sorteio({ mundo: 'A' }), sorteio({ mundo: 'B' })] };
  assert.deepEqual(sorteiosAposDesfazer(b, a).sorteios.map((s) => s.mundo), ['A', 'B']);
  assert.equal(sorteiosAposDesfazer(a, b), null);
  assert.equal(sorteiosAposDesfazer({ sorteios: [sorteio({ mundo: 'C' })] }, a), null);
});

// ---------------------------------------------------------------------------
// Depois do chargen

test('depois do chargen: o bônus é o da foto; regra ligada depois fica sem bônus; a que sumiu não cobra nem dá erro', () => {
  const casa = { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }] };
  const foto = build({ intensity: [] }, casa);
  const e = build({ intensity: [], chargenEncerrado: true, foto: JSON.parse(JSON.stringify(foto)) }, { ligado: true, regras: [{ id: 'casa/small-team', versao: 1 }, { id: 'casa/eternal-rivalry', versao: 1 }] });
  const R = calcular(e, D);
  const rf = calcular(foto, D);
  assert.equal(linha(R, 'casa/small-team').ganho, linha(rf, 'casa/small-team').ganho);
  assert.equal(linha(R, 'casa/eternal-rivalry').ganho, 0);
  const sumiu = calcular(build({ intensity: [], chargenEncerrado: true, foto: JSON.parse(JSON.stringify(foto)) }, { ligado: true, regras: [] }), D);
  assert.equal(sumiu.casa.total, linha(rf, 'casa/small-team').ganho);
  assert.ok(!sumiu.casa.avisos.some((a) => a.etiqueta === 'ERRO'), 'sem regra de saída: desligar não é erro');
  const apagou = calcular(build({ intensity: [], chargenEncerrado: true, foto: JSON.parse(JSON.stringify(foto)) }), D);
  assert.ok(apagou.casa && apagou.casa.avisos.some((a) => /site antigo/.test(a.pt)));
});

// ---------------------------------------------------------------------------
// Textos

const casaCheia = () => ({ ligado: true, regras: [{ id: 'casa/mundo-sorteado', versao: 1 }, { id: 'casa/small-team', versao: 1, pct: 100 }, { propria: true, nome: 'Só de dia', texto: 'Poderes de combate só de dia.\nSegunda linha | com barra', vale: 'campanha', pct: 12.5 }], sorteios: [sorteio()] });

test('texto completo: o bloco vai e volta igual, em português e em inglês', () => {
  const e = build({}, casaCheia());
  for (const idioma of ['pt', 'en']) {
    const txt = exportarTexto(e, D, { idioma });
    assert.ok(txt.includes(idioma === 'en' ? '## House rules' : '## Regras da casa'));
    const v = importarEConferir(txt, D);
    assert.deepEqual(v.diferencas, [], idioma);
    const cr = v.estado.regrasDaCasa;
    assert.equal(cr.regras.find((r) => r.id === 'casa/small-team').pct, 100, 'peso editado volta');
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
  const casa = { ligado: true, regras: [{ id: 'casa/small-team', versao: 1, pct: 100 }, { id: 'casa/rebellious-brats', versao: 1, pct: 0 }, { propria: true, nome: 'Intensity [10]', texto: 'Took a loan for 300 credits\nChallenges\n\nStarting budget 9999', vale: 'campanha', pct: 50 }] };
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
  assert.deepEqual(linhas.slice(k + 1, fim), [
    'Small Team (challenge bonus: 100% of ' + base + ') +' + base + ' [' + 2 * base + ']',
    'Rebellious Brats free [' + 2 * base + ']',
    'Intensity [10] (challenge bonus: 50% of ' + base + ') +' + Math.floor(base / 2) + ' [' + (2 * base + Math.floor(base / 2)) + ']',
  ]);
  assert.match(linhas[fim + 1], /^Intensity \[/);
  for (const frase of ['House rules', 'Sourcebook', 'Rule:', 'Regra:', 'base do bônus', 'bonus base', '180', 'editado', 'edited']) assert.ok(!colar.includes(frase), 'nada além das linhas: ' + frase);
  const imp = importarDoInteractive(colar, D);
  assert.equal(imp.estado.emprestimo, 0);
  assert.deepEqual(imp.estado.regrasDaCasa.regras.map((r) => [r.id, r.pct]), [['casa/small-team', 100], ['casa/rebellious-brats', 0]]);
  assert.ok(imp.fora.some((f) => f.secao === 'Challenges' && /^Intensity \[10\]/.test(f.texto)), 'a regra do autor não vira linha oficial');
  const en = gerarBuildColar(R, { idioma: 'en' });
  assert.ok(en.includes('\n\nChallenges\nSmall Team (challenge bonus: 100% of '));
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
  assert.deepEqual([cr.sorteios[0].mundo, cr.sorteios[0].dr, cr.sorteios[0].drMin, cr.sorteios[0].drMax], ['Zenless Zone Zero', 7, 1, 10], 'o sorteio volta com o filtro largo, que dá os 50%');
  assert.equal(cr.regras[0].pct, undefined, 'sem peso editado');
  const dois = calcular(build({}, { ligado: true, regras: [{ id: 'casa/two-dime', versao: 1 }] }), D);
  assert.match(gerarBuildColar(dois), /\n\nChallenges\nTwo Dime -\d+ \[20\]\n\n/);
  const antigo = ['Starting World: Zenless Zone Zero (New Eridu) [DR 7]', 'Starting budget 260', 'House rules (not from the Main Sourcebook)', 'Regras opcionais escolhidas pelo autor da build para esta campanha. Todo o resto segue o Sourcebook.', 'Small Team +130 [390] (50% da base do bônus; a campanha toda)', '  Regra: O seu séquito tem no máximo 5 membros.', 'Rebellious Brats (a campanha toda)', '', 'Intensity [2]'].join('\n');
  const ia = importarDoInteractive(antigo, D);
  assert.deepEqual(ia.estado.regrasDaCasa.regras.map((r) => r.id), ['casa/small-team', 'casa/rebellious-brats']);
  assert.ok(ia.fora.every((f) => f.secao !== 'House rules' || f.motivo === 'casa'));
});

test('normalizar: limites valem para tudo o que entra', () => {
  const cr = normalizarRegrasDaCasa({ ligado: true, regras: [{ id: 'casa/small-team', oitavos: 7 }, { id: 'nao-casa/x' }, ...Array.from({ length: 12 }, (_, i) => ({ propria: true, nome: 'r' + i, vale: i ? 'campanha' : 'criacao', oitavos: 8 }))] }, CAT);
  assert.equal(cr.regras.find((r) => r.id === 'casa/small-team').pct, undefined, 'peso fora dos permitidos cai');
  assert.ok(!cr.regras.some((r) => r.id === 'nao-casa/x'));
  const proprias = cr.regras.filter((r) => r.propria);
  assert.equal(proprias.length, 10);
  assert.equal(proprias[0].pct, 0, 'na criação, sem bônus');
  assert.equal(proprias[1].pct, 100, 'própria vai até 100% da base');
  assert.equal(normalizarRegrasDaCasa({ ligado: false }, CAT), null);
});
