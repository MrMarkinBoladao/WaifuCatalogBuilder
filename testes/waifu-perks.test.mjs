import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { lerCusto, lerWaifu, partirNomes, lerSuplemento, lerInteractive, lerLiteral } from '../ferramentas/importar-waifu-perks.mjs';
import { carregarDados, montarPagina, waifuPerksDaPagina } from '../ferramentas/montar.mjs';
import { calcular, estadoVazio, aplicarWaifuPerks, waifuPerksDaPessoa, waifuPerkCombina, custoDoWaifuPerk, tierComWaifuPerks } from '../fonte/motor.js';
import { renderizar, importarEConferir } from '../fonte/texto.js';
import { gerarBuildColar } from '../fonte/build-colar.js';
import { importarDoInteractive } from '../fonte/interactive.js';
import { calcularValoresPvp } from '../fonte/pvp.js';
import { definirIdioma, tm } from '../fonte/idiomas.js';
import { dados as dadosBase } from './fixtures/dados-exemplo.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

// Lista pequena com os números do suplemento oficial.
const PERKS = [
  { titulo: 'Darkness', secao: 'Manga', waifu: ['Konjiki no Yami'], obra: 'To Love-Ru', custo: 950, de: 6, para: 10 },
  { titulo: 'Dea est Machina', secao: 'Anime-Original', waifu: ['Iwakura Lain'], obra: 'Serial Experiments Lain', custo: -10, img: 2, de: 4, para: 'X' },
  { titulo: 'Starship Ryo-Ohki', secao: 'Anime-Original', waifu: ['Ryo-Ohki'], obra: 'Tenchi Muyo!', custo: 900, de: 7, para: 10 },
  { titulo: 'Light Hawk Evolution', secao: 'Anime-Original', waifu: ['Hakubi Ryouko'], obra: 'Tenchi Muyo!', custo: -200, img: 2, de: 8, para: 'X', especial: 'Must have Starship Ryo-Ohki', requerNaBuild: ['Starship Ryo-Ohki'] },
  { titulo: 'Striker Fulminata', secao: 'Honkai Impact 3rd', waifu: ['Raiden Mei'], obra: 'Honkai Impact 3rd', custo: 30, de: 5, para: 6 },
  { titulo: 'Herrscher of Thunder', secao: 'Honkai Impact 3rd', waifu: ['Raiden Mei'], obra: 'Honkai Impact 3rd', custo: 150, de: 6, para: 8, requer: ['Striker Fulminata'] },
  { titulo: 'Aedes Vesta', secao: 'Light Novels', waifu: ['Hestia'], obra: 'Danmachi', custo: 50 },
  { titulo: 'Nameless Red Devil', secao: 'Nasuverse DLC: Mainline Fate', waifu: ['Tohsaka Rin', 'Tohsaka Sakura'], obra: 'Nasuverse', custo: 80, de: [5, 6], para: 7, opcoes: [{ rotulo: 'Sakura', custo: 80 }, { rotulo: 'Rin', custo: 50 }] },
  { titulo: 'The Girl in the Tower', secao: 'Western Animation, Comics, Literature', waifu: ['Salem'], obra: 'RWBY', custo: -50, de: 7, para: 6 },
];
const dados = { ...dadosBase, waifuPerks: PERKS };

const cp = (nome, tier, waifuPerks, extra) => ({ nome, obra: '', tier, entrada: 'compra', papel: 'companion', estado: 'no séquito', waifuPerks, ...extra });
const estadoCom = (...companions) => {
  const e = estadoVazio();
  e.mundo = 'Mundo';
  e.dr = 1;
  e.companions = companions;
  return e;
};
// a dívida do saldo não interessa aqui: só os avisos dos Waifu Perks
const avisosDe = (r, etq) => r.avisos.filter((a) => a.etiqueta === etq && !/^Saldo final negativo/.test(a.texto)).map((a) => a.texto);

// ---------------------------------------------------------------------------
// Importador (ferramentas/importar-waifu-perks.mjs)

