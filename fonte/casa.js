// Regras da casa: regras opcionais FORA do Main Sourcebook (catálogo em casa/regras-prontas.json, casa/LEIA-ME.md).
// Puro: sem DOM. O motor não importa este módulo: a página entrega o catálogo e o avaliador pelo objeto dos dados
// (comCasa), e sem isso (ferramentas do livro, testes de dados) o motor ignora a casa. Nada daqui muda uma opção oficial.
//
// Números:
// - cada regra vale uma porcentagem da base do bônus (limites.pesosPermitidos, de 0% a 100%). A base é o budget
//   inicial da build: o do DR do mundo inicial na Intensity atual (o Marcos tirou a base fixa na Intensity 1 em
//   02/01/2027). O bônus de uma regra é piso(porcentagem × base ÷ 100). Não há teto nem corte: as regras somam (o
//   Marcos tirou o teto da casa em 01/01/2027, porque o peso de cada regra já é escolhido por ele no seletor).
// - As porcentagens padrão das regras que o Interactive paga em créditos são as dele (Power Trip 100%, Good Luck
//   Smiles on the Daring 50%, Forgetful Hopper 60%, Lost Goods 40%, Frog in a Well 20%, Rebellious Brats 10%).
//   Versões antigas do catálogo guardam o peso em oitavos (oitavos × 12,5 = porcentagem).
// - Danger Rating X e Cash Still Rules suspendem o bônus; Two Dime é penalidade (o budget vira 20) e tira o bônus das
//   outras. Depois do chargen, o bônus é o da foto do chargen.
import { normalizarNome } from './motor.js';

export const FORMATO_CASA = 'wcb-casa/1';
export const ID_SORTEIO = 'casa/mundo-sorteado';
export const ID_TWO_DIME = 'casa/two-dime';
export const ID_CASH_STILL_RULES = 'intensity/cash-still-rules';
// Título da seção na build de colar: o do bloco Challenges do Interactive e do BuildFix, como o Marcos pediu.
export const TITULO_CASA_COLAR = 'Challenges';
// Título da seção na build de colar até a versão 1.2.4 (a importação ainda lê).
export const TITULO_CASA_COLAR_ANTIGO = 'House rules (not from the Main Sourcebook)';
const MAX_SORTEIOS_GUARDADOS = 20;

const PESOS = [0, 10, 12.5, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];
const LIMITES_PADRAO = {
  versao: 3,
  pesosPermitidos: PESOS,
  pesosRegraPropria: PESOS,
  regrasProprias: 10,
  nomeMax: 80,
  textoMax: 600,
  sorteio: { drsSeguidosMin: 3, mundosMin: 10, largaAte: 3, largaDesde: 8, pctFaixa: 25, pctLarga: 50 },
};

// Catálogo lido da página (ou dos testes). Inválido ou ausente: catálogo vazio, e toda regra pronta fica suspensa.
export function catalogoDaCasa(c) {
  if (!c || c.formato !== FORMATO_CASA || !Array.isArray(c.regras)) return { formato: FORMATO_CASA, limites: LIMITES_PADRAO, regras: [], vazio: true };
  return { ...c, limites: { ...LIMITES_PADRAO, ...(c.limites || {}) } };
}

export function comCasa(dados, catalogo) {
  return { ...dados, casa: { catalogo: catalogoDaCasa(catalogo), avaliar: avaliarRegrasDaCasa } };
}

export function regraDoCatalogo(cat, id) {
  return ((cat && cat.regras) || []).find((r) => r.id === id) || null;
}

function ultimaVersao(r) {
  const vs = (r && r.versoes) || [];
  return vs.length ? vs[vs.length - 1] : null;
}

function versaoDaRegra(r, v) {
  return ((r && r.versoes) || []).find((x) => x.versao === v) || null;
}

const inteiro = (x, min, max, padrao) => {
  const n = Math.trunc(Number(x));
  return Number.isFinite(n) && n >= min && n <= max ? n : padrao;
};
const texto = (s, max) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').slice(0, max);

// Estado da casa numa build: { ligado, filtro: {drMin, drMax}, regras: [...], sorteios: [...], antes }. Aceita
// qualquer coisa (save, texto, código) e devolve só o que os limites deixam; null quando não há nada.
export function normalizarRegrasDaCasa(x, catalogo) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const cat = catalogoDaCasa(catalogo);
  const lim = cat.limites;
  const out = { ligado: x.ligado === true, filtro: { drMin: 1, drMax: 10 }, regras: [], sorteios: [], antes: 0 };
  if (x.filtro && typeof x.filtro === 'object') {
    const a = inteiro(x.filtro.drMin, 1, 10, 1);
    const b = inteiro(x.filtro.drMax, 1, 10, 10);
    out.filtro = { drMin: Math.min(a, b), drMax: Math.max(a, b) };
  }
  const vistos = new Set();
  let proprias = 0;
  for (const r of Array.isArray(x.regras) ? x.regras : []) {
    if (!r || typeof r !== 'object') continue;
    if (r.propria) {
      if (proprias >= lim.regrasProprias) continue;
      proprias++;
      const vale = r.vale === 'criacao' ? 'criacao' : 'campanha';
      const o = pctDaEntrada(r);
      // Bônus só "a campanha toda" (uma regra só da criação se desfaz no dia seguinte ao chargen).
      const permitido = vale === 'campanha' && o != null ? lim.pesosRegraPropria.filter((p) => p <= o).pop() || 0 : 0;
      out.regras.push({ propria: true, nome: texto(r.nome, lim.nomeMax).replace(/\n/g, ' ').trim(), texto: texto(r.texto, lim.textoMax), vale, pct: permitido });
      continue;
    }
    if (typeof r.id !== 'string' || !/^casa\//.test(r.id) || vistos.has(r.id)) continue;
    vistos.add(r.id);
    const y = { id: r.id, versao: inteiro(r.versao, 1, 9999, 1) };
    const pc = pctDaEntrada(r);
    if (pc != null && lim.pesosPermitidos.includes(pc)) y.pct = pc;
    out.regras.push(y);
  }
  const sorteios = Array.isArray(x.sorteios) ? x.sorteios : [];
  for (const s of sorteios) {
    if (!s || typeof s !== 'object' || !String(s.mundo || '').trim()) continue;
    const dr = inteiro(s.dr, 1, 10, 1);
    const a = inteiro(s.drMin, 1, 10, 1);
    const b = inteiro(s.drMax, 1, 10, 10);
    out.sorteios.push({ mundo: String(s.mundo).trim(), condicao: String(s.condicao || '').trim(), dr, drMin: Math.min(a, b), drMax: Math.max(a, b), intensity: inteiro(s.intensity, 0, 10, 0) });
  }
  out.antes = inteiro(x.antes, 0, 1e6, 0);
  if (out.sorteios.length > MAX_SORTEIOS_GUARDADOS) {
    out.antes += out.sorteios.length - MAX_SORTEIOS_GUARDADOS;
    out.sorteios = out.sorteios.slice(-MAX_SORTEIOS_GUARDADOS);
  }
  if (!out.ligado && !out.regras.length && !out.sorteios.length) return null;
  return out;
}

