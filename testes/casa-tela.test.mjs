// Regras da casa na tela: a aba fica num grupo próprio ("Fora do livro"), fora do progresso da criação e dos botões
// Anterior/Próximo, e todo texto dela existe em português e em inglês. As contas estão em testes/casa.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TEXTOS } from '../fonte/idiomas.js';

const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const corpo = (nome) => {
  const i = fonte.indexOf('function ' + nome + '(');
  assert.ok(i >= 0, 'achei ' + nome);
  return fonte.slice(i, fonte.indexOf('\n}\n', i));
};

test('a aba Regras da casa fica fora da criação (sem passo, sem progresso) e é um endereço válido', () => {
  assert.doesNotMatch(corpo('listaDeAbas'), /casa/, 'a criação não tem a aba da casa');
  assert.match(corpo('abasForaDoLivro'), /id: 'casa'/);
  assert.match(corpo('abasValidas'), /abasForaDoLivro\(\)/);
  assert.match(corpo('renderAbas'), /abasForaDoLivro\(\)\.map\(\(a\) => botao\(a, null, a\.n, 'fora'\)\)/);
  assert.match(corpo('renderPrincipal'), /else if \(aba === 'casa'\) return renderCasa\(\);/, 'sem navegação de passos');
});

test('a aba é simples como no BuildFix: sem seletor de bônus, condições nem avisos da casa', () => {
  assert.ok(!/avisosDaCasaNoPainel|seletorDePesoCasa|condicoesDaRegraCasa|marcasDaRegraCasa|casa-peso/.test(fonte));
  assert.ok(!/const casa = /.test(corpo('renderAvisos')));
  const cartao = corpo('cartaoDaRegraCasa');
  assert.match(cartao, /data-a="casa-regra"/);
  assert.match(cartao, /precoDaRegraCasa\(r, linha\)/);
  assert.match(cartao, /casa-resumo-regra/);
  assert.match(cartao, /'<\/p>' \+\n    mensagemDaCompany\(tx\.mensagem\)/, 'a mensagem da Company vem logo embaixo da descrição');
  assert.match(corpo('mensagemDaCompany'), /split\(\/\\n\\s\*\\n\/\)/, 'um parágrafo por bloco');
});

test('todo texto da casa usado na tela existe nos dois idiomas', () => {
  const usadas = new Set([...fonte.matchAll(/t\('((?:casa|aba|trilha|topo|barra|livro|avisos|interactive)\.[\w.]*)'/g)].map((m) => m[1]).filter((k) => /casa|foraDoLivro|foraCasa/i.test(k)));
  // Chaves montadas na hora: os grupos.
  for (const g of ['mundo', 'economia', 'sequito', 'inimigos', 'memoria']) usadas.add('casa.grupo.' + g);
  for (const k of [...usadas].filter((x) => !/\.$/.test(x))) {
    assert.ok(typeof TEXTOS.pt[k] === 'string' && TEXTOS.pt[k], 'pt: ' + k);
    assert.ok(typeof TEXTOS.en[k] === 'string' && TEXTOS.en[k], 'en: ' + k);
  }
  assert.ok(usadas.size > 25);
});

test('o sorteio guarda só o último mundo, sem histórico', () => {
  assert.match(corpo('sortearMundoDaCasa'), /c\.sorteios = \[\{/);
  assert.ok(!/manterSorteios|sorteiosAposDesfazer|casa-historico/.test(fonte));
});

test('o sorteio só anota na lista quando a regra Mundo sorteado está ligada, e nunca depois do chargen', () => {
  const s = corpo('sortearMundoDaCasa');
  assert.match(s, /if \(!cr \|\| !cr\.ligado \|\| E\.chargenEncerrado\) return;/);
  assert.match(s, /const conta = cr\.regras\.some\(\(r\) => r\.id === ID_SORTEIO\);/);
  assert.match(s, /if \(conta\) \{/);
});
