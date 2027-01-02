// Regras da casa: regras opcionais FORA do Main Sourcebook (catálogo em casa/regras-prontas.json, casa/LEIA-ME.md).
// Puro: sem DOM. O motor não importa este módulo: a página entrega o catálogo e o avaliador pelo objeto dos dados
// (comCasa), e sem isso (ferramentas do livro, testes de dados) o motor ignora a casa. Nada daqui muda uma opção oficial.
//
// Números (simplificado pelo Marcos em 02/01/2027, igual ao BuildFix): cada regra é uma caixinha com o bônus fixo
// dela, em porcentagem do budget inicial da build (o do DR do mundo inicial na Intensity atual). O bônus é
// piso(porcentagem × budget ÷ 100) e entra uma vez só, no chargen: depois do chargen vale o da foto. As porcentagens
// são as do BuildFix quando ele dá bônus (Power Trip 100%, Good Luck Smiles on the Daring 50%, Forgetful Hopper 60%,
// Lost Goods 40%, Frog in a Well 20%, Rebellious Brats 10%) e as do catálogo nas outras. Two Dime põe o budget em
// 20. Não há seletor, condição, suspensão nem aviso. As regras do autor têm nome, texto e bônus em porcentagem.
import { normalizarNome } from './motor.js';

export const FORMATO_CASA = 'wcb-casa/1';
export const ID_SORTEIO = 'casa/mundo-sorteado';
export const ID_TWO_DIME = 'casa/two-dime';
// Título da seção na build de colar: o do bloco Challenges do Interactive e do BuildFix, como o Marcos pediu.
export const TITULO_CASA_COLAR = 'Challenges';
// Título da seção na build de colar até a versão 1.2.4 (a importação ainda lê).
export const TITULO_CASA_COLAR_ANTIGO = 'House rules (not from the Main Sourcebook)';

const PESOS = [0, 10, 12.5, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];
const LIMITES_PADRAO = {
  versao: 3,
  pesosRegraPropria: PESOS,
  regrasProprias: 10,
  nomeMax: 80,
  textoMax: 600,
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

// Estado da casa numa build: { ligado, filtro: {drMin, drMax}, regras: [...], sorteios: [...] }. Aceita
// qualquer coisa (save, texto, código) e devolve só o que os limites deixam; null quando não há nada.
export function normalizarRegrasDaCasa(x, catalogo) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const cat = catalogoDaCasa(catalogo);
  const lim = cat.limites;
  const out = { ligado: x.ligado === true, filtro: { drMin: 1, drMax: 10 }, regras: [], sorteios: [] };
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
      const o = pctDaEntrada(r);
      const permitido = o != null ? lim.pesosRegraPropria.filter((p) => p <= o).pop() || 0 : 0;
      out.regras.push({ propria: true, nome: texto(r.nome, lim.nomeMax).replace(/\n/g, ' ').trim(), texto: texto(r.texto, lim.textoMax), pct: permitido });
      continue;
    }
    if (typeof r.id !== 'string' || !/^casa\//.test(r.id) || vistos.has(r.id)) continue;
    vistos.add(r.id);
    // O bônus da regra pronta é o fixo do catálogo; um peso editado de builds antigas não conta mais.
    out.regras.push({ id: r.id, versao: inteiro(r.versao, 1, 9999, 1) });
  }
  const sorteios = Array.isArray(x.sorteios) ? x.sorteios : [];
  for (const s of sorteios) {
    if (!s || typeof s !== 'object' || !String(s.mundo || '').trim()) continue;
    const dr = inteiro(s.dr, 1, 10, 1);
    const a = inteiro(s.drMin, 1, 10, 1);
    const b = inteiro(s.drMax, 1, 10, 10);
    out.sorteios.push({ mundo: String(s.mundo).trim(), condicao: String(s.condicao || '').trim(), dr, drMin: Math.min(a, b), drMax: Math.max(a, b), intensity: inteiro(s.intensity, 0, 10, 0) });
  }
  // Só o último sorteio conta (sem histórico): sortear de novo troca o mundo e não muda o bônus. Builds antigas
  // guardavam a lista inteira e o número de sorteios anteriores; fica só o último.
  out.sorteios = out.sorteios.slice(-1);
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

function nomeNoIdioma(r, l) {
  return (r && r[l] && r[l].nome) || (r && r.id) || '';
}

