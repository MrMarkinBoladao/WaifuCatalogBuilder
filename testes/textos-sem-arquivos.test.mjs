// O texto em português de cada opção vem da referência do autor, que cita outros arquivos ("ver shipwright.md").
// Na página o nome do arquivo não diz nada: ele vira o nome da seção do documento.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { limparMarkdown, trocarArquivosPorSecoes } from '../ferramentas/extrair-referencia.mjs';

test('nenhum texto da página cita nome de arquivo .md', () => {
  const j = JSON.parse(readFileSync(new URL('../dados/documento/textos-pt.json', import.meta.url), 'utf8'));
  const achados = [];
  for (const grupo of ['grupos', 'opcoes']) for (const [id, texto] of Object.entries(j[grupo])) {
    for (const m of texto.matchAll(/[\w./-]+\.md\b/g)) achados.push(id + ': ' + m[0]);
  }
  assert.deepEqual(achados, []);
});

test('arquivo citado vira o nome da seção, sem repetir o que o texto já disse', () => {
  assert.equal(trocarArquivosPorSecoes('libera a Ring Forge (ver shipwright.md).'), 'libera a Ring Forge (ver Personal Shipwright).');
  assert.equal(trocarArquivosPorSecoes('(ver The Outer Shell, em ../defenses.md)'), '(ver The Outer Shell, em Defenses)');
  assert.equal(trocarArquivosPorSecoes('(perk de Other Perks, em ../outros-perks.md)'), '(perk de Other Perks)');
  assert.equal(trocarArquivosPorSecoes('as Laws de um Sanctuary (ver sanctuaries-e-strongholds/sanctuary.md).'), 'as Laws de um Sanctuary.');
  // Arquivo sem seção conhecida fica como está (o teste acima pega se ele chegar à página).
  assert.equal(trocarArquivosPorSecoes('ver outro/desconhecido.md'), 'ver outro/desconhecido.md');
  // Texto do autor que não vem de arquivo não muda.
  assert.equal(trocarArquivosPorSecoes('a origem se chama Possess (ver Possess);'), 'a origem se chama Possess (ver Possess);');
  // A extração da referência já faz a troca.
  assert.equal(limparMarkdown('- ver [Talents](talents.md#talents) e talents.md.'), '- ver Talents e Talents.');
});
