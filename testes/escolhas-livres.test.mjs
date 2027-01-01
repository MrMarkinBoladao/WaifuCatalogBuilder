// Escolhas livres das opções (pedido do Marcos, 01/01: "o cara pegou o Dragon Heart, mas e aí, o que ele escolheu?").
// As heritages pedem escolhas que o documento não fecha numa lista (o Primal Element, o Aspect, o Domain, a Sacred
// Beast, o Material...): cada uma vira uma caixa de texto no cartão, com os exemplos do documento como sugestão. O que
// a pessoa escreve fica na compra (`campos`), sai no texto da build, volta na importação e aparece na build de colar.
// Fora das heritages, só o Extra pede uma escolha assim (a facção ou espécie).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { calcular, estadoVazio, camposPreenchidos, camposQueFaltam } from '../fonte/motor.js';
import { renderizar, importarEConferir } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { TEXTOS, tmEn } from '../fonte/idiomas.js';
import { carregarDados } from '../ferramentas/montar.mjs';
import { validar } from '../ferramentas/validar-dados.mjs';

const D = carregarDados();
const fonte = readFileSync(new URL('../fonte/interface.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../fonte/estilo.css', import.meta.url), 'utf8');
const PT = /\b(não|ou|com|sem|para|uma|que|dos|das|do|da|na|ele|está|até|cada|de|em|seu|sua|você|mais)\b|[ãõçáéíóúâêô]/i;
const op = (id) => Object.values(D.categorias).flatMap((c) => c.opcoes).find((o) => o.id === id);
const comCampos = () => Object.values(D.categorias).flatMap((c) => c.opcoes).filter((o) => o.campos);

// O levantamento no Sourcebook: cada escolha que a opção pede na compra, pela ordem do texto.
const LEVANTAMENTO = {
  'heritages/dragon-heart': ['Primal Element', 'Dragon form'],
  'heritages/scaleborn-majesty': ['Aspect'],
  'heritages/elder-dragon': ['Second Primal Element', 'Second Aspect'],
  'heritages/eternal-enmity': ['Another Primal Element', 'Another Aspect'],
  'heritages/its-alive': ['Material', 'Specialty'],
  'heritages/machines-in-disguise': ['Mechashift'],
  'heritages/ascension': ['Domain', 'Sacred Beast'],
  'heritages/beast-unburdened': ['Divine Beast'],
  'heritages/symbols-of-power': ['Holy Symbol'],
  'heritages/family-bonds': ['Sacred Plant'],
  'heritages/god-of-many-things': ['Second Domain', 'Second Sacred Beast'],
  'heritages/not-blood-related': ['Second Sacred Plant'],
  'heritages/olympuss-mons': ['Third Domain', 'Second Divine Beast'],
  'origens/extra': ['Faction or species'],
};

test('as opções com escolha livre são as do levantamento, com as escolhas na ordem do documento', () => {
  const achadas = Object.fromEntries(comCampos().map((o) => [o.id, o.campos.map((c) => c.texto)]));
  assert.deepEqual(achadas, LEVANTAMENTO);
  // A Lunarian não pede escolha na compra (as castas dos Champions e o palácio do Silver Palace são escolhas em jogo).
  assert.ok(!D.categorias.heritages.opcoes.some((o) => o.grupo === 'heritages-lunarian' && o.campos));
  // Só a descrição da forma de dragão e a facção ou espécie do Extra ficam sem aviso.
  const opcionais = comCampos().flatMap((o) => o.campos.filter((c) => c.opcional).map((c) => o.id + ':' + c.chave)).sort();
  assert.deepEqual(opcionais, ['heritages/dragon-heart:forma-de-dragao', 'origens/extra:faccao-ou-especie']);
});

