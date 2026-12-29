// Opções que a Intensity marcada tira da loja: a interface deixa desativadas para ninguém comprar por engano.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calcular, estadoVazio, indexarDados, bloqueiosDeIntensity } from '../fonte/motor.js';
import { TEXTOS } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
const IX = indexarDados(D);
const fonteInterface = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|está|até|cada|aba|origem|desmarque|remova)\b/i;
const quem = (mapa, id) => (mapa.get(id) || {}).id || null;
const erros = (R) => R.avisos.filter((a) => a.etiqueta === 'ERRO').map((a) => a.texto);

test('What You See Is What You Get bloqueia Universal Calibration I e II, Meta Shift e Blank Slate', () => {
  const b = bloqueiosDeIntensity(['intensity/what-you-see-is-what-you-get'], IX);
  for (const id of ['outros-perks/universal-calibration-i', 'outros-perks/universal-calibration-ii', 'outros-perks/meta-shift', 'outros-perks/blank-slate']) {
    assert.equal(quem(b, id), 'intensity/what-you-see-is-what-you-get', id);
  }
  assert.equal(b.size, 4);
});

test('cada Intensity que proíbe compra bloqueia o que o documento diz', () => {
  const casos = {
    'intensity/twilight-zone': ['origens/extra', 'origens/substitute', 'outros-perks/paper-trail'],
    'intensity/power-swap-banned': ['outros-perks/power-swap'],
    'intensity/no-templates': ['outros-perks/template-stacking-i', 'outros-perks/template-stacking-ii'],
    'intensity/disabled-warranty': ['outros-perks/warranty-plan', 'outros-perks/express-delivery'],
    'intensity/not-in-kansas-anymore': ['outros-perks/exit-stage-left'],
    'intensity/nomad': ['sanctuaries-e-strongholds/pocket-apartment', 'sanctuaries-e-strongholds/stronghold'],
    'intensity/lawless': ['sanctuaries-e-strongholds/pocket-apartment', 'sanctuaries-e-strongholds/stronghold', 'sanctuaries-e-strongholds/sanctuary', 'sanctuaries-e-strongholds/laws-of-man', 'sanctuaries-e-strongholds/persistent-corruption'],
  };
  for (const [idInt, alvos] of Object.entries(casos)) {
    const b = bloqueiosDeIntensity([idInt], IX);
    for (const id of alvos) assert.equal(quem(b, id), idInt, idInt + ' -> ' + id);
  }
  // Nomad deixa Sanctuary e as melhorias dele (o documento diz que continuam à venda).
  const nomad = bloqueiosDeIntensity(['intensity/nomad'], IX);
  assert.ok(!nomad.has('sanctuaries-e-strongholds/sanctuary'));
  assert.ok(!nomad.has('sanctuaries-e-strongholds/laws-of-man'));
});

test('No Bindings bloqueia as Bindings menos o Empty Hand; Heritages Banned bloqueia todas as Heritages', () => {
  const nb = bloqueiosDeIntensity(['intensity/no-bindings'], IX);
  assert.ok(!nb.has('bindings/empty-hand'));
  assert.equal(quem(nb, 'bindings/seal-of-approval'), 'intensity/no-bindings');
  assert.equal(quem(nb, 'bindings/luxury-goods'), 'intensity/no-bindings');
  assert.ok(!nb.has('lures/space-truckin'));
  const hb = bloqueiosDeIntensity(['intensity/heritages-banned'], IX);
  for (const op of IX.porCategoria.get('heritages')) assert.ok(hb.has(op.id), op.id);
});

test('Only One Heritage: com uma raiz comprada, as outras raízes saem; sem nenhuma, nada sai', () => {
  const raizes = IX.porCategoria.get('heritages').filter((o) => o.grupoExclusivo === 'heritages-raiz').map((o) => o.id);
  assert.ok(raizes.length >= 2);
  assert.equal(bloqueiosDeIntensity(['intensity/only-one-heritage'], IX, []).size, 0);
  const b = bloqueiosDeIntensity(['intensity/only-one-heritage'], IX, [raizes[0]]);
  assert.ok(!b.has(raizes[0]));
  for (const id of raizes.slice(1)) assert.equal(quem(b, id), 'intensity/only-one-heritage', id);
  // Ancestral Diversity não bloqueia nada.
  assert.equal(bloqueiosDeIntensity(['intensity/ancestral-diversity'], IX, [raizes[0]]).size, 0);
});

