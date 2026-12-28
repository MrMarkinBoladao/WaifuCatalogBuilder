// Resumo de cada alternativa de escolha (pedido do Marcos, 28/12: "uma explicaçãozinha do que cada coisa é" no
// cartão do Elemental Inkarnation). Cada alternativa de uma escolha em lista traz uma frase curta, tirada do
// documento, que o cartão mostra junto do botão (no celular não há hover), embaixo da lista de escolha e no quadro
// "O que é cada opção". Escolha só de preço (Sanctuary e Stronghold: 15 créditos ou 1 IMG) não precisa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { calcular, estadoVazio } from '../fonte/motor.js';
import { renderizar } from '../fonte/texto.js';
import { TEXTOS, definirIdioma, definirTraducaoDeDados, tmExato } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { validar } from '../ferramentas/validar-dados.mjs';

const D = carregarDados();
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|ele|está|até|cada|de|em|pessoa|molde|veículo)\b|[ãõçáéíóúâêô]/i;

const listas = () => Object.values(D.categorias).flatMap((c) => c.opcoes).filter((op) => op.escolha && op.escolha.tipo === 'lista');
const soDePreco = (op) => op.escolha.rotulo === 'Preço';

test('toda alternativa de escolha em lista tem um resumo (menos a escolha só de preço)', () => {
  const faltam = [];
  for (const op of listas()) {
    if (soDePreco(op)) continue;
    for (const o of op.escolha.opcoes) if (!o.resumo) faltam.push(op.nome + ': ' + o.valor);
  }
  assert.deepEqual(faltam, []);
  // As perks do levantamento, para nenhuma sumir sem querer.
  const com = new Set(listas().filter((op) => op.escolha.opcoes.every((o) => o.resumo)).map((op) => op.id));
  for (const id of ['bindings/elemental-inkarnation', 'bindings/elemental-shroud', 'bindings/prismatic-shroud', 'bindings/tempest-jewelry', 'bindings/luxury-goods',
    'sanctuaries-e-strongholds/stronghold-themes', 'sanctuaries-e-strongholds/additional-themes', 'sanctuaries-e-strongholds/personal-shipwright',
    'outros-perks/pattern-collection', 'lures/alluring-whisper-dirty-minds', 'origens/extra']) assert.ok(com.has(id), id);
});

test('cada resumo é uma frase curta, com tradução em inglês sem português', () => {
  const tr = D.documento.traducaoEn;
  for (const op of listas()) {
    for (const o of op.escolha.opcoes) {
      if (!o.resumo) continue;
      assert.ok(o.resumo.length <= 160, op.nome + ' / ' + o.valor + ': ' + o.resumo.length + ' caracteres');
      assert.match(o.resumo, /\.$/, o.resumo);
      assert.ok(tr[o.resumo], 'sem inglês: ' + o.resumo);
      assert.ok(!PT.test(tr[o.resumo]), 'inglês com português: ' + tr[o.resumo]);
    }
  }
});

test('os 12 elementos têm a mesma frase no Elemental Inkarnation e nos Shrouds (menos o aviso do Astral no Shroud)', () => {
  const por = (id) => Object.fromEntries(D.categorias.bindings.opcoes.find((op) => op.id === id).escolha.opcoes.map((o) => [o.valor, o.resumo]));
  const ei = por('bindings/elemental-inkarnation');
  const es = por('bindings/elemental-shroud');
  const ps = por('bindings/prismatic-shroud');
  assert.equal(Object.keys(ei).length, 12);
  for (const v of Object.keys(ei)) {
    assert.equal(es[v], ps[v], v);
    if (v === 'Astral') assert.ok(es[v].startsWith(ei[v].replace(/\.$/, '')) && /mais difícil de dominar/.test(es[v]), es[v]);
    else assert.equal(es[v], ei[v], v);
  }
  // O que cada elemento controla, como no Elemental System do documento.
  assert.match(ei.Luminal, /^Luz e plasma/);
  assert.match(ei.Volcanic, /^Fogo e magma/);
  assert.match(ei.Cyber, /^Tecnologia/);
  assert.match(ei.Astral, /^Espaço e tempo/);
});

