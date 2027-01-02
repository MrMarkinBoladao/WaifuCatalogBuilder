// Importação do texto de build do Waifu Catalog Interactive ("Copy Text of Build", ou o texto corrigido do
// WaifuCatalogBuildFix) para uma build do Main Sourcebook. Puro: sem DOM.
// O Interactive e o Sourcebook não têm as mesmas opções: o que tem o mesmo nome vira a opção oficial, o resto
// volta numa lista de "não trazidas", para a pessoa refazer à mão. Preços, descontos e saldos não são copiados:
// o Builder recalcula tudo pelas regras do Sourcebook.
import { estadoVazio, normalizarNome, acharWaifuPerk, waifuPerkCombina, chaveWaifuPerk } from './motor.js';
import { TITULO_CASA_COLAR, TITULO_CASA_COLAR_ANTIGO, lerCasaDoColar } from './casa.js';

const CABECALHOS_INTERACTIVE = new Set(['Patron', 'Challenges', 'Orbs', 'Mode', 'Heritage', 'Bindings', 'Lures', 'Other Controls',
  'Rides', 'Home Perks', 'Talents', 'Defenses', 'Misc Perks', 'Generic Waifu Perks', 'Waifu Perks']);
// Blocos do Interactive que não têm par no Sourcebook.
// "Waifu Perks" (os Specific Waifu Perks) vira o perk na companion, quando o perk está na lista oficial.
const SEM_PAR = new Set(['Patron', 'Challenges', 'Orbs', 'Mode', 'Rides', 'Generic Waifu Perks']);
// Linhas de desconto que o Interactive escreve: o Builder refaz pelas regras do Sourcebook.
const DESCONTOS = /^(Discounted because of your archetype|Discounted for duplicate talents|Discounted for duplicate defenses|Defenses discounted for retinue members)\b/;
// Sufixos que o Sourcebook põe no nome e o Interactive não.
const SUFIXOS = ['', ' Talent', ' Defense', ' Lure'];
// Nomes que mudaram entre o Interactive e o Sourcebook (o Interactive separa Wild de Environmental
// e Wyldscape de Polymorph; o Sourcebook junta cada par numa Defense só).
const APELIDOS = { wild: 'Environmental Defense', wyldscape: 'Polymorph Defense', everlasting: 'Everlasting Tune-Up' };
// Métodos de entrada do Interactive ([buy], [yoink]…) → entrada e perk de compra do Builder.
const METODO = {
  buy: { entrada: 'compra' },
  yoink: { entrada: 'compra', perk: 'yoink' },
  used: { entrada: 'compra', perk: 'slightly-used' },
  'slightly used': { entrada: 'compra', perk: 'slightly-used' },
  capture: { entrada: 'captura' },
  unbound: { entrada: 'gratis' },
};
const PAPEL = { familiar: 'familiar', follower: 'follower' };

const TIER = '(\\d+|[XYZ])';
const RX_INT = {
  mundo: /^Starting World:\s*(.*)$/,
  budget: /^Starting budget\s+(-?\d+(?:\.\d+)?)$/,
  chargen: /^Chargen finished(,\s*180\+ days have passed)?$/i,
  emprestimo: /^Took a loan for\s+(-?\d+(?:\.\d+)?)\s+credits$/,
  intensidade: /^Intensity\s*\[(-?\d+(?:\.\d+)?)\]$/,
  opcaoInt: /^(.*\S)\s+(-?\d+(?:\.\d+)?)$/,
  saldo: /^(.*?)\s*\[(-?\d+(?:\.\d+)?)\](:?)$/,
  valor: /^(.*?)\s+(free|[-+]?\d+(?:\.\d+)?)$/,
  capturados: /^Companions captured\b/,
  walkIn: new RegExp('^Walked-In as (.*) of T' + TIER + '(?: from (.*))?$'),
  // Copiar build do Builder, todas as origens no mesmo molde: "Gawr Gura (Walk-In) of T6 from Hololive",
  // "Ana (Drop-In)", "Ana (Extra, Copper-star) of T4" (e "Reimu Hakurei (Walk-In) from Touhou Project" sem tier).
  walkInNovo: new RegExp('^(.+?) \\(Walk-In\\)(?: of T' + TIER + ')?(?: from (.*))?$'),
  dropIn: /^(.+?) \(Drop-In\)$/,
  extraNovo: /^(.+?) \(Extra(?:,\s*([^)]*))?\)(?: of T(\d+))?$/,
  extraAntigo: /^Extra: (.+)$/,
  extra: /^['’]?Extra['’]? with (-?\d+(?:\.\d+)?) additional cost$/,
  substitute: new RegExp('^(.*) \\(Substitute\\) of T' + TIER + '(?: from (.*))?$'),
  possess: new RegExp('^(.*) \\(Possess\\) of T' + TIER + '(?: from (.*))?$'),
  powerSwap: new RegExp('^Power Swap to (.*)\\(T' + TIER + '\\)(?: \\[[^\\]]*\\])?$'),
  membro: new RegExp('^(.*?)\\(T' + TIER + '\\)\\[([^\\]]*)\\](?:\\{([^}]*)\\})?\\s+from\\b\\s?(.*)$'),
  capturado: new RegExp('^(.*?)\\(T' + TIER + '\\)(?:\\{([^}]*)\\})?\\s+from\\b\\s?(.*)$'),
};