test('Intensity sem proibição de compra e Intensity fora da lista não bloqueiam nada', () => {
  for (const id of ['intensity/no-defenses', 'intensity/resistance-only', 'intensity/one-each', 'intensity/a-la-carte', 'intensity/no-skill-framework', 'intensity/cash-still-rules']) {
    assert.equal(bloqueiosDeIntensity([id], IX).size, 0, id);
  }
  assert.equal(bloqueiosDeIntensity(['intensity/nao-existe'], IX).size, 0);
});

test('o motor continua avisando quando um save antigo já tem a opção proibida', () => {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.intensity = ['intensity/lawless'];
  e.compras = [{ id: 'sanctuaries-e-strongholds/laws-of-man' }];
  assert.ok(erros(calcular(e, D)).some((x) => /Lawless e Laws of Man/.test(x)));
});

test('a interface desativa o que a Intensity proíbe, com a nota de qual Intensity', () => {
  assert.match(fonteInterface, /BLOQ = IX \? bloqueiosDeIntensity\(/);
  // cartão comum: estado bloqueada, botão de adicionar desativado e faixa com a Intensity
  assert.match(fonteInterface, /if \(bloq\) return 'bloqueada';/);
  assert.match(fonteInterface, /\(bloq \? ' disabled' : ''\)/);
  assert.match(fonteInterface, /faixaDeBloqueio\(bloq, compras\.length > 0, 'intensity\.bloqueia'\)/);
  // compra pela lista e "adicionar outra" somem; o filtro Disponíveis esconde
  assert.match(fonteInterface, /function listaDeCompra\(op, compras, fraco\) \{\n  if \(bloqueioDeIntensity\(op\.id\)\) return '';/);
  assert.match(fonteInterface, /if \(!bloq && op\.escolha && !op\.escolha\.multipla/);
  assert.match(fonteInterface, /!bloqueioDeIntensity\(op\.id\) && requisitoAtendido\(op, R, D\)\.ok/);
  // o clique também é recusado
  assert.match(fonteInterface, /if \(bloqueioDeIntensity\(id\) && !brindesPorId\(\)\.has\(id\)\) return;/);
  // origem (Twilight Zone): rádio desativado, menos a já escolhida
  assert.match(fonteInterface, /\(sel \? ' checked' : bloq \? ' disabled' : ''\)/);
  assert.match(fonteInterface, /case 'origem':\n      if \(bloqueioDeIntensity\(id\)\) \{ el\.checked = false; break; \}/);
  // Defense Rebates Disabled: caixas desativadas e nada marcado sozinho
  assert.match(fonteInterface, /if \(rebatesDesligados\(\)\) return; \/\/ Defense Rebates Disabled/);
  assert.match(fonteInterface, /if \(el\.checked && rebatesDesligados\(\)\) \{ el\.checked = false; break; \}/);
  // Submissive and Yeetable: perks de compra que não valem desativados e o salvar recusa compra sem Yeet
  assert.match(fonteInterface, /soYeet && !perkValeComSoYeet\(x\)/);
  assert.match(fonteInterface, /if \(soYeet && v\.entrada === 'compra' && !perkValeComSoYeet\(v\.perk\)\)/);
});

test('textos da nota existem em português e inglês', () => {
  for (const k of ['intensity.bloqueia', 'intensity.bloqueiaComprada', 'intensity.bloqueiaOrigem', 'intensity.bloqueiaOrigemComprada', 'intensity.bloqueiaRebate', 'intensity.bloqueiaRebateComprada', 'intensity.soYeet', 'cp.soYeetErro']) {
    assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
    assert.match(TEXTOS.pt[k], /\{0\}/, k);
    assert.ok(!PT.test(TEXTOS.en[k]), TEXTOS.en[k]);
  }
});

test('avisos de bloqueio em tom neutro: "Indisponível com/no", nunca "Não vale"', () => {
  for (const k of ['intensity.bloqueia', 'intensity.bloqueiaComprada', 'intensity.bloqueiaOrigem', 'intensity.bloqueiaOrigemComprada', 'intensity.bloqueiaRebate', 'intensity.bloqueiaRebateComprada']) {
    assert.match(TEXTOS.pt[k], /^Indisponível com a Intensity \{0\}/, k);
  }
  for (const k of ['intensity.proibidaDrx', 'intensity.proibidaDrxMarcada']) assert.match(TEXTOS.pt[k], /^Indisponível no Danger Rating X/, k);
  const comNaoVale = Object.entries(TEXTOS.pt).filter(([, v]) => typeof v === 'string' && /\bnão vale(m)?\b/i.test(v)).map(([k]) => k);
  assert.deepEqual(comNaoVale, []);
});
