// Captura em andamento: a companion aparece na build com o valor que a captura vai render, mas nada entra no saldo
// (nem no IMG) até a entrada virar Captura.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, entraNaListaTempest } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function build(entradaRemilia, entradaYukari = 'captura') {
  const e = estadoMedio();
  e.companions = [
    { nome: 'Patchouli Knowledge', obra: 'Touhou', tier: 7, entrada: 'captura', papel: 'companion', estado: 'no séquito' },
    { nome: 'Remilia Scarlet', obra: 'Touhou', tier: 8, entrada: entradaRemilia, papel: 'companion', estado: 'no séquito' },
    { nome: 'Yakumo Yukari', obra: 'Touhou', tier: 'X', entrada: entradaYukari, papel: 'companion', estado: 'no séquito' },
  ];
  return e;
}
const linhas = (R) => R.blocos.find((b) => b.categoria === 'companions').linhas;

test('captura em andamento mostra o valor da captura sem somar no saldo', () => {
  const Rc = calcular(build('captura'), D);
  const Ra = calcular(build('andamento'), D);
  const rc = linhas(Rc)[1];
  const ra = linhas(Ra)[1];
  assert.ok(rc.ganho > 0);
  assert.equal(ra.ganho, 0);
  assert.equal(ra.ganhoPrevisto, rc.ganho, 'previsto = o que a captura renderia');
  assert.equal(Ra.conferencia.saldoFinal, Rc.conferencia.saldoFinal - rc.ganho);
  assert.equal(ra.saldo, linhas(Ra)[0].saldo, 'o saldo da linha não muda');
  assert.deepEqual(Ra.conferencia.emAndamento, { n: 1, creditos: rc.ganho, img: 0 });
  assert.deepEqual(Rc.conferencia.emAndamento, { n: 0, creditos: 0, img: 0 });
  assert.ok(!Ra.avisos.some((a) => /Remilia/.test(a.texto || a.mensagem || '')), 'sem avisos novos');
});

test('tier imaginário em andamento: IMG previsto fica fora do saldo de IMG', () => {
  const Rc = calcular(build('captura', 'captura'), D);
  const Ra = calcular(build('captura', 'andamento'), D);
  const yc = linhas(Rc)[2];
  const ya = linhas(Ra)[2];
  assert.ok(yc.ganho + yc.ganhoImg > 0);
  assert.equal(ya.ganhoImgPrevisto, yc.ganhoImg);
  assert.equal(ya.ganhoPrevisto, yc.ganho);
  assert.equal(Ra.conferencia.img.saldo, Rc.conferencia.img.saldo - yc.ganhoImg);
  assert.equal(Ra.conferencia.emAndamento.img, yc.ganhoImg);
});

test('quem está em andamento ainda não usa joia do Tempest', () => {
  assert.equal(entraNaListaTempest({ entrada: 'andamento', estado: 'no séquito' }), false);
  assert.equal(entraNaListaTempest({ entrada: 'captura', estado: 'no séquito' }), true);
});

test('Copiar build: marca em inglês, valor previsto entre parênteses e saldo que não muda', () => {
  const R = calcular(build('andamento', 'andamento'), D);
  const txt = gerarBuildColar(R);
  const lr = linhas(R)[1];
  const ly = linhas(R)[2];
  assert.ok(txt.includes('Remilia Scarlet(T8)[capture in progress] from Touhou (+' + lr.ganhoPrevisto + ' when captured) [' + lr.saldo + ']'), txt);
  const img = ly.ganhoImgPrevisto > 0 ? ' +' + ly.ganhoImgPrevisto + ' IMG' : '';
  assert.ok(txt.includes('(+' + ly.ganhoPrevisto + img + ' when captured)'));
  assert.ok(txt.includes('Captures in progress (2): +' + (lr.ganhoPrevisto + ly.ganhoPrevisto) + img + ' when captured, not in the balance yet'));
  // a parte em IMG, quando há
  const l = { ...ly, ganhoImgPrevisto: 3 };
  assert.ok(gerarBuildColar({ ...R, blocos: R.blocos.map((b) => (b.categoria === 'companions' ? { ...b, linhas: [linhas(R)[0], linhas(R)[1], l] } : b)) }).includes(' +3 IMG when captured)'));
  assert.ok(!gerarBuildColar(calcular(build('captura'), D)).includes('in progress'));
});

test('texto da build: a entrada volta igual ao importar, em português e em inglês', () => {
  const e = build('andamento', 'andamento');
  const txt = exportarTexto(e, D);
  assert.match(txt, /- Remilia Scarlet \| obra Touhou \| tier 8 \| entrada andamento \| papel companion \| estado no séquito \| previsto \d+/);
  assert.match(txt, /Capturas em andamento: 2/);
  const volta = importarTexto(txt, D).estado.companions.map((c) => c.entrada);
  assert.deepEqual(volta, ['captura', 'andamento', 'andamento']);
  const en = exportarTexto(e, D, { idioma: 'en' });
  assert.match(en, /entry capture-in-progress/);
  assert.match(en, /expected \d+/);
  assert.match(en, /Captures in progress: 2/);
  assert.deepEqual(importarTexto(en, D).estado.companions.map((c) => c.entrada), ['captura', 'andamento', 'andamento']);
});

test('na aba Companions: opção no Como entrou, valor previsto e situação da captura direto no cartão', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  assert.equal((fonte.match(/\['compra', 'captura', 'andamento', 'gratis', 'origem', 'yeet'\]/g) || []).length, 2, 'na lista do formulário e na entrada lembrada');
  const cartao = fonte.slice(fonte.indexOf('function situacaoDaCaptura('), fonte.indexOf('\n}\n', fonte.indexOf('function situacaoDaCaptura(')));
  assert.match(cartao, /if \(c\.entrada !== 'captura' && c\.entrada !== 'andamento'\) return '';/, 'só para captura e em andamento');
  assert.match(cartao, /data-a="cp-captura"[^\n]*aria-pressed/);
  assert.match(cartao, /chip\('captura'\) \+ chip\('andamento'\)/);
  assert.match(fonte, /perksNoCartao\(c, i\) \+\s*situacaoDaCaptura\(c, i\) \+/, 'no cartão, sem abrir o Editar');
  assert.match(fonte, /case 'cp-captura': \{\n\s*const v = el\.getAttribute\('data-v'\);/);
  assert.ok(!fonte.includes('cp-concluir-captura'), 'sem o botão antigo');
  assert.match(fonte, /t\('cp\.previsto'/);
});
