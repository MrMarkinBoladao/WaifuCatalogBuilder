import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular, normalizarNome } from '../fonte/motor.js';
import { exportarTexto, importarTexto } from '../fonte/texto.js';
import { contextoDasMissoes, gerarOfertas, situacaoDasMissoes, podeAceitarOferta, missaoDaOferta, LIMITES_MISSAO } from '../fonte/missoes-gerador.js';
import { estadoMedio } from './exemplos.mjs';
import { carregarDados } from '../ferramentas/montar.mjs';

const D = carregarDados();

// Build depois do chargen, com saldo positivo, num mundo da planilha e com uma companion do mesmo mundo.
function base(mudar) {
  const e = estadoMedio();
  e.chargenEncerrado = true;
  e.mundo = 'Fate';
  e.condicao = '';
  e.dr = 6;
  e.intensity = e.intensity.filter((id) => id !== 'intensity/interesting-times');
  e.ajustes = [{ descricao: 'Caixa', valor: 2000 }];
  e.companions.push({ nome: 'Artoria Pendragon', obra: 'Fate', tier: 8, entrada: 'compra', papel: 'companion' });
  if (mudar) mudar(e);
  return e;
}
const ctxDe = (e) => contextoDasMissoes(e, calcular(e, D), D);
function muitas(e, n = 60, idioma = 'pt') {
  const ctx = ctxDe(e);
  const out = [];
  for (let s = 1; s <= n; s++) out.push(...gerarOfertas(ctx, { semente: s, idioma }));
  return { ctx, ofertas: out };
}

test('gerador: nada no chargen nem durante uma invasão ativa', () => {
  const e = base((x) => { x.chargenEncerrado = false; });
  const ctx = ctxDe(e);
  assert.equal(situacaoDasMissoes(ctx, null).motivo, 'chargen');
  assert.deepEqual(gerarOfertas(ctx, { semente: 3 }), []);
  const inv = base((x) => { x.batalhasPvp = [{ nome: 'Ataque', tipo: 'invadido', resultado: 'andamento' }]; });
  const ci = ctxDe(inv);
  assert.equal(situacaoDasMissoes(ci, null).motivo, 'invasao');
  assert.deepEqual(gerarOfertas(ci, { semente: 3 }), []);
  const fim = base((x) => { x.batalhasPvp = [{ nome: 'Ataque', tipo: 'invadido', resultado: 'vitoria' }]; });
  assert.equal(gerarOfertas(ctxDe(fim), { semente: 3 }).length, LIMITES_MISSAO.disponiveis);
});

test('gerador: até 9 missões, todas com escopo, categoria, local, objetivo, recompensa e condição, nos tetos', () => {
  const { ofertas } = muitas(base());
  assert.ok(ofertas.length >= 9 * 50);
  for (const o of ofertas) {
    assert.ok(['quick', 'standard', 'grand'].includes(o.escopo));
    assert.ok(o.categoria && o.local && o.nome);
    const principais = o.objetivos.filter((x) => x.extra == null);
    const extras = o.objetivos.filter((x) => x.extra != null);
    assert.ok(principais.length >= 1, 'objetivo principal');
    assert.ok(o.condicoes.length >= 1, 'pelo menos uma condição');
    assert.ok(o.creditos > 0 || o.itens.length === 1, 'créditos ou item');
    const teto = LIMITES_MISSAO.teto[o.escopo];
    if (o.escopo === 'quick') { assert.equal(principais.length, 1); assert.ok(extras.length <= 3); }
    if (o.escopo === 'standard') { assert.ok(principais.length <= 3); assert.ok(extras.length <= 5); }
    if (o.escopo === 'grand') { assert.ok(principais.length <= 10); assert.ok(extras.length <= 20); }
    const c = o.condicoes.join(' ');
    assert.ok(!(/^Sem rastro/m.test(o.condicoes.join('\n')) && /Coleta:/.test(c)), 'sem rastro e coleta juntos');
    assert.ok(!(/faça você mesmo/.test(c) && /(Sem envolvimento|Nerf:|Coleta:)/.test(c)), 'só você com séquito');
    assert.ok(o.condicoes.filter((x) => /^(Prazo fixo|Hora marcada|Corrida)/.test(x)).length <= 1, 'um prazo só');
    const bonus = extras.reduce((a, x) => a + x.extra, 0);
    assert.equal(bonus, o.bonusMaximo);
    if (teto != null) assert.ok(o.creditos + bonus <= teto, o.escopo + ' passou do teto: ' + (o.creditos + bonus));
  }
  for (let s = 1; s <= 20; s++) assert.ok(gerarOfertas(ctxDe(base()), { semente: s }).length <= LIMITES_MISSAO.disponiveis);
});

