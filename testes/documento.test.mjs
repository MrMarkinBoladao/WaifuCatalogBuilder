import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { extrairTextos, normalizarLinha } from '../ferramentas/extrair-textos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';
import { secao, limparMarkdown } from '../ferramentas/extrair-referencia.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const dados = carregarDados();
const todas = Object.values(dados.categorias).flatMap((c) => c.opcoes);

test('grupos.json dá um título a todo grupo usado nos dados', () => {
  const titulos = dados.documento.grupos;
  const usados = new Set(todas.map((o) => o.grupo).filter(Boolean));
  for (const g of usados) assert.ok(titulos[g], 'grupo sem título: ' + g);
});

for (const [idioma, arquivo] of [['pt', 'textos-pt.json'], ['en', 'textos.json']]) {
  const existe = existsSync(join(raiz, 'dados', 'documento', arquivo));
  test(arquivo + (idioma === 'en' ? ', quando existe,' : '') + ' tem texto para toda opção e só para opções que existem', { skip: idioma === 'en' && !existe }, () => {
    assert.ok(existe, 'falta dados/documento/' + arquivo);
    const tx = dados.documento[idioma].textos;
    const ids = new Set(todas.map((o) => o.id));
    for (const id of ids) assert.ok(tx[id] && tx[id].trim(), 'opção sem texto: ' + id);
    for (const id of Object.keys(tx)) assert.ok(ids.has(id), 'texto de opção que não existe: ' + id);
    for (const g of Object.keys(dados.documento[idioma].intros)) assert.ok(dados.documento.grupos[g], 'abertura de grupo sem título: ' + g);
  });
}

