// Com o site em inglês, a build para colar e o texto completo (wcb/1) saem todo em inglês: palavras do formato,
// valores fixos, motivos de desconto, etiquetas e avisos. Os nomes que o usuário escreveu ficam como estão, e a
// importação lê o texto nos dois idiomas.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { exportarTexto, importarEConferir, importarTexto, textoEmIngles } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { definirIdioma, tm, tmEn, tmExato, definirTraducaoDeDados, nomeDeLutaEn } from '../fonte/idiomas.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();
definirTraducaoDeDados(D.documento.traducaoEn);
// Palavras do português que não aparecem nos nomes usados nestes estados.
const PT = /[ãõçáéíóúâêôª]|\b(não|sim|ou|com|sem|para|uma|que|dos|das|do|da|na|de|em|está|até|cada|aba|informe|comprad[oa]|exige|vezes|alguém|séquito|cópia|verbas?|gasto|gastos|ganhos?|joia|parceiro|recusado|feito|obra|custo|saldo|lista|desconto|entrada|papel|estado|situacao|valor|devedor|pontos|missão|luta|encerrado|acabaram|nenhum|concluida|andamento|falhou|vitoria|derrota|invasao|arranjada|aliado|figurante|vendida|morta|levada|livre|origem|perda|premio|aposta|quando|oponente|notas)\b/i;

function estadoCompleto() {
  const e = estadoMedio();
  e.contractor = 'Kenji';
  e.mundo = 'Kanto';
  e.condicao = 'Canon';
  e.chargenEncerrado = true;
  e.intensity.push('intensity/cash-still-rules');
  e.origem = { id: 'origens/possess', escolha: 'Mika, tier 6', obra: 'Fate' };
  e.compras.push(
    { id: 'sanctuaries-e-strongholds/sweet-home' },
    { id: 'sanctuaries-e-strongholds/sanctuary', escolha: ['15 créditos'] },
    { id: 'bindings/tempest-jewelry' },
    { id: 'bindings/luxury-goods' },
    { id: 'lures/alluring-whisper' },
    { id: 'lures/alluring-whisper-dirty-minds', escolha: ['Com controle da ativação'] },
    { id: 'talents/martial-talent', descontoManual: 2 },
  );
  e.companions = [
    { nome: 'Sora', obra: 'Kanon', tier: 5, entrada: 'compra', papel: 'companion', estado: 'no séquito', perk: 'yoink' },
    { nome: 'Taro', obra: 'Kanon', tier: 4, entrada: 'captura', papel: 'figurante', estado: 'vendida' },
    { nome: 'Rei', obra: 'Eva', tier: 3, entrada: 'captura', papel: 'familiar', estado: 'morta', de: 'Sora' },
  ];
  e.tempest = { contractor: true, parceiro: false, sequito: null, quem: { sora: true } };
  e.mundosVisitados = [{ mundo: 'Johto', condicao: '', dr: 4 }];
  e.tagsPessoas = { sora: { nome: 'Sora', mais: ['st'], menos: ['cl'] } };
  e.pvp = { contractor: false, fora: { 'm:taro': true }, tiers: { 'm:sora': 6 }, rides: 2 };
  e.emprestimos = [{ descricao: 'Bank', valor: 300 }, { descricao: 'Pay', valor: -100 }];
  e.ajustes = [{ descricao: 'Bonus', valor: 50 }];
  e.missoes = [
    { nome: 'Rescue', local: 'Kanto', escopo: 'standard', categoria: 'Interventions', creditos: 40, obrigatoria: true,
      objetivos: [{ texto: 'Find Misty' }, { texto: 'Stay hidden', extra: 10, feito: true }], condicoes: ['Stay quiet'],
      itens: [{ tipo: 'perk', id: 'talents/exploration-talent', recusado: true }, { tipo: 'companion', nome: 'Misty', obra: 'Kanto', tier: 4, papel: 'companion', estado: 'levada' }] },
    { nome: 'Escort', situacao: 'andamento', creditos: 30 },
  ];
  e.batalhasPvp = [
    { nome: 'Invasão contra Kai', tipo: 'invasao', resultado: 'vitoria', oponente: 'Kai', creditos: 20, itens: [{ tipo: 'companion', nome: 'Yui', obra: 'K-On', tier: 3, papel: 'companion' }] },
    { nome: 'Defesa 2', tipo: 'invadido', resultado: 'derrota', perdas: ['Sora'], notas: 'Ice user' },
  ];
  return e;
}

