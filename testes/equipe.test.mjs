// Couple's Account (origem do parceiro, só a mais cara é paga) e With A Little Help From My Friends
// (equipe registrada fora do saldo): motor, build para colar e texto do Builder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { carregarDados } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio, ID_COUPLES_ACCOUNT, ID_MY_FRIENDS } from '../fonte/motor.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';

const dados = carregarDados();

function base(extra) {
  const e = estadoVazio();
  e.mundo = 'Touhou';
  e.dr = 7;
  e.intensity = [ID_COUPLES_ACCOUNT, 'intensity/hardcore'];
  e.origem = { id: 'origens/possess', escolha: 'Kaname Madoka, tier 6', obra: 'Madoka Magica' }; // tier 6 = 50
  return Object.assign(e, extra || {});
}
const linhas = (r, cat) => (r.blocos.find((b) => b.categoria === cat) || { linhas: [] }).linhas;
const avisos = (r) => r.avisos.map((a) => a.texto);

test('Couple’s Account: só a mais cara das duas origens é paga', () => {
  const caro = calcular(base({ origemParceiro: { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' } }), dados);
  const [minha] = linhas(caro, 'origens');
  const [dela] = linhas(caro, 'origens-parceiro');
  assert.equal(dela.custo, 100);
  assert.equal(dela.parceiro, 'Ana');
  assert.equal(minha.custo, 0);
  assert.equal(minha.lista, 50);
  assert.deepEqual(minha.descontos, [{ valor: 50, motivo: 'Couple’s Account' }]);
  assert.equal(caro.conferencia.gastos, 100);

  const barato = calcular(base({ origemParceiro: { nome: 'Ana', id: 'origens/drop-in', escolha: '' } }), dados);
  assert.equal(linhas(barato, 'origens')[0].custo, 50);
  assert.equal(linhas(barato, 'origens-parceiro')[0].custo, 0);
  assert.equal(barato.conferencia.gastos, 50);

  const empate = calcular(base({ origemParceiro: { id: 'origens/possess', escolha: 'Sayaka Miki, tier 6' } }), dados);
  assert.equal(linhas(empate, 'origens')[0].custo, 50);
  assert.equal(linhas(empate, 'origens-parceiro')[0].custo, 0);
});

test('a origem do parceiro é ignorada, com aviso, sem Couple’s Account ou no Danger Rating X', () => {
  const sem = calcular(base({ intensity: ['intensity/hardcore'], origemParceiro: { id: 'origens/substitute', escolha: 'X, tier 7' } }), dados);
  assert.equal(linhas(sem, 'origens-parceiro').length, 0);
  assert.equal(linhas(sem, 'origens')[0].custo, 50);
  assert.ok(avisos(sem).some((t) => /Origem do parceiro ignorada/.test(t)));
  const drx = calcular(base({ drx: true, origemParceiro: { id: 'origens/substitute', escolha: 'X, tier 7' } }), dados);
  assert.equal(linhas(drx, 'origens-parceiro').length, 0);
  assert.ok(avisos(drx).some((t) => /Danger Rating X/.test(t) && /parceiro/.test(t)));
});

test('My Friends: a equipe fica registrada e não mexe no saldo', () => {
  const equipe = [
    { nome: 'Bruno', id: 'origens/drop-in', escolha: '' },
    { nome: 'Carla', id: 'origens/possess', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' },
  ];
  const so = calcular(base({ intensity: [ID_MY_FRIENDS, 'intensity/hardcore'] }), dados);
  const com = calcular(base({ intensity: [ID_MY_FRIENDS, 'intensity/hardcore'], equipe }), dados);
  assert.equal(com.conferencia.saldoFinal, so.conferencia.saldoFinal);
  assert.deepEqual(com.resumo.equipe.map((m) => [m.nome, m.origem, m.escolha, m.obra]), [['Bruno', 'Drop-In', '', ''], ['Carla', 'Possess', 'Reimu Hakurei, tier 5', 'Touhou Project']]);
  const s = gerarBuildColar(com);
  assert.match(s, /\nTeam \(With A Little Help From My Friends\)\nBruno: Dropped-In\nCarla as Reimu Hakurei \(Possess\) of T5 from Touhou Project\n/);

  const fora = calcular(base({ equipe }), dados);
  assert.deepEqual(fora.resumo.equipe, []);
  assert.ok(avisos(fora).some((t) => /Equipe ignorada/.test(t)));
});

test('build para colar: o bloco do parceiro diz quem é e que só a mais cara é paga', () => {
  const r = calcular(base({ origemParceiro: { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' } }), dados);
  const s = gerarBuildColar(r);
  // No padrão do WaifuCatalogBuildFix: as duas origens com o preço cheio e a linha que devolve a mais barata.
  assert.match(s, /\nOrigin\nYou as Kaname Madoka \(Possess\) of T6 from Madoka Magica -50 \[(\d+)\]\nAna as Akemi Homura \(Substitute\) of T7 from Madoka Magica -100 \[(\d+)\]\nCouple’s Account: only the more expensive origin is paid \(You 50, Ana 100\) \+50 \[(\d+)\]\n/);
  const [, a, b, c] = s.match(/of T6 from Madoka Magica -50 \[(\d+)\]\n.*-100 \[(\d+)\]\nCouple.*\+50 \[(\d+)\]/);
  assert.equal(Number(a) - 100, Number(b));
  assert.equal(Number(b) + 50, Number(c));
  assert.equal(Number(c), r.conferencia.saldoFinal);
  assert.doesNotMatch(s, /Partner Origin/);
  assert.match(s, /\nCouple’s Account \(Cooperative\) — contractors\nContractor 1: Kaname Madoka \(Madoka Magica\) — Possess of T6\nContractor 2 \(SO\): Ana as Akemi Homura \(Madoka Magica\) — Substitute of T7\nPer person: Heritage, Template Stacking and Waifu Perks\. Everything else in this build was bought once and works for both\.\n/);
});

test('texto do Builder: parceiro e equipe vão e voltam; texto antigo importa sem eles', () => {
  const e = base({
    intensity: [ID_COUPLES_ACCOUNT, ID_MY_FRIENDS, 'intensity/hardcore'],
    origemParceiro: { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' },
    equipe: [{ nome: 'Bruno', id: 'origens/drop-in', escolha: '' }, { nome: 'Carla', id: 'origens/possess', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' }],
  });
  const t1 = exportarTexto(e, dados);
  assert.match(t1, /## Partner Origin\n- Substitute \[Akemi Homura, tier 7\] \| parceiro Ana \| obra Madoka Magica \| custo 100/);
  assert.match(t1, /## Team\n- Bruno \| origem Drop-In\n- Carla \| origem Possess \[Reimu Hakurei, tier 5\] \| obra Touhou Project\n/);
  const { estado } = importarTexto(t1, dados);
  assert.deepEqual(estado.origemParceiro, { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' });
  assert.deepEqual(estado.equipe, [{ nome: 'Bruno', id: 'origens/drop-in', escolha: '' }, { nome: 'Carla', id: 'origens/possess', escolha: 'Reimu Hakurei, tier 5', obra: 'Touhou Project' }]);
  assert.equal(exportarTexto(estado, dados), t1);

  const antigo = exportarTexto(base(), dados);
  assert.doesNotMatch(antigo, /Partner Origin|## Team/);
  const velho = importarTexto(antigo, dados).estado;
  assert.equal(velho.origemParceiro, null);
  assert.deepEqual(velho.equipe, []);
  assert.equal(exportarTexto(velho, dados), antigo);
});

test('Build para colar da Couple’s Account volta pelo importador: as duas origens e o nome do parceiro', async () => {
  const { importarDoInteractive } = await import('../fonte/interactive.js');
  for (const parceiro of [
    { nome: 'Ana', id: 'origens/substitute', escolha: 'Akemi Homura, tier 7', obra: 'Madoka Magica' },
    { nome: 'Ana', id: 'origens/walk-in', escolha: 'Gawr Gura, tier 6', obra: 'Hololive' },
    { nome: 'Ana', id: 'origens/drop-in', escolha: '' },
  ]) {
    const e = base({ origemParceiro: parceiro });
    const res = importarDoInteractive(gerarBuildColar(calcular(e, dados)), dados);
    assert.deepEqual(res.estado.origem, e.origem, parceiro.id);
    assert.deepEqual(res.estado.origemParceiro, parceiro, parceiro.id);
    assert.deepEqual(res.fora, [], parceiro.id);
  }
  // No texto do Interactive o parceiro vem como "Your SO": ele vira o parceiro, sem nome.
  const texto = 'Starting World: Teste\nStarting budget 960\n\nYou as Kafka (Possess) of T8 -200 [760]\nYour SO as Tsukino Usagi (Possess) of T9 from Sailor Moon -500 [260]';
  const so = importarDoInteractive(texto, dados).estado;
  assert.deepEqual(so.origem, { id: 'origens/possess', escolha: 'Kafka, tier 8' });
  assert.deepEqual(so.origemParceiro, { nome: '', id: 'origens/possess', escolha: 'Tsukino Usagi, tier 9', obra: 'Sailor Moon' });
});