test('a referência em português não leva links nem crases para a página', () => {
  for (const [id, tx] of Object.entries(dados.documento.pt.textos)) {
    assert.ok(!/\]\(/.test(tx), 'link markdown em ' + id);
    assert.ok(!/`/.test(tx), 'crase em ' + id);
  }
});

test('secao pega o título mais fundo quando grupo e opção têm o mesmo nome, e para no próximo título do mesmo nível', () => {
  const md = ['## Space Truckin’', '- abertura do grupo', '### Space Truckin’', '- **Custo:** 100.', '- ver [Shipwright](x.md#shipwright).', '#### Detalhe', '- sub', '### Outra', '- não entra'];
  assert.equal(secao(md, "Space Truckin'"), '- **Custo:** 100.\n- ver [Shipwright](x.md#shipwright).\n#### Detalhe\n- sub');
  assert.equal(secao(md, 'Space Truckin’', { soAteSubtitulo: true }), '- abertura do grupo');
  assert.equal(limparMarkdown('- ver [Shipwright](x.md#shipwright) e `Seal`.'), '- ver Shipwright e Seal.');
});

test('normalizarLinha ignora aspas curvas, espaços e o "(____)" de escolha', () => {
  assert.equal(normalizarLinha('Couple’s  Account (Cooperative)'), "couple's account (cooperative)");
  assert.equal(normalizarLinha('Power Swap (___________)'), 'power swap');
});

test('extrairTextos corta cada opção no começo da próxima, no título de grupo e no título do sumário', () => {
  const doc = [
    'Contents',
    'Negotiations        15',
    'Talents        130',
    'Prelude',
    'Team Play',
    'Solo',
    'Intensity: +0',
    'Texto do solo.',
    'Duo (Cooperative)',
    'Intensity: -1',
    'Texto do duo.',
    '',
    'Payment',
    'Introdução do grupo.',
    'Tudo',
    'Intensity: +2',
    'Texto de tudo.',
    'Talents',
    'Introdução de capítulo que não é de opção.',
    'Athletic Talent (___________)',
    'Cost: 5',
    'Texto do talent.',
  ].join('\n');
  const categorias = {
    intensity: { opcoes: [
      { id: 'intensity/solo', nome: 'Solo', grupo: 'g-team' },
      { id: 'intensity/duo', nome: 'Duo (Cooperative)', grupo: 'g-team' },
      { id: 'intensity/tudo', nome: 'Tudo', grupo: 'g-pay' },
    ] },
    talents: { opcoes: [{ id: 'talents/athletic', nome: 'Athletic Talent' }, { id: 'talents/sumiu', nome: 'Sumiu' }] },
  };
  const r = extrairTextos(doc, categorias, { 'g-team': 'Team Play', 'g-pay': 'Payment' });
  assert.equal(r.opcoes['intensity/solo'], 'Intensity: +0\nTexto do solo.');
  assert.equal(r.opcoes['intensity/duo'], 'Intensity: -1\nTexto do duo.');
  assert.equal(r.opcoes['intensity/tudo'], 'Intensity: +2\nTexto de tudo.');
  assert.equal(r.opcoes['talents/athletic'], 'Cost: 5\nTexto do talent.');
  assert.deepEqual(r.grupos, { 'g-pay': 'Introdução do grupo.' });
  assert.deepEqual(r.faltando, ['talents/sumiu']);
});

test('o banco de personagens converte tiers 11 a 13 em X, Y e Z, guarda só as tags usadas e pula tier inválido', async () => {
  const { converter, lerDadosDoInteractive, TAG_DEFENSE } = await import('../ferramentas/importar-personagens.mjs');
  const js = 'window.WC_DADOS = ' + JSON.stringify({ geradoEm: '2026-11-10', mundos: ['A', 'B'], personagens: [
    ['Um', 0, '', 5, 'ps zz dg'], ['Dois', 1, 'Sub', 12, ''], ['Tres', 1, '', 0, 'cl'],
  ] }) + ';\n';
  const r = converter(lerDadosDoInteractive(js));
  assert.deepEqual(r.obras, ['A', 'B']);
  assert.deepEqual(r.personagens, [['Um', 0, '', 5, 'ps dg'], ['Dois', 1, 'Sub', 'Y', '']]);
  for (const id of new Set(Object.values(TAG_DEFENSE))) assert.ok(todas.some((o) => o.id === id), 'tag aponta para Defense que não existe: ' + id);
});

test('banco/personagens.json, quando existe, tem obras e personagens no formato compacto', { skip: !existsSync(join(raiz, 'dados', 'banco', 'personagens.json')) }, () => {
  const b = dados.banco;
  assert.ok(b.personagens.length > 1000);
  for (const p of b.personagens.slice(0, 500)) {
    assert.equal(typeof p[0], 'string');
    assert.ok(b.obras[p[1]] !== undefined);
    assert.ok([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 'X', 'Y', 'Z'].includes(p[3]));
  }
});

test('juntarBancos dá prioridade à planilha oficial, herda as tags do Interactive e guarda o tier divergente', async () => {
  const { juntarBancos } = await import('../ferramentas/juntar-bancos.mjs');
  const oficial = { fonte: 'O', geradoEm: 'x', obras: ['High School DxD', 'Elder Scrolls'], personagens: [['Rias Gremory', 0, 'Devils', 7, ''], ['Mara', 1, '', 'X', '']] };
  const inter = { fonte: 'I', geradoEm: 'y', obras: ['Highschool DxD', 'Ah! My Goddess', 'Outra'], personagens: [['Rias Gremory', 0, '', 8, 'cl ps'], ['Mara', 1, '', 7, ''], ['Só Lá', 2, '', 3, 'dg']] };
  const b = juntarBancos(oficial, inter);
  const nomes = b.personagens.map((p) => [p[0], b.obras[p[1]], p[3], p[4], p[5], p[6]]);
  assert.deepEqual(nomes[0], ['Rias Gremory', 'High School DxD', 7, 'cl ps', 'o', 8]);
  // Mara da Elder Scrolls não casa com a Mara de Ah! My Goddess (nome de uma palavra e obra diferente).
  assert.deepEqual(nomes[1], ['Mara', 'Elder Scrolls', 'X', '', 'o', undefined]);
  assert.ok(nomes.some((p) => p[0] === 'Mara' && p[4] === 'i'));
  assert.ok(nomes.some((p) => p[0] === 'Só Lá' && p[3] === 'dg' && p[4] === 'i'));
  assert.equal(b.personagens.length, 4);
});

test('banco/oficial.json, quando existe, entra na página antes do Interactive', { skip: !existsSync(join(raiz, 'dados', 'banco', 'oficial.json')) }, () => {
  const b = dados.banco;
  assert.ok(b.oficiais > 5000);
  assert.equal(b.personagens[0][5], 'o');
  const rias = b.personagens.filter((p) => p[0] === 'Rias Gremory');
  assert.equal(rias.length, 1);
  assert.equal(rias[0][5], 'o');
});

test('banco/mundos.json, quando existe, traz mundo, condição e DR de 1 a 10', { skip: !existsSync(join(raiz, 'dados', 'banco', 'mundos.json')) }, () => {
  const m = dados.mundos.mundos;
  assert.ok(m.length > 300);
  for (const [mundo, cond, dr] of m) {
    assert.equal(typeof mundo, 'string');
    assert.equal(typeof cond, 'string');
    assert.ok(Number.isInteger(dr) && dr >= 1 && dr <= 10);
  }
  assert.ok(m.some(([mundo]) => mundo === 'Touhou'));
});

test('abertura de grupo não repete o texto de uma opção (Mystic Tattoo, Sanctuary…)', async () => {
  const { readFileSync } = await import('node:fs');
  const tp = JSON.parse(readFileSync(new URL('../dados/documento/textos-pt.json', import.meta.url), 'utf8'));
  for (const [g, txt] of Object.entries(tp.grupos)) assert.ok(!/^\s*-?\s*\*\*Custo/.test(txt), g + ' parece o texto de uma opção');
});