test('lerCusto: créditos, devolução, IMG, tiers e preço por pessoa', () => {
  assert.deepEqual(
    { ...lerCusto('950 (T6 → T10)'), custoTexto: undefined },
    { custoTexto: undefined, custo: 950, img: 0, reembolso: 0, de: 6, para: 10 },
  );
  const x = lerCusto('2 IMG, -200 credit refund (T8 → TX)');
  assert.equal(x.custo, -200);
  assert.equal(x.img, 2);
  assert.equal(x.de, 8);
  assert.equal(x.para, 'X');
  assert.equal(lerCusto('10 IMG, -1000 credit refund (T10 → TZ)').para, 'Z');
  assert.equal(lerCusto('-8 refund (T4 → T2)').custo, -8);
  assert.equal(lerCusto('250').para, null);
  assert.equal(lerCusto('100 (→ T8)').para, 8);
  assert.deepEqual(lerCusto('5 IMG, -150 credit refund (T6 and T7 → TY)').de, [6, 7]);
  assert.equal(lerCusto('2 IMG, -220 credit refund (T8+ → TX)').deOuMais, true);
  assert.deepEqual(lerCusto('80 (Sakura) or 50 (Rin) (T5 or T6 → T7)').opcoes, [{ rotulo: 'Sakura', custo: 80 }, { rotulo: 'Rin', custo: 50 }]);
  assert.deepEqual(lerCusto('2 IMG, -50 (Leylah) or -100 (Dreamseeker) credit refund (T6 or T7 → TX)').opcoes.map((o) => o.custo), [-50, -100]);
  assert.equal(lerCusto('120 (T6 + Ortinax → T8)').de, 6);
});

test('lerWaifu e partirNomes: obra no último parêntese, nomes fora de parênteses', () => {
  assert.deepEqual(lerWaifu('Yatogami Tohka (Spiritual Inversion) (Date A Live)').waifu, ['Yatogami Tohka (Spiritual Inversion)']);
  assert.equal(lerWaifu('Yatogami Tohka (Spiritual Inversion) (Date A Live)').obra, 'Date A Live');
  assert.deepEqual(lerWaifu('Falfa and Shalsha (Killing Slimes for 300 Years)').waifu, ['Falfa', 'Shalsha']);
  assert.deepEqual(lerWaifu('Amagi (BC), Amagi (CV) (Azur Lane)').waifu, ['Amagi (BC)', 'Amagi (CV)']);
  // nas seções de DLC o parêntese é a versão da pessoa, e a obra vem da seção
  const h = lerWaifu('Raiden Mei (Striker Fulminata)', 'Honkai Impact 3rd');
  assert.deepEqual(h.waifu, ['Raiden Mei (Striker Fulminata)']);
  assert.equal(h.obra, 'Honkai Impact 3rd');
  assert.deepEqual(partirNomes('Artoria (Saber, Lancer), Rin & Sakura'), ['Artoria (Saber, Lancer)', 'Rin', 'Sakura']);
});

const SUPLEMENTO = [
  'Contents', 'Generic Waifu Perks 12', 'Anime-Original 14', '',
  'Waifu Perks', 'Texto de abertura.', 'Generic Waifu Perks', 'Algum Perk', 'Cost: 50', 'Descrição.', '',
  'Anime-Original', 'Starship Ryo-Ohki', 'Waifu: Ryo-Ohki (Tenchi Muyo!)', 'Cost: 900 (T7 → T10)', 'Descrição.',
  'Light Hawk Evolution', 'Waifu: Hakubi Ryouko (Tenchi Muyo!)', 'Cost: 2 IMG, -200 credit refund (T8 → TX)', 'Special: Must have Starship Ryo-Ohki', 'Descrição.',
  'Manga', 'Darkness', 'Waifu: Konjiki no Yami (To Love-Ru)', 'Cost: 950 (T6 → T10)', 'Descrição.',
  'Honkai Impact 3rd', 'Striker Fulminata', 'Waifu: Raiden Mei', 'Cost: 30 (T5 → T6)', 'Descrição.',
  'Herrscher of Thunder', 'Waifu: Raiden Mei (Striker Fulminata)', 'Cost: 150 (T6 → T8)', 'Descrição.',
  'Nasuverse DLC: Grand Order', 'Storm Border', 'Source: Nasuverse', 'Requires: Gran Cavallo/Leonardo da Vinci (Rider)', 'Cost: 125', 'Descrição.',
  'Setting-Specific Rules', 'Cost: 1',
].join('\n');