test('o Primal Element não é a lista dos 12 Catalog Elements: é livre, com os exemplos do documento como sugestão', () => {
  const pe = op('heritages/dragon-heart').campos[0];
  assert.equal(pe.chave, 'primal-element');
  for (const x of ['Fire', 'Earth', 'Void', 'Carbon', 'Mercury', 'Plutonium', 'Light', 'Darkness', 'Ice', 'Wood', 'Lightning', 'Poison', 'Blood']) assert.ok(pe.sugestoes.includes(x), x);
  assert.ok(!pe.sugestoes.includes('Luminal'));
  assert.match(pe.dica, /Magic/);
  assert.deepEqual(op('heritages/scaleborn-majesty').campos[0].sugestoes, ['Love', 'Time', 'Imagination', 'Summer', 'Float', 'Surprise', 'Heavy Metal', 'Infinity']);
  assert.match(op('heritages/ascension').campos[1].dica, /tier 5/);
  assert.ok(op('heritages/dragon-heart').campos[1].longo);
});

test('cada rótulo e cada dica têm inglês sem português; a dica é uma frase curta', () => {
  const tr = D.documento.traducaoEn;
  for (const o of comCampos()) {
    for (const c of o.campos) {
      for (const txt of [c.rotulo, c.dica].filter(Boolean)) {
        const en = PT.test(txt) ? tr[txt] : tr[txt] || txt;
        assert.ok(en, 'sem inglês: ' + txt);
        assert.ok(!PT.test(en), 'inglês com português: ' + en);
      }
      assert.ok(c.dica.length <= 230, o.nome + ' / ' + c.texto + ': ' + c.dica.length + ' caracteres');
      assert.match(c.dica, /\.$/, c.dica);
      assert.ok(!PT.test(c.texto), 'o nome no texto da build fica em inglês: ' + c.texto);
    }
  }
});

test('motor: escolha obrigatória em branco vira aviso; a opcional, não; a linha leva só as preenchidas', () => {
  const e = estadoVazio();
  e.dr = 5;
  e.intensity = ['intensity/ancestral-diversity'];
  e.origem = { id: 'origens/extra', escolha: 'Padrão (tier 2)' };
  e.compras = [
    { id: 'heritages/dragon-heart', campos: { 'forma-de-dragao': '  Serpente   prateada,\n asas de vidro ' } },
    { id: 'heritages/its-alive' },
  ];
  const r = calcular(e, D);
  const avisos = r.avisos.map((a) => a.texto);
  assert.ok(avisos.includes('Dragon Heart: falta a escolha de Primal Element.'), avisos.join('\n'));
  assert.ok(avisos.includes('IT’S ALIVE: falta a escolha de Material e Specialty.'), avisos.join('\n'));
  assert.ok(!avisos.some((x) => /Extra.*falta a escolha/.test(x)), 'a facção ou espécie é opcional');
  const linhas = r.blocos.flatMap((b) => b.linhas);
  const dh = linhas.find((l) => l.nome === 'Dragon Heart');
  assert.deepEqual(dh.campos, [{ chave: 'forma-de-dragao', texto: 'Dragon form', valor: 'Serpente prateada, asas de vidro' }]);
  assert.equal(linhas.find((l) => l.nome === 'IT’S ALIVE').campos, undefined);
  // Com tudo preenchido, o aviso some; a escolha não muda o preço.
  e.compras[0].campos['primal-element'] = 'Fire';
  e.compras[1].campos = { material: 'Gold', specialty: 'Medicine' };
  const r2 = calcular(e, D);
  assert.ok(!r2.avisos.some((a) => /falta a escolha/.test(a.texto)));
  assert.equal(r2.resumo.saldoFinal, r.resumo.saldoFinal);
  assert.equal(tmEn('IT’S ALIVE: falta a escolha de Material e Specialty.'), 'IT’S ALIVE: missing the choice of Material and Specialty.');
});

