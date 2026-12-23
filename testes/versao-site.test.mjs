// Aviso de versão nova: a página aberta compara a sua marca de montagem com a do versao.json publicado e,
// se saiu outra, mostra uma faixa no alto com o botão Recarregar (que guarda tudo antes).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { montagemValida, lerVersaoPublicada, haVersaoNova, montagemDoHtml, enderecoDaVersao } from '../fonte/versao-site.js';
import { montarPagina, versaoPublicada, MODULOS } from '../ferramentas/montar.mjs';
import { TEXTOS } from '../fonte/idiomas.js';
import { economia, categorias } from './fixtures/dados-exemplo.mjs';

const dados = () => ({ versaoDocumento: economia.versaoDocumento, economia, categorias: JSON.parse(JSON.stringify(categorias)) });
const le = (rel) => readFileSync(new URL('../' + rel, import.meta.url), 'utf8');

test('só avisa com duas marcas válidas e diferentes', () => {
  assert.equal(haVersaoNova('a151dfbba8b33c2e', 'ffffffffffffffff'), true);
  assert.equal(haVersaoNova('a151dfbba8b33c2e', 'a151dfbba8b33c2e'), false);
  assert.equal(haVersaoNova('{{MONTAGEM}}', 'ffffffffffffffff'), false, 'página de teste sem marca');
  assert.equal(haVersaoNova('', 'ffffffffffffffff'), false);
  assert.equal(haVersaoNova('a151dfbba8b33c2e', null), false, 'sem resposta do servidor');
  assert.equal(montagemValida('ABCDEF12'), false);
  assert.equal(montagemValida('abc'), false);
});

test('o versao.json estragado ou uma página de erro não contam como versão nova', () => {
  assert.equal(lerVersaoPublicada('{"montagem":"0123456789abcdef"}'), '0123456789abcdef');
  for (const t of ['', 'null', '[]', '<!doctype html><title>404</title>', '{"montagem":"<script>"}', '{"montagem":12}', undefined]) assert.equal(lerVersaoPublicada(t), null, String(t));
});

test('o versao.json fica ao lado da página, com número no fim contra cache', () => {
  assert.equal(enderecoDaVersao('https://x.github.io/WaifuCatalogBuilder/#caderno', 5), 'https://x.github.io/WaifuCatalogBuilder/versao.json?t=5');
  assert.equal(enderecoDaVersao('https://x.github.io/WaifuCatalogBuilder/index.html?a=1#pvp/calculadora', 7), 'https://x.github.io/WaifuCatalogBuilder/versao.json?t=7');
});

test('a montagem marca a página e o versao.json com a mesma marca, que muda quando a página muda', () => {
  const html = montarPagina(dados());
  const marca = montagemDoHtml(html);
  assert.ok(montagemValida(marca), 'marca no body');
  assert.ok(!html.includes('{{MONTAGEM}}'));
  assert.deepEqual(JSON.parse(versaoPublicada(html)), { montagem: marca });
  assert.equal(montagemDoHtml(montarPagina(dados())), marca, 'a mesma página dá a mesma marca');
  const outros = dados();
  outros.categorias.talents.opcoes[0].resumo += ' (mudou)';
  assert.notEqual(montagemDoHtml(montarPagina(outros)), marca, 'dados novos dão marca nova');
});

test('o site publica o versao.json e a interface confere sozinha', () => {
  assert.match(le('.github/workflows/site.yml'), /cp dist\/versao\.json site\/versao\.json/);
  assert.ok(MODULOS.indexOf('versao-site.js') >= 0 && MODULOS.indexOf('versao-site.js') < MODULOS.indexOf('interface.js'));
  const fonte = le('fonte/interface.js');
  assert.match(fonte, /ligarAvisoDeVersao\(\);/);
  assert.match(fonte, /\{ cache: 'no-store' \}/);
  // Antes de recarregar: o rascunho, o salvar sozinho pendente e a conta.
  const recarregar = fonte.slice(fonte.indexOf('async function guardarTudoAntesDeRecarregar'), fonte.indexOf('async function buscarPaginaNova'));
  assert.match(recarregar, /gravarLocal\(CHAVE_RASCUNHO, JSON\.stringify\(E\)\)/);
  assert.match(recarregar, /autoSalvar\(\)/);
  assert.match(recarregar, /temPendenciaParaNuvem/);
});

test('a faixa tem texto em português e em inglês', () => {
  for (const k of ['versaoNova.texto', 'versaoNova.recarregar', 'versaoNova.recarregando', 'versaoNova.guardando', 'versaoNova.dica', 'versaoNova.depois']) {
    assert.ok(TEXTOS.pt[k], 'pt ' + k);
    assert.ok(TEXTOS.en[k], 'en ' + k);
    assert.notEqual(TEXTOS.pt[k], TEXTOS.en[k], k);
  }
});

test('o topo e a trilha descem a altura da faixa', () => {
  const css = le('fonte/estilo.css');
  assert.match(css, /\.topo \{\n  grid-area: topo;\n  position: sticky; top: var\(--faixa-h\);/);
  assert.match(css, /\.faixa-versao \{\n  position: sticky; top: 0;/);
});