// Peso escolhido numa entrada: pct (porcentagem) ou, em builds de antes da 1.2.2, oitavos (× 12,5).
function pctDaEntrada(r) {
  if (r.pct != null && Number.isFinite(Number(r.pct))) return Math.max(0, Math.min(100, Number(r.pct)));
  if (r.oitavos != null && Number.isFinite(Number(r.oitavos))) return Math.max(0, Math.min(100, Number(r.oitavos) * 12.5));
  return null;
}

// Peso padrão de uma versão do catálogo, em porcentagem.
function pctDaVersao(v) {
  return v.pct != null ? v.pct : (v.oitavos || 0) * 12.5;
}

export function totalDeSorteios(cr) {
  return cr ? (cr.antes || 0) + (cr.sorteios || []).length : 0;
}

// Desfazer e Refazer não apagam sorteios: a lista só cresce dentro da mesma build. Quando uma lista é o começo da
// outra, fica a mais longa; quando não é (outra build aberta, importada ou limpa), fica a do estado restaurado.
export function sorteiosAposDesfazer(atual, restaurado) {
  const a = (atual && atual.sorteios) || [];
  const r = (restaurado && restaurado.sorteios) || [];
  const chave = (s) => JSON.stringify([s.mundo, s.condicao, s.dr, s.drMin, s.drMax, s.intensity]);
  const prefixo = (x, y) => x.length <= y.length && x.every((s, k) => chave(s) === chave(y[k]));
  if (prefixo(r, a) && a.length > r.length) return { sorteios: a, antes: (atual && atual.antes) || 0 };
  return null; // fica o restaurado
}

// ---------------------------------------------------------------------------
// Sorteio do mundo inicial: cada mundo com a mesma chance, depois uma das condições dele dentro do filtro.

export function mundosNoFiltro(mundos, filtro) {
  const porMundo = new Map();
  for (const m of mundos || []) {
    if (!Array.isArray(m) || !(m[2] >= filtro.drMin && m[2] <= filtro.drMax)) continue;
    const k = normalizarNome(m[0]);
    if (!porMundo.has(k)) porMundo.set(k, []);
    porMundo.get(k).push(m);
  }
  return porMundo;
}

export function sortearMundo(mundos, filtro, aleatorio = Math.random) {
  const grupos = [...mundosNoFiltro(mundos, filtro).values()];
  if (!grupos.length) return null;
  const g = grupos[Math.min(grupos.length - 1, Math.floor(aleatorio() * grupos.length))];
  const m = g[Math.min(g.length - 1, Math.floor(aleatorio() * g.length))];
  return { mundo: m[0], condicao: m[1] || '', dr: m[2] };
}

// Peso do sorteio pelo filtro (porcentagem): 0 com menos de 3 DRs seguidos ou menos de 10 mundos; 25% com 3 ou mais;
// 50% com um DR de 3 ou menos e um de 8 ou mais.
export function pesoDoFiltro(mundos, filtro, lim = LIMITES_PADRAO) {
  const s = lim.sorteio;
  const largura = filtro.drMax - filtro.drMin + 1;
  const n = mundosNoFiltro(mundos, filtro).size;
  const larga = s.pctLarga != null ? s.pctLarga : (s.oitavosLarga || 4) * 12.5;
  const faixa = s.pctFaixa != null ? s.pctFaixa : (s.oitavosFaixa || 2) * 12.5;
  if (largura < s.drsSeguidosMin || n < s.mundosMin) return { pct: 0, mundos: n, motivo: 'filtro' };
  if (filtro.drMin <= s.largaAte && filtro.drMax >= s.largaDesde) return { pct: larga, mundos: n, larga: true };
  return { pct: faixa, mundos: n };
}

// ---------------------------------------------------------------------------
// Avaliação (o motor chama no ponto único antes do saldo corrente)

const FRAC = { 0: '0', 1: '1/8', 2: '1/4', 4: '1/2', 8: '1' };
export function fracaoDoPeso(o) {
  return FRAC[o] || o + '/8';
}