test('camposPreenchidos e camposQueFaltam seguem a ordem dos dados e ignoram chave que não é da opção', () => {
  const o = op('heritages/ascension');
  assert.deepEqual(camposPreenchidos(o, { 'sacred-beast': 'Wolf', domain: 'Memory', outra: 'x' }).map((c) => c.texto), ['Domain', 'Sacred Beast']);
  assert.deepEqual(camposQueFaltam(o, { domain: ' ' }).map((c) => c.chave), ['domain', 'sacred-beast']);
  assert.deepEqual(camposPreenchidos(o, ['Wolf']), []);
});

function estadoComEscolhas() {
  const e = estadoVazio();
  e.dr = 5;
  e.origem = { id: 'origens/extra', escolha: 'Padrão (tier 2)', campos: { 'faccao-ou-especie': 'Elfo | da floresta' } };
  e.compras = [
    { id: 'heritages/dragon-heart', campos: { 'primal-element': 'Fire', 'forma-de-dragao': 'Serpente prateada; asas de vidro' } },
  ];
  return e;
}

test('texto da build: "escolha Nome: valor" depois do nome, e a importação devolve as escolhas', () => {
  const e = estadoComEscolhas();
  const txt = renderizar(calcular(e, D), D);
  assert.match(txt, /^- Dragon Heart \| escolha Primal Element: Fire \| escolha Dragon form: Serpente prateada; asas de vidro \| custo 60 \| saldo /m);
  assert.match(txt, /^- Extra \[Padrão \(tier 2\)\] \| escolha Faction or species: Elfo \/ da floresta \| custo 2 \| saldo /m);
  const imp = importarEConferir(txt, D);
  assert.deepEqual(imp.diferencas, []);
  assert.deepEqual(imp.estado.compras.find((c) => c.id === 'heritages/dragon-heart').campos, e.compras[0].campos);
  assert.deepEqual(imp.estado.origem.campos, { 'faccao-ou-especie': 'Elfo / da floresta' });
});

test('texto em inglês: "choice Nome: valor", que volta igual', () => {
  const txt = renderizar(calcular(estadoComEscolhas(), D), D, { idioma: 'en' });
  assert.match(txt, /^- Dragon Heart \| choice Primal Element: Fire \| choice Dragon form: Serpente prateada; asas de vidro \| cost 60 \| balance /m);
  const imp = importarEConferir(txt, D);
  assert.deepEqual(imp.diferencas, []);
  assert.equal(imp.estado.compras[0].campos['primal-element'], 'Fire');
});

test('importação: escolha com nome que a opção não tem não é adivinhada, e vira aviso', () => {
  const txt = renderizar(calcular(estadoComEscolhas(), D), D).replace('escolha Primal Element: Fire', 'escolha Cor do fogo: Fire');
  const imp = importarEConferir(txt, D);
  assert.equal(imp.estado.compras[0].campos['primal-element'], undefined);
  assert.match(imp.texto, /\[AVISO\] Escolha desconhecida em Heritage, Dragon Heart: Cor do fogo: Fire\. O Builder não adivinha qual é; escreva de novo no cartão\./);
  assert.equal(tmEn('Escolha desconhecida em Heritage, Dragon Heart: Cor do fogo: Fire. O Builder não adivinha qual é; escreva de novo no cartão.'), 'Unknown choice in Heritage, Dragon Heart: Cor do fogo: Fire. The Builder does not guess which one it is; write it again on the card.');
});