function estadoDrx() {
  const e = estadoVazio();
  e.contractor = 'Kenji';
  e.mundo = 'Kanto';
  e.drx = true;
  e.dr = 4;
  e.intensity = ['intensity/couples-account-cooperative', 'intensity/heritages-banned'];
  e.origem = { id: 'origens/drop-in', escolha: '' };
  e.companions = [{ nome: 'Ayanami', obra: 'Eva', tier: 'X', entrada: 'drx', papel: 'companion', estado: 'no séquito' }];
  e.chargenEncerrado = true;
  e.drxSeteDias = true;
  return e;
}

function estadoCasal() {
  const e = estadoVazio();
  e.contractor = 'Kenji';
  e.mundo = 'Kanto';
  e.dr = 3;
  e.intensity = ['intensity/couples-account-cooperative', 'intensity/with-a-little-help-from-my-friends-cooperative'];
  e.origem = { id: 'origens/possess', escolha: 'Mika, tier 5' };
  e.origemParceiro = { nome: 'Ann', id: 'origens/substitute', escolha: 'Homura, tier 4', obra: 'Madoka' };
  e.equipe = [{ nome: 'Bob', id: 'origens/drop-in', escolha: '' }, { nome: 'Cid', id: 'origens/possess', escolha: 'Reimu, tier 3', obra: 'Touhou' }];
  e.compras = [{ id: 'outros-perks/template-stacking-i', pessoa: 'parceiro', escolha: 'Saiyan' }];
  return e;
}

const ESTADOS = { completo: estadoCompleto, drx: estadoDrx, casal: estadoCasal };

for (const [nome, fazer] of Object.entries(ESTADOS)) {
  test('texto completo em inglês sem português (' + nome + ')', () => {
    const en = exportarTexto(fazer(), D, { idioma: 'en' });
    assert.ok(textoEmIngles(en));
    const linhas = en.split('\n').filter((l) => PT.test(l));
    assert.deepEqual(linhas, []);
  });

  test('texto completo em inglês volta igual na importação (' + nome + ')', () => {
    const e = fazer();
    const en = exportarTexto(e, D, { idioma: 'en' });
    const r = importarEConferir(en, D);
    assert.deepEqual(r.diferencas, []);
    assert.equal(r.texto, en);
    // O estado lido do inglês é o mesmo do texto em português (a luta com nome automático volta com o nome em inglês).
    const pt = exportarTexto(e, D);
    assert.equal(exportarTexto(r.estado, D, { idioma: 'en' }), exportarTexto(importarTexto(pt, D).estado, D, { idioma: 'en' }));
  });

  test('build para colar em inglês sem português (' + nome + ')', () => {
    definirIdioma('en');
    try {
      const b = gerarBuildColar(calcular(fazer(), D), { idioma: 'en', tm, tmExato });
      const linhas = b.split('\n').filter((l) => PT.test(l));
      assert.deepEqual(linhas, []);
    } finally {
      definirIdioma('pt');
    }
  });
}

test('em português, o texto completo e a build para colar ficam como antes', () => {
  const e = estadoCompleto();
  const pt = exportarTexto(e, D);
  assert.equal(exportarTexto(e, D, { idioma: 'pt' }), pt);
  assert.ok(pt.includes('Formato: wcb/1') && pt.includes('## Resumo') && pt.includes('| entrada compra |'));
  assert.ok(!textoEmIngles(pt));
  const R = calcular(e, D);
  const b = gerarBuildColar(R);
  assert.equal(gerarBuildColar(R, { idioma: 'pt', tm: tmEn, tmExato }), b);
  assert.ok(/\n\[(ERRO|AVISO)\] /.test(b));
});