test('gerador: a mesma semente dá a mesma lista', () => {
  const ctx = ctxDe(base());
  assert.deepEqual(gerarOfertas(ctx, { semente: 42 }), gerarOfertas(ctx, { semente: 42 }));
  assert.notDeepEqual(gerarOfertas(ctx, { semente: 42 }), gerarOfertas(ctx, { semente: 43 }));
});

test('gerador: Quick só em mundo acessível (ou paralelo); Standard e Grand podem ir a mundos novos', () => {
  const { ofertas } = muitas(base((e) => { e.mundosVisitados = [{ mundo: 'Naruto', condicao: '', dr: 5 }]; }));
  const quick = ofertas.filter((o) => o.escopo === 'quick');
  assert.ok(quick.length);
  for (const o of quick) {
    assert.equal(o.mundoNovo, false);
    assert.ok(/^(Fate|Naruto)\b/.test(o.local), o.local);
  }
  assert.ok(ofertas.some((o) => o.escopo !== 'quick' && o.mundoNovo), 'Standard/Grand em mundo novo');
  assert.ok(ofertas.filter((o) => o.mundoNovo).every((o) => !/^(Fate|Naruto)\b/.test(o.local)));
  // Concluir Standard ou Grand num mundo acessível abre um mundo novo.
  assert.ok(ofertas.filter((o) => !o.mundoNovo && o.escopo !== 'quick').every((o) => o.abreMundo));
  // Open Exploration: Quick em mundos novos também.
  const aberta = muitas(base((e) => { e.intensity.push('intensity/open-exploration'); })).ofertas;
  assert.ok(aberta.some((o) => o.escopo === 'quick' && o.mundoNovo));
});

test('gerador: Limited Exploration só manda a mundo novo na missão obrigatória de devedor', () => {
  const lim = muitas(base((e) => { e.intensity.push('intensity/limited-exploration'); })).ofertas;
  assert.ok(lim.every((o) => !o.mundoNovo));
  const devedor = muitas(base((e) => { e.intensity.push('intensity/limited-exploration'); e.ajustes = [{ descricao: 'Perda', valor: -5000 }]; })).ofertas;
  assert.ok(devedor.some((o) => o.obrigatoria && o.mundoNovo));
  assert.ok(devedor.filter((o) => o.mundoNovo).every((o) => o.obrigatoria));
});

test('gerador: devedor recebe missão obrigatória e nenhuma compra recomendada', () => {
  const { ctx, ofertas } = muitas(base((e) => { e.ajustes = [{ descricao: 'Perda', valor: -5000 }]; }), 30);
  assert.ok(ctx.divida);
  for (let s = 1; s <= 30; s++) assert.ok(gerarOfertas(ctx, { semente: s }).some((o) => o.obrigatoria));
  assert.ok(ofertas.every((o) => !o.recomendada));
  assert.ok(ofertas.filter((o) => o.obrigatoria).every((o) => o.escopo !== 'quick'));
});

test('gerador: compra recomendada não passa do saldo mais o valor dos objetivos', () => {
  const { ctx, ofertas } = muitas(base((e) => { e.ajustes = [{ descricao: 'Pouco', valor: 200 }]; }), 120);
  assert.ok(ctx.saldo >= 0 && ctx.saldo < 200, String(ctx.saldo));
  const recs = ofertas.filter((o) => o.recomendada);
  assert.ok(recs.length);
  for (const o of recs) {
    assert.ok(!ctx.idsComprados.has(o.recomendada.id));
    const valorItem = o.itens.length ? 1000 : 0; // teto folgado para item
    assert.ok(o.recomendada.custo <= Math.max(0, ctx.saldo) + o.creditos + valorItem, o.recomendada.nome);
  }
});

test('gerador: uma Grand por vez e até 3 aceitas', () => {
  const comGrand = base((e) => { e.missoes = [{ nome: 'Saga', escopo: 'grand', situacao: 'andamento', creditos: 900 }]; });
  const { ctx, ofertas } = muitas(comGrand, 40);
  assert.ok(ctx.grandAberta);
  assert.ok(ofertas.every((o) => o.escopo !== 'grand'));
  assert.equal(podeAceitarOferta(ctx, { escopo: 'grand' }).motivo, 'grand');
  assert.ok(podeAceitarOferta(ctx, { escopo: 'quick' }).ok);
  const cheio = ctxDe(base((e) => { e.missoes = [1, 2, 3].map((k) => ({ nome: 'M' + k, escopo: 'quick', situacao: 'andamento', creditos: 10 })); }));
  assert.equal(podeAceitarOferta(cheio, { escopo: 'quick' }).motivo, 'cheio');
  const sit = situacaoDasMissoes(cheio, { trocas: 0, ofertas: [] });
  assert.equal(sit.vagas, 0);
  assert.equal(sit.podeTrocar, false, 'sem vaga livre não troca a lista');
  const tres = situacaoDasMissoes(ctxDe(base()), { trocas: 3, ofertas: [] });
  assert.equal(tres.podeTrocar, false, 'só 3 trocas por dia');
});

