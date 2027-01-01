// Problemas de layout no celular achados com o site aberto num navegador de verdade (360 a 412 px de largura).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { textoDaSequencia, verbaDaEtapaDrx } from '../fonte/interface.js';

const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// Conteúdo de um @media, pelo cabeçalho exato.
function media(cabecalho) {
  const i = css.indexOf(cabecalho);
  assert.ok(i >= 0, 'achei ' + cabecalho);
  let k = css.indexOf('{', i) + 1;
  let nivel = 1;
  const inicio = k;
  while (nivel > 0 && k < css.length) {
    if (css[k] === '{') nivel++;
    else if (css[k] === '}') nivel--;
    k++;
  }
  return css.slice(inicio, k - 1);
}

// Declarações de um seletor exato dentro de um trecho de CSS, juntando todos os blocos.
function regras(trecho, seletor) {
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(trecho))) if (m[1].split(',').map((s) => s.trim()).includes(seletor)) out.push(m[2]);
  return out.join(';');
}

test('preço de sequência longa junta os valores repetidos e mostra a compra em IMG entre parênteses', () => {
  const valores = [200, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, -900];
  const imgs = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1];
  assert.equal(textoDaSequencia(valores, imgs), '200 + 11×100 + (1 IMG − 900)');
  // Sequências curtas continuam como antes.
  assert.equal(textoDaSequencia([5, 10, 15]), '5 + 10 + 15');
  assert.equal(textoDaSequencia([0, 10, 10, 20]), '0 + 10 + 10 + 20');
});