test('lerSuplemento: só os perks específicos, com pré-requisitos ligados', () => {
  const { perks, avisos } = lerSuplemento(SUPLEMENTO);
  assert.deepEqual(avisos, []);
  assert.deepEqual(perks.map((p) => p.titulo), ['Starship Ryo-Ohki', 'Light Hawk Evolution', 'Darkness', 'Striker Fulminata', 'Herrscher of Thunder', 'Storm Border']);
  const d = perks.find((p) => p.titulo === 'Darkness');
  assert.equal(d.secao, 'Manga');
  assert.equal(d.custo, 950);
  assert.equal(d.para, 10);
  assert.deepEqual(perks.find((p) => p.titulo === 'Light Hawk Evolution').requerNaBuild, ['Starship Ryo-Ohki']);
  const h = perks.find((p) => p.titulo === 'Herrscher of Thunder');
  assert.deepEqual(h.requer, ['Striker Fulminata']);
  assert.deepEqual(h.waifu, ['Raiden Mei']);
  assert.deepEqual(perks.find((p) => p.titulo === 'Storm Border').waifu, ['Gran Cavallo', 'Leonardo da Vinci (Rider)']);
  // nenhum texto de descrição vai para os dados
  assert.ok(!JSON.stringify(perks).includes('Descrição'));
});

test('lerSuplemento recusa um texto sem a lista de perks específicos', () => {
  assert.throws(() => lerSuplemento('Waifu Perks\nGeneric Waifu Perks\nNada'), /Specific Waifu Perks/);
});

test('lerInteractive lê os objetos literais sem executar nada', () => {
  const js = 'x=[{uid:"abc",title:"Darkness",from:"To Love-Ru",waifu:["Konjiki no Yami"],waifuUID:["q"],tier:10,image:"a",cost:1e3,discount:50,costT:0,desc:`a "b"`,whitelist:[]},' +
    '{uid:"d2",dlc:"Alguém",title:"Coisa",from:"Obra",waifu:["A","B"],tier:12,cost:0,discount:200,costT:5,desc:"z",whitelist:[]},' +
    '{uid:"ev",title:"Mal",from:"O",waifu:[alert(1)],tier:1}],va=[{uid:"grbul",title:"Outro"}]';
  const { perks } = lerInteractive(js);
  assert.deepEqual(perks.map((p) => p.titulo), ['Darkness', 'Coisa']);
  assert.equal(perks[0].custo, 1000);
  assert.equal(perks[0].reembolso, 50);
  assert.equal(perks[1].para, 'Y');
  assert.equal(perks[1].img, 5);
  assert.equal(perks[1].dlc, 'Alguém');
  assert.throws(() => lerLiteral('{a:`${x}`}', 0), /expressão/);
});

// ---------------------------------------------------------------------------
// Dados reais

test('dados/banco/waifu-perks.json: a lista oficial tem Darkness (950, T6 → T10) e todo perk tem pessoa e custo', () => {
  const arq = JSON.parse(readFileSync(join(raiz, 'dados', 'banco', 'waifu-perks.json'), 'utf8'));
  assert.ok(arq.oficial.length >= 150, 'lista oficial curta: ' + arq.oficial.length);
  assert.ok(arq.interactive.length >= 100, 'lista do Interactive curta: ' + arq.interactive.length);
  const d = arq.oficial.find((p) => p.titulo === 'Darkness');
  assert.equal(d.custo, 950);
  assert.equal(d.de, 6);
  assert.equal(d.para, 10);
  assert.deepEqual(d.waifu, ['Konjiki no Yami']);
  for (const p of arq.oficial) {
    assert.ok(p.waifu.length, 'sem pessoa: ' + p.titulo);
    assert.equal(typeof p.custo, 'number', 'sem custo: ' + p.titulo);
  }
  const titulos = new Set(arq.oficial.map((p) => p.titulo));
  for (const p of arq.oficial) for (const r of [...(p.requer || []), ...(p.requerNaBuild || [])]) assert.ok(titulos.has(r), p.titulo + ' pede ' + r + ', que não está na lista');
});

test('a página leva só a lista oficial, sem o texto do custo e sem a lista do Interactive', () => {
  const D = carregarDados();
  assert.ok(D.waifuPerks.length >= 150);
  for (const p of D.waifuPerks) {
    assert.equal(p.custoTexto, undefined);
    assert.equal(p.waifuTexto, undefined);
  }
  assert.deepEqual(waifuPerksDaPagina(null), []);
  const html = montarPagina(D);
  assert.ok(html.includes('"titulo":"Darkness"'));
  assert.ok(!html.includes('"interactive":['));
});