// Parece texto do Interactive (e não o wcb/1 do Builder)?
export function pareceTextoDoInteractive(texto) {
  const s = String(texto || '');
  return !/^\s*WAIFU CATALOG BUILD/.test(s) && /^\s*Starting (World|budget)/m.test(s);
}

// Build do Builder com tier atual (Pessoas e tags): "Ana(T1 → T5)". O primeiro tier é o da compra ou da captura;
// o último volta como tier atual. O Interactive não tem seta, então a linha dele passa igual.
const RX_SETA_TIER = /\(T([0-9]+|[XYZxyz])((?:\s*→\s*T(?:[0-9]+|[XYZxyz]))+)\)/;
function semSetaDeTier(t) {
  return t.replace(RX_SETA_TIER, '(T$1)');
}
function tierAtualDaSeta(t) {
  const m = RX_SETA_TIER.exec(t);
  if (!m) return null;
  const ultimo = /T([0-9]+|[XYZxyz])\s*$/.exec(m[2]);
  return ultimo ? tierInteractive(ultimo[1]) : null;
}

function tierInteractive(t) {
  const s = String(t).toUpperCase();
  if (['X', 'Y', 'Z'].includes(s)) return s;
  const n = parseInt(s, 10);
  return n === 11 ? 'X' : n === 12 ? 'Y' : n === 13 ? 'Z' : n;
}

// Tira o "{dono}", o "[detalhe]" do fim, o "xN" e a marca ᵈˡᶜ do título de um item.
function partirItem(resto) {
  let s = resto.trim();
  const md = s.match(/^(.*?)\s*\{([^{}]*)\}$/);
  if (md) s = md[1];
  let detalhe = '';
  if (s.endsWith(']')) {
    let prof = 0;
    for (let k = s.length - 1; k >= 0; k--) {
      if (s[k] === ']') prof++;
      else if (s[k] === '[') {
        prof--;
        if (prof === 0) { detalhe = s.slice(k + 1, -1).trim(); s = s.slice(0, k).trimEnd(); break; }
      }
    }
  }
  let qtd = 1;
  const mq = s.match(/^(.*?)\s+x(\d+)$/);
  if (mq) { s = mq[1]; qtd = parseInt(mq[2], 10); }
  s = s.replace(/\s*ᵈˡᶜ$/, '').trim();
  return { titulo: s, qtd, detalhe };
}

// O nível do Extra na build de colar ("Copper-star" e "of T4", ou "Copper-star (tier 4)" no formato antigo) de volta
// para o valor da escolha da origem ("Copper-star (tier 4)"). Pelo tier e, sem ele, pelo nome do nível (em português
// ou em inglês: "Padrão" ou "Standard"). Sem par, a escolha fica vazia e a importação avisa.
function nivelDoExtra(dados, nivel, tier) {
  const op = ((dados.categorias.origens || {}).opcoes || []).find((o) => o.id === 'origens/extra');
  const valores = ((op && op.escolha && op.escolha.opcoes) || []).map((x) => x.valor);
  const tierDe = (v) => { const m = /\(tier\s+(\d+)\)\s*$/i.exec(v); return m ? m[1] : null; };
  const texto = String(nivel || '').trim();
  const t = tier || tierDe(texto);
  if (t) { const v = valores.find((x) => tierDe(x) === String(t)); if (v) return v; }
  const nome = normalizarNome(texto.replace(/\s*\(tier\s+\d+\)\s*$/i, '')).replace(/^standard$/, normalizarNome('Padrão'));
  return valores.find((x) => normalizarNome(x.replace(/\s*\(tier\s+\d+\)\s*$/i, '')) === nome) || '';
}

function indiceDeNomes(dados) {
  const porNome = new Map();
  for (const cat of Object.values(dados.categorias)) {
    for (const op of cat.opcoes) {
      const k = normalizarNome(op.nome);
      if (!porNome.has(k)) porNome.set(k, []);
      porNome.get(k).push(op);
    }
  }
  return porNome;
}

function acharOpcao(porNome, titulo, categorias) {
  const apelido = APELIDOS[normalizarNome(titulo).toLowerCase()];
  if (apelido) titulo = apelido;
  for (const suf of SUFIXOS) {
    const cands = (porNome.get(normalizarNome(titulo + suf)) || []).filter((op) => categorias.includes(op.categoria));
    if (cands.length) return cands[0];
  }
  return null;
}

