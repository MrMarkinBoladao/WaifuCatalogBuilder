import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function comRecompensas() {
  const e = estadoMedio();
  e.chargenEncerrado = true;
  e.missoes = [
    {
      nome: 'Salvar a vila', local: 'DxD', escopo: 'standard', categoria: 'Interventions', situacao: 'concluida', creditos: 30, img: 1,
      itens: [
        { tipo: 'perk', id: 'talents/martial-talent' },
        { tipo: 'perk', id: 'talents/exploration-talent', recusado: true },
        { tipo: 'perk', id: 'heritages/power-overwhelming' },
        { tipo: 'companion', nome: 'Rias', obra: 'DxD', tier: 5, papel: 'companion' },
        { tipo: 'companion', nome: 'Koneko', obra: 'DxD', tier: 4, recusado: true },
      ],
    },
    { nome: 'Ainda aberta', situacao: 'andamento', creditos: 50, itens: [{ tipo: 'perk', id: 'talents/covert-talent' }] },
  ];
  return e;
}

test('recompensas de missão: perk e companion de graça, item recusado vale 80% do preço', () => {
  const R = calcular(comRecompensas(), D);
  const talents = R.blocos.find((b) => b.categoria === 'talents').linhas;
  const martial = talents.find((l) => l.nome === 'Martial Talent');
  assert.equal(martial.custo, 0);
  assert.equal(martial.gratisDe, 'Missão: Salvar a vila');
  assert.ok(!talents.some((l) => l.nome === 'Exploration Talent'), 'recusado não entra');
  assert.ok(!talents.some((l) => l.nome === 'Covert Talent'), 'missão em andamento não dá item');
  const rias = R.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Rias');
  assert.equal(rias.custo, 0);
  assert.equal(rias.entrada, 'gratis');
  const m = R.blocos.find((b) => b.categoria === 'missoes').linhas[0];
  // 30 + 80% de Exploration Talent (5 -> 4) + 80% do tier 4 (10 -> 8)
  assert.equal(m.ganho, 30 + 4 + 8);
  assert.ok(R.avisos.some((a) => a.etiqueta === 'ERRO' && /Power Overwhelming.*Heritage ganho em missão/.test(a.texto)));
});

test('recompensas de missão sobrevivem ao texto wcb/1 e aparecem no Copiar build', () => {
  const e = comRecompensas();
  const txt = exportarTexto(e, D);
  assert.match(txt, /perk Exploration Talent; recusado \+4/);
  assert.match(txt, /companion Rias; DxD; tier 5; companion; no séquito/);
  const imp = importarTexto(txt, D);
  assert.deepEqual(imp.estado.missoes[0].itens, e.missoes[0].itens.map((it) => ({ ...it, ...(it.tipo === 'companion' ? { obra: it.obra, papel: it.papel || 'companion' } : {}) })));
  assert.equal(imp.estado.missoes[0].creditos, 30);
  assert.equal(imp.estado.missoes[0].img, 1);
  assert.equal(imp.estado.companions.filter((c) => c.nome === 'Rias').length, 0, 'companion da missão não vira companion solta');
  assert.equal(exportarTexto(imp.estado, D), txt);
  const colar = gerarBuildColar(calcular(e, D));
  assert.match(colar, /Martial Talent free \(from Mission: Salvar a vila\)/);
  assert.match(colar, /Exploration Talent refused for \+4/);
});

test('companion de missão dá Defense Rebate, e quem foi desmarcado sobrevive ao texto', () => {
  const e = comRecompensas();
  e.compras.push({ id: 'defenses/information-defense', rebates: ['Rias'], rebatesTirados: ['Sora Exemplo'] });
  const R = calcular(e, D);
  const l = R.blocos.find((b) => b.categoria === 'defenses').linhas.find((x) => x.nome === 'Information Defense');
  assert.ok(l.descontos.some((d) => d.motivo === 'rebate: Rias'));
  const txt = exportarTexto(e, D);
  assert.match(txt, /sem-rebate Sora Exemplo/);
  const imp = importarTexto(txt, D);
  const c = imp.estado.compras.find((x) => x.id === 'defenses/information-defense');
  assert.deepEqual(c.rebatesTirados, ['Sora Exemplo']);
  assert.deepEqual(c.rebates, ['Rias']);
});