test('texto em inglês: palavras do formato', () => {
  const en = exportarTexto(estadoCompleto(), D, { idioma: 'en' });
  for (const x of ['Format: wcb/1', '## Summary', 'Starting world: Kanto [Canon]', 'Chargen: finished', 'Tempest, wearing: contractor', '| value -1',
    '## Check', 'Debt: no', '## Warnings', '| entry buy | role companion | perk yoink | status in retinue', '| role extra |', '| entry capture |', '[15 credits]',
    '[With activation control]', 'discount 2 (entered by the user)', '| mandatory yes', '| extra +10 done Stay hidden', '| condition Stay quiet',
    'perk Exploration Talent; refused +', 'companion Misty; Kanto; tier 4; companion; taken', '- Invasion against Kai | type invasion | result won',
    '- Defence 2 | type invaded | result lost', '| loss Sora', '| notes Ice user', 'free-from PvP: Invasion against Kai', 'free-from Mission: Rescue',
    '## Visited worlds', 'Current loan limit:', '## People and tags', '- Sora | plus: Body | minus: Stress', 'Contractor in retinue: no',
    'Out of the fight: Taro', 'Effective tier: Sora = 6', 'Amount owed:', '- Escort | state ongoing | reward 30']) {
    assert.ok(en.includes(x), x);
  }
  const drx = exportarTexto(estadoDrx(), D, { idioma: 'en' });
  for (const x of ['DR X budgets: origin 50 (spent ', 'discretionary 1560', 'Forfeited budgets: heritages (Heritages Banned)', 'DR X, 7 days: over', 'World DR: 4']) assert.ok(drx.includes(x), x);
  const casal = exportarTexto(estadoCasal(), D, { idioma: 'en' });
  for (const x of ['## Team', '- Cid | origin Possess [Reimu, tier 3] | from Touhou', '| partner Ann | from Madoka', '| person partner |']) assert.ok(casal.includes(x), x);
});

test('build para colar em inglês: avisos, etiquetas e motivos traduzidos', () => {
  definirIdioma('en');
  try {
    const b = gerarBuildColar(calcular(estadoCompleto(), D), { idioma: 'en', tm, tmExato });
    assert.ok(b.includes('\nWarnings\n'));
    assert.ok(/\n\[(ERROR|WARNING|UNCONFIRMED|NOT IMPLEMENTED)\] /.test(b));
    assert.ok(!/\[(ERRO|AVISO|NÃO CONFIRMADO|NÃO IMPLEMENTADA)\]/.test(b));
    assert.ok(b.includes('entered by the user -2'));
    assert.ok(b.includes('Sanctuary: 15 credits'));
    assert.ok(b.includes('[capture, extra, sold]'));
  } finally {
    definirIdioma('pt');
  }
});

test('nomes automáticos de luta em inglês; nome dado pelo autor fica', () => {
  assert.equal(nomeDeLutaEn('Invasão contra Kai'), 'Invasion against Kai');
  assert.equal(nomeDeLutaEn('Ajuda a Ana 2'), 'Help to Ana 2');
  assert.equal(nomeDeLutaEn('Encontro com Bob'), 'Encounter with Bob');
  assert.equal(nomeDeLutaEn('Defesa 3'), 'Defence 3');
  assert.equal(nomeDeLutaEn('Arena'), 'Arena');
  assert.equal(nomeDeLutaEn('Ajuda contra Kai'), 'Ajuda contra Kai');
});

test('mensagens de importação em inglês', () => {
  assert.equal(tmEn('Formato não reconhecido (ausente). Este Builder abre só wcb/1.'), 'Unknown format (missing). This Builder only opens wcb/1.');
  assert.equal(tmEn('Bloco repetido: Talents.'), 'Repeated block: Talents.');
});