function preencher(s, vals) {
  return String(s || '').replace(/\{(\w+)\}/g, (m, k) => (vals[k] != null ? String(vals[k]) : m));
}

// estado: a build; ctx: o que o motor já calculou (ver motor.js); catalogo: o da página.
export function avaliarRegrasDaCasa(estado, ctx, catalogo) {
  const cat = catalogoDaCasa(catalogo);
  const cr = normalizarRegrasDaCasa(estado.regrasDaCasa, cat);
  const foto = ctx.fotoCasa || null;
  if (!cr) return null;
  const I = Math.max(0, Math.min(10, Math.trunc(Number(ctx.intensity) || 0)));
  const B = ctx.drx ? null : ctx.budget;
  const entradas = cr.ligado ? cr.regras : [];
  const linhas = [];
  // Regras prontas na ordem do catálogo; as próprias por último, na ordem da lista. Uma regra pronta que o catálogo
  // não conhece não entra.
  for (const r of cat.regras) {
    const e = entradas.find((x) => x.id === r.id);
    const v = e ? ultimaVersao(r) : null;
    if (!v) continue;
    linhas.push({
      chave: r.id, id: r.id, nome: { pt: nomeNoIdioma(r, 'pt'), en: nomeNoIdioma(r, 'en') }, desafio: r.desafio || null,
      penalidade: !!r.penalidade, sorteio: !!r.sorteio, versao: v.versao, pct: r.penalidade ? 0 : pctDaVersao(v),
      texto: { pt: (r.pt || {}).texto || '', en: (r.en || {}).texto || '' },
    });
  }
  for (const e of entradas) {
    if (!e.propria) continue;
    linhas.push({ chave: 'propria:' + normalizarNome(e.nome), propria: true, nome: { pt: e.nome || '(sem nome)', en: e.nome || '(no name)' }, pct: e.pct, textoAutor: e.texto, texto: { pt: e.texto, en: e.texto } });
  }
  // O bônus: piso(porcentagem × budget ÷ 100), em inteiros (12,5% = 12500 milésimos). Two Dime põe o budget em 20.
  for (const l of linhas) {
    if (B == null) l.ganho = 0;
    else if (l.penalidade) l.ganho = Math.min(0, (l.id === ID_TWO_DIME ? 20 : B) - B);
    else l.ganho = Math.floor((Math.round(l.pct * 1000) * B) / 100000);
  }
  // O bônus entra uma vez só, no chargen: depois, vale o da foto. Regra ligada depois não dá bônus, e a da foto que
  // saiu da build continua na conta.
  if (ctx.chargenEncerrado && foto) {
    const daFoto = new Map((foto.linhas || []).map((l) => [l.chave, l]));
    for (const l of linhas) {
      const fl = daFoto.get(l.chave);
      l.ganho = fl ? fl.ganho || 0 : 0;
      daFoto.delete(l.chave);
    }
    for (const fl of daFoto.values()) linhas.push({ ...fl, desligada: true });
  }
  // Texto para a narradora do Mundo sorteado: o mundo sorteado agora e o filtro.
  const ult = cr.sorteios[cr.sorteios.length - 1];
  for (const l of linhas) {
    if (!l.sorteio || l.desligada) continue;
    const vals = { drMin: ult ? ult.drMin : '?', drMax: ult ? ult.drMax : '?', lista: ult ? ult.mundo + (ult.condicao ? ' [' + ult.condicao + ']' : '') + ', DR ' + ult.dr : '-' };
    l.texto = { pt: preencher(l.texto.pt, vals), en: preencher(l.texto.en, vals) };
  }
  const total = linhas.reduce((t, l) => t + (l.ganho || 0), 0);
  return {
    ligado: cr.ligado, mostrar: linhas.length > 0, intensity: I, budget: B, baseValor: B, dr: ctx.dr, total,
    linhas, avisos: [], sorteios: cr.sorteios, filtro: cr.filtro,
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
  (casa.sorteios || []).forEach((s) => out.push('Sorteio: ' + limpaMundo(s.mundo) + (s.condicao ? ' [' + limpaMundo(s.condicao) + ']' : '') + ' | DR ' + s.dr + ' | filtro ' + s.drMin + '-' + s.drMax + ' | intensity ' + s.intensity));
  for (const l of casa.linhas) {
    if (l.desligada) continue; // a regra da foto que saiu da build não é entrada
    const campos = [limpa(l.nome.pt)];
    if (l.propria) campos.push('propria');
    else campos.push('pronta ' + l.id + ' v' + l.versao);
    if (!l.penalidade) campos.push('peso ' + porcentagemDoPeso(l.pct));
    if (l.ganho) campos.push('ganho ' + l.ganho);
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
  const cr = { ligado: true, regras: [], sorteios: [] };
  for (const l of linhas || []) {
    let m;
    // "Base do bônus: ..." (texto da 1.2.2): a base agora é sempre o budget da build, e a linha não é entrada.
    if (/^Base do bônus:/.test(l)) continue;
    // "Sorteios antes destes: N" e "Sorteio N:" (texto até a 1.2.6): o número não conta mais; fica o último sorteio.
    if (/^Sorteios antes destes:/.test(l)) continue;
    if ((m = /^Sorteio(?:\s+\d+)?:\s*(.*?)\s*\|\s*DR\s*(\d+)\s*\|\s*filtro\s*(\d+)-(\d+)\s*\|\s*intensity\s*(\d+)\s*$/.exec(l))) {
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
    // "vale", "editado" e "suspenso" (texto até a 1.2.6) não contam mais.
    const mp = /^(\S+)/.exec((campos.peso || '').trim());
    const pct = mp ? pesoDoTexto(mp[1]) : null;
    if ('propria' in campos) {
      cr.regras.push({ propria: true, nome, texto: textoDoAutor, pct: /^criacao/.test(campos.vale || '') ? 0 : pct || 0 });
    } else if (campos.pronta) {
      const mr = /^(casa\/\S+)\s+v(\d+)$/.exec(campos.pronta.trim());
      if (!mr) continue;
      cr.regras.push({ id: mr[1], versao: Number(mr[2]) });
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
  if (en && (m = /^Sorteio(?: \d+)?: (.*)$/.exec(l))) return 'Draw: ' + m[1].replace(/ \| filtro /, ' | filter ');
  if (!en && (m = /^Draw(?: \d+)?: (.*)$/.exec(l))) return 'Sorteio: ' + m[1].replace(/ \| filter /, ' | filtro ');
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
    if (g > 0) out.push(nome + ' (challenge bonus: ' + fmt(l.pct) + '% of ' + fmt(casa.baseValor) + ') +' + g + ' [' + saldo + ']');
    else if (g < 0) out.push(nome + ' -' + -g + ' [' + saldo + ']');
    else out.push(nome + ' free [' + saldo + ']');
  }
  return out;
}

// Lê de volta a seção Challenges da build de colar (e a "House rules" do formato até a 1.2.4): cada linha com o
// nome de uma regra pronta (o do desafio, em português ou em inglês) vira essa regra, ligada, com o bônus fixo dela.
// O Mundo sorteado volta com o mundo inicial do texto como sorteado. Devolve { casa (o estado da casa, ou null sem
// nenhuma regra), naoLidas (as linhas que não são de regra pronta) }.
const RX_LINHA_CASA_COLAR = /^(.+?)(?:\s+\(challenge bonus:\s*(\d+(?:\.\d+)?)%[^)]*\))?\s+(free|[+\-−]\d+)\s+\[[-−]?\d+\](?:\s+\(.*\))?$/;
const RX_LINHA_CASA_ANTIGA = /^(.+?)\s+\((?:.*)\)$/;
export function lerCasaDoColar(linhas, catalogo, ctx = {}) {
  const cat = catalogoDaCasa(catalogo);
  const regras = [];
  const sorteios = [];
  let filtro = null;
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
    if (regras.some((x) => x.id === r.id)) continue;
    const v = ultimaVersao(r);
    const y = { id: r.id, versao: v ? v.versao : 1 };
    if (r.sorteio) {
      // O mundo sorteado volta como o mundo inicial do texto; o filtro (que o texto não traz) fica só no DR dele.
      const dr = inteiro(ctx.dr, 1, 10, null);
      if (ctx.mundo && dr != null) {
        const f = { drMin: dr, drMax: dr };
        sorteios.push({ mundo: ctx.mundo, condicao: ctx.condicao || '', dr, ...f, intensity: 0 });
        filtro = f;
      }
    }
    regras.push(y);
  }
  const casa = regras.length ? normalizarRegrasDaCasa({ ligado: true, regras, sorteios, ...(filtro ? { filtro } : {}) }, cat) : null;
  return { casa, naoLidas };
}
