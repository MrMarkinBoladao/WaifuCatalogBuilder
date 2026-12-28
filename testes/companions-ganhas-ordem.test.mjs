// Companions ganhas em missão ou PvP entram na ordem do séquito como as outras (setas ↑ ↓), e a ordem vale no texto
// da build (wcb/1) e no Copiar build. Saves de antes, sem ordem guardada, continuam com as ganhas no fim.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, ordemDasCompanions, chavesDasGanhas, tokensDaOrdemDeCompanions, chaveDeCompanionGanha, PREFIXO_MISSAO, PREFIXO_PVP } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

function comGanha() {
  const e = estadoMedio();
  e.chargenEncerrado = true;
  e.companions = [
    { nome: 'Akeno Primeira', obra: 'DxD', tier: 3, entrada: 'captura', papel: 'companion', estado: 'no séquito' },
    { nome: 'Peke', obra: 'To Love-Ru', tier: 2, entrada: 'gratis', papel: 'familiar', de: 'Lala Satalin Deviluke', estado: 'no séquito' },
  ];
  e.missoes = [
    { nome: 'Mundo novo: Fairy Tail', situacao: 'concluida', creditos: 0, itens: [{ tipo: 'companion', nome: 'Lala Satalin Deviluke', obra: 'To Love-Ru', tier: 9, papel: 'companion' }] },
  ];
  e.batalhasPvp = [
    { nome: 'Revanche', tipo: 'contra-invasao', resultado: 'vitoria', creditos: 0, itens: [{ tipo: 'companion', nome: 'Rias Segunda', obra: 'DxD', tier: 6 }] },
  ];
  return e;
}
const nomesDoBloco = (R) => R.blocos.find((b) => b.categoria === 'companions').linhas.map((l) => l.nome);
const posicoes = (txt, nomes) => nomes.map((n) => txt.indexOf(n + '('));
const crescente = (xs) => xs.every((x, k) => x >= 0 && (k === 0 || x > xs[k - 1]));
const LALA = chaveDeCompanionGanha(PREFIXO_MISSAO + 'Mundo novo: Fairy Tail', 'Lala Satalin Deviluke');
const RIAS = chaveDeCompanionGanha(PREFIXO_PVP + 'Revanche', 'Rias Segunda');

test('sem ordem guardada (saves antigos), as ganhas vêm depois, como antes', () => {
  const R = calcular(comGanha(), D);
  assert.deepEqual(nomesDoBloco(R), ['Akeno Primeira', 'Peke', 'Lala Satalin Deviluke', 'Rias Segunda']);
  assert.deepEqual(R.resumo.ordemCompanions, [{ p: 0 }, { p: 1 }, { g: 0 }, { g: 1 }]);
});

test('a ganha em missão pode ficar entre as outras; a ordem vale no Copiar build e volta igual no texto da build', () => {
  const e = comGanha();
  e.ordemCompanions = ['c', LALA, 'c', RIAS];
  const ordem = ['Akeno Primeira', 'Lala Satalin Deviluke', 'Peke', 'Rias Segunda'];
  const R = calcular(e, D);
  assert.deepEqual(nomesDoBloco(R), ordem);
  assert.ok(crescente(posicoes(gerarBuildColar(R), ordem)), 'Copiar build na ordem do séquito');
  const txt = exportarTexto(e, D);
  const volta = importarTexto(txt, D).estado;
  assert.deepEqual(volta.companions.map((c) => c.nome), ['Akeno Primeira', 'Peke']);
  assert.deepEqual(nomesDoBloco(calcular(volta, D)), ordem, 'importar o texto mantém a Lala entre a Akeno e o Peke');
  // A Lala primeiro de todas
  e.ordemCompanions = [LALA, 'c', 'c'];
  assert.deepEqual(nomesDoBloco(calcular(e, D)), ['Lala Satalin Deviluke', 'Akeno Primeira', 'Peke', 'Rias Segunda']);
});

