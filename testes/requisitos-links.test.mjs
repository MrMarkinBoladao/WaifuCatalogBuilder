// Pré-requisitos clicáveis: no cartão bloqueado, cada opção citada em "Para liberar" vira um link para o cartão dela.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BLOCOS, descreverRequisito, partesDoRequisito, indexarDados } from '../fonte/motor.js';
import { t, tm, definirIdioma, definirTraducaoDeDados } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';

const dados = carregarDados();
const ix = indexarDados(dados);
const todas = Object.values(dados.categorias).flatMap((c) => c.opcoes);
const comRequisito = todas.filter((o) => o.requisitos);
const abas = new Set(BLOCOS.map((b) => b.categoria));
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');

test('Body Defense: o pré-requisito é um pedaço com o id de Body Tune-Up', () => {
  const op = ix.porId.get('defenses/body-defense');
  assert.deepEqual(partesDoRequisito(op.requisitos, ix), [{ id: 'outros-perks/body-tune-up', texto: 'Body Tune-Up' }]);
});

test('requisito com várias opções: cada uma vira um pedaço com id, e os conectores ficam como texto', () => {
  const r = { qualquerDe: [{ id: 'defenses/body-defense' }, { todos: [{ id: 'defenses/mind-defense' }, { intensity: { min: 3 } }] }] };
  const p = partesDoRequisito(r, ix);
  assert.deepEqual(p.filter((x) => x.id).map((x) => x.id), ['defenses/body-defense', 'defenses/mind-defense']);
  assert.equal(p.map((x) => x.texto).join(''), descreverRequisito(r, ix));
});

test('compras mínimas, negação e condição declarada', () => {
  assert.deepEqual(partesDoRequisito({ compras: { id: 'sanctuaries-e-strongholds/sweet-home', minimo: 2 } }, ix),
    [{ id: 'sanctuaries-e-strongholds/sweet-home', texto: 'Sweet Home' }, { texto: ' comprado 2 vezes' }]);
  const nao = { nao: { id: 'defenses/body-defense' } };
  assert.equal(partesDoRequisito(nao, ix).map((x) => x.texto).join(''), descreverRequisito(nao, ix));
  assert.deepEqual(partesDoRequisito({ declarado: 'algo' }, ix), [{ texto: 'algo' }]);
});

test('id que não existe na lista fica como texto, sem link', () => {
  assert.deepEqual(partesDoRequisito({ id: 'perks/nao-existe' }, ix), [{ texto: 'perks/nao-existe' }]);
});

test('nos dados reais, os pedaços juntos dão o mesmo texto de antes, em português e em inglês', () => {
  definirTraducaoDeDados(JSON.parse(readFileSync(new URL('../dados/documento/traducao-en.json', import.meta.url), 'utf8')));
  try {
    for (const lingua of ['pt', 'en']) {
      definirIdioma(lingua);
      for (const op of comRequisito) {
        const antes = tm(descreverRequisito(op.requisitos, ix));
        const agora = partesDoRequisito(op.requisitos, ix).map((p) => tm(p.texto)).join('');
        assert.equal(agora, antes, lingua + ' ' + op.id);
      }
    }
  } finally {
    definirIdioma('pt');
    definirTraducaoDeDados({});
  }
});

test('todo pré-requisito com id dos dados reais aponta para uma opção que tem aba', () => {
  let links = 0;
  for (const op of comRequisito) {
    for (const p of partesDoRequisito(op.requisitos, ix)) {
      if (!p.id) continue;
      links++;
      const alvo = ix.porId.get(p.id);
      assert.ok(alvo, op.id + ' -> ' + p.id);
      assert.ok(abas.has(alvo.categoria), op.id + ' -> ' + p.id + ' (' + alvo.categoria + ')');
    }
  }
  assert.ok(links > 200, 'achei ' + links + ' links');
});

test('a faixa "Para liberar" usa os links e o clique leva ao cartão', () => {
  assert.match(fonte, /t\('aviso\.paraLiberar', '\\u0001'\), requisitoComLinks\(op\.requisitos\)/);
  assert.match(fonte, /<a class="link-requisito" href="#op-' \+ esc\(p\.id\) \+ '" data-a="ir-requisito" data-id="' \+ esc\(p\.id\) \+ '" title="/);
  assert.match(fonte, /case 'ir-requisito': ev\.preventDefault\(\); irParaOpcao\(id\); break;/);
  const ir = fonte.slice(fonte.indexOf('function irParaOpcao('), fonte.indexOf('function renderOpcao('));
  assert.match(ir, /aba = op\.categoria;/, 'troca de aba');
  assert.match(ir, /busca = '';/, 'limpa a busca');
  assert.match(ir, /prefs\.recolhidos\.filter\(\(g\) => g !== op\.grupo\)/, 'abre o grupo recolhido');
  assert.match(ir, /prefs\.filtro = 'todas';/, 'mostra tudo se o filtro esconde o cartão');
  assert.match(ir, /scrollIntoView\(\{ block: 'center'/);
  assert.match(ir, /prefers-reduced-motion: reduce/);
  assert.match(ir, /el\.setAttribute\('tabindex', '-1'\);[\s\S]*el\.focus\(\{ preventScroll: true \}\)/, 'o foco vai para o cartão');
  assert.match(css, /\.opcao\.alvo \{ animation: alvo/);
});

test('os textos novos existem em português e em inglês', () => {
  for (const lingua of ['pt', 'en']) {
    definirIdioma(lingua);
    for (const chave of ['requisito.irPara', 'requisito.filtroTodas']) assert.notEqual(t(chave, 'X', 'Y'), chave, lingua + ' ' + chave);
    assert.ok(t('aviso.paraLiberar', '\u0001').includes('\u0001'), lingua + ': marcador do link');
  }
  definirIdioma('pt');
});