// O peso (porcentagem) escrito no idioma: 12,5% em português, 12.5% em inglês.
export function porcentagemDoPeso(pct, en) {
  const v = Math.round(Number(pct) * 100) / 100;
  return (en ? String(v) : String(v).replace('.', ',')) + '%';
}

// A base do bônus em palavras ({pt, en}): o budget da build, com o DR e a Intensity de onde ele vem.
export function descricaoDaBase(casa) {
  const v = casa.baseValor == null ? '?' : casa.baseValor;
  return { pt: 'budget do DR ' + (casa.dr || '?') + ' na Intensity ' + casa.intensity + ' (' + v + ')', en: 'budget of DR ' + (casa.dr || '?') + ' at Intensity ' + casa.intensity + ' (' + v + ')' };
}

const M = {
  drx: ['Danger Rating X: o bônus da casa fica suspenso (o DR X não usa a tabela de budget)', 'Danger Rating X: the house bonus is suspended (DR X does not use the budget table)'],
  csr: ['Cash Still Rules: o bônus da casa fica suspenso (o signing bonus vira empréstimo)', 'Cash Still Rules: the house bonus is suspended (the signing bonus becomes a loan)'],
  catalogo: ['o catálogo das regras da casa não carregou: bônus suspenso', 'the house rules catalog did not load: bonus suspended'],
  desconhecida: ['regra pronta que este site não conhece: fica sem bônus', 'preset rule this site does not know: no bonus'],
  twoDime: ['Two Dime está ligada: as outras regras ficam sem bônus', 'Two Dime is on: the other rules give no bonus'],
  semSorteio: ['nenhum sorteio ainda: sorteie o mundo inicial nesta aba', 'no draw yet: draw the starting world in this tab'],
  outroMundo: ['o mundo inicial não é o sorteado; o bônus não conta', 'the starting world is not the drawn one; the bonus does not count'],
  filtro: ['o filtro do sorteio tem menos de 3 DRs seguidos ou menos de 10 mundos: sem bônus', 'the draw filter has fewer than 3 consecutive DRs or fewer than 10 worlds: no bonus'],
  terceiro: ['do terceiro sorteio em diante não há bônus', 'from the third draw on there is no bonus'],
  drMudou: ['o DR mudou depois do sorteio; confira se foi por uma regra do livro (o bônus usa o menor)', 'the DR changed after the draw; check that a book rule did it (the bonus uses the lower one)'],
  depoisSem: ['ligada depois do chargen: sem bônus', 'turned on after chargen: no bonus'],
  depoisErro: ['ligada depois do chargen: esta regra só se liga na criação', 'turned on after chargen: this rule can only be turned on during creation'],
  desligada: ['desligada depois do chargen: o bônus da criação continua na conta', 'turned off after chargen: the creation bonus stays in the balance'],
  recuperacao: ['a foto do chargen tem regras da casa, e a build não: um site antigo pode ter apagado o bloco. Refaça-as nesta aba ou desfaça.', 'the chargen snapshot has house rules and the build does not: an old version of the site may have removed the block. Set them again in this tab or undo.'],
};
const msg = (k, extra) => ({ pt: M[k][0] + (extra ? extra.pt : ''), en: M[k][1] + (extra ? extra.en : '') });

function nomeNoIdioma(r, l) {
  return (r && r[l] && r[l].nome) || (r && r.id) || '';
}