test('ordem guardada: chave que não existe mais é ignorada, companion nova entra no fim, missão movida não muda nada', () => {
  const e = comGanha();
  e.ordemCompanions = ['c', LALA, 'g:missão: outra|ninguém', 'c'];
  e.companions.push({ nome: 'Nova', obra: '-', tier: 1, entrada: 'captura', papel: 'companion', estado: 'no séquito' });
  assert.deepEqual(nomesDoBloco(calcular(e, D)), ['Akeno Primeira', 'Lala Satalin Deviluke', 'Peke', 'Nova', 'Rias Segunda']);
  e.missoes.unshift({ nome: 'Antes', situacao: 'concluida', creditos: 0, itens: [] });
  assert.deepEqual(nomesDoBloco(calcular(e, D)).slice(0, 3), ['Akeno Primeira', 'Lala Satalin Deviluke', 'Peke'], 'a chave é o nome da missão, não a posição');
});

test('a mesma pessoa ganha duas vezes tem chaves diferentes, e a ordem volta para os tokens', () => {
  const g = [{ gratisDe: 'Missão: A', nome: 'Ana' }, { gratisDe: 'Missão: A', nome: 'Ana' }];
  const ch = chavesDasGanhas(g);
  assert.notEqual(ch[0], ch[1]);
  const ordem = ordemDasCompanions({ companions: [{}], ordemCompanions: [ch[1], 'c', ch[0]] }, g);
  assert.deepEqual(ordem, [{ g: 1 }, { p: 0 }, { g: 0 }]);
  assert.deepEqual(tokensDaOrdemDeCompanions(ordem, ch), [ch[1], 'c', ch[0]]);
});

test('o mestre pode ser escolhido no séquito (companions e ganhas) ou digitado; só follower e familiar mostram o campo', async () => {
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const campo = fonte.slice(fonte.indexOf('function mestresDoSequito('), fonte.indexOf('function mestreDoForm('));
  assert.ok(campo.includes('ordemDoSequito()') && campo.includes('ganhas[x.g].c'), 'a lista tem as próprias e as ganhas, na ordem do séquito');
  assert.ok(campo.includes(`'__outro'`) && campo.includes('id="cp-de"'), 'e a opção de digitar o nome');
  assert.match(fonte, /\['follower', 'familiar'\]\.includes\(v\.papel\)/);
  const idiomas = readFileSync(new URL('../fonte/idiomas.js', import.meta.url), 'utf8');
  for (const k of ['cp.deNenhum', 'cp.deSequito', 'cp.deOutro', 'cp.deNome']) assert.equal((idiomas.match(new RegExp("'" + k.replace('.', '\\.') + "'", 'g')) || []).length, 2, k);
});

test('o mestre é sempre de escolher, mesmo com o séquito vazio, e o Contractor está na lista', async () => {
  const { readFileSync } = await import('node:fs');
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const campo = fonte.slice(fonte.indexOf('function campoDoMestre('), fonte.indexOf('function mestreDoForm('));
  assert.ok(!campo.includes('if (!nomes.length)'), 'sem a caixa de texto sozinha quando o séquito está vazio');
  assert.ok(campo.includes('id="cp-de-sel"'));
  const opcoes = fonte.slice(fonte.indexOf('function opcoesDoMestre('), fonte.indexOf('function mestresContractors('));
  assert.ok(opcoes.includes('mestresContractors()') && opcoes.includes(`'__outro'`), 'contractors e Digitar outro nome');
  const lote = fonte.slice(fonte.indexOf('function campoDeMestreDoLote('), fonte.indexOf('function linhaDoLoteCpHtml('));
  assert.ok(lote.includes('opcoesDoMestre(') && lote.includes('data-lcp-mestre'), 'o Adicionar várias usa o mesmo seletor');
});

test('familiar comprado com o Contractor como mestre paga o preço cheio, com aviso de que o mestre é contractor', () => {
  const e = estadoMedio();
  e.contractor = 'Marcos';
  e.companions = [{ nome: 'Pet', obra: '-', tier: 3, entrada: 'compra', papel: 'familiar', de: 'Marcos', estado: 'no séquito' }];
  const R = calcular(e, D);
  const l = R.blocos.find((b) => b.categoria === 'companions').linhas[0];
  assert.equal(l.desconto, 0);
  assert.ok(R.avisos.some((a) => /mestre Marcos é contractor/.test(a.texto)), 'aviso explica');
});