test('origem do parceiro e da equipe: a facção ou espécie do Extra vai e volta', () => {
  const e = estadoVazio();
  e.dr = 5;
  e.intensity = ['intensity/couples-account-cooperative', 'intensity/with-a-little-help-from-my-friends-cooperative'].filter((id) => op(id));
  assert.equal(e.intensity.length, 2);
  e.origem = { id: 'origens/drop-in' };
  e.origemParceiro = { nome: 'Ana', id: 'origens/extra', escolha: 'Padrão (tier 2)', campos: { 'faccao-ou-especie': 'Kitsune' } };
  e.equipe = [{ nome: 'Bruno', id: 'origens/extra', escolha: 'Padrão (tier 2)', campos: { 'faccao-ou-especie': 'Fada' } }];
  const txt = renderizar(calcular(e, D), D);
  assert.match(txt, /^- Extra \[Padrão \(tier 2\)\] \| parceiro Ana \| escolha Faction or species: Kitsune \|/m);
  assert.match(txt, /^- Bruno \| origem Extra \[Padrão \(tier 2\)\] \| escolha Faction or species: Fada$/m);
  const imp = importarEConferir(txt, D);
  assert.deepEqual(imp.estado.origemParceiro.campos, { 'faccao-ou-especie': 'Kitsune' });
  assert.deepEqual(imp.estado.equipe[0].campos, { 'faccao-ou-especie': 'Fada' });
});

test('build de colar: as escolhas entre parênteses na linha, e a da origem numa linha recuada', () => {
  const s = gerarBuildColar(calcular(estadoComEscolhas(), D));
  assert.match(s, /^Dragon Heart \(Primal Element: Fire; Dragon form: Serpente prateada; asas de vidro\) -60 \[/m);
  assert.match(s, /\(Extra, Padrão\) of T2 -2 \[\d+\]\n {2}Faction or species: Elfo \| da floresta$/m);
});

test('o conferidor recusa campo de escolha malformado', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'wcb-campos-'));
  try {
    cpSync(new URL('../dados', import.meta.url), pasta, { recursive: true });
    const arq = join(pasta, 'heritages.json');
    const h = JSON.parse(readFileSync(arq, 'utf8'));
    const dh = h.opcoes.find((o) => o.id === 'heritages/dragon-heart');
    dh.campos[0].texto = 'Primal: Element';
    dh.campos[1].chave = 'primal-element';
    dh.campos[1].cor = 'azul';
    writeFileSync(arq, JSON.stringify(h));
    const erros = validar({ dados: pasta }).erros.map(String);
    for (const re of [/texto sem \| : ; \[ \]/, /campo de escolha repetido: primal-element/, /campos\.cor desconhecido/]) assert.ok(erros.some((x) => re.test(x)), re + '\n' + erros.join('\n'));
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
});

test('interface: caixa de texto por escolha no cartão, na origem e no parceiro, com sugestões e marca "falta escolher"', () => {
  assert.match(fonte, /function camposLivresHtml\(op, valores, attrs, chave\)/);
  assert.match(fonte, /if \(op\.campos\) h\.push\(camposLivresHtml\(op, c\.campos, 'data-a="campo-livre" data-i="' \+ idx \+ '"'/);
  assert.match(fonte, /camposLivresHtml\(op, E\.origem && E\.origem\.campos, 'data-a="origem-campo-livre"'/);
  assert.match(fonte, /camposLivresHtml\(op, o && o\.campos, 'data-a="ox-campo-livre"'/);
  assert.match(fonte, /<datalist id="/);
  assert.match(fonte, /'<textarea rows="3"'/);
  for (const a of ['campo-livre', 'origem-campo-livre', 'ox-campo-livre']) assert.match(fonte, new RegExp("case '" + a + "':"), a);
  // Trocar a origem de outra pessoa leva junto as escolhas da antiga.
  assert.match(fonte, /o\.escolha = '';\n\s+delete o\.campos;/);
  for (const k of ['campo.titulo', 'campo.falta', 'campo.opcional', 'campo.exemplos', 'campo.escreva']) assert.ok(TEXTOS.pt[k] && TEXTOS.en[k], k);
});

test('estilo: as escolhas ocupam a largura do cartão numa coluna que não estoura no celular', () => {
  const sem = css.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(sem, /\.campos-livres \{[^}]*flex: 1 1 100%[^}]*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(sem, /\.campo-livre input, \.campo-livre textarea \{[^}]*width: 100%[^}]*min-width: 0/);
  assert.match(sem, /\.campo-livre input, \.campo-livre textarea \{[^}]*min-height: 40px/);
});