test('dados reais: Konjiki no Yami T6 comprada com Darkness fica T10 e paga 950', () => {
  const D = carregarDados();
  assert.deepEqual(waifuPerksDaPessoa(D, 'Konjiki no Yami').map((p) => p.titulo), ['Darkness']);
  const r = calcular(estadoCom(cp('Konjiki no Yami', 6, ['Darkness'], { obra: 'To Love-Ru' })), D);
  const l = r.blocos.find((b) => b.categoria === 'waifu-perks').linhas[0];
  assert.equal(l.custo, 950);
  assert.equal(l.para, 10);
  assert.equal(r.blocos.find((b) => b.categoria === 'companions').linhas[0].tierFinal, 10);
  assert.deepEqual(avisosDe(r, 'ERRO'), []);
});

// ---------------------------------------------------------------------------
// Motor

test('waifuPerkCombina: nome em qualquer ordem, com ou sem a versão entre parênteses', () => {
  const d = PERKS[0];
  assert.ok(waifuPerkCombina(d, 'Konjiki no Yami'));
  assert.ok(waifuPerkCombina(d, 'Yami Konjiki no'));
  assert.ok(!waifuPerkCombina(d, 'Lala Satalin Deviluke'));
  assert.ok(waifuPerkCombina(PERKS[4], 'Raiden Mei (Herrscher of Thunder)'));
  assert.ok(!waifuPerkCombina(d, ''));
});

test('motor: o perk soma no saldo, muda o tier e entra no bloco Waifu Perks depois de Companions', () => {
  const r = calcular(estadoCom(cp('Konjiki no Yami', 6, ['Darkness'])), dados);
  const cats = r.blocos.map((b) => b.categoria);
  assert.equal(cats.indexOf('waifu-perks'), cats.indexOf('companions') + 1);
  const b = r.blocos.find((x) => x.categoria === 'waifu-perks');
  assert.deepEqual(b.subtotal, { gastos: 950, ganhos: 0 });
  assert.equal(b.linhas[0].de, 6);
  assert.equal(b.linhas[0].para, 10);
  assert.equal(r.conferencia.gastos, 50 + 950);
  assert.equal(r.conferencia.saldoFinal, r.conferencia.budgetInicial - 1000);
  assert.equal(r.blocos.find((x) => x.categoria === 'companions').linhas[0].tierFinal, 10);
});

test('motor: perk que leva a X cobra IMG e devolve créditos de quem foi comprada', () => {
  const r = calcular(estadoCom(cp('Iwakura Lain', 4, ['Dea est Machina'])), dados);
  const l = r.blocos.find((x) => x.categoria === 'waifu-perks').linhas[0];
  assert.equal(l.custo, -10);
  assert.equal(l.custoImg, 2);
  assert.equal(r.conferencia.img.gastos, 2);
  assert.equal(r.conferencia.ganhos, 10);
  assert.equal(r.blocos.find((x) => x.categoria === 'companions').linhas[0].tierFinal, 'X');
});

test('motor: quem não foi comprada com créditos não recebe a devolução do perk', () => {
  const r = calcular(estadoCom(cp('Salem', 7, ['The Girl in the Tower'], { entrada: 'captura' })), dados);
  const l = r.blocos.find((x) => x.categoria === 'waifu-perks').linhas[0];
  assert.equal(l.custo, 0);
  assert.equal(l.semDevolucao, true);
  assert.equal(l.devolucao, 50);
  const comprada = calcular(estadoCom(cp('Salem', 7, ['The Girl in the Tower'])), dados);
  assert.equal(comprada.blocos.find((x) => x.categoria === 'waifu-perks').linhas[0].custo, -50);
});

test('motor: pré-requisito na mesma pessoa e em alguém do séquito', () => {
  let r = calcular(estadoCom(cp('Raiden Mei', 5, ['Herrscher of Thunder'])), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /Herrscher of Thunder pede Striker Fulminata antes/.test(t)));
  r = calcular(estadoCom(cp('Raiden Mei', 5, ['Striker Fulminata', 'Herrscher of Thunder'])), dados);
  assert.deepEqual(avisosDe(r, 'ERRO'), []);
  assert.equal(r.blocos.find((x) => x.categoria === 'companions').linhas[0].tierFinal, 8);
  assert.equal(r.blocos.find((x) => x.categoria === 'waifu-perks').subtotal.gastos, 180);
  r = calcular(estadoCom(cp('Hakubi Ryouko', 8, ['Light Hawk Evolution'])), dados);
  assert.ok(avisosDe(r, 'ERRO').some((t) => /pede Starship Ryo-Ohki em alguém do séquito/.test(t)));
  r = calcular(estadoCom(cp('Hakubi Ryouko', 8, ['Light Hawk Evolution']), cp('Ryo-Ohki', 7, ['Starship Ryo-Ohki'])), dados);
  assert.deepEqual(avisosDe(r, 'ERRO'), []);
});

