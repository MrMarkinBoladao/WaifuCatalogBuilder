import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular } from '../fonte/motor.js';
import { importarDoInteractive, pareceTextoDoInteractive } from '../fonte/interactive.js';

const dados = carregarDados();
const TEXTO = `Starting World: Touhou [Scarlet Mist]
Starting budget 140

Challenges
Good Luck Smiles on the Daring (challenge bonus: 50% of 140) +70 [210]

Intensity [9]
100%/0% -5
Peril 2
Custom Intensity 5

Fulana as Misa Amane (Possess) of T4 -10 [200]
Power Swap to Ryuk(T8) 100 [100]

Bindings
Seal of Approval free [200]

Talents
Communication -10 [150]
Everlasting -10 [130]

Defenses
Stress x2  -10 [90]
Wild -5 [60]
Defenses discounted for retinue members +14 [64]

Companions bought -2 [32]
Levy McGarden(T5)[buy] from Fairy Tail
Toujou Kirumi(T2)[yoink]{Familiar} from Danganronpa --SOLD
`;

test('reconhece o texto do Interactive e não confunde com o wcb/1', () => {
  assert.ok(pareceTextoDoInteractive(TEXTO));
  assert.ok(!pareceTextoDoInteractive('WAIFU CATALOG BUILD\nFormato: wcb/1\nStarting World: x'));
});

test('importa mundo, Intensity, origem, Power Swap, compras com apelidos e companions; o resto volta como não trazido', () => {
  const r = importarDoInteractive(TEXTO, dados);
  const e = r.estado;
  assert.equal(e.mundo, 'Touhou');
  assert.equal(e.condicao, 'Scarlet Mist');
  assert.deepEqual(e.intensity, ['intensity/100-0', 'intensity/peril']);
  assert.deepEqual(e.origem, { id: 'origens/possess', escolha: 'Misa Amane, tier 4' });
  const ids = e.compras.map((c) => c.id);
  assert.ok(ids.includes('bindings/seal-of-approval'));
  assert.ok(ids.includes('talents/communication-talent'));
  assert.ok(ids.includes('outros-perks/everlasting-tune-up'));
  assert.ok(ids.includes('defenses/environmental-defense'));
  assert.equal(e.compras.find((c) => c.id === 'defenses/stress-defense').quantidade, 2);
  assert.deepEqual(e.compras.find((c) => c.id === 'outros-perks/power-swap').swap, { de: 4, para: 8, situacao: 'nova' });
  assert.deepEqual(e.companions[1], { nome: 'Toujou Kirumi', obra: 'Danganronpa', tier: 2, entrada: 'compra', papel: 'familiar', estado: 'vendida', perk: 'yoink' });
  const fora = r.fora.map((f) => f.texto);
  assert.ok(fora.some((x) => /Good Luck Smiles/.test(x)));
  assert.ok(fora.some((x) => /Custom Intensity/.test(x)));
  assert.ok(!fora.some((x) => /Defenses discounted/.test(x)));
  // A build importada calcula sem erro de opção desconhecida
  const calc = calcular(e, dados);
  assert.ok(!calc.avisos.some((a) => /desconhecida/.test(a.texto)));
});

test('importa Mission Rewards (créditos e outras recompensas) e Specific credit modifiers', () => {
  const txt = `Starting World: Touhou
Starting budget 140

Bindings
Seal of Approval free [140]

Mission Rewards +80 [220]:
Defeat the Youkai in Touhou
  Credits [50];
  Ticket [Silver];
Rescue Reimu in Gensokyo  Credits [30];

Specific credit modifiers -10 [210]:
Bribe [-10]
`;
  const r = importarDoInteractive(txt, dados);
  assert.deepEqual(r.estado.missoes, [
    { nome: 'Defeat the Youkai', local: 'Touhou', creditos: 50, outras: 'Ticket: Silver' },
    { nome: 'Rescue Reimu', local: 'Gensokyo', creditos: 30 },
  ]);
  assert.deepEqual(r.estado.ajustes, [{ descricao: 'Bribe', valor: -10 }]);
  const calc = calcular(r.estado, dados);
  assert.equal(calc.conferencia.saldoFinal, calc.conferencia.budgetInicial + 80 - 10);
});