// Mundo da build de colar ("Fairy Tail (Hundred Years' Quest) [DR 8]") de volta para { mundo, condicao, dr }. A
// condição vai entre parênteses no fim, mas há mundos e condições com parênteses no nome ("Mahouka (Irregular)",
// "19th century and earlier (no crisis)"): primeiro a lista dos World Ratings decide; fora dela, o último par de
// parênteses balanceado é a condição.
function mundoDoColar(dados, texto) {
  let t = String(texto || '').trim();
  let dr = null;
  const md = /\s*\[DR\s*(\d+)\]\s*$/i.exec(t);
  if (md) { dr = parseInt(md[1], 10); t = t.slice(0, md.index).trim(); }
  const lista = (dados && dados.mundos && Array.isArray(dados.mundos.mundos)) ? dados.mundos.mundos : [];
  const n = normalizarNome(t);
  const exato = lista.find((m) => normalizarNome(m[0]) === n && !m[1]);
  if (exato) return { mundo: exato[0], condicao: '', dr };
  const comCond = lista.find((m) => m[1] && normalizarNome(m[0] + ' (' + m[1] + ')') === n);
  if (comCond) return { mundo: comCond[0], condicao: comCond[1], dr };
  if (lista.some((m) => normalizarNome(m[0]) === n)) return { mundo: t, condicao: '', dr };
  if (t.endsWith(')')) {
    let prof = 0;
    for (let i = t.length - 1; i >= 0; i--) {
      if (t[i] === ')') prof++;
      else if (t[i] === '(' && --prof === 0) {
        const nome = t.slice(0, i).trim();
        if (nome) return { mundo: nome, condicao: t.slice(i + 1, -1).trim(), dr };
        break;
      }
    }
  }
  return { mundo: t, condicao: '', dr };
}

const CATEGORIAS_DE_COMPRA = ['heritages', 'bindings', 'lures', 'outros-controles', 'sanctuaries-e-strongholds', 'talents', 'defenses', 'outros-perks', 'servicos-e-missoes'];