test('motor: perk de outra pessoa, tier de partida diferente, repetido e desconhecido', () => {
  const r = calcular(estadoCom(cp('Lala', 5, ['Darkness', 'Darkness', 'Nada Disso'])), dados);
  const av = avisosDe(r, 'AVISO');
  assert.ok(av.some((t) => /Darkness é de Konjiki no Yami \(To Love-Ru\); confira/.test(t)));
  assert.ok(av.some((t) => /Darkness parte do tier 6, e a pessoa está no tier 5/.test(t)));
  const er = avisosDe(r, 'ERRO');
  assert.ok(er.some((t) => /Darkness comprado duas vezes/.test(t)));
  assert.ok(er.some((t) => /Waifu Perk desconhecido \(Nada Disso\)/.test(t)));
  assert.equal(r.blocos.find((x) => x.categoria === 'waifu-perks').linhas.length, 1);
});

test('motor: preço por pessoa e perk sem mudança de tier', () => {
  const p = PERKS.find((x) => x.titulo === 'Nameless Red Devil');
  assert.equal(custoDoWaifuPerk(p, 'Tohsaka Rin').custo, 50);
  assert.equal(custoDoWaifuPerk(p, 'Tohsaka Sakura').custo, 80);
  const r = aplicarWaifuPerks(cp('Tohsaka Rin', 6, ['Nameless Red Devil']), dados);
  assert.equal(r.linhas[0].custo, 50);
  assert.equal(r.tierFinal, 7);
  assert.deepEqual(r.avisos, []);
  const h = aplicarWaifuPerks(cp('Hestia', 5, ['Aedes Vesta']), dados);
  assert.equal(h.tierFinal, 5);
  assert.equal(h.linhas[0].custo, 50);
  assert.equal(tierComWaifuPerks(cp('Konjiki no Yami', 6, ['Darkness']), dados), 10);
  assert.equal(tierComWaifuPerks(cp('Konjiki no Yami', 6), dados), 6);
});

test('motor: venda de quem tem perk é pelo tier final, sem aviso', () => {
  const r = calcular(estadoCom(cp('Konjiki no Yami', 6, ['Darkness'], { estado: 'vendida' })), dados);
  const sem = calcular(estadoCom(cp('Konjiki no Yami', 10, [], { estado: 'vendida' })), dados);
  const venda = (x) => x.blocos.find((b) => b.categoria === 'companions').linhas.find((l) => l.nome === 'Konjiki no Yami').venda;
  assert.equal(venda(r), venda(sem));
  assert.ok(!avisosDe(r, 'AVISO').some((t) => /a venda foi calculada/.test(t)));
});

test('PvP: o tier do passo 1a já conta o Waifu Perk', () => {
  const e = estadoCom(cp('Konjiki no Yami', 6, ['Darkness']));
  const r = calcular(e, dados);
  const v = calcularValoresPvp(r, e, dados);
  const m = v.membros.find((x) => x.nome === 'Konjiki no Yami');
  assert.equal(m.tier1a, 10);
});

// ---------------------------------------------------------------------------
// Texto da build (wcb/1), build para colar e importação do Interactive