// Falhas das checagens de uma regra pronta ({pt, en}).
function falhasDaRegra(r, v, ctx, ligadas, estado, cat) {
  const f = [];
  const tem = (id) => ctx.idsIntensity.includes(id) || ctx.comprados.has(id) || ligadas.has(id);
  const nome = (id) => (/^casa\//.test(id) ? (cat.regras.find((x) => x.id === id) || {}).pt : null) || { nome: ctx.nomeDe(id) };
  const nomeEn = (id) => (/^casa\//.test(id) ? (cat.regras.find((x) => x.id === id) || {}).en : null) || { nome: ctx.nomeDe(id) };
  for (const grupo of r.requer || []) {
    if (!grupo.some(tem)) f.push({ pt: 'requer ' + grupo.map((id) => nome(id).nome).join(' ou '), en: 'requires ' + grupo.map((id) => nomeEn(id).nome).join(' or ') });
  }
  for (const id of r.requerCasa || []) if (!ligadas.has(id)) f.push({ pt: 'requer ' + nome(id).nome, en: 'requires ' + nomeEn(id).nome });
  for (const id of r.naoCombina || []) if (tem(id)) f.push({ pt: 'não combina com ' + nome(id).nome, en: 'does not combine with ' + nomeEn(id).nome });
  for (const id of r.naoCompra || []) if (ctx.comprados.has(id)) f.push({ pt: 'não combina com a compra de ' + ctx.nomeDe(id), en: 'does not combine with buying ' + ctx.nomeDe(id) });
  for (const cat of r.naoCompraCategoria || []) if (ctx.categoriasCompradas.has(cat)) f.push({ pt: 'não combina com Lures compradas', en: 'does not combine with bought Lures' });
  if (r.drMinimo && !(ctx.dr >= r.drMinimo)) f.push({ pt: 'requer mundo inicial de DR ' + r.drMinimo + ' ou mais', en: 'requires a starting world of DR ' + r.drMinimo + ' or higher' });
  for (const c of (v && v.checagens) || []) {
    if (c === 'sequitoMax5') {
      const n = (estado.companions || []).filter((x) => x && (x.estado || 'no séquito') === 'no séquito' && x.papel !== 'contractor' && x.entrada !== 'drx').length;
      if (n > 5) f.push({ pt: 'o séquito tem ' + n + ' membros no séquito (máximo 5; os outros ficam como exilada)', en: 'the retinue has ' + n + ' members in the retinue (at most 5; the others go as exiled)' });
    } else if (c === 'semVenda') {
      const n = (estado.companions || []).filter((x) => x && x.estado === 'vendida').length;
      if (n) f.push({ pt: n + ' subject vendido', en: n + ' subject sold' });
    } else if (c === 'soSubjectsDepois') {
      if (ctx.depoisDoChargen.length) f.push({ pt: 'compra depois do chargen que não é subject: ' + ctx.depoisDoChargen.join(', '), en: 'purchase after chargen that is not a subject: ' + ctx.depoisDoChargen.join(', ') });
    } else if (c === 'semEmprestimoNaCriacao') {
      if (ctx.emprestimoNaCriacao > 0) f.push({ pt: 'empréstimo na criação (só depois das três primeiras capturas)', en: 'loan at creation (only after the first three captures)' });
    } else if (c === 'tierOrigemAte4') {
      if (ctx.tierContractor != null && ctx.tierContractor > 4) f.push({ pt: 'tier do contractor ' + ctx.tierContractor + ' (máximo 4)', en: 'contractor tier ' + ctx.tierContractor + ' (at most 4)' });
    } else if (c === 'soOMundoInicial') {
      const outro = (estado.mundosVisitados || []).find((m) => m && normalizarNome(m.mundo) !== normalizarNome(estado.mundo));
      if (outro) f.push({ pt: 'mundo visitado de outra obra: ' + outro.mundo, en: 'visited a world from another setting: ' + outro.mundo });
    }
  }
  return f;
}

function preencher(s, vals) {
  return String(s || '').replace(/\{(\w+)\}/g, (m, k) => (vals[k] != null ? String(vals[k]) : m));
}

// estado: a build; ctx: o que o motor já calculou (ver motor.js); catalogo: o da página.
export function avaliarRegrasDaCasa(estado, ctx, catalogo) {
  const cat = catalogoDaCasa(catalogo);
  const lim = cat.limites;
  const cr = normalizarRegrasDaCasa(estado.regrasDaCasa, cat);
  const foto = ctx.fotoCasa || null;
  const avisos = [];
  const av = (etiqueta, m, nome) => avisos.push({ etiqueta, pt: (nome ? nome.pt + ': ' : '') + m.pt, en: (nome ? nome.en + ': ' : '') + m.en });
  if (!cr) {
    if (foto && foto.mostrar) { av('AVISO', msg('recuperacao')); return { ligado: false, mostrar: false, linhas: [], total: 0, avisos, sorteios: [], filtro: { drMin: 1, drMax: 10 }, budget: ctx.budget }; }
    return null;
  }
  const I = Math.max(0, Math.min(10, Math.trunc(Number(ctx.intensity) || 0)));
  const B = ctx.drx ? null : ctx.budget;
  const csr = ctx.idsIntensity.includes(ID_CASH_STILL_RULES);
  const suspensao = ctx.drx ? 'drx' : csr ? 'csr' : cat.vazio ? 'catalogo' : null;
  const entradas = cr.ligado ? cr.regras : [];
  const ligadas = new Set(entradas.filter((r) => r.id).map((r) => r.id));
  const linhas = [];
  // Regras prontas na ordem do catálogo; as desconhecidas depois; as próprias por último, na ordem da lista.
  const ordem = [];
  for (const r of cat.regras) { const e = entradas.find((x) => x.id === r.id); if (e) ordem.push({ e, r }); }
  for (const e of entradas) if (e.id && !cat.regras.some((r) => r.id === e.id)) ordem.push({ e, r: null });
  for (const e of entradas) if (e.propria) ordem.push({ e, r: null });

  for (const { e, r } of ordem) {
    if (e.propria) {
      linhas.push({
        chave: 'propria:' + normalizarNome(e.nome), propria: true, nome: { pt: e.nome || '(sem nome)', en: e.nome || '(no name)' }, vale: e.vale, confere: 'nao',
        pctPadrao: e.pct, pct: e.pct, editado: false, conferida: false, falhas: [], textoAutor: e.texto,
        texto: { pt: e.texto, en: e.texto },
      });
      continue;
    }
    if (!r) {
      linhas.push({ chave: e.id, id: e.id, nome: { pt: e.id, en: e.id }, vale: 'campanha', confere: 'nao', pctPadrao: 0, pct: 0, editado: false, conferida: false, falhas: [], suspenso: true, motivo: msg('desconhecida'), texto: { pt: '', en: '' }, versao: e.versao });
      continue;
    }
    // Com o chargen aberto, vale a versão atual do site; encerrado, a guardada (a da foto).
    const v = ctx.chargenEncerrado ? versaoDaRegra(r, e.versao) : ultimaVersao(r);
    const linha = {
      chave: r.id, id: r.id, grupo: r.grupo, nome: { pt: nomeNoIdioma(r, 'pt'), en: nomeNoIdioma(r, 'en') }, desafio: r.desafio || null, vale: r.vale, confere: r.confere,
      conferida: r.confere === 'sim', ligarDepois: !!r.ligarDepois, penalidade: !!r.penalidade, sorteio: !!r.sorteio,
      versao: v ? v.versao : e.versao, texto: { pt: (r.pt || {}).texto || '', en: (r.en || {}).texto || '' }, falhas: [],
    };
    if (!v) {
      Object.assign(linha, { pctPadrao: 0, pct: 0, editado: false, suspenso: true, motivo: msg('desconhecida') });
      linhas.push(linha);
      continue;
    }
    let padrao = pctDaVersao(v);
    for (const [outra, o] of Object.entries(v.pctCom || {})) if (ligadas.has(outra)) padrao = o;
    for (const [outra, o] of Object.entries(v.oitavosCom || {})) if (ligadas.has(outra)) padrao = o * 12.5;
    linha.falhas = falhasDaRegra(r, v, ctx, ligadas, estado, cat);
    if (r.sorteio) {
      const sorteios = cr.sorteios;
      const ult = sorteios[sorteios.length - 1];
      const pos = totalDeSorteios(cr);
      linha.sorteios = sorteios;
      linha.totalSorteios = pos;
      if (!ult) { padrao = 0; linha.motivoSorteio = 'semSorteio'; }
      else {
        const pf = pesoDoFiltro(ctx.mundos, ult, lim);
        padrao = pf.pct;
        linha.filtroUsado = { drMin: ult.drMin, drMax: ult.drMax, mundos: pf.mundos, larga: !!pf.larga };
        if (pf.motivo) linha.motivoSorteio = 'filtro';
        if (pos >= 3) linha.motivoSorteio = linha.motivoSorteio || 'terceiro';
        linha.metade = pos === 2;
        const mesmo = normalizarNome(ult.mundo) === normalizarNome(estado.mundo || '') && normalizarNome(ult.condicao || '') === normalizarNome(estado.condicao || '');
        if (!mesmo) linha.motivoSorteio = linha.motivoSorteio || 'outroMundo';
        linha.drSorteio = ult.dr;
        linha.intensitySorteio = ult.intensity;
      }
    }
    linha.pctPadrao = padrao;
    linha.editado = e.pct != null && e.pct !== padrao && !(r.sorteio && !cr.sorteios.length);
    linha.pct = linha.editado ? e.pct : padrao;
    if (r.penalidade) { linha.pct = 0; linha.pctPadrao = 0; linha.editado = false; }
    linhas.push(linha);
  }

  // Suspensões e falhas.
  const twoDime = linhas.find((l) => l.id === ID_TWO_DIME && !l.suspenso && !l.falhas.length && !suspensao);
  for (const l of linhas) {
    if (l.suspenso) continue;
    if (suspensao) { l.suspenso = true; l.motivo = msg(suspensao); continue; }
    if (l.falhas.length && !ctx.chargenEncerrado) {
      l.suspenso = true;
      l.motivo = { pt: l.falhas.map((x) => x.pt).join('; '), en: l.falhas.map((x) => x.en).join('; ') };
      av('AVISO', { pt: l.falhas.map((x) => x.pt).join('; ') + '; o bônus fica suspenso até isso mudar', en: l.falhas.map((x) => x.en).join('; ') + '; the bonus stays suspended until that changes' }, l.nome);
      continue;
    }
    if (twoDime && l !== twoDime && !l.penalidade) { l.semBonus = true; l.motivo = msg('twoDime'); }
    if (l.motivoSorteio && !l.semBonus) {
      l.semBonus = true;
      l.motivo = msg(l.motivoSorteio);
      if (l.motivoSorteio === 'outroMundo' || l.motivoSorteio === 'semSorteio') av('AVISO', msg(l.motivoSorteio), l.nome);
    }
  }
  if (suspensao === 'catalogo' && linhas.length) av('AVISO', msg('catalogo'));

  // Cada regra dá a porcentagem da base do seu peso (o 2º sorteio, metade), sem teto e sem corte. A conta é em
  // milésimos de ponto percentual para ficar só em inteiros (12,5% = 12500).
  const baseDe = (i, dr) => ctx.budgetDaTabela(i, dr);
  const base = B;
  const ativas = linhas.filter((l) => !l.suspenso && !l.semBonus && !l.penalidade && l.pct > 0);
  const ganhoCom = (l, b) => (b == null ? 0 : Math.floor((Math.round(l.pct * 1000) * b) / ((l.metade ? 2 : 1) * 100000)));
  for (const l of linhas) {
    l.ganho = 0;
    if (l.penalidade && !l.suspenso && !l.falhas.length && B != null) l.ganho = Math.min(0, (l.id === ID_TWO_DIME ? 20 : B) - B);
    if (!ativas.includes(l)) continue;
    l.ganho = ganhoCom(l, base);
    if (l.sorteio && l.drSorteio != null) {
      // O bônus do sorteio é o menor entre o do momento do sorteio e o do fim (o budget da Intensity e do DR de cada
      // um): baixar a Intensity depois de ver o mundo não aumenta o bônus.
      const baseNoSorteio = baseDe(l.intensitySorteio, l.drSorteio);
      const noSorteio = ganhoCom(l, baseNoSorteio);
      if (noSorteio < l.ganho) { l.ganho = noSorteio; l.baseDoGanho = baseNoSorteio; }
      if (l.drSorteio !== ctx.dr) av('AVISO', msg('drMudou'), l.nome);
    }
  }

  // Depois do chargen: o bônus é o da foto. Regra ligada depois fica sem bônus; o bônus de uma regra da foto que saiu
  // da build continua na conta, sem cobrança (não há regra de saída).
  if (ctx.chargenEncerrado && foto) {
    const daFoto = new Map((foto.linhas || []).map((l) => [l.chave, l]));
    for (const l of linhas) {
      const fl = daFoto.get(l.chave);
      if (fl) { l.ganho = fl.ganho; daFoto.delete(l.chave); continue; }
      l.ganho = 0;
      l.depois = true;
      const semBonusNaOrigem = l.propria ? !l.pct : l.ligarDepois || (!l.pctPadrao && !l.editado && !l.penalidade);
      av(semBonusNaOrigem ? 'AVISO' : 'ERRO', msg(semBonusNaOrigem ? 'depoisSem' : 'depoisErro'), l.nome);
      if (!l.motivo) l.motivo = msg(semBonusNaOrigem ? 'depoisSem' : 'depoisErro');
    }
    for (const fl of daFoto.values()) {
      // Desligar depois do chargen não cobra nada: a regra vale como o autor decidir na campanha.
      linhas.push({ ...fl, desligada: true, motivo: msg('desligada') });
    }
  }

  // Textos para a narradora.
  const lista = cr.sorteios.map((s) => s.mundo + (s.condicao ? ' [' + s.condicao + ']' : '') + ', DR ' + s.dr);
  const n = totalDeSorteios(cr);
  for (const l of linhas) {
    if (l.sorteio) {
      const f = l.filtroUsado || { drMin: '?', drMax: '?' };
      l.texto = {
        pt: preencher(l.texto.pt, { drMin: f.drMin, drMax: f.drMax, n: n === 1 ? '1 sorteio' : n + ' sorteios', lista: lista.join('; ') || '-' }),
        en: preencher(l.texto.en, { drMin: f.drMin, drMax: f.drMax, n: n === 1 ? '1 draw' : n + ' draws', lista: lista.join('; ') || '-' }),
      };
    }
  }
  const total = linhas.reduce((s, l) => s + (l.ganho || 0), 0);
  const emUso = linhas.reduce((s, l) => s + Math.max(0, l.ganho || 0), 0);
  return {
    ligado: cr.ligado, mostrar: linhas.length > 0, intensity: I, budget: B, baseValor: base, dr: ctx.dr, total, emUso,
    linhas, avisos, sorteios: cr.sorteios, antes: cr.antes, totalSorteios: n, filtro: cr.filtro, suspensao: suspensao ? msg(suspensao) : null,
  };
}

// ---------------------------------------------------------------------------
// Texto completo (wcb/1): bloco "## Regras da casa", logo depois do Resumo. Só a entrada volta na importação
// (chave, regras prontas com versão e peso editado, regras próprias e sorteios); ganhos e subtotal são
// recalculados.

const limpa = (s) => String(s == null ? '' : s).replace(/\|/g, '/').replace(/\r\n?|\n/g, ' ¶ ').trim();
const limpaMundo = (s) => limpa(s).replace(/\]/g, ')').replace(/\[/g, '(');
export const PRIMEIRA_LINHA_CASA = 'Fora do livro: regras da casa escolhidas pelo autor da build. Não são regras do Main Sourcebook.';

export function linhasDaCasaNoTexto(casa) {
  if (!casa || !casa.mostrar) return [];
  const out = ['## Regras da casa', PRIMEIRA_LINHA_CASA];
  if (casa.antes) out.push('Sorteios antes destes: ' + casa.antes);
  (casa.sorteios || []).forEach((s, k) => out.push('Sorteio ' + (casa.antes + k + 1) + ': ' + limpaMundo(s.mundo) + (s.condicao ? ' [' + limpaMundo(s.condicao) + ']' : '') + ' | DR ' + s.dr + ' | filtro ' + s.drMin + '-' + s.drMax + ' | intensity ' + s.intensity));
  for (const l of casa.linhas) {
    if (l.desligada) continue; // a regra da foto que saiu da build não é entrada; o aviso diz
    const campos = [limpa(l.nome.pt)];
    if (l.propria) campos.push('propria', 'vale ' + l.vale);
    else campos.push('pronta ' + l.id + ' v' + l.versao);
    if (!l.penalidade) campos.push('peso ' + porcentagemDoPeso(l.pct) + (l.editado ? ' editado' : ''));
    if (l.ganho) campos.push('ganho ' + l.ganho);
    if (l.suspenso || l.semBonus) campos.push('suspenso sim');
    if (l.propria && l.textoAutor) campos.push('texto ' + limpa(l.textoAutor));
    out.push('- ' + campos.join(' | '));
  }
  out.push('Subtotal: ' + casa.total);
  out.push('');
  return out;
}

const PESO_DE_FRACAO = { '0': 0, '1/8': 12.5, '1/4': 25, '1/2': 50, '1': 100 };
// "peso 20%" (desde a 1.2.2) ou "peso 1/4" (antes): a porcentagem, ou null.
function pesoDoTexto(s) {
  const t = String(s || '').trim();
  if (t in PESO_DE_FRACAO) return PESO_DE_FRACAO[t];
  const m = /^(\d+(?:[.,]\d+)?)%$/.exec(t);
  return m ? Number(m[1].replace(',', '.')) : null;
}
// Lê as linhas do bloco (em português) e devolve o estado da casa (para normalizarRegrasDaCasa).
export function lerBlocoDaCasa(linhas) {
  const cr = { ligado: true, regras: [], sorteios: [], antes: 0 };
  for (const l of linhas || []) {
    let m;
    // "Base do bônus: ..." (texto da 1.2.2): a base agora é sempre o budget da build, e a linha não é entrada.
    if (/^Base do bônus:/.test(l)) continue;
    if ((m = /^Sorteios antes destes:\s*(\d+)/.exec(l))) { cr.antes = Number(m[1]); continue; }
    if ((m = /^Sorteio\s+\d+:\s*(.*?)\s*\|\s*DR\s*(\d+)\s*\|\s*filtro\s*(\d+)-(\d+)\s*\|\s*intensity\s*(\d+)\s*$/.exec(l))) {
      const mc = /^(.*?)\s*\[(.*)\]$/.exec(m[1]);
      cr.sorteios.push({ mundo: mc ? mc[1] : m[1], condicao: mc ? mc[2] : '', dr: Number(m[2]), drMin: Number(m[3]), drMax: Number(m[4]), intensity: Number(m[5]) });
      continue;
    }
    if (!l.startsWith('- ')) continue;
    const partes = l.slice(2).split(' | ');
    const nome = partes.shift().trim();
    const campos = {};
    let textoDoAutor = '';
    for (const p of partes) {
      if (p.startsWith('texto ')) { textoDoAutor = p.slice(6).replace(/ ¶ /g, '\n'); continue; }
      const mp = /^(\S+)\s*(.*)$/.exec(p.trim());
      if (mp) campos[mp[1]] = mp[2];
    }
    const mp = /^(\S+)(?:\s+(editado))?$/.exec((campos.peso || '').trim());
    const pct = mp ? pesoDoTexto(mp[1]) : null;
    if ('propria' in campos) {
      cr.regras.push({ propria: true, nome, texto: textoDoAutor, vale: /^criacao/.test(campos.vale || '') ? 'criacao' : 'campanha', pct: pct || 0 });
    } else if (campos.pronta) {
      const mr = /^(casa\/\S+)\s+v(\d+)$/.exec(campos.pronta.trim());
      if (!mr) continue;
      const r = { id: mr[1], versao: Number(mr[2]) };
      if (mp && mp[2] && pct != null) r.pct = pct;
      cr.regras.push(r);
    }
  }
  return cr;
}

// Tradução do bloco, linha a linha (ida e volta). pt -> en e en -> pt.
const CASA_LINHA_EN = 'Off the book: house rules chosen by the author of the build. They are not Main Sourcebook rules.';
const CASA_NOMES_EN = { 'Mundo sorteado': 'Random starting world' };
const CASA_CAMPOS = [['pronta ', 'preset '], ['propria', 'own'], ['vale criacao', 'applies creation'], ['vale campanha', 'applies campaign'], ['peso ', 'weight '], ['ganho ', 'gain '], ['suspenso sim', 'suspended yes']];
export function traduzirLinhaDaCasa(l, para) {
  const en = para === 'en';
  if (l === PRIMEIRA_LINHA_CASA || l === CASA_LINHA_EN) return en ? CASA_LINHA_EN : PRIMEIRA_LINHA_CASA;
  let mb;
  if (en && (mb = /^Base do bônus: (.*)$/.exec(l))) return 'Bonus base: ' + mb[1];
  if (!en && (mb = /^Bonus base: (.*)$/.exec(l))) return 'Base do bônus: ' + mb[1];
  const pares = [['Teto da casa:', 'House cap:'], ['Sorteios antes destes:', 'Draws before these:'], ['Subtotal:', 'Subtotal:']];
  for (const [a, b] of pares) {
    if (en && l.startsWith(a)) return b + l.slice(a.length);
    if (!en && l.startsWith(b)) return a + l.slice(b.length);
  }
  let m;
  if (en && (m = /^Sorteio (\d+): (.*)$/.exec(l))) return 'Draw ' + m[1] + ': ' + m[2].replace(/ \| filtro /, ' | filter ');
  if (!en && (m = /^Draw (\d+): (.*)$/.exec(l))) return 'Sorteio ' + m[1] + ': ' + m[2].replace(/ \| filter /, ' | filtro ');
  if (!l.startsWith('- ')) return l;
  const partes = l.slice(2).split(' | ');
  const out = [];
  partes.forEach((p, k) => {
    if (k === 0) {
      const ida = en ? CASA_NOMES_EN[p] : Object.keys(CASA_NOMES_EN).find((x) => CASA_NOMES_EN[x] === p);
      out.push(ida || p);
      return;
    }
    if (en && p.startsWith('texto ')) { out.push('text ' + p.slice(6)); return; }
    if (!en && p.startsWith('text ')) { out.push('texto ' + p.slice(5)); return; }
    let q = p;
    for (const [a, b] of CASA_CAMPOS) {
      const [de, para2] = en ? [a, b] : [b, a];
      if (q === de.trim() || q.startsWith(de)) { q = para2 + q.slice(de.length); break; }
    }
    q = en ? q.replace(/ editado$/, ' edited') : q.replace(/ edited$/, ' editado');
    // 12,5% em português, 12.5% em inglês.
    q = en ? q.replace(/^weight (\d+),(\d+)%/, 'weight $1.$2%') : q.replace(/^peso (\d+)\.(\d+)%/, 'peso $1,$2%');
    out.push(q);
  });
  return '- ' + out.join(' | ');
}

// ---------------------------------------------------------------------------
// Build de colar (aba Build): seção à parte, logo depois do cabeçalho, no idioma do site. Nenhuma linha em branco
// dentro dela; a importação do Builder consome a seção inteira até a primeira linha em branco.

export function linhasDaCasaColar(casa, en, saldoInicial) {
  if (!casa || !casa.mostrar) return [];
  // Igual ao bloco Challenges do BuildFix (aplicarChallenges): uma linha em branco depois do Starting budget, o título
  // e uma linha por regra. Com bônus: "Nome (challenge bonus: P% of B) +V [saldo]"; sem bônus: "Nome free [saldo]".
  // A penalidade do Two Dime sai como um custo: "Two Dime -190 [20]". O nome é o original, em inglês, do desafio do
  // Interactive de que a regra veio (o Mundo sorteado sai "Good Luck Smiles on the Daring"), nos dois idiomas; a
  // regra do autor sai com o nome que ele escreveu.
  const out = ['', TITULO_CASA_COLAR];
  const fmt = (n) => String(Math.round(n * 100) / 100);
  let saldo = saldoInicial;
  for (const l of casa.linhas) {
    const g = l.ganho || 0;
    saldo += g;
    const nome = limpa(l.desafio || l.nome.en);
    if (g > 0) out.push(nome + ' (challenge bonus: ' + fmt(l.metade ? l.pct / 2 : l.pct) + '% of ' + fmt(l.baseDoGanho != null ? l.baseDoGanho : casa.baseValor) + ') +' + g + ' [' + saldo + ']');
    else if (g < 0) out.push(nome + ' -' + -g + ' [' + saldo + ']');
    else out.push(nome + ' free [' + saldo + ']');
  }
  return out;
}

// Lê de volta a seção Challenges da build de colar (e a "House rules" do formato até a 1.2.4): cada linha
// "Nome (challenge bonus: ...) +N [saldo]" ou "Nome free [saldo]" com o nome de uma regra pronta (em português ou
// inglês) vira essa regra, ligada. O texto só traz o bônus, então a porcentagem volta pela conta (com a base, o budget da
// build): a padrão quando bate, senão a primeira que dá o mesmo número. O mundo sorteado volta como o mundo inicial
// do texto, com um filtro que dá o bônus visto (largo para 50%, 3 DRs para 25%, só o DR do mundo sem bônus).
// Devolve { casa (o estado da casa, ou null sem nenhuma regra), naoLidas (as linhas que não são de regra pronta) }.
const RX_LINHA_CASA_COLAR = /^(.+?)(?:\s+\(challenge bonus:\s*(\d+(?:\.\d+)?)%[^)]*\))?\s+(free|[+\-−]\d+)\s+\[[-−]?\d+\](?:\s+\(.*\))?$/;
const RX_LINHA_CASA_ANTIGA = /^(.+?)\s+\((?:.*)\)$/;
export function lerCasaDoColar(linhas, catalogo, ctx = {}) {
  const cat = catalogoDaCasa(catalogo);
  const lim = cat.limites;
  const base = Number.isFinite(ctx.base) && ctx.base > 0 ? ctx.base : null;
  const regras = [];
  const sorteios = [];
  let filtro = null;
  const pctQueDa = (ganho, pesos, padroes) => {
    if (base == null || !(ganho >= 0)) return null;
    const bate = pesos.filter((p) => Math.floor((Math.round(p * 1000) * base) / 100000) === ganho);
    if (!bate.length || padroes.some((p) => bate.includes(p))) return null;
    return bate[0];
  };
  const doCatalogo = (nome) => cat.regras.find((x) => [x.desafio, x.pt && x.pt.nome, x.en && x.en.nome].some((n) => n && normalizarNome(n) === normalizarNome(nome)));
  const naoLidas = [];
  for (const bruta of linhas || []) {
    const t = String(bruta).trim();
    let m = RX_LINHA_CASA_COLAR.exec(t);
    // Formato até a 1.2.4: a regra sem bônus saía sem valor, "Nome (detalhes)".
    if (!m && ctx.antigo) { const a = RX_LINHA_CASA_ANTIGA.exec(t); if (a && doCatalogo(a[1].trim())) m = [t, a[1], null, 'free']; }
    const r = m ? doCatalogo(m[1].trim()) : null;
    // Nome que não é de uma regra pronta (um desafio do Interactive, uma regra do autor, uma explicação do formato
    // antigo) não entra: volta na lista do que ficou de fora.
    if (!r) { naoLidas.push(t); continue; }
    const ganho = m[3] === 'free' ? 0 : Number(m[3].replace('−', '-'));
    const pctDoTexto = m[2] != null ? Number(m[2]) : null;
    if (regras.some((x) => x.id === r.id)) continue;
    const v = ultimaVersao(r);
    const y = { id: r.id, versao: v ? v.versao : 1 };
    if (r.sorteio) {
      const dr = inteiro(ctx.dr, 1, 10, null);
      if (ctx.mundo && dr != null) {
        const sl = lim.sorteio;
        const larga = pctDoTexto != null ? pctDoTexto * 2 >= sl.pctFaixa + sl.pctLarga : base != null && ganho * 100 >= base * ((sl.pctFaixa + sl.pctLarga) / 2);
        const f = ganho <= 0 ? { drMin: dr, drMax: dr }
          : larga ? { drMin: 1, drMax: 10 }
          : { drMin: Math.max(1, Math.min(dr - 1, 8)), drMax: Math.min(10, Math.max(dr + 1, 3)) };
        sorteios.push({ mundo: ctx.mundo, condicao: ctx.condicao || '', dr, ...f, intensity: 0 });
        filtro = f;
      }
    } else if (!r.penalidade && v) {
      const padroes = [v.pct != null ? v.pct : (v.oitavos || 0) * 12.5, ...Object.values(v.pctCom || {}), ...Object.values(v.oitavosCom || {}).map((o) => o * 12.5)];
      // A porcentagem escrita na linha vale; sem ela, a que dá o mesmo bônus sobre a base.
      const pc = pctDoTexto != null ? (lim.pesosPermitidos.includes(pctDoTexto) && !padroes.includes(pctDoTexto) ? pctDoTexto : null) : pctQueDa(ganho, lim.pesosPermitidos, padroes);
      if (pc != null) y.pct = pc;
    }
    regras.push(y);
  }
  const casa = regras.length ? normalizarRegrasDaCasa({ ligado: true, regras, sorteios, ...(filtro ? { filtro } : {}) }, cat) : null;
  return { casa, naoLidas };
}