test('gerador: itens de recompensa respeitam as Intensities; heritage de Mantling atende ao requisito', () => {
  const { ofertas } = muitas(base(), 120);
  const ix = { porId: new Map(Object.values(D.categorias).flatMap((c) => c.opcoes).map((o) => [o.id, o])) };
  const itens = ofertas.flatMap((o) => o.itens.map((it) => ({ o, it })));
  assert.ok(itens.some(({ it }) => it.tipo === 'companion'));
  assert.ok(itens.some(({ it }) => it.tipo === 'perk'));
  for (const { o, it } of itens) {
    if (it.tipo === 'companion') { assert.ok(it.nome && it.tier != null); continue; }
    const op = ix.porId.get(it.id);
    assert.ok(op, it.id);
    if (op.categoria === 'heritages') assert.equal(o.categoria, 'Mantling');
  }
  const banidas = muitas(base((e) => { e.intensity.push('intensity/heritages-banned'); }), 120).ofertas;
  assert.ok(banidas.every((o) => o.itens.every((it) => !String(it.id || '').startsWith('heritages/'))));
  const semBindings = muitas(base((e) => { e.intensity.push('intensity/no-bindings'); }), 80).ofertas;
  assert.ok(semBindings.every((o) => o.objetivos.every((x) => !/^Capturar todos/.test(x.texto)) && o.condicoes.every((c) => !/^Coleta/.test(c))));
});

test('gerador: template de Mantling continua valendo com No Templates (recompensa de missão)', () => {
  const e = base((x) => { x.intensity.push('intensity/no-templates'); });
  const ofertas = muitas(e, 200).ofertas;
  const ts = ofertas.find((o) => o.itens.some((it) => it.id === 'outros-perks/template-stacking-i'));
  assert.ok(ts, 'Template Stacking aparece como recompensa');
  const m = missaoDaOferta(ts);
  m.situacao = 'concluida';
  e.missoes = [m];
  const R = calcular(e, D);
  assert.ok(!R.avisos.some((a) => a.etiqueta === 'ERRO' && /No Templates/.test(a.texto)), JSON.stringify(R.avisos));
});

test('gerador: missão aceita guarda objetivos e condições; extras feitos pagam o bônus na conclusão; texto ida e volta', () => {
  const e = base();
  const ofertas = gerarOfertas(ctxDe(e), { semente: 9 });
  const o = ofertas.find((x) => x.objetivos.some((y) => y.extra > 0) && x.creditos > 0 && !x.itens.length);
  assert.ok(o);
  const m = missaoDaOferta(o);
  assert.equal(m.situacao, 'andamento');
  assert.equal(m.creditos, o.creditos);
  assert.deepEqual(m.condicoes, o.condicoes);
  const k = m.objetivos.findIndex((y) => y.extra > 0);
  m.objetivos[k].feito = true;
  e.missoes = [m];
  let l = calcular(e, D).blocos.find((b) => b.categoria === 'missoes').linhas[0];
  assert.equal(l.ganho, 0, 'em andamento não paga');
  m.situacao = 'concluida';
  l = calcular(e, D).blocos.find((b) => b.categoria === 'missoes').linhas[0];
  assert.equal(l.ganho, o.creditos + m.objetivos[k].extra);
  const txt = exportarTexto(e, D);
  const imp = importarTexto(txt, D);
  const volta = imp.estado.missoes[0];
  assert.equal(exportarTexto(imp.estado, D), txt);
  assert.equal(volta.creditos, m.creditos);
  assert.deepEqual(volta.condicoes, m.condicoes);
  assert.deepEqual(volta.objetivos.map((x) => [x.texto, x.extra, !!x.feito]), m.objetivos.map((x) => [x.texto, x.extra, !!x.feito]));
  const l2 = calcular({ ...e, missoes: [volta] }, D).blocos.find((b) => b.categoria === 'missoes').linhas[0];
  assert.equal(l2.ganho, l.ganho);
});