test('wcb/1: bloco Waifu Perks e tier-final na companion, e a importação devolve os perks', () => {
  const e = estadoCom(cp('Konjiki no Yami', 6, ['Darkness'], { obra: 'To Love-Ru' }), cp('Iwakura Lain', 4, ['Dea est Machina'], { entrada: 'captura' }));
  const r = calcular(e, dados);
  const txt = renderizar(r, e, dados);
  assert.match(txt, /\| tier 6 \| entrada compra \|.*\| tier-final 10 \|/);
  assert.match(txt, /## Waifu Perks\n- Darkness \| companion Konjiki no Yami \| tier 6 > 10 \| custo 950 \| saldo -?\d+\n- Dea est Machina \| companion Iwakura Lain \| tier 4 > X \| custo-img 2 \| sem-devolucao 10 \| saldo -?\d+\nSubtotal: 950/);
  const de = importarEConferir(txt, dados);
  assert.deepEqual(de.estado.companions.map((c) => c.waifuPerks), [['Darkness'], ['Dea est Machina']]);
  assert.equal(renderizar(calcular(de.estado, dados), de.estado, dados), txt);
});

test('wcb/1: devolução sai como "devolucao N" e o subtotal mostra os ganhos', () => {
  const e = estadoCom(cp('Salem', 7, ['The Girl in the Tower']));
  const txt = renderizar(calcular(e, dados), e, dados);
  assert.match(txt, /- The Girl in the Tower \| companion Salem \| tier 7 > 6 \| devolucao 50 \| saldo/);
  assert.match(txt, /## Waifu Perks\n.*\nSubtotal: gastos 0, ganhos 50/);
});

test('build para colar: "with Specific Waifu Perk" na companion e a seção Waifu Perks como no BuildFix', () => {
  const e = estadoCom(cp('Konjiki no Yami', 6, ['Darkness'], { obra: 'To Love-Ru' }), cp('Hakubi Ryouko', 8, ['Light Hawk Evolution']), cp('Ryo-Ohki', 7, ['Starship Ryo-Ohki']));
  const r = calcular(e, dados);
  const txt = gerarBuildColar(r, e, dados);
  assert.match(txt, /^Konjiki no Yami\(T6\)\[buy\] from To Love-Ru with Specific Waifu Perk Darkness \[T10\] -50 \[-?\d+\]$/m);
  assert.match(txt, /^Waifu Perks\nDarkness\(T10\) \[Konjiki no Yami\] -950 \[-?\d+\]\nLight Hawk Evolution\(TX\) \[Hakubi Ryouko\] \+200 refund -2 IMG \[-?\d+\]$/m);
});

test('Interactive: o perk da linha da companion e o do bloco Waifu Perks vão para a companion', () => {
  const txt = [
    'Starting World: To Love-Ru', 'Starting budget 1100',
    'Waifu Perks', 'Darkness -950 [100]', 'Dea est Machina(TX) [Iwakura Lain] -2 IMG [100]', 'Clan Sacrifice -0 [100]',
    'Companions bought [50]',
    'Konjiki no Yami(T6)[buy] from To Love-Ru with Specific Waifu Perk Darkness [T10]',
    'Iwakura Lain(T4)[buy] from Serial Experiments Lain',
    'Tohsaka Rin(T6)[buy] from Fate with Specific Waifu Perk Coisa da DLC [T9]',
  ].join('\n');
  const r = importarDoInteractive(txt, dados);
  assert.deepEqual(r.estado.companions.map((c) => [c.nome, c.waifuPerks]), [['Konjiki no Yami', ['Darkness']], ['Iwakura Lain', ['Dea est Machina']], ['Tohsaka Rin', undefined]]);
  assert.deepEqual(r.fora.map((f) => f.texto), ['Specific Waifu Perk Coisa da DLC (Tohsaka Rin)', 'Clan Sacrifice -0 [100]']);
  assert.equal(r.trazidas.filter((x) => /^Waifu Perk Darkness/.test(x.para)).length, 1);
});

test('avisos dos Waifu Perks em inglês', () => {
  definirIdioma('en');
  try {
    assert.equal(tm('Companion Lala: Darkness parte do tier 6, e a pessoa está no tier 5.'), 'Companion Lala: Darkness starts from tier 6, and this person is tier 5.');
    assert.equal(tm('Companion Rin: Rex Miroir parte do tier 7 ou 8, e a pessoa está no tier 6.'), 'Companion Rin: Rex Miroir starts from tier 7 or 8, and this person is tier 6.');
    assert.equal(tm('Companion Mei: Herrscher of Thunder pede Striker Fulminata antes, na mesma pessoa.'), 'Companion Mei: Herrscher of Thunder needs Striker Fulminata first, on the same person.');
    assert.equal(tm('Companion Lala: Darkness é de Konjiki no Yami (To Love-Ru); confira se é a mesma pessoa.'), 'Companion Lala: Darkness is for Konjiki no Yami (To Love-Ru); check that it is the same person.');
  } finally {
    definirIdioma('pt');
  }
});