export function importarDoInteractive(texto, dados) {
  const porNome = indiceDeNomes(dados);
  const estado = estadoVazio();
  const trazidas = []; // { de, para }
  const fora = []; // { secao, texto, motivo }
  const avisos = [];
  let secao = null;
  let modo = null;
  let tierOrigem = null;
  let budgetInteractive = null;
  let missaoAtual = null;
  let sobraDrxTravada = false;
  let nomeDoContractorNoTexto = ''; // "Contractor: Ana" no começo do Copiar build
  let mundoAtualNoTexto = null; // "Current World: ..." do Copiar build
  let mundosNoTexto = null; // linhas de "Available worlds:" do Copiar build
  const ordemVista = []; // 'contractor' e 'parceiro', na ordem em que as origens aparecem
  let donoDaOrigem = ''; // quem a primeira origem disse ser (para trocar se o contractor vier depois)
  const perksDoBloco = []; // { titulo, dona, texto } do bloco "Waifu Perks"
  const nomesDoWalkIn = []; // { nome, personagem } do resumo da Couple's Account
  const compras = new Map();
  const comprar = (op, qtd, escolha, extra) => {
    const k = op.id + '|' + (escolha || '') + '|' + JSON.stringify(extra || null);
    if (compras.has(k)) { compras.get(k).quantidade = (compras.get(k).quantidade || 1) + qtd; return; }
    const c = { id: op.id };
    if (escolha && op.escolha) c.escolha = escolha;
    if (qtd > 1) c.quantidade = qtd;
    Object.assign(c, extra || {});
    compras.set(k, c);
    estado.compras.push(c);
  };
  const linhas = String(texto || '').replace(/\r\n?/g, '\n').replace(/ /g, ' ').split('\n');
  let naCasa = null; // seção Challenges (ou a "House rules" até a 1.2.4): regras da casa, fora do livro
  const linhasDaCasa = { novo: [], antigo: [] };
  for (const bruta of linhas) {
    const t = bruta.trim();
    if (!t) { naCasa = null; if (modo !== 'missoes') { modo = null; secao = null; } continue; }
    // Regras da casa (fora do livro): a seção inteira é lida à parte, antes de qualquer outra leitura, para que uma
    // linha dela nunca vire linha oficial. A linha com o nome de uma regra pronta volta como essa regra ligada
    // (fonte/casa.js, lerCasaDoColar); as outras, como os desafios do Interactive, ficam de fora.
    if (t === TITULO_CASA_COLAR) { naCasa = 'novo'; continue; }
    if (t === TITULO_CASA_COLAR_ANTIGO) { naCasa = 'antigo'; fora.push({ secao: 'House rules', texto: t, motivo: 'casa' }); continue; }
    if (naCasa) { linhasDaCasa[naCasa].push(t); continue; }
    let m;
    if ((m = t.match(RX_INT.mundo))) {
      const mc = m[1].match(/^(.*?)\s*\[(.*)\]\s*$/);
      estado.mundo = (mc ? mc[1] : m[1]).trim();
      // "[DR 5]" do Copiar build é o DR do mundo; "[DR X]" vem de textos antigos do DR X. Outro colchete é a condição.
      const md = mc && mc[2].trim().match(/^DR\s*(\d+|X)$/i);
      if (md && /^x$/i.test(md[1])) estado.drx = true;
      else if (md) estado.dr = parseInt(md[1], 10);
      else if (mc) estado.condicao = mc[2].trim();
      // Copiar build do Builder: a condição vem entre parênteses antes do "[DR n]".
      if (md && !estado.condicao) { const mw = mundoDoColar(dados, estado.mundo); estado.mundo = mw.mundo; estado.condicao = mw.condicao; }
      continue;
    }
    // Copiar build do Builder: os mundos disponíveis, um por linha "- ", até a próxima linha que não é da lista.
    if (modo === 'mundos') {
      if (t.startsWith('- ')) { mundosNoTexto.push(t.slice(2).trim()); continue; }
      modo = null;
    }
    // "Current World: Fairy Tail (Hundred Years' Quest) [DR 8]". O formato antigo terminava em "— worlds visited: 4"
    // e não trazia a lista: ele só passa, como passava.
    if ((m = t.match(/^Current World:\s*(.*)$/))) { if (!/—\s*worlds visited:/i.test(m[1])) mundoAtualNoTexto = m[1].trim(); continue; }
    if (/^Available worlds:$/i.test(t)) { modo = 'mundos'; mundosNoTexto = []; continue; }
    // Título do bloco Worlds, perto do saldo (antes, as duas linhas ficavam no cabeçalho, sem título).
    if (/^Worlds$/.test(t)) { secao = null; modo = null; continue; }
    if (/^Start mode:\s*Danger Rating X\b/i.test(t)) { estado.drx = true; continue; }
    if ((m = t.match(/^Contractor:\s*(.+)$/))) { nomeDoContractorNoTexto = m[1].trim(); continue; }
    if ((m = t.match(RX_INT.budget))) { budgetInteractive = Number(m[1]); continue; }
    // Copiar build do Builder: "Chargen finished", com ", 180+ days have passed" quando os 180 dias do Intensity
    // Buybacks estão marcados no Caderno.
    if ((m = t.match(RX_INT.chargen))) { estado.chargenEncerrado = true; if (m[1]) estado.passaram180Dias = true; continue; }
    // Copiar build do Builder no DR X, com o chargen encerrado: "Final balance 1736 (1185 locked)" e a linha que diz
    // quando a sobra destrava ficam até os 7 dias; sem elas, os 7 dias passaram. As builds antigas diziam isso na
    // última linha do bloco das verbas ("DRX budget leftover: ...").
    if (/^Final balance -?\d+ \(\+?\d+ locked\)/.test(t) || /^The remaining DRX budget \(\d+\) unlocks\b/.test(t) || /^DRX budget leftover: .*usable 7 days\b/.test(t)) { sobraDrxTravada = true; continue; }
    // Copiar build do Builder: "Contract month 3 (2 months since chargen)", o Tempo de contrato do Caderno.
    if ((m = t.match(/^Contract month \d+ \((\d+) months? since chargen\)$/))) { estado.mesesDeContrato = parseInt(m[1], 10); continue; }
    // Copiar build do Builder: o bloco do salário, perto do saldo. "Contractor Salary: 4 years 6 months of contract",
    // "10,000 USD per month, 54 months paid = 540,000 USD" (é dela que sai o Tempo de contrato) e o bônus somado.
    if (/^Contractor Salary: .* of contract$/.test(t) || /^Capture bonus so far: [\d,]+ USD$/.test(t)) continue;
    if ((m = t.match(/^[\d,]+ USD per month, ([\d,]+) months? paid = [\d,]+ USD$/))) { estado.mesesDeContrato = parseInt(m[1].replace(/,/g, ''), 10); continue; }
    if ((m = t.match(RX_INT.emprestimo))) { estado.emprestimo = Math.round(Number(m[1])); continue; }
    if ((m = t.match(RX_INT.intensidade))) { secao = 'Intensity'; modo = 'intensidade'; continue; }
    if (CABECALHOS_INTERACTIVE.has(t)) { secao = t; modo = null; continue; }
    // Bloco da equipe (With A Little Help From My Friends) da build de colar: as origens dos amigos ficam como estão.
    if (/^Team \(With A Little Help From My Friends\)$/.test(t)) { secao = 'Team'; modo = null; continue; }
    if (secao === 'Team') continue;
    if (modo === 'mods' && !/^Mission Rewards\b/.test(t)) {
      const mm = t.match(/^(.*?)\s*\[([-+]?\d+(?:\.\d+)?)\]$/);
      if (mm) { estado.ajustes.push({ descricao: mm[1].trim(), valor: Math.round(Number(mm[2])) }); trazidas.push({ de: mm[1].trim(), para: 'Specific credit modifiers' }); }
      else fora.push({ secao: 'Specific credit modifiers', texto: t, motivo: 'semPar' });
      continue;
    }
    const s = t.match(RX_INT.saldo);
    if (!s) {
      // Resumo da Couple's Account no fim: "Contractor 2: Ana as Gawr Gura (Hololive) — Walk-In of T6". A linha do
      // Walk-In só traz o personagem; o nome de quem fez o Walk-In vem daqui.
      if ((m = t.match(/^Contractor \d+: (.+?) as (.+?)(?: \([^)]*\))? — Walk-In\b/))) { nomesDoWalkIn.push({ nome: m[1].trim(), personagem: m[2].trim() }); continue; }
      // Copiar build do Builder no DR X: o par entra na seção Origin como Walk-in, sem preço e sem saldo.
      if (estado.drx && (m = t.match(new RegExp('^(.+?) \\(Walk-In\\) of T' + TIER + '(?: from (.*))?$')))) {
        estado.companions.push({ nome: m[1].trim(), obra: (m[3] || '').trim(), tier: tierInteractive(m[2]), entrada: 'drx', papel: 'contractor', estado: 'no séquito' });
        ordemVista.push('parceiro');
        trazidas.push({ de: t, para: m[1].trim() + ' (T' + tierInteractive(m[2]) + ', Contractor)' });
        continue;
      }
      // A linha da base do DR X no Copiar build não é uma opção de Intensity.
      if (modo === 'intensidade' && /^Danger Rating X base value\b/i.test(t)) { estado.drx = true; continue; }
      if (modo === 'intensidade' && (m = t.match(RX_INT.opcaoInt))) {
        const op = acharOpcao(porNome, m[1], ['intensity']);
        if (op) { if (!estado.intensity.includes(op.id)) estado.intensity.push(op.id); trazidas.push({ de: m[1], para: op.nome }); }
        else fora.push({ secao: 'Intensity', texto: t, motivo: 'semPar' });
        continue;
      }
      if ((modo === 'comprados' || modo === 'capturados') && ((m = semSetaDeTier(t).match(RX_INT.membro)) || (m = semSetaDeTier(t).match(RX_INT.capturado)))) {
        const comMetodo = m.length === 6;
        const nome = m[1].trim();
        const tier = tierInteractive(m[2]);
        const metodo = comMetodo ? m[3].trim().toLowerCase() : 'capture';
        const marca = ((comMetodo ? m[4] : m[3]) || '').trim().toLowerCase();
        let cauda = (comMetodo ? m[5] : m[4]) || '';
        const vendida = /--SOLD\s*$/.test(cauda);
        const mwp = cauda.replace(/\s*--SOLD\s*$/, '').match(/\s*with Specific Waifu Perk (.*?)\s*\[T[^\]]*\]\s*$/);
        cauda = cauda.replace(/\s*--SOLD\s*$/, '').replace(/\s*with Specific Waifu Perk .*$/, '').replace(/\s*Power Swapped to .*$/, '').trim();
        const met = METODO[metodo] || (modo === 'capturados' ? METODO.capture : null);
        if (!met) { fora.push({ secao: 'Companions', texto: t, motivo: 'metodo' }); continue; }
        if (['dead', 'traded away', 'exile'].includes(marca)) { fora.push({ secao: 'Companions', texto: t, motivo: 'situacao' }); continue; }
        const cp = { nome, obra: cauda, tier, entrada: met.entrada, papel: PAPEL[marca] || 'companion', estado: vendida ? 'vendida' : 'no séquito' };
        if (met.perk) cp.perk = met.perk;
        const tAtual = tierAtualDaSeta(t);
        if (tAtual != null && String(tAtual) !== String(tier)) cp.tierAtual = tAtual;
        if (mwp) {
          for (const titulo of mwp[1].split(/\s*,\s*(?=[A-Z0-9「])/)) {
            const perk = acharWaifuPerk(dados, titulo);
            if (perk) { cp.waifuPerks = (cp.waifuPerks || []).concat([perk.titulo]); trazidas.push({ de: 'Specific Waifu Perk ' + titulo, para: 'Waifu Perk ' + perk.titulo + ' (' + nome + ')' }); }
            else fora.push({ secao: 'Waifu Perks', texto: 'Specific Waifu Perk ' + titulo + ' (' + nome + ')', motivo: 'semPar' });
          }
        }
        estado.companions.push(cp);
        trazidas.push({ de: nome, para: nome + ' (T' + tier + ')' });
        continue;
      }
      if (modo === 'missoes') {
        // "Título in Local" e, depois, recompensas "Tipo [valor];" (às vezes na mesma linha)
        let resto = t;
        let rm;
        while ((rm = resto.match(/^\s*([^[\];]+?)\s*\[([^\]]*)\];\s*/)) && missaoAtual && !/ in /.test(rm[1])) {
          const tipo = rm[1].trim();
          const valor = rm[2].trim();
          if (/^credits?$/i.test(tipo)) missaoAtual.creditos += parseInt(valor, 10) || 0;
          else missaoAtual.outras = (missaoAtual.outras ? missaoAtual.outras + '; ' : '') + tipo + ': ' + valor;
          resto = resto.slice(rm[0].length);
        }
        if (!resto.trim()) continue;
        // Título e recompensas na mesma linha: "Título in Local  Credits [30];"
        let titulo = resto;
        let recompensas = '';
        const ma = resto.match(/^(.*?\S)\s{2,}(\S.*\[[^\]]*\];.*)$/) || resto.match(/^(.*?)\s*((?:Credits?|IMG|Ticket)\s*\[[^\]]*\];.*)$/i);
        if (ma) { titulo = ma[1]; recompensas = ma[2]; }
        resto = titulo;
        const k = resto.lastIndexOf(' in ');
        const cab = resto.trim();
        missaoAtual = { nome: (k > 0 ? resto.slice(0, k) : cab).trim(), local: k > 0 ? resto.slice(k + 4).replace(/\s*\[.*$/, '').trim() : '', creditos: 0 };
        estado.missoes.push(missaoAtual);
        // recompensas na mesma linha do título
        const mesmas = [...recompensas.matchAll(/([A-Za-z][^[\];]*?)\s*\[([^\]]*)\];/g)];
        for (const r of mesmas) {
          if (/ in /.test(r[1])) continue;
          if (/^credits?$/i.test(r[1].trim())) missaoAtual.creditos += parseInt(r[2], 10) || 0;
          else missaoAtual.outras = (missaoAtual.outras ? missaoAtual.outras + '; ' : '') + r[1].trim() + ': ' + r[2].trim();
        }
        trazidas.push({ de: missaoAtual.nome, para: 'Mission Rewards' });
        continue;
      }

      continue;
    }
    // Linha com [saldo]
    if (modo === 'intensidade') { modo = null; secao = null; }
    const cabeca = s[1];
    if (RX_INT.capturados.test(cabeca)) { secao = 'Companions'; modo = 'capturados'; continue; }
    const v = cabeca.match(RX_INT.valor);
    const resto = (v ? v[1] : cabeca).trim();
    if (DESCONTOS.test(resto)) continue;
    if (/^Companions bought$/.test(resto)) { secao = 'Companions'; modo = 'comprados'; continue; }
    if (/^Specific credit modifiers$/.test(resto)) { modo = 'mods'; continue; }
    if (/^Mission Rewards$/.test(resto)) { modo = 'missoes'; missaoAtual = null; continue; }
    // A linha da Couple's Account que esta página e o WaifuCatalogBuildFix escrevem: a conta, não uma compra.
    if (/^Couple.s Account: (?:only the more expensive origin|half price)/i.test(resto)) continue;
    // Origem. "Sam: Walked-In as ..." e "Sam: Dropped-In" trazem na frente o nome de quem é a origem.
    const comDono = resto.match(/^(.+?):\s+(Walked-In as .*|Dropped-In)$/);
    const linhaOrigem = comDono ? comDono[2] : resto;
    let origem = null;
    let dono = comDono ? comDono[1].trim() : '';
    let tierDaLinha = null;
    const tirarDono = (x) => { const md = x.match(/^(.*?)\s+as\s+/i); if (md) dono = md[1].trim(); return x.replace(/^.*?\bas\s+/i, '').trim(); };
    if (linhaOrigem === 'Dropped-In') origem = { id: 'origens/drop-in' };
    else if ((m = linhaOrigem.match(RX_INT.walkIn))) { origem = { id: 'origens/walk-in', escolha: m[1].trim() + ', tier ' + tierInteractive(m[2]), obra: (m[3] || '').trim() }; tierDaLinha = tierInteractive(m[2]); }
    else if ((m = linhaOrigem.match(RX_INT.dropIn))) { origem = { id: 'origens/drop-in' }; dono = m[1].trim(); }
    else if ((m = linhaOrigem.match(RX_INT.extraNovo)) || (m = linhaOrigem.match(RX_INT.extraAntigo))) {
      const novo = m.length > 2;
      if (novo) dono = m[1].trim();
      origem = { id: 'origens/extra', escolha: nivelDoExtra(dados, novo ? m[2] : m[1], novo ? m[3] : null) };
    }
    else if ((m = linhaOrigem.match(RX_INT.walkInNovo))) {
      // Sem personagem, a linha traz quem fez o Walk-In: "You (Walk-In)", "Your SO (Walk-In)" ou o nome do contractor.
      const semPersonagem = !m[2] && !m[3] && (/^(you|your so)$/i.test(m[1].trim()) || (!!nomeDoContractorNoTexto && normalizarNome(m[1]) === normalizarNome(nomeDoContractorNoTexto)));
      if (semPersonagem) { dono = m[1].trim(); origem = { id: 'origens/walk-in', escolha: '' }; }
      else origem = { id: 'origens/walk-in', escolha: m[1].trim() + (m[2] ? ', tier ' + tierInteractive(m[2]) : ''), obra: (m[3] || '').trim() };
      if (m[2]) tierDaLinha = tierInteractive(m[2]);
    }
    else if ((m = linhaOrigem.match(RX_INT.extra))) origem = { id: 'origens/extra' };
    else if ((m = linhaOrigem.match(RX_INT.substitute))) { origem = { id: 'origens/substitute', escolha: tirarDono(m[1]) + ', tier ' + tierInteractive(m[2]), obra: (m[3] || '').trim() }; tierDaLinha = tierInteractive(m[2]); }
    else if ((m = linhaOrigem.match(RX_INT.possess))) { origem = { id: 'origens/possess', escolha: tirarDono(m[1]) + ', tier ' + tierInteractive(m[2]), obra: (m[3] || '').trim() }; tierDaLinha = tierInteractive(m[2]); }
    if (origem) {
      const nomeDoDono = /^(you|your so)$/i.test(dono) ? '' : dono;
      // É do contractor a origem de "You" ou do nome da linha "Contractor:".
      const doContractor = /^you$/i.test(dono) || (!!nomeDoContractorNoTexto && normalizarNome(dono) === normalizarNome(nomeDoContractorNoTexto));
      // Com o parceiro como Contractor 1, a origem dele vem primeiro: quando a do contractor aparece depois, as duas trocam.
      if (doContractor && estado.origem && !estado.origemParceiro && (donoDaOrigem ? !/^you$/i.test(donoDaOrigem) : estado.origem.id === 'origens/walk-in')) {
        estado.origemParceiro = { nome: /^your so$/i.test(donoDaOrigem) ? '' : donoDaOrigem, ...estado.origem };
        if (estado.contractor === donoDaOrigem) estado.contractor = '';
        if (estado.origem.id === 'origens/walk-in') estado.tierContractor = '';
        estado.origem = null;
        ordemVista.length = 0;
        ordemVista.push('parceiro');
      }
      // A segunda origem (ou a de "Your SO") é a do parceiro da Couple's Account.
      if (estado.origem || /^Your SO\b/i.test(resto) || (!doContractor && dono && nomeDoContractorNoTexto)) {
        if (estado.origemParceiro) { fora.push({ secao: 'Origin', texto: t, motivo: 'semPar' }); continue; }
        estado.origemParceiro = { nome: nomeDoDono, id: origem.id, escolha: origem.escolha || '' };
        if (origem.obra) estado.origemParceiro.obra = origem.obra;
        trazidas.push({ de: resto, para: 'Partner Origin' });
        ordemVista.push('parceiro');
        continue;
      }
      tierOrigem = tierDaLinha;
      donoDaOrigem = dono;
      ordemVista.push('contractor');
      if (nomeDoDono && !estado.contractor) estado.contractor = nomeDoDono;
      estado.origem = { id: origem.id, escolha: origem.escolha || '' };
      if (origem.obra) estado.origem.obra = origem.obra;
      if (origem.id === 'origens/extra' && !origem.escolha) avisos.push('extra');
      if (origem.id === 'origens/walk-in' && tierOrigem != null) estado.tierContractor = String(tierOrigem);
      trazidas.push({ de: resto, para: (dados.categorias.origens.opcoes.find((o) => o.id === origem.id) || {}).nome + (origem.escolha ? ' [' + origem.escolha + ']' : '') });
      continue;
    }
    if ((m = resto.match(RX_INT.powerSwap))) {
      const op = acharOpcao(porNome, 'Power Swap', ['outros-perks']);
      const extra = tierOrigem != null ? { swap: { de: tierOrigem, para: tierInteractive(m[2]), situacao: 'nova' } } : null;
      if (op) { comprar(op, 1, m[1].trim() + ' (T' + tierInteractive(m[2]) + ')', extra); trazidas.push({ de: resto, para: 'Power Swap' }); }
      continue;
    }
    if (SEM_PAR.has(secao)) { fora.push({ secao, texto: t, motivo: 'semPar' }); continue; }
    if (secao === 'Waifu Perks') {
      // "Darkness(T10) [Konjiki no Yami]" (BuildFix e esta página) ou só "Darkness": liga à companion no fim,
      // porque as companions vêm depois no texto.
      const titulo = resto.replace(/\s*(?:\(T[^)]*\)|\[[^\]]*\]|\s[-+]\d.*|\sfree\b.*)[\s\S]*$/, '').trim();
      const mDona = resto.match(/\[([^\]]*)\]/);
      perksDoBloco.push({ titulo: titulo || resto, dona: mDona ? mDona[1].trim() : '', texto: t });
      continue;
    }
    // Waifu Perk da origem, logo depois dela: "Waifu Perk Darkness(T10) -950" (contractor) ou
    // "Waifu Perk Darkness(T10) [Konjiki no Yami] -950" (o do parceiro, no WaifuCatalogBuildFix).
    if ((m = resto.match(/^Waifu Perk (.*?)\s*\(T[^)]*\)(?:\s*\[([^\]]*)\])?/))) {
      const perk = acharWaifuPerk(dados, m[1].trim());
      const quem = (m[2] || '').trim();
      const par = estado.origemParceiro;
      const nomeDaOrigem = (o) => String((o && o.escolha) || '').replace(/,\s*tier\s+\S+\s*$/i, '').trim();
      const ehDoParceiro = !!(par && quem && (normalizarNome(quem) === normalizarNome(nomeDaOrigem(par)) || normalizarNome(quem) === normalizarNome(par.nome || '')));
      const alvo = ehDoParceiro ? par : estado.origem;
      if (!perk || !alvo) { fora.push({ secao: secao || 'Origin', texto: t, motivo: 'semPar' }); continue; }
      if (!(alvo.waifuPerks || []).some((x) => chaveWaifuPerk(x) === chaveWaifuPerk(perk.titulo))) alvo.waifuPerks = (alvo.waifuPerks || []).concat([perk.titulo]);
      trazidas.push({ de: 'Waifu Perk ' + m[1].trim(), para: 'Waifu Perk ' + perk.titulo + ' (' + (ehDoParceiro ? 'Partner Origin' : 'Origin') + ')' });
      continue;
    }
    const it = partirItem(resto);
    const op = acharOpcao(porNome, it.titulo, CATEGORIAS_DE_COMPRA);
    if (!op) { fora.push({ secao: secao || '-', texto: t, motivo: 'semPar' }); continue; }
    comprar(op, it.qtd, it.detalhe);
    trazidas.push({ de: it.titulo + (it.qtd > 1 ? ' x' + it.qtd : ''), para: op.nome });
  }
  for (const w of perksDoBloco) {
    const perk = acharWaifuPerk(dados, w.titulo);
    if (!perk) { fora.push({ secao: 'Waifu Perks', texto: w.texto, motivo: 'semPar' }); continue; }
    // A dona: a companion do nome entre colchetes, a pessoa de uma origem com esse nome, ou quem o perk cita.
    const nomeDaOrigem = (o) => (o ? String(o.escolha || '').replace(/,\s*tier\s+\S+\s*$/i, '').trim() : '');
    const origens = [estado.origem, estado.origemParceiro].filter((o) => o && nomeDaOrigem(o));
    const dona = (w.dona && estado.companions.find((c) => normalizarNome(c.nome) === normalizarNome(w.dona))) ||
      (w.dona && origens.find((o) => normalizarNome(nomeDaOrigem(o)) === normalizarNome(w.dona))) ||
      estado.companions.find((c) => waifuPerkCombina(perk, c.nome)) ||
      origens.find((o) => waifuPerkCombina(perk, nomeDaOrigem(o)));
    if (!dona) { fora.push({ secao: 'Waifu Perks', texto: w.texto, motivo: 'semDona' }); continue; }
    if ((dona.waifuPerks || []).some((x) => chaveWaifuPerk(x) === chaveWaifuPerk(perk.titulo))) continue; // já veio da linha da companion
    dona.waifuPerks = (dona.waifuPerks || []).concat([perk.titulo]);
    trazidas.push({ de: w.titulo, para: 'Waifu Perk ' + perk.titulo + ' (' + (dona === estado.origem ? 'Origin' : dona === estado.origemParceiro ? 'Partner Origin' : dona.nome) + ')' });
  }
  // Walk-In sem nome na linha da origem: o nome volta do resumo da Couple's Account, pelo personagem.
  const personagemDe = (o) => String((o && o.escolha) || '').replace(/,\s*tier\s+\S+\s*$/i, '').trim();
  const nomeDoWalkIn = (o) => (o && o.id === 'origens/walk-in' ? (nomesDoWalkIn.find((x) => normalizarNome(x.personagem) === normalizarNome(personagemDe(o))) || {}).nome : '');
  if (estado.origemParceiro && !estado.origemParceiro.nome && nomeDoWalkIn(estado.origemParceiro)) estado.origemParceiro.nome = nomeDoWalkIn(estado.origemParceiro);
  if (estado.origem && !estado.contractor && nomeDoWalkIn(estado.origem)) estado.contractor = nomeDoWalkIn(estado.origem);
  // O parceiro veio antes do contractor na seção Origin: ele é o Contractor 1.
  if (ordemVista[0] === 'parceiro' && ordemVista.includes('contractor')) estado.ordemContractors = ['parceiro', 'contractor'];
  // "Acabaram os 7 dias" do DR X (Caderno): marcada quando o chargen está encerrado e a sobra não aparece travada.
  if (estado.drx && estado.chargenEncerrado) estado.drxSeteDias = !sobraDrxTravada;
  // Mundos disponíveis do Copiar build: o primeiro é o inicial (já veio de "Starting World"); o mundo atual é o da
  // linha "Current World" (o mais recente, se o mesmo mundo aparece duas vezes).
  if (mundosNoTexto) {
    for (const l of mundosNoTexto) {
      if (/\s—\s*starting world$/i.test(l)) continue;
      const mw = mundoDoColar(dados, l);
      if (mw.mundo) estado.mundosVisitados.push({ mundo: mw.mundo, condicao: mw.condicao, dr: mw.dr });
    }
    const chave = (m) => normalizarNome(m.mundo) + '|' + normalizarNome(m.condicao || '');
    const at = mundoAtualNoTexto ? mundoDoColar(dados, mundoAtualNoTexto) : null;
    let k = at ? estado.mundosVisitados.map(chave).lastIndexOf(chave(at)) + 1 : 0;
    if (at && k === 0 && chave(at) !== chave({ mundo: estado.mundo, condicao: estado.condicao })) k = estado.mundosVisitados.length;
    estado.mundoAtual = k;
  }
  const catCasa = dados && dados.casa ? dados.casa.catalogo : null;
  const ctxCasa = { base: budgetInteractive, mundo: estado.mundo, condicao: estado.condicao, dr: estado.dr };
  const lidaNova = lerCasaDoColar(linhasDaCasa.novo, catCasa, ctxCasa);
  const lidaAntiga = lerCasaDoColar(linhasDaCasa.antigo, catCasa, { ...ctxCasa, antigo: true });
  for (const x of lidaNova.naoLidas) fora.push({ secao: 'Challenges', texto: x, motivo: 'semPar' });
  for (const x of lidaAntiga.naoLidas) fora.push({ secao: 'House rules', texto: x, motivo: 'casa' });
  const casa = lidaNova.casa || lidaAntiga.casa;
  if (casa) estado.regrasDaCasa = casa;
  if (!estado.mundo && !estado.origem && !estado.compras.length && !estado.companions.length) return { erro: 'vazio' };
  return { estado, trazidas, fora, avisos, budgetInteractive };
}