test('gerador: missão obrigatória volta do texto marcada; inglês gera texto em inglês', () => {
  const e = base((x) => { x.ajustes = [{ descricao: 'Perda', valor: -5000 }]; });
  const o = gerarOfertas(ctxDe(e), { semente: 5 }).find((x) => x.obrigatoria);
  e.missoes = [missaoDaOferta(o)];
  const volta = importarTexto(exportarTexto(e, D), D).estado.missoes[0];
  assert.equal(volta.obrigatoria, true);
  assert.equal(volta.situacao, 'andamento');
  const en = gerarOfertas(ctxDe(base()), { semente: 5, idioma: 'en' });
  assert.ok(en.every((x) => x.condicoes.every((c) => !/[ãçõ]/.test(c))));
  assert.ok(en.some((x) => x.condicoes.some((c) => /Time Limit|Leave no trace|Inside Context|Nerf|Forage|Surprise|retinue|disabled/.test(c))));
});

test('gerador: personagens do mundo da missão viram alvos, sem repetir quem já está no séquito', () => {
  const { ofertas } = muitas(base(), 40);
  const doFate = ofertas.filter((o) => /^Fate\b/.test(o.local));
  assert.ok(doFate.length);
  assert.ok(ofertas.every((o) => !o.itens.some((it) => it.tipo === 'companion' && normalizarNome(it.nome) === normalizarNome('Artoria Pendragon'))));
  assert.ok(doFate.some((o) => o.objetivos.some((x) => /Tohsaka|Matou|Emiya|Sakura|Rin|Saber|Illya/i.test(x.texto))) || doFate.length < 5);
});

// Build com história: companions de outras obras, missões passadas, um adversário de PvP, Talents e uma Heritage.
function comHistoria(mudar) {
  return base((e) => {
    e.companions.push({ nome: 'Rias Gremory', obra: 'High School DxD', tier: 8, entrada: 'compra', papel: 'companion' });
    e.missoes = [
      { nome: 'Salvar a vila', local: 'Fate', escopo: 'standard', situacao: 'concluida', creditos: 200 },
      { nome: 'O pergaminho', local: 'Fate', escopo: 'quick', situacao: 'falhou', creditos: 50 },
    ];
    e.batalhasPvp = [{ nome: 'Invasão', tipo: 'invadido', resultado: 'vitoria', oponente: 'Kazuma' }];
    e.compras.push({ id: 'heritages/dragon-heart' });
    if (mudar) mudar(e);
  });
}

test('gerador: missões ligadas à build (companion, missão passada, PvP, Talent, Heritage)', () => {
  const { ofertas } = muitas(comHistoria(), 40);
  const por = (g) => ofertas.filter((o) => o.gancho === g);
  for (const g of ['companion', 'sequencia', 'pvp', 'arvore']) assert.ok(por(g).length, 'gancho ' + g);
  assert.ok(por('companion').some((o) => /^High School DxD\b/.test(o.local) && o.objetivos[0].texto.includes('Rias Gremory')));
  assert.ok(por('sequencia').every((o) => /“(Salvar a vila|O pergaminho)”/.test(o.nome + o.objetivos[0].texto)));
  assert.ok(por('pvp').every((o) => o.categoria === 'Contractor Requests' && o.objetivos[0].texto.includes('Kazuma')));
  assert.ok(por('arvore').every((o) => o.categoria === 'Mantling'));
  const dragao = por('arvore').flatMap((o) => o.itens).filter((it) => String(it.id || '').startsWith('heritages/'));
  assert.ok(dragao.length, 'heritage de recompensa');
  assert.ok(dragao.every((it) => D.categorias.heritages.opcoes.find((o) => o.id === it.id).grupo === 'heritages-dragon'));
  // O gancho segue as regras de local: Quick nunca em mundo novo sem Open Exploration.
  assert.ok(ofertas.filter((o) => o.escopo === 'quick').every((o) => !o.mundoNovo));
  const lim = muitas(comHistoria((e) => { e.intensity.push('intensity/limited-exploration'); }), 40).ofertas;
  assert.ok(lim.every((o) => !o.mundoNovo));
  // Heritages Banned: nada de Mantling pela Heritage.
  const banidas = muitas(comHistoria((e) => { e.intensity.push('intensity/heritages-banned'); }), 30).ofertas;
  assert.ok(banidas.every((o) => o.gancho !== 'arvore'));
});

test('gerador: missão gerada sem condição dá aviso', () => {
  const e = base();
  const m = missaoDaOferta(gerarOfertas(ctxDe(e), { semente: 4 })[0]);
  e.missoes = [{ ...m, condicoes: [] }];
  assert.ok(calcular(e, D).avisos.some((a) => /ficou sem condição/.test(a.texto)));
  e.missoes = [m];
  assert.ok(!calcular(e, D).avisos.some((a) => /ficou sem condição/.test(a.texto)));
});