test('a grade de cartões não alarga com um preço comprido (Pocket Star II estourava a tela)', () => {
  assert.match(regras(css, '.opcoes'), /grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(regras(media('@media (max-width: 640px)'), '.opcao-lado'), /flex-wrap:\s*wrap/);
});

test('no celular a folha do livro-caixa rola inteira, com cabeçalho e abas presos', () => {
  const m = media('@media (max-width: 960px)');
  assert.match(regras(m, '.livro'), /overflow-y:\s*auto/);
  assert.match(regras(m, '.livro-corpo'), /overflow:\s*visible/);
  assert.match(regras(m, '.livro-cabeca'), /position:\s*sticky/);
  assert.match(regras(m, '.livro-abas'), /position:\s*sticky/);
});

test('em tela baixa com o painel ao lado (tablet na horizontal), o painel rola inteiro e o livro ganha a altura toda', () => {
  // O saldo ocupava quase toda a altura do painel e o livro passava numa faixa de uma linha.
  const m = media('@media (min-width: 961px) and (max-height: 900px)');
  assert.match(regras(m, '.livro'), /overflow-y:\s*auto/);
  assert.match(regras(m, '.livro-abas'), /position:\s*sticky/);
  assert.match(regras(m, '.livro-abas'), /top:\s*0/);
  assert.match(regras(m, '.livro-corpo'), /overflow:\s*visible/);
  assert.match(regras(m, '.livro-corpo'), /min-height:\s*calc\(100vh/);
  // Na largura do tablet (painel de 340 px) a conta da altura acompanha o painel dessa largura.
  assert.match(regras(media('@media (min-width: 961px) and (max-width: 1279px) and (max-height: 900px)'), '.livro-corpo'), /min-height:\s*calc\(100vh/);
});

test('legenda de grupo com borda fica dentro da caixa, não em cima da borda', () => {
  // A pergunta do desconto (ex.: Creature Defense) quebra em várias linhas no celular;
  // como legenda normal, a borda do fieldset passava pelo meio do texto.
  const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
  const regra = css.match(/\.rebates > legend, \.grupo-campos > legend, \.painel-itens > legend, \.modo-build > legend \{([^}]*)\}/);
  assert.ok(regra, 'regra das legendas existe');
  assert.match(regra[1], /float:\s*left/);
  assert.match(regra[1], /width:\s*100%/);
});

test('a barra de baixo do celular mostra Saldo e Intensity sem abrir o livro-caixa (o DR fica no livro)', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const barra = fonte.slice(fonte.indexOf('function renderBarraMovel()'), fonte.indexOf('function navegacaoDePassos()'));
  assert.match(barra, /num\('bs-saldo', 'moedas', t\('topo\.saldo'\)/);
  assert.match(barra, /num\('bs-intensity', 'intensity', t\('topo\.intensity'\), R\.resumo\.intensity\)/);
  assert.ok(!barra.includes("'bs-dr'"), 'o DR saiu da barra');
  // O leitor de tela ouve os números no nome do botão.
  assert.match(barra, /aria-label="' \+\s*esc\(t\('saldo\.abrir'\)[^\n]*t\('topo\.intensity'\)/);
  // A diferença de cada compra aparece na própria barra.
  assert.match(fonte, /\$\('#barra-delta'\)/);
});

test('os números da barra cabem a 360 px: ícones no lugar dos rótulos e o saldo corta em vez de estourar', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const barra = fonte.slice(fonte.indexOf('function renderBarraMovel()'), fonte.indexOf('function navegacaoDePassos()'));
  assert.match(barra, /num\('bs-saldo', 'moedas'/);
  assert.match(barra, /num\('bs-intensity', 'intensity'/);
  assert.ok(!barra.includes('bs-rot'), 'sem rótulo escrito na barra');
  const m = media('@media (max-width: 960px)');
  assert.match(regras(m, '.barra-saldo'), /min-width:\s*0/);
  assert.match(regras(m, '.bs-linha'), /min-width:\s*0/);
  assert.match(regras(m, '.barra-saldo strong'), /text-overflow:\s*ellipsis/);
  assert.match(regras(m, '.bs-verba'), /text-overflow:\s*ellipsis/);
});

test('no DR X a barra mostra quanto resta da verba da etapa atual', () => {
  const v = (verba, gasto) => ({ verba, gasto, sobra: Math.max(0, verba - gasto), daLivre: Math.max(0, gasto - verba) });
  const drx = { verbas: { origem: v(50, 0), bindingsELures: v(275, 300), heritages: v(0, 40), sanctuaries: v(650, 150), livre: v(1560, 100) }, livreRestante: 1395 };
  assert.deepEqual(verbaDaEtapaDrx(drx, 'sanctuaries-e-strongholds'), { chave: 'sanctuaries', classe: '', texto: 'S&S: resta 500 de 650' });
  assert.equal(verbaDaEtapaDrx(drx, 'lures').texto, 'Bindings e Lures: acabou, 25 saiu da livre');
  assert.equal(verbaDaEtapaDrx(drx, 'heritages').texto, 'Heritages: sem verba, sai da livre');
  assert.equal(verbaDaEtapaDrx(drx, 'talents').texto, 'Verba livre: resta 1.395 de 1.560');
  assert.equal(verbaDaEtapaDrx(drx, 'contrato').chave, 'livre');
  assert.equal(verbaDaEtapaDrx({ ...drx, livreRestante: -30 }, 'defenses').classe, 'ruim');
  assert.equal(verbaDaEtapaDrx(null, 'heritages'), null);
});

test('os IMG Tickets aparecem na barra do celular, com ícone, só quando a build tem IMG', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const barra = fonte.slice(fonte.indexOf('function renderBarraMovel()'), fonte.indexOf('function navegacaoDePassos()'));
  assert.match(barra, /const temImg = img\.gastos > 0 \|\| img\.ganhos > 0/);
  assert.match(barra, /temImg \? num\('bs-img'[^\n]*'bilhete', t\('barra\.img'\)/);
  assert.match(barra, /temImg \? ' ' \+ t\('barra\.img'\)/, 'IMG no nome do botão para leitor de tela');
  // A diferença do saldo não toma largura da linha.
  assert.match(regras(media('@media (max-width: 960px)'), '.bs-delta'), /position:\s*absolute/);
});

test('o medidor do saldo conta os ganhos no total, em vez de descontá-los dos gastos', () => {
  const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
  const f = fonte.slice(fonte.indexOf('function numerosDoSaldo()'), fonte.indexOf('function botaoDeEtapa('));
  // O bônus das regras da casa (fora do livro) entra junto do budget; sem casa, c.regrasDaCasa não existe e conta 0.
  assert.match(f, /const total = c\.budgetInicial \+ \(c\.regrasDaCasa \|\| 0\) \+ c\.emprestimo \+ c\.ganhos;/);
  assert.match(f, /const gastoLiquido = c\.gastos;/);
});
