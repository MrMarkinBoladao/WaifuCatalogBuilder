import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { gerarBuildColar } from '../fonte/build-colar.js';

const dados = carregarDados();

function build() {
  const e = estadoVazio();
  e.contractor = 'Kael';
  e.mundo = 'Touhou';
  e.dr = 3;
  e.emprestimo = 50;
  e.intensity = ['intensity/snail-mail'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.compras = [{ id: 'bindings/mystic-tattoo' }, { id: 'talents/athletic-talent' }];
  e.companions = [
    { nome: 'Levy McGarden', obra: 'Fairy Tail', tier: 5, entrada: 'compra', papel: 'companion', estado: 'no séquito' },
    { nome: 'Hoshi', obra: 'Obra Exemplo', tier: 4, entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'yeet' },
  ];
  return calcular(e, dados);
}

test('a build para colar segue o jeito do Interactive: seções, custo e saldo corrido entre colchetes', () => {
  const r = build();
  const s = gerarBuildColar(r);
  assert.match(s, /^Contractor: Kael\nStarting World: Touhou \[DR 3\]\nStarting budget \d+\nLoan \+50 \[\d+\]\n/);
  assert.match(s, /\nIntensity \[\d+\]\nSnail Mail \+3\n/);
  assert.match(s, /\nBindings\n(.*\n)*Mystic Tattoo -\d+ \[-?\d+\]\n/);
  assert.match(s, /\nAesthetic Talent free \(from Mystic Tattoo\) \[-?\d+\]\n/);
  assert.match(s, /\nCompanions\nLevy McGarden\(T5\)\[buy\] from Fairy Tail -\d+ \[-?\d+\]\n/);
  assert.match(s, /Hoshi\(T4\)\[buy, Yeet\] from Obra Exemplo -\d+ \(list \d+; Yeet, 40% -\d+\) \[-?\d+\]/);
  assert.match(s, new RegExp('\\nFinal balance ' + r.conferencia.saldoFinal));
  // O saldo entre colchetes da última compra é o saldo final.
  const ultimo = [...s.matchAll(/\[(-?\d+)\]\n/g)].pop();
  assert.equal(Number(ultimo[1]), r.conferencia.saldoFinal);
});

test('build vazia só tem cabeçalho, Intensity e saldo', () => {
  const s = gerarBuildColar(calcular(estadoVazio(), dados));
  assert.match(s, /^Starting World: \? \[DR \d+\]/);
  assert.ok(!/\nBindings\n/.test(s));
  assert.match(s, /Final balance -?\d+/);
});

test('compra e cópia grátis da mesma Defense saem numa linha só; o que só vem de graça fica na linha dele', () => {
  const e = estadoVazio();
  e.dr = 3;
  e.intensity = ['intensity/hardcore', 'intensity/interesting-times'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.emprestimo = 100;
  e.compras = [{ id: 'heritages/its-alive' }, { id: 'defenses/body-defense' }, { id: 'defenses/stress-defense', descontoManual: 2 }];
  const r = calcular(e, dados);
  for (const idioma of ['pt', 'en']) {
    const txt = gerarBuildColar(r, { idioma });
    const ls = txt.split('\n');
    assert.deepEqual(ls.filter((x) => x.startsWith('Body Defense')), ['Body Defense x2 -15 (1 free from IT’S ALIVE) [60]'], idioma);
    assert.equal(ls.filter((x) => x.startsWith('Stress Defense')).length, 1, idioma);
    assert.match(ls.find((x) => x.startsWith('Stress Defense')), /^Stress Defense x2 -3 \(1 free from IT’S ALIVE; list 5; .+ -2\) \[\d+\]$/);
    assert.deepEqual(ls.filter((x) => x.startsWith('Environmental Defense')), ['Environmental Defense free (from IT’S ALIVE) [60]'], idioma);
    assert.deepEqual(ls.filter((x) => x.startsWith('Body Tune-Up')).map((x) => x.replace(/ \[\d+\]$/, '')), ['Body Tune-Up free (from IT’S ALIVE)'], idioma);
  }
});