test('em inglês o resumo sai pela tradução exata; em português, como está nos dados', () => {
  const o = D.categorias.bindings.opcoes.find((op) => op.id === 'bindings/elemental-inkarnation').escolha.opcoes[0];
  definirTraducaoDeDados(D.documento.traducaoEn);
  definirIdioma('en');
  try {
    assert.equal(tmExato(o.resumo), 'Light and plasma: glowing hard-light constructs, plasma and lasers, subtle shifts in brightness.');
  } finally {
    definirIdioma('pt');
  }
  assert.equal(tmExato(o.resumo), o.resumo);
});

test('o resumo não entra no cálculo nem no texto da build', () => {
  const semResumo = JSON.parse(JSON.stringify(D));
  for (const c of Object.values(semResumo.categorias)) for (const op of c.opcoes) for (const o of (op.escolha && op.escolha.opcoes) || []) delete o.resumo;
  const e = estadoVazio();
  e.dr = 5;
  e.emprestimo = 500;
  e.origem = { id: 'origens/extra', escolha: 'Copper-star (tier 4)' };
  e.compras = [{ id: 'bindings/seal-of-approval' }, { id: 'bindings/mystic-tattoo' }, { id: 'bindings/slave-to-art' },
    { id: 'bindings/elemental-inkarnation', escolha: 'Luminal' }, { id: 'bindings/elemental-inkarnation', escolha: 'Astral' }];
  const a = calcular(e, D);
  const b = calcular(e, semResumo);
  assert.deepEqual(a.avisos, b.avisos);
  assert.equal(renderizar(a, D), renderizar(b, semResumo));
  assert.match(renderizar(a, D), /Elemental Inkarnation \[Luminal\]/);
});

test('o conferidor recusa resumo que não é texto', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'wcb-resumo-'));
  try {
    cpSync(new URL('../dados', import.meta.url), pasta, { recursive: true });
    const arq = join(pasta, 'bindings.json');
    const b = JSON.parse(readFileSync(arq, 'utf8'));
    b.opcoes.find((op) => op.id === 'bindings/elemental-inkarnation').escolha.opcoes[0].resumo = 7;
    writeFileSync(arq, JSON.stringify(b));
    const erros = validar({ dados: pasta }).erros.map(String);
    assert.ok(erros.some((x) => /Luminal: resumo precisa de texto/.test(x)), erros.join('\n'));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test('interface: botão com nome e frase, frase da escolhida, quadro "O que é cada opção" e textos em pt e en', () => {
  assert.match(fonte, /function textoDaAlternativa\(o\)/);
  assert.match(fonte, /class="escolha-resumo" id="/);
  assert.match(fonte, /aria-describedby="/);
  assert.match(fonte, /function resumoDaEscolhida\(op, valor\)/);
  assert.match(fonte, /h\.push\(resumoDaEscolhida\(op, atual\[0\]\)\)/);
  assert.match(fonte, /class="guia-escolha"/);
  assert.match(fonte, /guiaDaEscolha\(op, 'origem:' \+ op\.id/);
  for (const k of ['op.escolhaGratis', 'op.guiaEscolha']) assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
});

test('estilo: os botões com frase viram uma coluna no celular, sem passar da largura do cartão', () => {
  const sem = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(sem, /\.lista-compra-botoes\.com-resumo \{[^}]*grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, \d+px\), 1fr\)\)/);
  assert.match(sem, /\.btn\.escolha-btn \{[^}]*text-align: left/);
  // Alvo de toque de pelo menos 44 px no botão e no quadro.
  assert.match(sem, /\.btn\.escolha-btn \{[^}]*min-height: 44px/);
  assert.match(sem, /\.guia-escolha > summary \{[^}]*min-height: 44px/);
});
