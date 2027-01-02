// Motor de cálculo do Waifu Catalog Builder.
// Puro: recebe o estado da build e os dados, devolve o resultado. Sem DOM, sem rede, sem relógio.
// Roda em Node (testes) e dentro da página (montada por ferramentas/montar.mjs).
// Contrato dos dados: docs/esquema-de-dados.md. Formato do texto: docs/formato-da-build.md.

export const VERSAO_BUILDER = '1.2.9';

// Opções de Team Play que trazem outras pessoas para a criação da build.
export const ID_COUPLES_ACCOUNT = 'intensity/couples-account-cooperative';
export const ID_MY_FRIENDS = 'intensity/with-a-little-help-from-my-friends-cooperative';

// Ordem fixa dos blocos de opção no texto (blocos 2 a 13 do formato).
export const BLOCOS = [
  { categoria: 'intensity', titulo: 'Intensity' },
  { categoria: 'origens', titulo: 'Origin' },
  { categoria: 'heritages', titulo: 'Heritage' },
  { categoria: 'bindings', titulo: 'Bindings' },
  { categoria: 'lures', titulo: 'Lures' },
  { categoria: 'outros-controles', titulo: 'Other Controls' },
  { categoria: 'sanctuaries-e-strongholds', titulo: 'Sanctuaries & Strongholds' },
  { categoria: 'talents', titulo: 'Talents' },
  { categoria: 'defenses', titulo: 'Defenses' },
  { categoria: 'outros-perks', titulo: 'Other Perks' },
  { categoria: 'servicos-e-missoes', titulo: 'Company Services' },
];

// Regras especiais conhecidas pelo motor. `implementada: false` faz o app e o texto avisarem.
// Todo id usado em `regraEspecial` nos dados precisa estar aqui e em docs/regras-especiais.md.
export const REGRAS_ESPECIAIS = {
  'defense-rebates': {
    implementada: true,
    titulo: 'Defense Rebates',
    aviso: 'o Builder não calcula o desconto de Defenses por traços da origem do séquito.',
  },
  'desconto-por-arquetipo': {
    implementada: true,
    titulo: 'Desconto por arquétipo',
    aviso: 'o Builder não calcula o desconto de heritage por arquétipo compartilhado.',
  },
  'custo-textual': {
    implementada: false,
    titulo: 'Custo descrito em texto',
    aviso: 'o custo desta opção depende de uma regra que o Builder não calcula; informe o custo à mão.',
  },
  'diferenca-de-tier': {
    implementada: true,
    titulo: 'Diferença de tier (Power Swap)',
    aviso: 'o Builder não calcula o preço pela diferença de tier; informe o custo à mão.',
  },
  'divisao-captura-venda': {
    implementada: true,
    titulo: 'Divisão entre captura e venda',
    aviso: 'o Builder calcula o ganho e a venda de cada companion pela divisão padrão; com esta cláusula, informe os valores à mão.',
  },
  'requisito-textual': {
    implementada: false,
    titulo: 'Requisito descrito em texto',
    aviso: 'o requisito desta opção é uma condição que o Builder não verifica.',
  },
};

export function regraImplementada(id) {
  const r = REGRAS_ESPECIAIS[id];
  return !!(r && r.implementada);
}

// ---------------------------------------------------------------------------
// Texto

export function normalizarNome(s) {
  return String(s == null ? '' : s)
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function teto(x) {
  // Todo preço de compra é arredondado para cima. Evita ruído de ponto flutuante (ex.: 20*0.6 = 12.000000000000002).
  return Math.ceil(Math.round(x * 1e6) / 1e6);
}

function sinal(n) {
  return n >= 0 ? '+' + n : String(n);
}

// ---------------------------------------------------------------------------
// Índice dos dados

export function indexarDados(dados) {
  if (dados && dados.__indice) return dados.__indice;
  const porId = new Map();
  const porCategoria = new Map();
  const porNome = new Map(); // categoria -> Map(nome normalizado -> opcao)
  const ordem = new Map(); // id -> posição global (ordem do documento)
  let pos = 0;
  const cats = dados.categorias || {};
  for (const cat of Object.keys(cats)) {
    const lista = cats[cat].opcoes || [];
    porCategoria.set(cat, lista);
    const m = new Map();
    for (const op of lista) {
      porId.set(op.id, op);
      ordem.set(op.id, pos++);
      const chave = normalizarNome(op.nome);
      if (!m.has(chave)) m.set(chave, op);
    }
    porNome.set(cat, m);
  }
  const indice = { porId, porCategoria, porNome, ordem };
  try {
    Object.defineProperty(dados, '__indice', { value: indice, enumerable: false });
  } catch (e) {
    /* objeto congelado: sem cache */
  }
  return indice;
}

// ---------------------------------------------------------------------------
// Economia

export function intensityDaConta(soma, economia) {
  const base = (economia && economia.intensity && economia.intensity.base) ?? 1;
  const conta = base + soma;
  const minimo = (economia && economia.intensity && economia.intensity.minimo) ?? 0;
  const teto = (economia && economia.intensity && economia.intensity.tetoParaBudget) ?? 10;
  return { base, conta, valida: conta >= minimo, efetiva: Math.min(teto, Math.max(minimo, conta)) };
}

function linhaDaTabela(tabela, intensity) {
  if (!tabela) return null;
  const p = tabela.porIntensity || tabela;
  return p[String(intensity)] || null;
}

export function budgetInicial(economia, intensityEfetiva, dr) {
  const linha = linhaDaTabela(economia.budgetInicial, intensityEfetiva);
  if (!linha) return null;
  const v = linha[dr - 1];
  return typeof v === 'number' ? v : null;
}

// Verbas fixas do Danger Rating X depois das Intensity que fazem perder uma delas (Heritages Banned, No Bindings,
// Nomad, Lawless). total = soma das verbas que sobram.
// Ao escolher o modo Danger Rating X: cada opção de Intensity obrigatória
// (Couple's Account) é marcada sozinha quando nada do grupo dela está marcado.
// Se outra opção do mesmo grupo já está marcada, nada muda e o erro de
// requisito continua avisando.
export function intensityAoEscolherDrx(idsIntensity, dados) {
  const cfg = dados && dados.economia && dados.economia.dangerRatingX;
  const ops = dados && dados.categorias && dados.categorias.intensity ? dados.categorias.intensity.opcoes : [];
  const ids = Array.isArray(idsIntensity) ? idsIntensity.slice() : [];
  if (!cfg) return ids;
  const porId = new Map(ops.map((o) => [o.id, o]));
  for (const id of cfg.obrigatorias || []) {
    const op = porId.get(id);
    if (!op || ids.includes(id)) continue;
    const ocupado = ids.some((x) => {
      const o = porId.get(x);
      return o && ((op.grupo && o.grupo === op.grupo) || (op.exclusoes || []).includes(x) || (o.exclusoes || []).includes(id));
    });
    if (!ocupado) ids.push(id);
  }
  return ids;
}

// Opções que a Intensity marcada tira da loja ("is not available for purchase"), para a interface deixar desativadas:
// - as exclusões de cada Intensity que apontam para fora da Intensity (What You See Is What You Get, Twilight Zone etc.);
// - a categoria inteira de `bloqueia-categoria`, menos o `exceto` (No Bindings, Heritages Banned);
// - com `so-uma-do-grupo`, as outras opções do grupo exclusivo depois que uma já foi comprada (Only One Heritage).
// Devolve Map(id da opção -> opção de Intensity que a bloqueia). A primeira Intensity da lista ganha.
export function bloqueiosDeIntensity(idsIntensity, indice, idsComprados = []) {
  const bloqueios = new Map();
  const comprados = new Set(idsComprados || []);
  const marca = (id, opInt) => {
    if (!bloqueios.has(id)) bloqueios.set(id, opInt);
  };
  for (const idInt of idsIntensity || []) {
    const opInt = indice.porId.get(idInt);
    if (!opInt) continue;
    for (const x of opInt.exclusoes || []) {
      const alvo = indice.porId.get(x);
      if (alvo && alvo.categoria !== 'intensity') marca(x, opInt);
    }
    for (const ef of opInt.efeitos || []) {
      if (ef.tipo !== 'regra') continue;
      if (ef.id === 'bloqueia-categoria') {
        const excecoes = new Set(ef.exceto || []);
        for (const o of indice.porCategoria.get(ef.categoria) || []) if (!excecoes.has(o.id)) marca(o.id, opInt);
      } else if (ef.id === 'so-uma-do-grupo') {
        const doGrupo = [];
        for (const lista of indice.porCategoria.values()) for (const o of lista) if (o.grupoExclusivo === ef.grupo) doGrupo.push(o);
        if (doGrupo.some((o) => comprados.has(o.id))) for (const o of doGrupo) if (!comprados.has(o.id)) marca(o.id, opInt);
      }
    }
  }
  return bloqueios;
}

export function verbasDoDrx(cfg, idsIntensity) {
  const verbas = { ...((cfg && cfg.verbas) || {}) };
  const perdidas = [];
  for (const [id, chave] of Object.entries((cfg && cfg.perdeVerba) || {})) {
    if (idsIntensity.includes(id) && verbas[chave]) {
      perdidas.push({ chave, verba: verbas[chave], id });
      verbas[chave] = 0;
    }
  }
  return { verbas, perdidas, total: Object.values(verbas).reduce((a, v) => a + v, 0) };
}

// Índice com as opções que uma Intensity reprecifica (bloco `intensityNosPrecos` de economia.json): preço fixo novo,
// fator sobre o preço (também em cada escolha de `porEscolha`) e repetição sem limite.
export function indiceComIntensity(ix, idsIntensity, eco) {
  const cfg = eco && eco.intensityNosPrecos && eco.intensityNosPrecos.opcoes;
  if (!cfg) return ix;
  const muda = new Map();
  for (const idI of idsIntensity) {
    for (const m of cfg[idI] || []) {
      const op = muda.get(m.id) || ix.porId.get(m.id);
      if (!op) continue;
      const nova = { ...op, precoPorIntensity: idI };
      if (typeof m.custo === 'number') nova.custo = { ...(op.custo || {}), tipo: 'fixo', valor: m.custo };
      if (typeof m.fator === 'number' && op.custo) {
        if (op.custo.tipo === 'porEscolha' && op.escolha && Array.isArray(op.escolha.opcoes)) {
          nova.escolha = { ...op.escolha, opcoes: op.escolha.opcoes.map((a) => (typeof a.custo === 'number' ? { ...a, custo: Math.ceil(a.custo * m.fator) } : a)) };
        } else if (op.custo.tipo === 'fixo' || op.custo.tipo === 'dobraPorPessoa') nova.custo = { ...op.custo, valor: Math.ceil(op.custo.valor * m.fator) };
      }
      if (m.semLimite) nova.repeticao = { ...(op.repeticao || {}), max: null };
      if (m.porPessoa) {
        // À la carte e Expiring Warranty: uma cópia de Warranty Plan por pessoa, marcada na caixa da pessoa. No
        // Expiring cada cópia vale uma vez só, então a mesma pessoa pode ter várias.
        nova.porPessoa = true;
        nova.paraPessoa = m.repetePorPessoa ? { repete: true } : {};
      }
      muda.set(m.id, nova);
    }
  }
  if (!muda.size) return ix;
  const troca = (o) => muda.get(o.id) || o;
  const porId = new Map(ix.porId);
  for (const [k, v] of muda) porId.set(k, v);
  const porCategoria = new Map();
  for (const [cat, l] of ix.porCategoria) porCategoria.set(cat, l.map(troca));
  const porNome = new Map();
  for (const [cat, m] of ix.porNome) porNome.set(cat, new Map([...m].map(([k, o]) => [k, troca(o)])));
  return { porId, porCategoria, porNome, ordem: ix.ordem };
}

export function limiteEmprestimoInicial(economia, intensityEfetiva) {
  const e = economia.emprestimo;
  if (!e) return null;
  const linha = e.limiteBuildInicial || {};
  const v = linha[String(intensityEfetiva)];
  return typeof v === 'number' ? v : null;
}

export function ehTierImaginario(t) {
  return t === 'X' || t === 'Y' || t === 'Z';
}

// Tiers de uma pessoa em sequência, sem repetir: "T1", "T1 → T5" ou "T9 → T10 → T11". O primeiro é o tier do
// cadastro (com ? quando falta); os vazios e os iguais ao anterior saem.
export function rotuloDeTiers(...tiers) {
  const out = [];
  tiers.forEach((x, i) => {
    const n = x == null ? null : normalizarTier(x);
    const v = n != null ? String(n) : i === 0 ? '?' : null;
    if (v != null && out[out.length - 1] !== v) out.push(v);
  });
  return out.length ? out.map((v) => 'T' + v).join(' → ') : 'T?';
}

// Tier de uma companion ganha em missão ou PvP: "T9", ou "T9 → T10" quando a história mudou o tier com que ela veio.
// O tier atual de Pessoas e tags (tierAtual) entra no fim; ele só muda a venda.
export function rotuloTierGanho(it) {
  if (!it) return 'T?';
  return it.tierOriginal != null ? rotuloDeTiers(it.tierOriginal, it.tier == null ? '?' : it.tier, it.tierAtual) : rotuloDeTiers(it.tier, it.tierAtual);
}

// Tier atual de uma companion já no séquito (Pessoas e tags): o tier efetivo no passo 3 (treino e equipamento). Vale
// para a venda (Sales); a captura e a compra seguem o tier do cadastro.
// Sem tier atual, ou igual ao tier de referência, devolve null.
export function tierAtualValido(cp, referencia) {
  const a = cp && cp.tierAtual != null ? normalizarTier(cp.tierAtual) : null;
  return a != null && String(a) !== String(normalizarTier(referencia)) ? a : null;
}

export function normalizarTier(t) {
  if (t == null) return null;
  const s = String(t).trim().toUpperCase();
  if (s === 'X' || s === 'Y' || s === 'Z') return s;
  const n = Number(s);
  return Number.isInteger(n) && n >= 1 && n <= 10 ? n : null;
}

// Power Swap: preço do tier novo (do dono original do poder) menos o do tier da pessoa no passo 1a.
// Em quem já está no séquito soma 20% do preço do tier antigo. Em quem não foi comprado ('outra'),
// não devolve crédito: o resultado negativo vira 0. swap = { de, para, situacao: 'nova'|'comprada'|'outra' }.
// `auto` (opcional) traz o tier no passo 1a e a situação tirados da pessoa que recebe, para quando o swap não diz.
// Tier imaginário (X, Y, Z) custa IMG: a conta é a mesma, em créditos e IMG separados (a parte de IMG de 20% que
// não fecha um ticket vira créditos, 1 IMG = 1000).
export const SITUACOES_SWAP = ['nova', 'comprada', 'outra'];
export function custoPowerSwap(economia, swap, auto) {
  const s = swap || {};
  const a = auto || {};
  const deInformado = s.de !== undefined && s.de !== null && s.de !== '' ? normalizarTier(s.de) : null;
  const de = deInformado != null ? deInformado : normalizarTier(a.de);
  const para = normalizarTier(s.para);
  if (de == null && para == null) return { ok: false, motivo: 'informe o tier antigo e o tier novo' };
  if (para == null) return { ok: false, motivo: 'escolha de quem é o poder (o tier novo)', de };
  if (de == null) return { ok: false, motivo: 'informe o tier antigo e o tier novo', para };
  const situacaoInformada = SITUACOES_SWAP.includes(s.situacao) ? s.situacao : null;
  const situacao = situacaoInformada || (SITUACOES_SWAP.includes(a.situacao) ? a.situacao : 'nova');
  const pDe = precoDoTier(economia, de);
  const pPara = precoDoTier(economia, para);
  if (!pDe || !pPara) return { ok: false, motivo: 'tier sem preço na tabela' };
  const cambio = (economia.tiersImaginarios && economia.tiersImaginarios.creditosPorImg) || 1000;
  let creditos = pPara.creditos - pDe.creditos;
  let img = pPara.img - pDe.img;
  let taxaCreditos = 0;
  let taxaImg = 0;
  if (situacao !== 'nova') {
    if (pDe.img) {
      const v = pDe.img * 0.2;
      taxaImg = Math.floor(v + 1e-9);
      taxaCreditos = Math.round((v - taxaImg) * cambio);
    } else taxaCreditos = Math.round(pDe.creditos * 0.2);
  }
  creditos += taxaCreditos;
  img += taxaImg;
  if (situacao === 'outra') {
    if (creditos < 0) creditos = 0;
    if (img < 0) img = 0;
  }
  return {
    ok: true, creditos, img, de, para, situacao,
    deAuto: deInformado == null, situacaoAuto: !situacaoInformada,
    conta: { precoDe: pDe, precoPara: pPara, taxaCreditos, taxaImg },
  };
}

// Quem recebe cada Power Swap e o que o Builder tira dessa pessoa: o tier dela no passo 1a (com os Waifu Perks e
// com o Power Swap anterior na mesma pessoa, que este substitui) e a situação (na compra, já no séquito, não comprada).
// A compra sem pessoa (saves de antes) é do contractor. Devolve { porCompra: Map(compra → contexto),
// final: Map(chave da pessoa → { para, alvo }) }, com 'contractor' como chave do contractor.
export function chaveDaPessoaDoSwap(c) {
  const p = normalizarNome(pessoaDaCopia(c));
  return !p || p === 'contractor' ? 'contractor' : p;
}
export function contextosDoPowerSwap(estado, dados) {
  const ix = indexarDados(dados);
  const porCompra = new Map();
  const final = new Map();
  const e = estado || {};
  const chargenAberto = !e.chargenEncerrado;
  const situacaoDeQuemComprou = chargenAberto ? 'nova' : 'comprada';
  let companions = null;
  const temPerks = (x) => !!(x && Array.isArray(x.waifuPerks) && x.waifuPerks.length);
  const tierDaOrigem = (o, tierInformado) => {
    const op = o && o.id ? ix.porId.get(o.id) : null;
    const pessoa = pessoaDaOrigem(o, op, tierInformado);
    let tier = tierInformado != null ? tierInformado : pessoa ? pessoa.tier : null;
    if (tier != null && pessoa && temPerks(o)) tier = aplicarWaifuPerks({ ...pessoa, tier, waifuPerks: o.waifuPerks }, dados).tierFinal;
    return tier;
  };
  const ultimo = new Map();
  for (const c of e.compras || []) {
    if (!c || c.id !== ID_POWER_SWAP) continue;
    const chave = chaveDaPessoaDoSwap(c);
    let ctx;
    if (chave === 'contractor') {
      const inf = e.tierContractor !== undefined && e.tierContractor !== '' && e.tierContractor !== null ? normalizarTier(e.tierContractor) : null;
      ctx = { pessoa: 'contractor', tipo: 'contractor', de: tierDaOrigem(e.origem, inf), situacao: situacaoDeQuemComprou, comPerks: temPerks(e.origem) };
    } else if (chave === 'parceiro') {
      ctx = { pessoa: 'parceiro', tipo: 'parceiro', de: tierDaOrigem(e.origemParceiro, null), situacao: situacaoDeQuemComprou, comPerks: temPerks(e.origemParceiro) };
    } else {
      if (!companions) companions = (e.companions || []).concat(recompensasDeMissoes(e).companions, recompensasDePvp(e).companions);
      const cp = companions.find((x) => x && normalizarNome(x.nome) === chave);
      ctx = cp
        ? { pessoa: cp.nome, tipo: 'companion', de: tierComWaifuPerks(cp, dados), situacao: (cp.entrada || 'compra') === 'compra' ? situacaoDeQuemComprou : 'outra', entrada: cp.entrada || 'compra', comPerks: temPerks(cp) }
        : { pessoa: pessoaDaCopia(c), tipo: 'fora', de: null, situacao: null };
    }
    if (ultimo.has(chave)) { ctx.de = ultimo.get(chave); ctx.trocaAnterior = true; }
    porCompra.set(c, ctx);
    const para = c.swap ? normalizarTier(c.swap.para) : null;
    if (para != null) {
      ultimo.set(chave, para);
      final.set(chave, { para, alvo: c.swap.alvo || null, escolha: c.escolha || '' });
    }
  }
  return { porCompra, final };
}

// ---------------------------------------------------------------------------
// Specific Waifu Perks (Waifu Catalog Setting-Specific Supplement, a lista oficial; dados/banco/waifu-perks.json).
// Cada perk é de uma ou mais personagens, tem um custo em créditos (negativo é devolução), às vezes IMG, e quase
// sempre muda o tier da pessoa (de → para). Alguns pedem outro perk antes na mesma pessoa (requer) ou em alguém do
// séquito (requerNaBuild). Um preço por pessoa ("400 (Lancer Alter) or 380 (Saber/Saber Alter)") vem em `opcoes`.

export function chaveWaifuPerk(s) {
  return String(s == null ? '' : s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
}

export function listaDeWaifuPerks(dados) {
  return (dados && Array.isArray(dados.waifuPerks) && dados.waifuPerks) || [];
}

export function acharWaifuPerk(dados, titulo) {
  const k = chaveWaifuPerk(titulo);
  if (!k) return null;
  return listaDeWaifuPerks(dados).find((p) => chaveWaifuPerk(p.titulo) === k) || null;
}

// Palavras do nome, sem o que está entre parênteses; "Entropy I/Leylah" são dois nomes da mesma pessoa.
function palavrasDoNome(s) {
  return String(s || '').replace(/\([^()]*\)/g, ' ').normalize('NFKD').toLowerCase().replace(/[^a-z0-9\s]+/g, ' ').split(/\s+/).filter(Boolean);
}
function nomeCombina(a, b) {
  const pa = palavrasDoNome(a);
  const pb = palavrasDoNome(b);
  if (!pa.length || !pb.length) return false;
  const contem = (x, y) => x.every((w) => y.includes(w));
  return contem(pa, pb) || contem(pb, pa);
}

// A pessoa (pelo nome) é uma das personagens do perk?
export function waifuPerkCombina(perk, nome) {
  if (!perk || !String(nome || '').trim()) return false;
  return (perk.waifu || []).some((w) => String(w).split('/').some((alias) => nomeCombina(alias, nome)));
}

// Perks que combinam com a pessoa, na ordem da lista.
export function waifuPerksDaPessoa(dados, nome) {
  return listaDeWaifuPerks(dados).filter((p) => waifuPerkCombina(p, nome));
}

// Preço do perk para a pessoa: com `opcoes`, a que tem o nome dela; sem nenhuma que combine, a primeira.
export function custoDoWaifuPerk(perk, nome) {
  if (!perk.opcoes || !perk.opcoes.length) return { custo: perk.custo || 0, img: perk.img || 0, rotulo: '', achou: true };
  const op = perk.opcoes.find((o) => String(o.rotulo).split(/\s*(?:,|\/)\s*/).some((r) => nomeCombina(r, nome) || palavrasDoNome(nome).includes(chaveWaifuPerk(r))));
  const o = op || perk.opcoes[0];
  return { custo: o.custo, img: perk.img || 0, rotulo: o.rotulo, achou: !!op };
}

// Aplica os perks de uma pessoa (cp.waifuPerks, títulos na ordem da compra). Devolve o tier final, uma linha por perk
// e avisos [etiqueta, texto]. Quem não foi comprado com créditos não recebe a devolução de um perk de custo negativo.
export function aplicarWaifuPerks(cp, dados, todosOsPerksDaBuild) {
  const titulos = Array.isArray(cp && cp.waifuPerks) ? cp.waifuPerks.filter((x) => String(x || '').trim()) : [];
  let tier = normalizarTier(cp && cp.tier);
  const linhas = [];
  const avisos = [];
  const feitos = new Set();
  const quem = (cp && cp.quem) || 'Companion ' + (cp && cp.nome);
  for (const titulo of titulos) {
    const perk = acharWaifuPerk(dados, titulo);
    if (!perk) { avisos.push(['ERRO', quem + ': Waifu Perk desconhecido (' + titulo + ').']); continue; }
    const k = chaveWaifuPerk(perk.titulo);
    if (feitos.has(k)) { avisos.push(['ERRO', quem + ': ' + perk.titulo + ' comprado duas vezes; um Waifu Perk só se compra uma vez por pessoa.']); continue; }
    if (!waifuPerkCombina(perk, cp.nome)) avisos.push(['AVISO', quem + ': ' + perk.titulo + ' é de ' + (perk.waifu || []).join(', ') + (perk.obra ? ' (' + perk.obra + ')' : '') + '; confira se é a mesma pessoa.']);
    for (const r of perk.requer || []) if (!feitos.has(chaveWaifuPerk(r))) avisos.push(['ERRO', quem + ': ' + perk.titulo + ' pede ' + r + ' antes, na mesma pessoa.']);
    for (const r of perk.requerNaBuild || []) if (!(todosOsPerksDaBuild || new Set()).has(chaveWaifuPerk(r))) avisos.push(['ERRO', quem + ': ' + perk.titulo + ' pede ' + r + ' em alguém do séquito.']);
    const de = perk.de == null ? [] : [].concat(perk.de);
    if (de.length && tier != null) {
      const ordem = (t) => (t === 'X' ? 11 : t === 'Y' ? 12 : t === 'Z' ? 13 : t);
      const ok = de.some((d) => d === tier) || (perk.deOuMais && ordem(tier) >= ordem(de[0]));
      if (!ok) avisos.push(['AVISO', quem + ': ' + perk.titulo + ' parte do tier ' + de.join(' ou ') + (perk.deOuMais ? ' ou mais' : '') + ', e a pessoa está no tier ' + tier + '.']);
    }
    const preco = custoDoWaifuPerk(perk, cp.nome);
    if (!preco.achou) avisos.push(['AVISO', quem + ': ' + perk.titulo + ' tem preço por pessoa; o Builder usou o de ' + preco.rotulo + '.']);
    let custo = preco.custo;
    let semDevolucao = false;
    if (custo < 0 && (cp.entrada || 'compra') !== 'compra') { custo = 0; semDevolucao = true; }
    const para = perk.para == null ? tier : normalizarTier(perk.para);
    linhas.push({
      tipo: 'waifuPerk', nome: perk.titulo, companion: cp.nome, obra: perk.obra || '', de: tier, para, ...(cp.dono ? { dono: cp.dono } : {}),
      custo, custoImg: preco.img || 0, rotulo: preco.rotulo || '', semDevolucao, devolucao: preco.custo < 0 ? -preco.custo : 0,
    });
    feitos.add(k);
    tier = para;
  }
  return { tierFinal: tier, linhas, avisos };
}

// A pessoa de uma origem que é um personagem: Possess e Substitute ("Nome, tier N", pagos pelo preço do tier) e Walk-In
// (nome, e o tier pode vir só no tier do contractor). Drop-In e Extra não são um personagem: devolve null.
export function pessoaDaOrigem(origem, op, tierContractor) {
  if (!origem || !op) return null;
  const ehPersonagem = (op.custo && op.custo.tipo === 'precoDoTier') || op.personagem === 'semPreco';
  if (!ehPersonagem) return null;
  const txt = String(Array.isArray(origem.escolha) ? origem.escolha[0] || '' : origem.escolha || '').trim();
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(txt);
  const nome = (m ? m[1] : txt).trim();
  if (!nome) return null;
  const tier = m ? normalizarTier(m[2]) : tierContractor != null && tierContractor !== '' ? normalizarTier(tierContractor) : null;
  return { nome, tier, obra: typeof origem.obra === 'string' ? origem.obra.trim() : '' };
}

// Tier da pessoa depois dos Waifu Perks (o passo 1a do PvP).
export function tierComWaifuPerks(cp, dados) {
  if (!cp || !Array.isArray(cp.waifuPerks) || !cp.waifuPerks.length) return normalizarTier(cp && cp.tier);
  return aplicarWaifuPerks(cp, dados).tierFinal;
}

// Preço de compra de um tier: { creditos, img } (um dos dois é 0).
export function precoDoTier(economia, tier) {
  const t = normalizarTier(tier);
  if (t == null) return null;
  if (ehTierImaginario(t)) {
    const v = economia.tiersImaginarios && economia.tiersImaginarios.img && economia.tiersImaginarios.img[t];
    return typeof v === 'number' ? { creditos: 0, img: v } : null;
  }
  const v = economia.precoPorTier && economia.precoPorTier.tier && economia.precoPorTier.tier[String(t)];
  return typeof v === 'number' ? { creditos: v, img: 0 } : null;
}

// Divisão do pagamento (categoria Payment de Negotiations): a parte do total que vem na captura.
// O total de captura mais venda é 16% × Intensity do preço do tier (a planilha oficial usa a mesma conta).
export const DIVISAO_PAGAMENTO = {
  'intensity/100-0': 1,
  'intensity/75-25': 0.75,
  'intensity/50-50': 0.5,
  'intensity/25-75': 0.25,
  'intensity/0-100': 0,
};
export const PARTE_CAPTURA_PADRAO = 0.25;

// Pagamento de captura ou venda: { creditos, img }. `quando` = 'captura' | 'venda'.
// parteCaptura: a divisão escolhida em Payment; sem ela (ou 25%), valem as tabelas do documento.
export function pagamento(economia, quando, tier, intensityEfetiva, figurante, parteCaptura) {
  const t = normalizarTier(tier);
  if (t == null) return null;
  if (parteCaptura != null && parteCaptura !== PARTE_CAPTURA_PADRAO && !ehTierImaginario(t)) {
    const preco = precoDoTier(economia, t);
    if (!preco) return null;
    const total = preco.creditos * 0.16 * intensityEfetiva;
    if (quando === 'captura') {
      let v = Math.floor(total * parteCaptura + 1e-9);
      if (figurante) v = Math.min(v, Math.floor(preco.creditos * 0.05 + 1e-9));
      return { creditos: v, img: 0 };
    }
    if (figurante) return { creditos: 0, img: 0 };
    return { creditos: Math.floor(total * (1 - parteCaptura) + 1e-9), img: 0 };
  }
  if (ehTierImaginario(t) && parteCaptura != null && parteCaptura !== PARTE_CAPTURA_PADRAO) {
    // Tiers imaginários com outra divisão de Payment. A tabela do documento usa a divisão padrão (25%/75%) e cabe na
    // mesma conta dos outros tiers: o total de captura mais venda é 16% × Intensity do preço do tier (IMG × 1000 créditos),
    // contado em créditos e convertido a cada 1000 créditos em 1 IMG. "These options do not affect the +1 IMG from
    // selling any imaginary tier individual": a venda com Intensity acima de 0 ganha 1 IMG a mais, fora da divisão.
    const preco = precoDoTier(economia, t);
    const porImg = (economia.tiersImaginarios && economia.tiersImaginarios.creditosPorImg) || 1000;
    if (!preco) return null;
    const precoCred = preco.img * porImg;
    const total = precoCred * 0.16 * intensityEfetiva;
    const emImg = (v) => ({ creditos: v % porImg, img: Math.floor(v / porImg) });
    if (quando === 'captura') {
      let v = Math.floor(total * parteCaptura + 1e-9);
      if (figurante) v = Math.min(v, Math.floor(precoCred * 0.05 + 1e-9));
      return emImg(v);
    }
    if (figurante) return { creditos: 0, img: 0 };
    const venda = emImg(Math.floor(total * (1 - parteCaptura) + 1e-9));
    if (intensityEfetiva > 0) venda.img += 1;
    return venda;
  }
  if (ehTierImaginario(t)) {
    const tab = economia.tiersImaginarios && economia.tiersImaginarios[quando];
    const linha = tab && (tab.porIntensity || tab)[String(intensityEfetiva)];
    const cel = linha && linha[t];
    if (!cel) return null;
    const par = figurante && quando === 'captura' && cel.figurante ? cel.figurante : cel;
    return { creditos: par.creditos || 0, img: par.img || 0 };
  }
  if (quando === 'captura') {
    const tab = figurante ? economia.captura && economia.captura.figurante : economia.captura && economia.captura.regular;
    const linha = linhaDaTabela(tab, intensityEfetiva);
    const v = linha && linha[t - 1];
    return typeof v === 'number' ? { creditos: v, img: 0 } : null;
  }
  if (figurante) return { creditos: 0, img: 0 }; // figurante não tem valor de venda
  const linha = linhaDaTabela(economia.venda, intensityEfetiva);
  const v = linha && linha[t - 1];
  return typeof v === 'number' ? { creditos: v, img: 0 } : null;
}

// ---------------------------------------------------------------------------
// Custo de uma opção

// Preço de lista da k-ésima compra (k começa em 1). Devolve { creditos, img, ok, motivo }.
export function precoDaCompra(op, k, escolhas) {
  const c = op.custo || { tipo: 'gratis' };
  const moeda = c.moeda === 'IMG' ? 'img' : 'creditos';
  const out = (v) => ({ ok: true, creditos: moeda === 'creditos' ? v : 0, img: moeda === 'img' ? v : 0 });
  switch (c.tipo) {
    case 'gratis':
      return out(0);
    case 'fixo':
      return out(c.valor);
    case 'sequencia':
    case 'porCompra': {
      const vs = c.valores || [];
      // Moeda mista: `valoresImg` dá o IMG de cada compra ao lado dos créditos (13ª compra de Pocket Star II).
      if (k <= vs.length && Array.isArray(c.valoresImg) && c.valoresImg[k - 1]) return { ok: true, creditos: vs[k - 1], img: c.valoresImg[k - 1] };
      if (k <= vs.length) return out(vs[k - 1]);
      if (c.depois && typeof c.depois.incremento === 'number' && vs.length > 0) {
        return out(vs[vs.length - 1] + c.depois.incremento * (k - vs.length));
      }
      return { ok: false, creditos: 0, img: 0, motivo: 'além da última compra possível' };
    }
    case 'dobraPorPessoa':
      // Template Stacking I: k é a ordem da compra na mesma pessoa (20, 40, 80...).
      return out(c.valor * 2 ** (Math.max(1, k) - 1));
    case 'porEscolha': {
      const lista = (op.escolha && op.escolha.opcoes) || [];
      let soma = 0;
      let somaImg = 0;
      for (const e of escolhas || []) {
        const alt = lista.find((a) => normalizarNome(a.valor) === normalizarNome(e));
        if (alt && typeof alt.custo === 'number') soma += alt.custo;
        if (alt && typeof alt.custoImg === 'number') somaImg += alt.custoImg; // moeda mista: a escolha paga em IMG
      }
      if (somaImg) return { ok: true, creditos: moeda === 'creditos' ? soma : 0, img: (moeda === 'img' ? soma : 0) + somaImg };
      return out(soma);
    }
    default:
      return { ok: false, creditos: 0, img: 0, motivo: 'custo não calculável: ' + c.tipo, manual: true };
  }
}

// ---------------------------------------------------------------------------
// Requisitos

export function descreverRequisito(r, indice) {
  if (!r) return '';
  if (r.id) {
    const o = indice.porId.get(r.id);
    return o ? o.nome : r.id;
  }
  if (r.todos) return r.todos.map((x) => descreverRequisito(x, indice)).join(' e ');
  if (r.qualquerDe) return r.qualquerDe.map((x) => descreverRequisito(x, indice)).join(' ou ');
  if (r.grupo) return (r.minimo || 1) + ' do grupo ' + r.grupo;
  if (r.compras) {
    const o = indice.porId.get(r.compras.id);
    return (o ? o.nome : r.compras.id) + ' comprado ' + r.compras.minimo + ' vezes';
  }
  if (r.origem) return 'origem ' + r.origem;
  if (r.intensity) {
    const a = r.intensity;
    return 'Intensity ' + (a.min != null ? 'mínima ' + a.min : '') + (a.max != null ? ' máxima ' + a.max : '');
  }
  if (r.nao) return 'não ter (' + descreverRequisito(r.nao, indice) + ')';
  if (r.declarado) return r.declarado;
  return '?';
}

// O mesmo texto de descreverRequisito, em pedaços: { texto } solto ou { id, texto } para o nome de uma opção.
// A interface usa os pedaços com id para virar link até o cartão do pré-requisito. Juntando os textos,
// sai exatamente descreverRequisito.
export function partesDoRequisito(r, indice) {
  if (!r) return [];
  const nomeDe = (id) => {
    const o = indice.porId.get(id);
    return o ? { id, texto: o.nome } : { texto: id };
  };
  const juntar = (lista, sep) => lista.flatMap((x, k) => (k ? [{ texto: sep }] : []).concat(partesDoRequisito(x, indice)));
  if (r.id) return [nomeDe(r.id)];
  if (r.todos) return juntar(r.todos, ' e ');
  if (r.qualquerDe) return juntar(r.qualquerDe, ' ou ');
  if (r.compras) return [nomeDe(r.compras.id), { texto: ' comprado ' + r.compras.minimo + ' vezes' }];
  if (r.nao) return [{ texto: 'não ter (' }, ...partesDoRequisito(r.nao, indice), { texto: ')' }];
  return [{ texto: descreverRequisito(r, indice) }];
}

// Avalia a expressão. `ctx` = { contagem: Map id->n, intensity, origemSlug, grupos(opcao)->.., declarados: Set }
// `declarado` decide o valor das folhas { declarado }.
function dispensado(ctx, proprio, id) {
  const d = ctx.dispensas && ctx.dispensas.get(proprio);
  return !!(d && d.has(id));
}

function avaliar(r, ctx, indice, proprio, declarado) {
  if (!r) return true;
  if (r.id) return (ctx.contagem.get(r.id) || 0) >= 1 || dispensado(ctx, proprio, r.id);
  if (r.todos) return r.todos.every((x) => avaliar(x, ctx, indice, proprio, declarado));
  if (r.qualquerDe) return r.qualquerDe.some((x) => avaliar(x, ctx, indice, proprio, declarado));
  if (r.grupo) {
    let n = 0;
    for (const [id, q] of ctx.contagem) {
      if (q < 1) continue;
      if (r.exceto === 'self' && id === proprio) continue;
      const o = indice.porId.get(id);
      if (o && o.grupo === r.grupo) n += 1;
    }
    return n >= (r.minimo || 1);
  }
  if (r.compras) return (ctx.contagem.get(r.compras.id) || 0) >= r.compras.minimo || dispensado(ctx, proprio, r.compras.id);
  if (r.origem) return ctx.origemSlug === r.origem;
  if (r.intensity) {
    const a = r.intensity;
    return (a.min == null || ctx.intensity >= a.min) && (a.max == null || ctx.intensity <= a.max);
  }
  if (r.nao) return !avaliar(r.nao, ctx, indice, proprio, declarado);
  if (r.declarado) return declarado;
  return false;
}

function temDeclarado(r) {
  if (!r) return false;
  if (r.declarado) return true;
  if (r.todos) return r.todos.some(temDeclarado);
  if (r.qualquerDe) return r.qualquerDe.some(temDeclarado);
  if (r.nao) return temDeclarado(r.nao);
  return false;
}

function textosDeclarados(r, acc) {
  if (!r) return acc;
  if (r.declarado) acc.push(r.declarado);
  if (r.todos) r.todos.forEach((x) => textosDeclarados(x, acc));
  if (r.qualquerDe) r.qualquerDe.forEach((x) => textosDeclarados(x, acc));
  if (r.nao) textosDeclarados(r.nao, acc);
  return acc;
}

// Efeitos de regra das opções de Intensity que mexem em requisitos e exclusões de grupo.
// `libera-grupo-exclusivo` (grupo): o grupo deixa de excluir (Ancestral Diversity e as raízes de Heritage).
// `dispensa-requisito` (requisito, em): o requisito de `em` pelo id `requisito` vale como atendido (Nomad e Pocket Apartment).
export function efeitosDeRegra(idsIntensity, indice) {
  const liberados = new Set();
  const dispensas = new Map();
  for (const id of idsIntensity) {
    const op = indice.porId.get(id);
    if (!op) continue;
    for (const ef of op.efeitos || []) {
      if (ef.tipo !== 'regra') continue;
      if (ef.id === 'libera-grupo-exclusivo') liberados.add(ef.grupo);
      if (ef.id === 'dispensa-requisito') {
        for (const em of ef.em || []) {
          if (!dispensas.has(em)) dispensas.set(em, new Set());
          dispensas.get(em).add(ef.requisito);
        }
      }
    }
  }
  return { liberados, dispensas };
}

// Diz se uma opção que ainda não está na build teria o requisito atendido com a posse atual.
// Devolve { ok, falta } em que `falta` descreve o que falta (texto para a interface).
export function requisitoAtendido(op, resultado, dados) {
  if (!op.requisitos) return { ok: true, falta: '' };
  const ix = indexarDados(dados);
  const contagem = new Map(Object.entries(resultado.posse || {}));
  const idsIntensity = Object.keys(resultado.posse || {}).filter((id) => id.startsWith('intensity/'));
  const { dispensas } = efeitosDeRegra(idsIntensity, ix);
  const ctx = { contagem, intensity: resultado.resumo.intensityConta, origemSlug: resultado.origemSlug, dispensas };
  if (avaliar(op.requisitos, ctx, ix, op.id, false)) return { ok: true, falta: '' };
  if (temDeclarado(op.requisitos) && avaliar(op.requisitos, ctx, ix, op.id, true)) {
    return { ok: true, falta: '', declarado: textosDeclarados(op.requisitos, []) };
  }
  return { ok: false, falta: descreverRequisito(op.requisitos, ix) };
}

// ---------------------------------------------------------------------------
// Estado

// ---------------------------------------------------------------------------
// Template Stacking: cada compra de Template Stacking I é um template para uma pessoa ({ pessoa, escolha }), e o
// preço dobra a cada template da mesma pessoa. Template Stacking II sobe um desses templates para tier 5 e aponta
// para ele pela mesma pessoa e pelo mesmo template.

export const ID_TEMPLATE_I = 'outros-perks/template-stacking-i';
export const ID_TEMPLATE_II = 'outros-perks/template-stacking-ii';
export const ID_ADDED_POTENTIAL = 'outros-perks/added-potential';
export const ID_POWER_SWAP = 'outros-perks/power-swap';

// Chave da pessoa de uma compra por pessoa: 'contractor', 'parceiro' ou o nome de uma companion. Sem pessoa, é o contractor.
export function pessoaDaCompra(c) {
  const p = c && typeof c.pessoa === 'string' ? c.pessoa.trim() : '';
  return p || 'contractor';
}

export function templateDaCompra(c) {
  const e = c && c.escolha;
  return String(Array.isArray(e) ? e[0] || '' : e || '').trim();
}

// O mesmo template na mesma pessoa (Template Stacking II precisa de um Template Stacking I assim).
export function mesmoTemplate(a, b) {
  return normalizarNome(pessoaDaCompra(a)) === normalizarNome(pessoaDaCompra(b)) && normalizarNome(templateDaCompra(a)) === normalizarNome(templateDaCompra(b));
}

// ---------------------------------------------------------------------------
// Cópias por pessoa (Paper Trail): cada compra com `pessoa` é uma cópia dessa pessoa ('contractor', 'parceiro' ou o
// nome da companion). A compra sem `pessoa` guarda em `quantidade` as cópias ainda sem dono (saves de antes, em que o
// perk era só um contador). Com `paraPessoa.todosCom` cópias, o perk vale para todo o séquito.

export function pessoaDaCopia(c) {
  return c && typeof c.pessoa === 'string' ? c.pessoa.trim() : '';
}

// Resumo das cópias de uma opção por pessoa: total, donos (na ordem das compras, com quantas cópias cada um),
// cópias sem dono e se já vale para todo o séquito.
export function copiasPorPessoa(compras, op) {
  const pessoas = [];
  let total = 0;
  let semPessoa = 0;
  for (const c of compras || []) {
    if (!c || c.id !== op.id) continue;
    const q = Math.max(1, Math.trunc(Number(c.quantidade) || 1));
    total += q;
    const quem = pessoaDaCopia(c);
    if (!quem) { semPessoa += q; continue; }
    const p = pessoas.find((x) => normalizarNome(x.chave) === normalizarNome(quem));
    if (p) p.n += q;
    else pessoas.push({ chave: quem, n: q });
  }
  const todosCom = (op.paraPessoa && op.paraPessoa.todosCom) || null;
  return { id: op.id, nome: op.nome, total, pessoas, semPessoa, todosCom, todos: !!todosCom && total >= todosCom };
}

// Pessoa de uma compra feita para alguém (compraPorPessoa). Template Stacking guarda o contractor quando falta a
// pessoa (saves de antes); nas outras (Added Potential, Power Swap) a compra sem pessoa ainda não tem dono.
export function pessoaDaCompraPorPessoa(op, c) {
  if (op && (op.id === ID_TEMPLATE_I || op.id === ID_TEMPLATE_II)) return pessoaDaCompra(c);
  return pessoaDaCopia(c);
}

// Nome da pessoa nos avisos: a chave guardada ('contractor', 'parceiro' ou o nome da companion).
function nomeDaPessoaNoAviso(p) {
  return pessoaDaCompra({ pessoa: p });
}

const RX_COPIA_ANTIGA = /^\s*(\d+)\s*ª\s*cópia\s+na\s+pessoa\s*$/i;

// Saves e textos de antes guardavam Template Stacking I como uma compra só, com as cópias marcadas
// ("1ª cópia na pessoa", "2ª cópia na pessoa"...), sem dizer de quem nem qual template, e Template Stacking II
// com a declaração "A cópia de Template Stacking I é do mesmo template". Aqui cada cópia marcada vira um template
// do contractor; quando a build tinha Template Stacking II, os templates dele dão nome às primeiras cópias.
// Devolve a mesma lista quando não há nada a mudar.
export function migrarTemplateStacking(compras) {
  if (!Array.isArray(compras)) return compras;
  const antigas = (c) => c && c.id === ID_TEMPLATE_I && Array.isArray(c.escolha) && c.escolha.length > 0 && c.escolha.every((x) => RX_COPIA_ANTIGA.test(String(x)));
  const declarada = (c) => c && c.id === ID_TEMPLATE_II && Array.isArray(c.declaracoes) && c.declaracoes.length;
  if (!compras.some((c) => antigas(c) || declarada(c))) return compras;
  const nomesII = [];
  for (const c of compras) if (c && c.id === ID_TEMPLATE_II) for (let i = 0; i < Math.max(1, Math.trunc(Number(c.quantidade) || 1)); i++) nomesII.push(templateDaCompra(c));
  const out = [];
  for (const c of compras) {
    if (antigas(c)) {
      const n = c.escolha.length;
      for (let i = 0; i < n; i++) {
        const novo = { id: ID_TEMPLATE_I, pessoa: 'contractor' };
        const nome = nomesII.shift();
        if (nome) novo.escolha = nome;
        out.push(novo);
      }
    } else if (c && c.id === ID_TEMPLATE_II) {
      const q = Math.max(1, Math.trunc(Number(c.quantidade) || 1));
      for (let i = 0; i < q; i++) {
        const novo = { ...c, pessoa: pessoaDaCompra(c) };
        delete novo.declaracoes;
        delete novo.quantidade;
        out.push(novo);
      }
    } else out.push(c);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Talent Sharing: cada compra compartilha UM Talent do contractor com todo o séquito ({ id, escolha: 'Athletic Talent' }).
// Sticky Fingers também pode ser compartilhado, como "Tantric Talent". Controls e Heritages que já compartilham um
// Talent (Mother, Mighty, Sacrificed Sheep, Grand Tapestry) dão a cópia de graça, com o nome do Talent, e a compra paga
// do mesmo Talent volta com reembolso total ("may be refunded completely").

export const ID_TALENT_SHARING = 'outros-perks/talent-sharing';
export const ID_STICKY_FINGERS = 'lures/sticky-fingers';

// Tempest Jewelry (Bindings): "You receive one new piece of jewelry each day, up to a limit of 5 unused pieces at a
// time. This limit increases by one for each member of your retinue, including yourself, currently wearing this
// jewelry." Luxury Goods, Additional Stock e Shackles dão, cada compra, mais uma joia por dia e +5 no estoque.
export const ID_TEMPEST = 'bindings/tempest-jewelry';
export const TEMPEST_PERKS = ['bindings/luxury-goods', 'bindings/additional-stock', 'bindings/shackles'];

// O que o estado guarda sobre quem usa joia: o contractor e o parceiro (Couple's Account, ou a companion do contrato
// no DR X) só contam se marcados. No séquito, cada pessoa tem uma marca padrão (ver usaJoiaPorPadrao), e `quem`
// guarda só o que foi mudado à mão, pelo nome normalizado: { 'ana': true, 'carla': false }. `sequito` é de saves
// antigos (um número posto à mão): sem nenhuma marca em `quem`, as primeiras N pessoas da lista ficam marcadas.
export function normalizarTempest(x) {
  const t = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const n = Number(t.sequito);
  const quem = {};
  if (t.quem && typeof t.quem === 'object' && !Array.isArray(t.quem)) {
    for (const [k, v] of Object.entries(t.quem)) if (normalizarNome(k) && typeof v === 'boolean') quem[normalizarNome(k)] = v;
  }
  return {
    contractor: t.contractor === true,
    parceiro: t.parceiro === true,
    sequito: t.sequito === null || t.sequito === undefined || t.sequito === '' || !Number.isFinite(n) ? null : Math.max(0, Math.trunc(n)),
    quem,
  };
}

// Quem do séquito entra na lista de quem usa joia: quem está no séquito, menos quem ainda não foi capturado (Yeet e
// captura em andamento) e a companion do contrato do DR X (ela é a outra metade da conta, como o parceiro, e tem a caixa dela).
export function entraNaListaTempest(l) {
  return (l.estado || 'no séquito') === 'no séquito' && l.entrada !== 'yeet' && l.entrada !== ENTRADA_CAPTURA_ANDAMENTO && l.entrada !== 'drx';
}

// Soma das capturas em andamento das linhas de companion: { n, creditos, img }.
export function capturasEmAndamento(linhas) {
  const r = { n: 0, creditos: 0, img: 0 };
  for (const l of linhas || []) {
    if (!l || l.entrada !== ENTRADA_CAPTURA_ANDAMENTO) continue;
    r.n++;
    r.creditos += l.ganhoPrevisto || 0;
    r.img += l.ganhoImgPrevisto || 0;
  }
  return r;
}

// Captura em andamento: a pessoa já está na história e na build, mas a captura ainda não terminou. Os créditos (e IMG)
// da captura aparecem como previstos e só entram no saldo quando a entrada vira Captura.
export const ENTRADA_CAPTURA_ANDAMENTO = 'andamento';

// Outras formas de capturar além das bindings, as que o documento marca com "Type: ... Capture": as heritages de
// captura (a mordida do Dragon Thrall, o vírus da Machina, os laços da Theos, os Champions e o Glamour da Lunarian)
// e o Space Truckin', o único "Other Capture Method" do documento.
export const FORMAS_DE_CAPTURA = ['heritages/dragon-thrall', 'heritages/bimbot-virus', 'heritages/family-bonds', 'heritages/moontouched-champions', 'heritages/princess-darling', 'lures/space-truckin'];

// As formas de binding da build: as bindings de verdade (o grupo binding-ativa, menos o Empty Hand), compradas ou de
// graça, e as formas de captura acima. Recebe a contagem e o índice dos dados.
export function formasDeBinding(contagem, ix) {
  const out = [];
  for (const [id, n] of contagem) {
    if (!(n > 0)) continue;
    const op = ix && ix.porId ? ix.porId.get(id) : null;
    if ((op && op.grupoExclusivo === 'binding-ativa' && id !== 'bindings/empty-hand') || FORMAS_DE_CAPTURA.includes(id)) out.push(id);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Uma binding por vez (General Binding Rules): "You can have no more than one binding method at any time." e "When
// you buy a new binding method, your previous one will be automatically refunded and disappear from existence."
// e "If you change your binding method, any expansion you bought for the old one will be refunded at the standard
// rate" (Refund and Return Policy: 80% do preço pago). Os "Other Capture Methods" não são bindings e convivem.
// Comprar uma binding do grupo `binding-ativa` (o Empty Hand entra: é escolher não ter binding) com outra na build
// tira a antiga e as expansões que dependiam dela (as opções de Bindings cujo requisito estava atendido e deixa de
// estar, em cadeia). Na criação nada foi pago ainda: a troca é só mudar de ideia, sem perda. Depois do chargen a
// antiga e as expansões voltam por 80% do que foi pago: o motor devolve `perda` (os 20% que não voltam), que a
// interface lança como ajuste de crédito. Compras de outras categorias que perdem o requisito (Apportation,
// Conjunction) ficam, e vão em `perdemRequisito`, para a pessoa decidir.
export const GRUPO_BINDING = 'binding-ativa';

export function ehBinding(op) {
  return !!(op && op.grupoExclusivo === GRUPO_BINDING);
}

export function planoDeTrocaDeBinding(estado, dados, novoId) {
  const ix = indexarDados(dados);
  const nova = ix.porId.get(novoId);
  const vazio = { troca: false, sai: [], saem: [], perdemRequisito: [], pago: 0, volta: 0, perda: 0, pagoImg: 0, voltaImg: 0, perdaImg: 0 };
  if (!ehBinding(nova)) return vazio;
  const compras = (estado && estado.compras) || [];
  const antigas = [...new Set(compras.filter((c) => c && c.id !== novoId && ehBinding(ix.porId.get(c.id))).map((c) => c.id))];
  if (!antigas.length) return vazio;
  const R0 = calcular(estado, dados);
  const atendia = new Map();
  for (const c of compras) {
    const op = c && ix.porId.get(c.id);
    if (op && !atendia.has(op.id)) atendia.set(op.id, requisitoAtendido(op, R0, dados).ok);
  }
  const saem = new Set(antigas);
  let resto = compras.filter((c) => !(c && saem.has(c.id)));
  if (!resto.some((c) => c && c.id === novoId)) resto = resto.concat([{ id: novoId }]);
  let novo = { ...estado, compras: resto };
  let R = calcular(novo, dados);
  for (let volta = 0; volta < 50; volta++) {
    const caem = [];
    for (const c of novo.compras) {
      const op = c && ix.porId.get(c.id);
      if (!op || op.id === novoId || op.categoria !== 'bindings' || saem.has(op.id) || caem.includes(op.id)) continue;
      if (atendia.get(op.id) && !requisitoAtendido(op, R, dados).ok) caem.push(op.id);
    }
    if (!caem.length) break;
    for (const id of caem) saem.add(id);
    novo = { ...novo, compras: novo.compras.filter((c) => !(c && saem.has(c.id))) };
    R = calcular(novo, dados);
  }
  const perdemRequisito = [];
  for (const c of novo.compras) {
    const op = c && ix.porId.get(c.id);
    if (!op || perdemRequisito.includes(op.nome)) continue;
    if (atendia.get(op.id) && !requisitoAtendido(op, R, dados).ok) perdemRequisito.push(op.nome);
  }
  // O que foi pago por cada opção que sai, pelas linhas do livro-caixa de antes (brinde não conta: não foi pago).
  const pct = ((dados.economia && dados.economia.reembolso && dados.economia.reembolso.percentual) || 80) / 100;
  const depois = !!(estado && estado.chargenEncerrado);
  const lista = [];
  for (const id of saem) {
    const op = ix.porId.get(id);
    let pago = 0;
    let pagoImg = 0;
    let volta = 0;
    let voltaImg = 0;
    for (const b of R0.blocos || []) {
      for (const l of b.linhas || []) {
        if (!l.op || l.op.id !== id || l.gratisDe) continue;
        const cr = Math.max(0, Math.trunc(Number(l.custo) || 0));
        const im = Math.max(0, Math.trunc(Number(l.custoImg) || 0));
        pago += cr;
        pagoImg += im;
        volta += Math.floor(cr * pct + 1e-9);
        voltaImg += Math.floor(im * pct + 1e-9);
      }
    }
    if (!depois) { volta = pago; voltaImg = pagoImg; }
    lista.push({ id, nome: op ? op.nome : id, binding: antigas.includes(id), pago, volta, pagoImg, voltaImg });
  }
  const ordem = (id) => ix.ordem.get(id) ?? 0;
  lista.sort((a, b) => (b.binding - a.binding) || ordem(a.id) - ordem(b.id));
  const soma = (k) => lista.reduce((a, x) => a + x[k], 0);
  const r = {
    troca: true,
    nova: { id: novoId, nome: nova.nome },
    sai: lista.filter((x) => x.binding),
    saem: lista,
    perdemRequisito,
    depoisDoChargen: depois,
    pago: soma('pago'),
    volta: soma('volta'),
    pagoImg: soma('pagoImg'),
    voltaImg: soma('voltaImg'),
    compras: novo.compras,
  };
  r.perda = r.pago - r.volta;
  r.perdaImg = r.pagoImg - r.voltaImg;
  return r;
}

// Marca padrão de uma pessoa do séquito: comprada (ou de graça, como as recompensas de missão) já usa joia; capturada
// só usa quando o Tempest Jewelry é a única forma de binding da build, porque com outra ela pode ter sido presa pela
// outra. Familiars não vêm marcados (o laço deles é outro).
export function usaJoiaPorPadrao(l, nFormas = 1) {
  if (!entraNaListaTempest(l) || l.papel === 'familiar') return false;
  if (l.entrada === 'captura') return nFormas <= 1;
  return true;
}

// Nome de quem é o contractor no texto da build e no Tempest, pela mesma regra do "You" do texto da build (formato do BuildFix): no
// Walk-In o contractor é o próprio personagem ("Gawr Gura (Walk-In)"); no Possess e no Substitute ele continua
// sendo "You" ("You as X (Possess)"), ou o nome do campo Contractor quando preenchido.
export function nomeDoContractor(estado) {
  const o = (estado && estado.origem) || {};
  if (o.id === 'origens/walk-in') {
    const esc = String(o.escolha || '').trim();
    const m = /^(.*?),\s*tier\b/i.exec(esc);
    const nome = (m ? m[1] : esc).trim();
    if (nome) return nome;
  }
  return String((estado && estado.contractor) || '').trim();
}

export function contadorTempest(contagem, companions, estadoTempest, parceiro, contractorNome, formas = [ID_TEMPEST]) {
  if (!(contagem.get(ID_TEMPEST) > 0)) return null;
  const u = normalizarTempest(estadoTempest);
  const perks = TEMPEST_PERKS.map((id) => ({ id, n: contagem.get(id) || 0 }));
  const nPerks = perks.reduce((a, p) => a + p.n, 0);
  const nFormas = Math.max(1, formas.length);
  const lista = (companions || []).filter(entraNaListaTempest);
  const legado = u.sequito != null && !Object.keys(u.quem).length;
  const vistos = new Set();
  const pessoas = [];
  for (const l of lista) {
    const chave = normalizarNome(l.nome);
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    const padrao = usaJoiaPorPadrao(l, nFormas);
    const usa = legado ? pessoas.length < u.sequito : chave in u.quem ? u.quem[chave] : padrao;
    pessoas.push({ nome: l.nome, chave, entrada: l.entrada, papel: l.papel || 'companion', origemPvp: l.origemPvp || '', padrao, usa, manual: !legado && chave in u.quem });
  }
  const sequito = pessoas.filter((p) => p.usa).length;
  const contractor = u.contractor ? 1 : 0;
  const par = parceiro && u.parceiro ? 1 : 0;
  const usando = contractor + par + sequito;
  return {
    porDia: 1 + nPerks,
    limite: 5 + 5 * nPerks + usando,
    perks,
    formas,
    usando: { contractor: !!contractor, contractorNome: contractorNome || '', parceiro: !!par, parceiroNome: parceiro ? parceiro.nome : '', temParceiro: !!parceiro, sequito, pessoas, legado, total: usando },
  };
}
export const NOME_TANTRIC = 'Tantric Talent';

// Nome reduzido de um Talent, para comparar: "Talent Sharing (Athletic Talent)", "Athletic Talent" e "athletic" dão "athletic".
function chaveDeTalent(nome) {
  return normalizarNome(nome)
    .replace(/^talent sharing\s*/, '')
    .replace(/^\((.*)\)$/, '$1')
    .replace(/\s+talents?$/, '')
    .trim();
}

// Talent de um nome escrito: { id, nome } da opção (Sticky Fingers sai como Tantric Talent), ou null.
export function talentDoNome(nome, ix) {
  const k = chaveDeTalent(nome);
  if (!k) return null;
  if (k === 'tantric' || k === 'sticky fingers') return { id: ID_STICKY_FINGERS, nome: NOME_TANTRIC };
  for (const op of (ix && ix.porCategoria && ix.porCategoria.get('talents')) || []) {
    if (chaveDeTalent(op.nome) === k) return { id: op.id, nome: op.nome };
  }
  return null;
}

// Chave de comparação do Talent compartilhado: o id do Talent, ou o nome reduzido quando não é um Talent do documento.
export function chaveDoTalentCompartilhado(nome, ix) {
  const t = talentDoNome(nome, ix);
  return t ? t.id : 'nome:' + chaveDeTalent(nome);
}

export function talentDaCompra(c) {
  const e = c && c.escolha;
  return String(Array.isArray(e) ? e[0] || '' : e || '').trim();
}

// Saves e textos de antes guardavam várias cópias de Talent Sharing numa compra só (quantidade 3, ou uma lista de
// Talents). Aqui cada cópia vira uma compra com o seu Talent; cópia sem nome fica sem escolha.
// Devolve a mesma lista quando não há nada a mudar.
export function migrarTalentSharing(compras) {
  if (!Array.isArray(compras)) return compras;
  const antiga = (c) => c && c.id === ID_TALENT_SHARING && (Math.trunc(Number(c.quantidade) || 1) > 1 || (Array.isArray(c.escolha) && c.escolha.length !== 1));
  if (!compras.some(antiga)) return compras;
  const out = [];
  for (const c of compras) {
    if (!antiga(c)) { out.push(c); continue; }
    const nomes = lista(c.escolha).map((x) => x.trim()).filter(Boolean);
    const n = Math.max(1, Math.trunc(Number(c.quantidade) || 1), nomes.length);
    for (let i = 0; i < n; i++) {
      const novo = i === 0 ? { ...c } : { id: c.id };
      delete novo.quantidade;
      delete novo.escolha;
      if (nomes[i]) novo.escolha = nomes[i];
      out.push(novo);
    }
  }
  return out;
}

// Opções compradas pela lista (`escolha.comprarPelaLista`, ex.: Elemental Inkarnation) têm uma compra por valor.
// Saves e textos de antes podiam guardar várias numa linha só (quantidade 3, ou uma lista de elementos): aqui cada
// uma vira uma compra com o seu valor; compra sem valor fica com a escolha vazia. O preço não muda (a sequência
// conta todas as compras da opção). Devolve a mesma lista quando não há nada a mudar.
export function idsCompradosPelaLista(dados) {
  const ids = new Set();
  for (const cat of Object.values((dados && dados.categorias) || {})) {
    for (const op of cat.opcoes || []) if (op.escolha && op.escolha.comprarPelaLista) ids.add(op.id);
  }
  return ids;
}

export function migrarCompraPelaLista(compras, ids) {
  if (!Array.isArray(compras) || !ids || !ids.size) return compras;
  const antiga = (c) => c && ids.has(c.id) && (Math.trunc(Number(c.quantidade) || 1) > 1 || Array.isArray(c.escolha));
  if (!compras.some(antiga)) return compras;
  const out = [];
  for (const c of compras) {
    if (!antiga(c)) { out.push(c); continue; }
    const valores = lista(c.escolha).map((x) => x.trim()).filter(Boolean);
    const n = Math.max(1, Math.trunc(Number(c.quantidade) || 1), valores.length);
    for (let i = 0; i < n; i++) {
      const novo = i === 0 ? { ...c } : { id: c.id };
      delete novo.quantidade;
      novo.escolha = valores[i] || '';
      out.push(novo);
    }
  }
  return out;
}

// Os contractors da build na ordem escolhida (Contractor 1, 2, 3...). O parceiro da Couple's Account (no DR X, a
// outra metade da conta que entra como Walk-in) é um contractor como você, e a equipe do With A Little Help From My
// Friends também. Chaves guardadas que não valem mais saem; quem falta entra no fim, na ordem natural.
export function ordemDosContractors(estado) {
  const ids = (estado && estado.intensity) || [];
  const drx = !!(estado && estado.drx === true);
  const chaves = ['contractor'];
  if (drx || ids.includes(ID_COUPLES_ACCOUNT)) chaves.push('parceiro');
  if (!drx && ids.includes(ID_MY_FRIENDS)) (Array.isArray(estado.equipe) ? estado.equipe : []).forEach((m, k) => { if (m && typeof m === 'object') chaves.push('eq:' + k); });
  const guardada = estado && Array.isArray(estado.ordemContractors) ? estado.ordemContractors.filter((k) => chaves.includes(k)) : [];
  const out = [...new Set(guardada)];
  for (const k of chaves) if (!out.includes(k)) out.push(k);
  return out;
}

// Sobe (delta -1) ou desce (delta +1) um contractor na ordem. Devolve a ordem nova (completa).
export function moverContractor(estado, chave, delta) {
  const ordem = ordemDosContractors(estado);
  const i = ordem.indexOf(chave);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= ordem.length) return ordem;
  [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  return ordem;
}

// Chave de uma companion ganha em missão ou PvP, que não muda quando as missões trocam de lugar: de onde ela veio
// ("Missão: <nome>" ou "PvP: <nome>") e o nome dela.
export function chaveDeCompanionGanha(gratisDe, nome) {
  return 'g:' + normalizarNome(gratisDe) + '|' + normalizarNome(nome);
}

// As chaves das companions ganhas (cada uma { gratisDe, nome }), com "#2", "#3"... para a mesma pessoa repetida.
export function chavesDasGanhas(ganhas) {
  const vistas = {};
  return (ganhas || []).map((c) => {
    const k = chaveDeCompanionGanha(c && c.gratisDe, c && c.nome);
    vistas[k] = (vistas[k] || 0) + 1;
    return vistas[k] > 1 ? k + '#' + vistas[k] : k;
  });
}

// A ordem do séquito: as companions de estado.companions ({ p: índice }) e as ganhas ({ g: índice na lista de
// ganhas }). estado.ordemCompanions guarda 'c' para a próxima companion própria e a chave de cada ganha; quem não está
// lá entra no fim (as próprias, depois as ganhas), que é a ordem dos saves de antes.
export function ordemDasCompanions(estado, ganhas) {
  const n = ((estado && estado.companions) || []).length;
  const chaves = chavesDasGanhas(ganhas);
  const guardada = estado && Array.isArray(estado.ordemCompanions) ? estado.ordemCompanions : [];
  const out = [];
  const usadas = new Set();
  let p = 0;
  for (const x of guardada) {
    if (x === 'c') { if (p < n) out.push({ p: p++ }); continue; }
    const g = chaves.indexOf(x);
    if (g >= 0 && !usadas.has(g)) { usadas.add(g); out.push({ g }); }
  }
  while (p < n) out.push({ p: p++ });
  chaves.forEach((_, g) => { if (!usadas.has(g)) out.push({ g }); });
  return out;
}

// O que se guarda em estado.ordemCompanions para uma ordem (a de ordemDasCompanions).
export function tokensDaOrdemDeCompanions(ordem, chaves) {
  return ordem.map((x) => (x.p != null ? 'c' : chaves[x.g]));
}

// Nomes (normalizados) dos contractors da build: o seu, a pessoa da origem (Possess, Substitute), o parceiro da Couple's
// Account, o par do DR X e a equipe. Servem para reconhecer um contractor escolhido como mestre.
export function nomesDosContractors(estado) {
  const e = estado || {};
  const nomes = [e.contractor, 'Contractor', ((/^(.*?),\s*tier/.exec((e.origem && e.origem.escolha) || '') || [])[1]), e.origemParceiro && e.origemParceiro.nome]
    .concat((Array.isArray(e.equipe) ? e.equipe : []).map((m) => m && m.nome))
    .concat((Array.isArray(e.companions) ? e.companions : []).filter((c) => c && c.entrada === 'drx').map((c) => c.nome));
  return [...new Set(nomes.map((n) => normalizarNome(n)).filter(Boolean))];
}

// Membro k saiu da equipe: some da ordem, e os de depois descem um número.
export function ordemSemMembro(ordem, k) {
  return (Array.isArray(ordem) ? ordem : []).filter((x) => x !== 'eq:' + k).map((x) => {
    const m = /^eq:(\d+)$/.exec(x);
    return m && Number(m[1]) > k ? 'eq:' + (Number(m[1]) - 1) : x;
  });
}

export function estadoVazio() {
  return {
    contractor: '',
    mundo: '',
    condicao: '',
    dr: 1,
    drx: false, // Danger Rating X: o modo de criação em que a companion de tier X ou Y faz o contrato (Basic Rules)
    emprestimo: 0,
    emprestimoNome: '', // nome que o usuário dá ao empréstimo na criação (opcional)
    intensity: [],
    origem: null, // { id, escolha, obra?, campos? }
    origemParceiro: null, // Couple's Account: { nome, id, escolha, obra?, campos?, custoManual? } — só a mais cara das duas origens é paga
    equipe: [], // With A Little Help From My Friends: [{ nome, id, escolha, obra, campos? }] — outros contractors, fora do saldo
    // Ordem dos contractors (Contractor 1, 2, 3...): 'contractor' (você), 'parceiro' (Couple's Account, ou o par do
    // DR X) e 'eq:N' (membro N da equipe). Vazia = a ordem natural: você, o parceiro e a equipe.
    ordemContractors: [],
    // Ordem do séquito com as companions ganhas em missão ou PvP no meio: 'c' para cada companion de `companions`, na
    // vez dela, e a chave de cada ganha (chaveDeCompanionGanha). Vazia = as ganhas depois, na ordem das missões.
    ordemCompanions: [],
    compras: [], // { id, escolha, campos: { chave: texto }, quantidade, descontoManual, custoManual, declaracoes, rebates: [nomes] }
    companions: [],
    arquetipos: [], // arquétipos de heritage com que a origem combina: Dragon, Lunarian, Machina, Theos
    tierContractor: '', // tier do contractor no passo 1a, para o desconto por arquétipo (Possess e Substitute usam o da origem)
    // Caderno (depois do chargen)
    chargenEncerrado: false,
    // Danger Rating X: a sobra das verbas da criação vai para a conta normal, mas só pode ser usada depois de 7 dias
    // (168 horas). Marcado quando o prazo passou.
    drxSeteDias: false,
    // Intensity Buybacks: os 180 dias de contrato já passaram (desbloqueia os buybacks).
    passaram180Dias: false,
    // Tempo de contrato: meses (30 dias) fechados desde o chargen com o botão Fechar o mês do Caderno.
    mesesDeContrato: 0,
    // Tempest Jewelry: quem usa joia, para o limite de joias sem uso. sequito null = contar o séquito sozinho.
    tempest: { contractor: false, parceiro: false, sequito: null, quem: {} },
    // { nome, local, escopo, categoria, situacao, creditos, img, itens, outras } — só as concluídas pagam.
    // itens: [{ tipo: 'perk', id, escolha, recusado }] ou [{ tipo: 'companion', nome, obra, tier, papel, estado, recusado }]
    missoes: [],
    emprestimos: [], // { descricao, valor, paga? } — empréstimo depois do chargen (valor > 0) ou pagamento da dívida (valor < 0); `paga` é o nome do empréstimo que o pagamento quita
    ajustes: [], // { descricao, valor } — créditos ganhos ou gastos fora do catálogo (Specific credit modifiers)
    recompras: [], // { id, pontos } — Intensity Buybacks, depois de 180 dias de contrato
    mundosVisitados: [], // { mundo, condicao, dr } — mundos novos depois do inicial, na ordem em que foram abertos
    // Onde o contractor está agora: 0 é o mundo inicial, n é mundosVisitados[n - 1]. null (saves de antes do botão
    // "Estou aqui") segue o jeito antigo: o último mundo da lista é o atual.
    mundoAtual: null,
    tagsPessoas: {}, // nome normalizado -> { nome, mais: [siglas], menos: [siglas] } — tags marcadas ou tiradas à mão
    pvp: null, // { contractor, fora: {chave: true}, tiers: {chave: tier}, rides } — ver pvp.js
    // Diário de PvP (só depois do chargen; nem toda história tem PvP).
    // { nome, tipo, resultado, local, quando, oponente, estilo, creditos, aposta, itens, perdas, aliados, lutaram,
    //   baixas, conheceu, notas, outras } — ver TIPOS_BATALHA_PVP. Só a vitória paga prêmio e itens; a aposta do
    //   Arranged PvP sai sempre.
    batalhasPvp: [],
  };
}

// Recompensas em item das missões concluídas e aceitas (não recusadas): perks de graça e companions de graça.
// "Missão: <nome>" é o gratis-de da linha. Item recusado vira 80% do preço em créditos, no bloco Mission Rewards.
export const PREFIXO_MISSAO = 'Missão: ';
export function recompensasDeMissoes(estado) {
  const perks = [];
  const companions = [];
  for (const m of (estado && estado.missoes) || []) {
    const nome = m && String(m.nome || '').trim();
    if (!nome || (m.situacao || 'concluida') !== 'concluida') continue;
    for (const it of m.itens || []) {
      if (!it || it.recusado) continue;
      if (it.tipo === 'perk' && it.id) perks.push({ id: it.id, escolha: it.escolha || '', missao: nome });
      else if (it.tipo === 'companion' && String(it.nome || '').trim()) {
        companions.push({ nome: String(it.nome).trim(), obra: it.obra || '', tier: it.tier, entrada: 'gratis', papel: it.papel || 'companion', estado: it.estado || 'no séquito', gratisDe: PREFIXO_MISSAO + nome, daMissao: nome, ...(it.de ? { de: String(it.de) } : {}), ...(it.tierOriginal != null ? { tierOriginal: it.tierOriginal } : {}), ...(it.tierAtual != null ? { tierAtual: it.tierAtual } : {}), ...(Array.isArray(it.waifuPerks) && it.waifuPerks.length ? { waifuPerks: it.waifuPerks.slice() } : {}) });
      }
    }
  }
  return { perks, companions };
}

// Diário de PvP (Other Contractors, Main Sourcebook). "PvP: <nome>" é o gratis-de das capturas e clones ganhos.
//  - invadido: alguém invadiu o seu mundo (Red Eye Orb, ou Nah, I'd Win). Perder pode custar quem o invasor capturou.
//  - invasao / contra-invasao: você invadiu (Red Eye Orb). Vencer: prêmio e as capturas ficam com você.
//  - aliado: você atendeu um chamado com o White Eye Orb. Vencer: a sua parte do prêmio; fantasmas não capturam.
//  - arranjada / duelo: Arranged PvP (app) ou desafio com o Blue Eye Orb. A aposta sai sempre; vencer dá o pote e
//    um clone de quem você derrotou (ou, com Ancestral Diversity, a raiz da Heritage de um oponente).
//  - outro: encontro, clube do Green Eye Orb ou o que mais a história tiver; sem regra de prêmio.
export const PREFIXO_PVP = 'PvP: ';
export const TIPOS_BATALHA_PVP = ['invadido', 'invasao', 'contra-invasao', 'aliado', 'arranjada', 'duelo', 'outro'];
export const RESULTADOS_PVP = ['vitoria', 'derrota', 'andamento'];
export const ESTILOS_ARRANJADA = ['regicide', 'domination', 'king-of-the-hill', 'capture-the-flag', 'race', 'assassin', 'mission', 'shooting-gallery', 'presentation'];
export const TIPOS_PVP_COM_APOSTA = ['arranjada', 'duelo'];
// Quem pode ganhar itens: o invasor que vence leva as capturas; o vencedor da partida arranjada leva um clone.
export const TIPOS_PVP_COM_ITENS = ['invasao', 'contra-invasao', 'arranjada', 'duelo', 'outro'];
export const ORB_DO_TIPO_PVP = {
  invadido: 'servicos-e-missoes/red-eye-orb',
  invasao: 'servicos-e-missoes/red-eye-orb',
  'contra-invasao': 'servicos-e-missoes/red-eye-orb',
  aliado: 'servicos-e-missoes/white-eye-orb',
  duelo: 'servicos-e-missoes/blue-eye-orb',
};
export const ID_NAH_ID_WIN = 'intensity/nah-id-win';
export const ID_ANCESTRAL_DIVERSITY = 'intensity/ancestral-diversity';

export function recompensasDePvp(estado) {
  const perks = [];
  const companions = [];
  for (const b of (estado && estado.batalhasPvp) || []) {
    const nome = b && String(b.nome || '').trim();
    if (!nome || b.resultado !== 'vitoria' || !TIPOS_PVP_COM_ITENS.includes(b.tipo)) continue;
    for (const it of b.itens || []) {
      if (!it) continue;
      if (it.tipo === 'perk' && it.id) perks.push({ id: it.id, escolha: it.escolha || '', batalha: nome });
      else if (it.tipo === 'companion' && String(it.nome || '').trim()) {
        companions.push({ nome: String(it.nome).trim(), obra: it.obra || '', tier: it.tier, entrada: 'gratis', papel: it.papel || 'companion', estado: it.estado || 'no séquito', gratisDe: PREFIXO_PVP + nome, daPvp: nome, comoPvp: TIPOS_PVP_COM_APOSTA.includes(b.tipo) ? 'clone' : b.tipo === 'outro' ? 'pvp' : 'captura', ...(it.de ? { de: String(it.de) } : {}), ...(it.tierOriginal != null ? { tierOriginal: it.tierOriginal } : {}), ...(it.tierAtual != null ? { tierAtual: it.tierAtual } : {}), ...(Array.isArray(it.waifuPerks) && it.waifuPerks.length ? { waifuPerks: it.waifuPerks.slice() } : {}) });
      }
    }
  }
  return { perks, companions };
}

// --- Contractor Salary (Basic Rules): 10.000 USD por mês e o bônus do mês, a soma dos preços de tabela das capturas
// do mês, com os Waifu Perks ganhos; tier imaginário pela troca do IMG (1 IMG = 1000 créditos); só para essa conta,
// 1 crédito = 100 USD. O site não guarda datas: o Caderno tem um botão "Fechar o mês" e as capturas que ainda não
// entraram num mês fechado vão para o mês que fecha. Cada captura guarda o mês em que entrou (bonusMes) e o valor
// congelado naquela hora (bonusValor, em créditos), com os Waifu Perks que ela tinha; perk posto depois não entra.
export function configDoSalario(economia) {
  const c = (economia && economia.salario) || {};
  return { usdPorMes: c.usdPorMes || 10000, usdPorCredito: c.usdPorCredito || 100, diasPorMes: c.diasPorMes || 30 };
}

// O mês fechado em que a captura entrou no bônus e o valor dela (créditos), para as linhas e os textos.
export function bonusDoMes(x) {
  const m = Math.trunc(Number(x && x.bonusMes) || 0);
  return m > 0 ? { bonusMes: m, bonusValor: Math.max(0, Math.trunc(Number(x.bonusValor) || 0)) } : {};
}

// Meses fechados do Tempo de contrato (o contador do botão Fechar o mês), inteiro >= 0.
export function mesesFechados(estado) {
  const n = Math.trunc(Number(estado && estado.mesesDeContrato) || 0);
  return n > 0 ? n : 0;
}

// Anos e meses de um número de meses de contrato (12 meses de 30 dias = 1 ano).
export function anosEMeses(meses) {
  const n = Math.max(0, Math.trunc(Number(meses) || 0));
  return { anos: Math.floor(n / 12), meses: n % 12 };
}

// Preço de tabela em créditos (tier imaginário convertido pela troca do IMG).
function creditosDeTabela(economia, tier) {
  const p = precoDoTier(economia, tier);
  if (!p) return null;
  const porImg = (economia.tiersImaginarios && economia.tiersImaginarios.creditosPorImg) || 1000;
  return p.creditos + p.img * porImg;
}

// Valor do bônus de uma captura, em créditos: o preço de tabela do tier da captura mais os Waifu Perks que ela tem
// (o preço do suplemento, com os IMG convertidos e a devolução descontada). null quando o tier não tem preço.
export function valorDoBonusDaCaptura(cp, dados) {
  const eco = dados.economia;
  const base = creditosDeTabela(eco, cp && cp.tier);
  if (base == null) return null;
  const porImg = (eco.tiersImaginarios && eco.tiersImaginarios.creditosPorImg) || 1000;
  let total = base;
  const vistos = new Set();
  for (const titulo of (cp && Array.isArray(cp.waifuPerks) ? cp.waifuPerks : [])) {
    const perk = acharWaifuPerk(dados, titulo);
    if (!perk) continue;
    const k = chaveWaifuPerk(perk.titulo);
    if (vistos.has(k)) continue;
    vistos.add(k);
    const pr = custoDoWaifuPerk(perk, cp.nome);
    total += (pr.custo || 0) + (pr.img || 0) * porImg;
  }
  return Math.max(0, total);
}

// As capturas que contam para o bônus: as companions com entrada "captura" (em andamento não conta) e as capturas de
// uma invasão vencida no diário de PvP. Compradas, recompensas de missão e clones de PvP não são captura.
// Cada uma: { onde: 'companion' | 'pvp', i, k?, cp (o objeto guardado), nome, tier, mes, valor }.
export function capturasDoBonus(estado) {
  const out = [];
  (estado && estado.companions || []).forEach((cp, i) => {
    if (!cp || (cp.entrada || 'compra') !== 'captura' || cp.gratisDe) return;
    out.push({ onde: 'companion', i, cp });
  });
  (estado && estado.batalhasPvp || []).forEach((b, i) => {
    if (!b || !String(b.nome || '').trim() || b.resultado !== 'vitoria' || !TIPOS_PVP_COM_ITENS.includes(b.tipo)) return;
    if (TIPOS_PVP_COM_APOSTA.includes(b.tipo) || b.tipo === 'outro') return; // clone ou encontro, não captura
    (b.itens || []).forEach((it, k) => {
      if (it && it.tipo === 'companion' && String(it.nome || '').trim()) out.push({ onde: 'pvp', i, k, cp: it });
    });
  });
  for (const c of out) {
    c.nome = String(c.cp.nome || '').trim();
    c.tier = normalizarTier(c.cp.tier);
    const m = Math.trunc(Number(c.cp.bonusMes) || 0);
    c.mes = m > 0 ? m : null;
    c.valor = c.mes != null ? Math.max(0, Math.trunc(Number(c.cp.bonusValor) || 0)) : null;
  }
  return out;
}

// Resumo do salário para o Caderno e os textos. `aberto` é o que o mês que está correndo já tem (as capturas que
// entram no bônus quando o mês fechar, pelo valor de agora).
export function resumoDoSalario(estado, dados) {
  const cfg = configDoSalario(dados.economia);
  const fechados = estado && estado.chargenEncerrado ? mesesFechados(estado) : 0;
  const caps = capturasDoBonus(estado);
  const porMes = new Map();
  let bonusCreditos = 0;
  const abertas = [];
  for (const c of caps) {
    if (c.mes == null) {
      abertas.push({ nome: c.nome, tier: c.tier, valor: valorDoBonusDaCaptura(c.cp, dados) });
      continue;
    }
    bonusCreditos += c.valor;
    if (!porMes.has(c.mes)) porMes.set(c.mes, { mes: c.mes, creditos: 0, nomes: [] });
    const g = porMes.get(c.mes);
    g.creditos += c.valor;
    g.nomes.push(c.nome);
  }
  const meses = [...porMes.values()].sort((a, b) => a.mes - b.mes).map((g) => ({ ...g, usd: g.creditos * cfg.usdPorCredito }));
  const abertoCreditos = abertas.reduce((s, a) => s + (a.valor || 0), 0);
  return {
    usdPorMes: cfg.usdPorMes,
    usdPorCredito: cfg.usdPorCredito,
    mesesFechados: fechados,
    mesAtual: fechados + 1,
    tempo: anosEMeses(fechados),
    salarioUsd: fechados * cfg.usdPorMes,
    bonusCreditos,
    bonusUsd: bonusCreditos * cfg.usdPorCredito,
    totalUsd: fechados * cfg.usdPorMes + bonusCreditos * cfg.usdPorCredito,
    meses,
    aberto: { capturas: abertas, creditos: abertoCreditos, usd: abertoCreditos * cfg.usdPorCredito, semPreco: abertas.filter((a) => a.valor == null).map((a) => a.nome) },
  };
}

// A parte do salário no Fechar o mês (muda `estado`, a cópia que fecharMesDoContrato faz): as capturas que ainda
// não entraram em mês nenhum entram no mês `mes`, com o valor de agora (os Waifu Perks que elas têm agora contam como
// ganhos; um perk posto depois numa pessoa já contada não entra). Devolve [{ nome, valor }].
export function fecharMesDoSalario(estado, dados, mes) {
  const capturas = [];
  for (const c of capturasDoBonus(estado)) {
    if (c.mes != null) continue;
    const v = valorDoBonusDaCaptura(c.cp, dados);
    c.cp.bonusMes = mes;
    c.cp.bonusValor = v == null ? 0 : v;
    capturas.push({ nome: c.nome, valor: c.cp.bonusValor });
  }
  return capturas;
}

// Tira dos descontos de Defense (marcados e tirados à mão) quem não está mais na build: companion removida, missão
// ou luta de PvP apagada. `nomes` são as pessoas da build ('contractor' e o nome de cada companion, qualquer situação).
export function podarRebates(compras, nomes) {
  const naBuild = new Set((nomes || []).map(normalizarNome));
  let mudou = false;
  for (const c of compras || []) {
    if (!c) continue;
    for (const k of ['rebates', 'rebatesTirados']) {
      if (!Array.isArray(c[k])) continue;
      const fica = c[k].filter((x) => naBuild.has(normalizarNome(x)));
      if (fica.length === c[k].length) continue;
      mudou = true;
      if (fica.length) c[k] = fica; else delete c[k];
    }
  }
  return mudou;
}

// Quanto uma Defense que ainda não está na build sairia com os Defense Rebates, nível por nível. É a conta da compra:
// simula a compra de um nível e depois de `niveis` níveis, com `rebates` marcados (quem a interface marcaria sozinha),
// e o preço de cada nível é quanto o saldo baixa. Assim vale tudo o que vale na compra: o teto de 40% por pessoa, o que
// cada pessoa já deu em outras Defenses, Walk-In, Power Swap, Yeet e afins. Nada é gravado no estado.
// `base` é o resultado de calcular(estado, dados), quando já se tem. Devolve null quando a simulação não acha a compra.
export function precoDaDefenseComRebates(estado, dados, id, rebates, niveis, base) {
  const r0 = base || calcular(JSON.parse(JSON.stringify(estado)), dados);
  const chaves = new Set(lista(rebates).map(normalizarNome));
  const quemDeu = (l) => (l.descontos || []).filter((d) => /^rebate: /.test(d.motivo || '') && d.valor > 0).map((d) => normalizarNome(d.motivo.slice(8)));
  const simular = (q) => {
    const e = JSON.parse(JSON.stringify(estado));
    e.compras = (Array.isArray(e.compras) ? e.compras : []).concat([q > 1 ? { id, quantidade: q, rebates: lista(rebates).slice() } : { id, rebates: lista(rebates).slice() }]);
    const r = calcular(e, dados);
    const linha = r.blocos.flatMap((b) => b.linhas).find((l) => l.op && l.op.id === id && !l.gratisDe);
    return linha ? { saldo: r.conferencia.saldoFinal, lista: linha.lista || 0, deram: quemDeu(linha) } : null;
  };
  const n = Math.max(1, Math.trunc(Number(niveis) || 1));
  const out = { niveis: [], deram: [], usadoEmOutras: [] };
  let saldo = r0.conferencia.saldoFinal;
  let lista0 = 0;
  for (let q = 1; q <= n; q++) {
    const s = simular(q);
    if (!s) return null;
    const listaNivel = s.lista - lista0;
    out.niveis.push({ lista: listaNivel, preco: Math.min(listaNivel, Math.max(0, saldo - s.saldo)) });
    saldo = s.saldo;
    lista0 = s.lista;
    if (q === n) out.deram = lista(rebates).filter((x) => s.deram.includes(normalizarNome(x)));
  }
  const totalLista = out.niveis.reduce((a, x) => a + x.lista, 0);
  out.desconto = totalLista - out.niveis.reduce((a, x) => a + x.preco, 0);
  out.percentual = out.desconto > 0 && totalLista > 0 ? Math.max(1, Math.floor((out.desconto * 100) / totalLista)) : 0;
  // Quem tem a tag mas já deu o desconto todo em outras Defenses compradas.
  const emOutras = new Set();
  for (const l of r0.blocos.flatMap((b) => b.linhas)) if (l.op && l.op.id !== id && l.op.categoria === 'defenses') for (const k of quemDeu(l)) if (chaves.has(k)) emOutras.add(k);
  out.usadoEmOutras = lista(rebates).filter((x) => emOutras.has(normalizarNome(x)));
  return out;
}

// Situação de cada membro do séquito. Só quem está no séquito dá Defense Rebates.
// "levada": capturada por um invasor que venceu a invasão (fica com ele para sempre).
export const ESTADOS_COMPANION = ['no séquito', 'vendida', 'morta', 'exilada', 'trocada', 'levada'];
export const ESCOPOS_MISSAO = ['quick', 'standard', 'grand'];
export const SITUACOES_MISSAO = ['concluida', 'andamento', 'falhou'];
export const CATEGORIAS_MISSAO = ['Interventions', 'Diversions', 'Retrievals', 'Incursions', 'Mantling', 'Challenge Runs', 'Contractor Requests', 'Other'];
// Limite de empréstimo: +100 por mundo novo visitado, até 5.000 (Company Services, Empréstimo).
export const LIMITE_EMPRESTIMO_MAXIMO = 5000;

// Cada empréstimo do saldo devedor e quanto ainda falta dele. O documento trata todos como um saldo só (Loans);
// isto só reparte os pagamentos para a tela: o pagamento com `paga` vai para o empréstimo com esse nome, e o resto
// quita os mais antigos primeiro. `chave`: 'criacao', 'bonus' ou o índice em estado.emprestimos.
export function emprestimosAbertos(estado, emprestimo, bonusEmprestado) {
  const ls = [];
  const nomeCriacao = String((estado && estado.emprestimoNome) || '').trim();
  // `ref` é o que vai no `paga` do pagamento (não muda com o idioma da tela).
  if (emprestimo > 0) ls.push({ chave: 'criacao', nome: nomeCriacao, ref: nomeCriacao || 'Empréstimo na criação', valor: emprestimo, resta: emprestimo });
  if (bonusEmprestado > 0) ls.push({ chave: 'bonus', nome: '', ref: 'Cash Still Rules', valor: bonusEmprestado, resta: bonusEmprestado });
  const lista = (estado && estado.emprestimos) || [];
  const pagamentos = [];
  let meses = 0;
  lista.forEach((a, i) => {
    // Mês do empréstimo: os juros que não saíram dos créditos entram no saldo devedor como uma linha própria.
    if (a && a.mes) {
      meses += 1;
      const j = Math.max(0, Math.trunc(Number(a.emprestimo) || 0));
      const nome = String(a.descricao || '').trim();
      const contrato = Math.trunc(Number(a.contrato) || 0) > 0 ? Math.trunc(Number(a.contrato)) : null;
      if (j > 0) ls.push({ chave: i, mes: meses, ...(contrato ? { contrato } : {}), nome, ref: nome || (contrato ? 'Contract month ' + contrato : 'Loan month ' + meses), valor: j, resta: j });
      return;
    }
    const v = Math.trunc(Number(a && a.valor) || 0);
    if (v > 0) ls.push({ chave: i, nome: String(a.descricao || '').trim(), ref: String(a.descricao || '').trim(), valor: v, resta: v });
    else if (v < 0) pagamentos.push({ v: -v, paga: String(a.paga || '').trim() });
  });
  for (const p of pagamentos) {
    let falta = p.v;
    if (p.paga) {
      const alvo = ls.find((l) => l.resta > 0 && l.ref && normalizarNome(l.ref) === normalizarNome(p.paga));
      if (alvo) { const x = Math.min(falta, alvo.resta); alvo.resta -= x; falta -= x; }
    }
    for (const l of ls) {
      if (falta <= 0) break;
      const x = Math.min(falta, l.resta);
      l.resta -= x;
      falta -= x;
    }
  }
  return ls;
}

// Juros do empréstimo (Loans): saem do saldo de créditos; o que faltar entra no empréstimo até o limite atual,
// e o que passar do limite (ou tudo, se já está acima dele) vira dívida (saldo de créditos negativo).
export function dividirJuros(juros, saldoCreditos, devedor, limite) {
  const j = Math.max(0, Math.trunc(Number(juros) || 0));
  const credito = Math.min(j, Math.max(0, Math.trunc(Number(saldoCreditos) || 0)));
  const resto = j - credito;
  const cabe = limite == null ? resto : Math.max(0, Math.trunc(Number(limite)) - Math.max(0, Math.trunc(Number(devedor) || 0)));
  const emprestimo = Math.min(resto, cabe);
  return { credito, emprestimo, divida: resto - emprestimo };
}
export const LIMITE_POR_MUNDO = 100;

// Juros de um mês do empréstimo (Loans): a cada 30 dias, a taxa sobre o saldo devedor daquele momento, arredondada
// para cima (o documento não diz como arredondar; créditos são inteiros). Se os juros forem menos da metade do que foi
// pago do principal naquele mês, o mês sai sem juros, a não ser com Interest Enforced (`todoMes`).
export function jurosDoMes(devedor, pagoNoMes, taxa, todoMes) {
  const d = Math.max(0, Math.trunc(Number(devedor) || 0));
  const p = Math.max(0, Math.trunc(Number(pagoNoMes) || 0));
  const juros = Math.ceil(Math.round(d * (Number(taxa) || 0) * 100) / 10000);
  const isento = !todoMes && juros > 0 && juros * 2 < p;
  return { juros, isento, cobrado: isento ? 0 : juros };
}

// O registro que o botão Fechar o mês (Tempo de contrato, no Caderno) guarda em estado.emprestimos: os juros do mês e para onde foram
// (dividirJuros). `pago` é o que foi pago do principal no mês; `taxa` e `todoMes` são as regras daquele mês.
export function fecharMesDoEmprestimo({ devedor, pagoNoMes, taxa, todoMes, saldoCreditos, limite }) {
  const j = jurosDoMes(devedor, pagoNoMes, taxa, todoMes);
  const div = dividirJuros(j.cobrado, saldoCreditos, devedor, limite);
  return { mes: true, juros: j.juros, isento: j.isento, taxa: Number(taxa) || 0, todoMes: !!todoMes, pago: Math.max(0, Math.trunc(Number(pagoNoMes) || 0)), credito: div.credito, emprestimo: div.emprestimo, divida: div.divida };
}

// Taxa e regra dos juros agora: 12,5% (Loans), 20% com Cash Still Rules, juros todo mês com Interest Enforced. Uma
// Intensity paga por inteiro no Intensity Buybacks (depois dos 180 dias) perde o efeito.
// `idsIntensity` (opcional): as Intensity que valem de fato na build (o motor tira, por exemplo, as que o DR X proíbe).
export function regraDeJuros(estado, dados, idsIntensity) {
  const eco = (dados && dados.economia) || {};
  const cfg = eco.regrasDeIntensity || {};
  const ids = new Set(idsIntensity || (estado && estado.intensity) || []);
  const liberado = jaPassaram180Dias(estado);
  const pontosPagos = (id) => (liberado ? ((estado && estado.recompras) || []).filter((r) => r && r.id === id).reduce((a, r) => a + Math.max(0, Math.trunc(Number(r.pontos) || 0)), 0) : 0);
  const valorDe = (id) => {
    for (const cat of Object.values((dados && dados.categorias) || {})) {
      const op = (cat.opcoes || []).find((o) => o.id === id);
      if (op) return (op.efeitos || []).filter((e) => e.tipo === 'intensity').reduce((a, e) => a + e.valor, 0);
    }
    return 0;
  };
  const estado1 = (id) => {
    if (!id || !ids.has(id)) return { tem: false, recomprada: false };
    const recomprada = pontosPagos(id) >= Math.max(1, valorDe(id));
    return { tem: !recomprada, recomprada };
  };
  const csr = estado1(cfg.bonusViraEmprestimo);
  const ie = estado1(cfg.jurosTodoMes);
  const base = (eco.emprestimo && eco.emprestimo.jurosPor30Dias) || 12.5;
  return {
    taxa: csr.tem ? cfg.jurosBonusViraEmprestimo || 20 : base,
    todoMes: ie.tem,
    cashStillRules: csr.tem,
    cashStillRulesRecomprada: csr.recomprada,
    interestEnforcedRecomprada: ie.recomprada,
  };
}

// Os 180 dias como contractor (Intensity Buybacks): marcados à mão na caixinha do Caderno ou contados pelo Tempo de
// contrato (6 meses de 30 dias fechados). A marca do contador não fica guardada: se a contagem cair abaixo de 6 pelo
// campo de correção, ela sai sozinha; a marca feita à mão fica.
export const MESES_PARA_180_DIAS = 6;
export function passaram180PeloContrato(estado) {
  return !!(estado && estado.chargenEncerrado && Math.trunc(Number(estado.mesesDeContrato) || 0) >= MESES_PARA_180_DIAS);
}
export function jaPassaram180Dias(estado) {
  return !!(estado && estado.chargenEncerrado && (estado.passaram180Dias === true || passaram180PeloContrato(estado)));
}

// Fechar o mês do Tempo de contrato (Caderno): devolve o estado novo, sem mexer no que recebeu. Passa um mês de
// contrato e fecha o mês do empréstimo pela regra de Loans (com Interest Enforced e Cash Still Rules), com o saldo e
// o limite de agora. No sexto mês fechado (180 dias), os 180 dias do Intensity Buybacks contam sozinhos. Outras coisas do mês
// (salário, bônus de captura) entram aqui, como partes separadas do mesmo fechamento.
export function fecharMesDoContrato(estado, dados) {
  if (!estado || !estado.chargenEncerrado) return estado;
  const R = calcular(estado, dados);
  const e = JSON.parse(JSON.stringify(estado));
  const n = Math.max(0, Math.trunc(Number(e.mesesDeContrato) || 0)) + 1;
  e.mesesDeContrato = n;
  e.emprestimos = Array.isArray(e.emprestimos) ? e.emprestimos : [];
  const reg = mesDoEmprestimoAgora(R);
  if (reg) e.emprestimos.push({ descricao: '', contrato: n, ...reg });
  // Contractor Salary: o salário do mês sai do contador; as capturas novas entram no bônus deste mês.
  fecharMesDoSalario(e, dados, n);
  // Os 180 dias (6 meses fechados) vêm do contador: jaPassaram180Dias.
  return e;
}

// O registro do mês do empréstimo que fecharia agora (null sem saldo devedor), a partir do resultado de calcular.
export function mesDoEmprestimoAgora(R) {
  const rs = (R && R.resumo) || {};
  const devedor = Math.max(0, Math.trunc(Number(rs.saldoDevedor) || 0));
  if (!devedor) return null;
  return fecharMesDoEmprestimo({ devedor, pagoNoMes: rs.pagoNoMes || 0, taxa: rs.jurosPor30Dias || 12.5, todoMes: !!rs.jurosTodoMes, saldoCreditos: (R.conferencia && R.conferencia.saldoFinal) || 0, limite: rs.limiteEmprestimoAtual });
}

// Onde o contractor está: 0 é o mundo inicial, n é mundosVisitados[n - 1]. Sem escolha (null, ou um número fora da
// lista), vale o jeito antigo: o último mundo da lista.
export function indiceDoMundoAtual(estado) {
  const n = ((estado && estado.mundosVisitados) || []).length;
  const v = estado ? estado.mundoAtual : null;
  return Number.isInteger(v) && v >= 0 && v <= n ? v : n;
}

// O mundo atual por extenso, com a posição dele na lista sem os mundos de nome vazio (a que vai para o resumo).
function mundoAtualDoEstado(estado, visitadosLimpos) {
  const inicial = { mundo: String(estado.mundo || '').trim(), condicao: String(estado.condicao || '').trim(), dr: Number.isInteger(estado.dr) ? estado.dr : null, inicial: true, indice: 0 };
  const k = indiceDoMundoAtual(estado);
  const escolhido = Number.isInteger(estado.mundoAtual) && k === estado.mundoAtual;
  const m = !escolhido ? visitadosLimpos[visitadosLimpos.length - 1] : k > 0 ? estado.mundosVisitados[k - 1] : null;
  const pos = m ? visitadosLimpos.indexOf(m) : -1;
  // escolhido: o contractor marcou o mundo com "Estou aqui" (saves antigos não têm a marca).
  if (pos < 0) return { ...inicial, escolhido };
  return { mundo: String(m.mundo).trim(), condicao: String(m.condicao || '').trim(), dr: Number.isInteger(m.dr) ? m.dr : null, inicial: false, indice: pos + 1, escolhido };
}

// Mundos novos que sobem o limite de empréstimo: cada mundo conta uma vez, e o mundo inicial não é novo.
export function mundosNovosVisitados(estado) {
  const inicial = normalizarNome((estado && estado.mundo) || '').toLowerCase();
  const vistos = new Set();
  for (const m of (estado && estado.mundosVisitados) || []) {
    const n = normalizarNome((m && m.mundo) || '').toLowerCase();
    if (!n || n === inicial) continue;
    vistos.add(n);
  }
  return vistos.size;
}
const MOTIVO_SEM_REBATE = {
  vendida: 'vendida: o desconto se perde',
  morta: 'morta: perdeu-se do séquito',
  exilada: 'exilada: fora do séquito',
  trocada: 'trocada com outro contractor',
  levada: 'levada por um invasor em PvP',
};

export const ARQUETIPOS = ['Dragon', 'Lunarian', 'Machina', 'Theos'];
const ARQUETIPO_DO_GRUPO = { 'heritages-dragon': 'Dragon', 'heritages-lunarian': 'Lunarian', 'heritages-machina': 'Machina', 'heritages-theos': 'Theos' };

function comSinalTxt(n) {
  return n >= 0 ? '+' + n : String(n);
}

function nomeDe(ix, id) {
  const o = ix.porId.get(id);
  return o ? o.nome : id;
}

// Grupos de opções cujas escolhas não se repetem entre si (a opção e os ids do seu `escolha.semRepetir`).
export function gruposSemRepetir(ops, ix) {
  const grupos = [];
  const feitos = new Set();
  for (const op of ops) {
    const extra = op && op.escolha && op.escolha.semRepetir;
    if (!Array.isArray(extra) || feitos.has(op.id)) continue;
    const ids = new Set([op.id, ...extra]);
    for (const i of ids) feitos.add(i);
    grupos.push({ ids, nomes: [...ids].sort((a, b) => (ix.ordem.get(a) ?? 0) - (ix.ordem.get(b) ?? 0)).map((i) => (ix.porId.get(i) || { nome: i }).nome) });
  }
  return grupos;
}

function lista(x) {
  if (x == null || x === '') return [];
  return Array.isArray(x) ? x.map(String) : [String(x)];
}

// Escolhas livres de uma opção (`campos` nos dados: o Primal Element do Dragon Heart, o Domain da Ascension): o que
// a compra (ou a origem) guarda em `campos: { chave: valor }`. Devolve, na ordem dos dados, só as preenchidas, com o
// nome que sai no texto da build.
export function camposPreenchidos(op, valores) {
  const v = valores && typeof valores === 'object' && !Array.isArray(valores) ? valores : {};
  const out = [];
  for (const c of (op && op.campos) || []) {
    const txt = typeof v[c.chave] === 'string' ? v[c.chave].replace(/\s+/g, ' ').trim() : '';
    if (txt) out.push({ chave: c.chave, texto: c.texto, valor: txt });
  }
  return out;
}

// As escolhas que o documento pede e que ainda estão em branco (as marcadas `opcional`, como a aparência da forma
// de dragão, não contam).
export function camposQueFaltam(op, valores) {
  const feitos = new Set(camposPreenchidos(op, valores).map((c) => c.chave));
  return ((op && op.campos) || []).filter((c) => !c.opcional && !feitos.has(c.chave));
}

// "a", "a e b", "a, b e c".
function juntarComE(nomes) {
  return nomes.length <= 1 ? nomes.join('') : nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1];
}

// ---------------------------------------------------------------------------
// Cálculo principal

// Perks de compra que se marcam na própria companion (Other Perks, Global Perks). O percentual negativo é acréscimo.
export const PERKS_DE_COMPRA = {
  yeet: { id: 'outros-perks/yeet', nome: 'Yeet', percentual: 40 },
  'slightly-used': { id: 'outros-perks/slightly-used', nome: 'Slightly Used', percentual: 30 },
  yoink: { id: 'outros-perks/yoink', nome: 'Yoink', percentual: -20 },
  'yoink-gratis': { id: 'outros-perks/yoink', nome: 'Yoink (grátis, mundo natal)', percentual: -20, gratis: true },
};

// Tags marcadas ou tiradas à mão em Pessoas e tags; entradas vazias saem.
export function limparTagsPessoas(t) {
  const out = {};
  if (!t || typeof t !== 'object') return out;
  const sig = (l) => [...new Set((Array.isArray(l) ? l : []).map((x) => String(x).trim()).filter((x) => /^[a-z]{2}$/.test(x)))];
  for (const [k, v] of Object.entries(t)) {
    if (!v || typeof v !== 'object') continue;
    const mais = sig(v.mais);
    const menos = sig(v.menos).filter((x) => !mais.includes(x));
    const nome = String(v.nome || '').trim();
    if (!nome || (!mais.length && !menos.length)) continue;
    out[normalizarNome(nome) || k] = { nome, mais, menos };
  }
  return out;
}

// Linha de ajuste da troca de IMG por créditos (1 IMG = creditosPorImg, sem volta).
export function trocaDeImg(dados, quantidade, descricao = 'Troca de IMG por créditos') {
  const n = Math.max(0, Math.trunc(Number(quantidade) || 0));
  const cambio = (dados.economia.tiersImaginarios && dados.economia.tiersImaginarios.creditosPorImg) || 1000;
  return { descricao, valor: n * cambio, img: -n, troca: true };
}

// O que sobra nas verbas do Danger Rating X: as dedicadas que não acabaram e o que resta da livre.
export function sobraDasVerbasDrx(resumoDrx) {
  if (!resumoDrx || !resumoDrx.verbas) return 0;
  let total = 0;
  for (const [k, x] of Object.entries(resumoDrx.verbas)) {
    if (!x) continue;
    total += k === 'livre' ? Math.max(0, resumoDrx.livreRestante) : x.sobra || 0;
  }
  return total;
}

export function calcular(estadoEntrada, dados) {
  let ix = indexarDados(dados);
  const comprasMigradas = migrarTalentSharing(migrarTemplateStacking(estadoEntrada && estadoEntrada.compras));
  const estadoBruto = comprasMigradas === (estadoEntrada && estadoEntrada.compras) ? estadoEntrada : { ...estadoEntrada, compras: comprasMigradas };
  const deMissoes = recompensasDeMissoes(estadoBruto);
  const dePvp = recompensasDePvp(estadoBruto);
  const companionsGanhas = deMissoes.companions.concat(dePvp.companions);
  // As ganhas entram na ordem escolhida no séquito (podem ficar entre as outras); sem ordem guardada, no fim.
  const ordemCompanions = ordemDasCompanions(estadoBruto, companionsGanhas);
  const proprias = estadoBruto.companions || [];
  const estado = companionsGanhas.length ? { ...estadoBruto, companions: ordemCompanions.map((x) => (x.p != null ? proprias[x.p] : companionsGanhas[x.g])) } : estadoBruto;
  const eco = dados.economia;
  const avisos = []; // { etiqueta, texto }
  const aviso = (etiqueta, texto) => avisos.push({ etiqueta, texto });

  for (const d of estado.desconhecidas || []) {
    // Escolha livre com um nome que a opção não tem ("escolha Elemento: Fire" no Dragon Heart): fica de fora.
    if (d.escolha) aviso('AVISO', 'Escolha desconhecida em ' + d.bloco + ', ' + d.opcao + ': ' + d.texto + '. O Builder não adivinha qual é; escreva de novo no cartão.');
    else aviso('ERRO', 'Opção desconhecida em ' + d.bloco + ': ' + d.texto + '. O Builder não adivinha o nome mais parecido.');
  }

  // --- Intensity
  const intensityLinhas = [];
  let soma = 0;
  const efeitosRegra = []; // { op, efeito }
  let efeitoBudget = 0;
  let efeitoLimite = 0;
  const idsIntensity = [];
  // Danger Rating X: Cash Still Rules e With A Little Help From My Friends não valem ("all other intensities available
  // for selection outside of Cash Still Rules or With a Little Help From My Friends"). Num save antigo que as tenha
  // marcadas, elas ficam de fora da conta e dos efeitos, com um aviso.
  const proibidasDrx = estado.drx === true && eco.dangerRatingX ? new Set(eco.dangerRatingX.proibidas || []) : new Set();
  for (const id of estado.intensity || []) {
    const op = ix.porId.get(id);
    if (!op) {
      aviso('ERRO', 'Opção de Intensity desconhecida: ' + id + '.');
      continue;
    }
    if (proibidasDrx.has(id)) {
      aviso('AVISO', 'Danger Rating X não permite ' + op.nome + '; a opção foi ignorada (desmarque em Intensity).');
      continue;
    }
    if (idsIntensity.includes(id)) continue;
    idsIntensity.push(id);
    let valor = 0;
    for (const ef of op.efeitos || []) {
      if (ef.tipo === 'intensity') valor += ef.valor;
      else if (ef.tipo === 'budget') efeitoBudget += ef.valor;
      else if (ef.tipo === 'limiteEmprestimo') efeitoLimite += ef.valor;
      else if (ef.tipo === 'regra') efeitosRegra.push({ op, efeito: ef });
    }
    soma += valor;
    intensityLinhas.push({ id, nome: op.nome, valor, op });
  }
  intensityLinhas.sort((a, b) => ix.ordem.get(a.id) - ix.ordem.get(b.id));
  // Intensity que muda o preço ou o limite de outra opção (À la carte, Expiring Warranty, No Skill Framework).
  ix = indiceComIntensity(ix, idsIntensity, eco);
  // Danger Rating X: Intensity base 6 (antes da Couple's Account, que é obrigatória), sem Cash Still Rules nem
  // With A Little Help From My Friends.
  const cfgDrx = eco.dangerRatingX || null;
  const drx = estado.drx === true;
  if (drx && !cfgDrx) aviso('ERRO', 'Danger Rating X sem dados em economia.json.');
  const modoDrx = drx && !!cfgDrx;
  const ecoIntensity = modoDrx ? { ...eco, intensity: { ...(eco.intensity || {}), base: cfgDrx.intensityBase } } : eco;
  if (modoDrx) {
    for (const id of cfgDrx.obrigatorias || []) {
      if (!idsIntensity.includes(id)) aviso('ERRO', 'Danger Rating X exige ' + nomeDe(ix, id) + ' (o par de tier imaginário é a outra metade da conta).');
    }
  }
  const it = intensityDaConta(soma, ecoIntensity);
  if (!it.valida) {
    aviso(
      'ERRO',
      'Intensity abaixo de 0 (conta ' + it.conta + '): escolha mais opções que somem até a conta chegar a 0 ou mais.'
    );
  }
  const intensity = it.efetiva;


  // --- Budget e empréstimo
  const dr = Number.isInteger(estado.dr) ? estado.dr : parseInt(estado.dr, 10);
  let budget = null;
  let verbasDrx = null; // { chave: valor } das verbas do Danger Rating X
  const verbasPerdidas = [];
  if (modoDrx) {
    const v = verbasDoDrx(cfgDrx, idsIntensity);
    verbasDrx = v.verbas;
    for (const p of v.perdidas) verbasPerdidas.push({ chave: p.chave, verba: p.verba, por: nomeDe(ix, p.id) });
    budget = v.total;
  } else if (!(dr >= 1 && dr <= 10)) aviso('ERRO', 'DR fora da faixa de 1 a 10.');
  else {
    budget = budgetInicial(eco, intensity, dr);
    if (budget == null) aviso('ERRO', 'Sem valor de budget para Intensity ' + intensity + ' e DR ' + dr + ' nos dados.');
  }
  if (budget != null) budget += efeitoBudget;
  const limiteBase = limiteEmprestimoInicial(eco, intensity);
  const limite = limiteBase == null ? null : limiteBase + efeitoLimite;
  const emprestimo = Math.max(0, Math.trunc(Number(estado.emprestimo) || 0));

  // --- Posse: compras explícitas + origem
  const contagem = new Map();
  const cont = (id, n) => contagem.set(id, (contagem.get(id) || 0) + n);
  for (const l of intensityLinhas) cont(l.id, 1);
  const comprasValidas = [];
  for (const c of estado.compras || []) {
    const op = ix.porId.get(c.id);
    if (!op) {
      aviso('ERRO', 'Opção desconhecida: ' + c.id + '.');
      continue;
    }
    const q = Math.max(1, Math.trunc(Number(c.quantidade) || 1));
    comprasValidas.push({ c, op, q });
  }
  let origemOp = null;
  let origemSlug = null;
  if (estado.origem && estado.origem.id) {
    origemOp = ix.porId.get(estado.origem.id);
    if (!origemOp) aviso('ERRO', 'Origem desconhecida: ' + estado.origem.id + '.');
    else {
      origemSlug = origemOp.id.split('/')[1];
      cont(origemOp.id, 1);
    }
  }

  // contagem das compras explícitas por opção (para brindes duplicados e requisitos)
  const explicitas = new Map();
  const copiasDaCompra = (op, c, q) => (op.escolha && op.escolha.multipla ? Math.max(1, lista(c.escolha).length) : q);
  for (const { op, q, c } of comprasValidas) explicitas.set(op.id, (explicitas.get(op.id) || 0) + copiasDaCompra(op, c, q));

  // Compras feitas depois do chargen: as que passam do que a foto do chargen tinha de cada opção. Sem foto, nenhuma.
  // Serve para saber se a compra veio antes ou depois de um brinde (o documento só dá desconto a quem comprou antes).
  const compraDepoisDoChargen = new Set();
  if (estado.chargenEncerrado && estado.foto && typeof estado.foto === 'object' && Array.isArray(estado.foto.compras)) {
    const naFoto = new Map();
    for (const f of estado.foto.compras) {
      if (f && f.id) naFoto.set(f.id, (naFoto.get(f.id) || 0) + Math.max(1, Math.trunc(Number(f.quantidade) || 1)));
    }
    for (const { c, q } of comprasValidas) {
      const n = naFoto.get(c.id) || 0;
      if (n >= q) naFoto.set(c.id, n - q);
      else { compraDepoisDoChargen.add(c); naFoto.set(c.id, 0); }
    }
  }

  // Compras que só repetem o que já vinha de graça: não custam nada (ninguém paga duas vezes pela mesma coisa).
  // compra -> { de, copias } (copias = quantas cópias da compra já eram suas de graça).
  const compraJaGratis = new Map();
  const marcarJaGratis = (c, de, copias) => {
    const v = compraJaGratis.get(c) || { de, copias: 0 };
    v.copias += copias;
    compraJaGratis.set(c, v);
  };
  const comprasDe = (id) => comprasValidas.filter((x) => x.op.id === id);
  // Tira uma cópia de uma compra de `id` feita depois do chargen e ainda paga; devolve se achou.
  const tirarCopiaDepois = (id, de) => {
    for (const x of comprasDe(id)) {
      if (!compraDepoisDoChargen.has(x.c)) continue;
      const ja = (compraJaGratis.get(x.c) || { copias: 0 }).copias;
      if (ja < copiasDaCompra(x.op, x.c, x.q)) { marcarJaGratis(x.c, de, 1); return true; }
    }
    return false;
  };

  // Danger Rating X: todos os Sensory Lures, todos os Talents, as duas compras de todas as Defenses, Body Tune-Up e
  // Everlasting Tune-Up vêm de graça. Uma compra disso é só repetição: sai de graça e não conta como "comprado antes".
  const brindesDrx = new Map(); // id -> cópias grátis
  if (modoDrx) {
    const b = cfgDrx.brindes || {};
    const marca = (op, n) => brindesDrx.set(op.id, Math.max(brindesDrx.get(op.id) || 0, n));
    for (const [cat, n] of Object.entries(b.categorias || {})) for (const op of ix.porCategoria.get(cat) || []) marca(op, n);
    for (const [grupo, n] of Object.entries(b.grupos || {})) for (const op of ix.porId.values()) if (op.grupo === grupo) marca(op, n);
    for (const [id, n] of Object.entries(b.ids || {})) { const op = ix.porId.get(id); if (op) marca(op, n); }
  }
  const explicitasDrx = new Map(); // id -> cópias compradas que o DR X já dava
  for (const { c, op, q } of comprasValidas) {
    const n = brindesDrx.get(op.id);
    if (!n) continue;
    const ja = explicitasDrx.get(op.id) || 0;
    const cobre = Math.min(copiasDaCompra(op, c, q), Math.max(0, n - ja));
    if (cobre > 0) { marcarJaGratis(c, 'Danger Rating X', cobre); explicitasDrx.set(op.id, ja + cobre); }
  }
  const compradas = new Map(explicitas); // compras que contam como "comprado antes" de um brinde
  for (const [id, n] of explicitasDrx) compradas.set(id, (compradas.get(id) || 0) - n);

  // --- Brindes
  // Cada compra explícita pode dar opções de graça. Brinde ignora requisito. "If you’ve already purchased a perk before
  // getting a free copy, you may take a discount on the new purchase equal to the free perk’s value": o brinde de um
  // perk que já é seu vira desconto na compra que o deu. Um perk repetível (os dois níveis de uma Defense) recebe a
  // cópia grátis enquanto couber: só a cópia que sobra vira desconto (Defense Rebates: "extraneous free copies").
  const gifts = []; // { op (gifted), de (gifter op), q }
  const descontoDeBrinde = new Map(); // chave da compra -> [{ valor, de }]
  const brindeViraDesconto = new Map(); // id do perk comprado -> nomes das compras que ganham o desconto dele
  const posse = new Map(compradas); // compras (sem as que o DR X já dava) + brindes aceitos
  for (const [id, n] of explicitas) cont(id, n);
  const maxDe = (alvo) => (alvo.repeticao ? (alvo.repeticao.max === undefined ? 1 : alvo.repeticao.max) : 1);

  // Talents compartilhados de graça: chave do Talent -> { nome, de }. A mesma partilha vinda de duas fontes conta uma vez.
  const partilhaGratis = new Map();
  const partilharDeGraca = (nomeTalent, de, gift) => {
    const t = talentDoNome(nomeTalent, ix);
    const chave = t ? t.id : chaveDoTalentCompartilhado(nomeTalent, ix);
    if (partilhaGratis.has(chave)) return false;
    const nome = t ? t.nome : String(nomeTalent).trim();
    partilhaGratis.set(chave, { nome, de });
    gifts.push({ ...gift, escolha: [nome] });
    posse.set(ID_TALENT_SHARING, (posse.get(ID_TALENT_SHARING) || 0) + 1);
    cont(ID_TALENT_SHARING, 1);
    return true;
  };
  // Lista dos brindes de uma opção (os dela e os da escolha feita, como o elemento do Elemental Shroud).
  const brindesDaOpcao = (op, escolhas) => {
    const l = [];
    for (const g of op.gratis || []) l.push(g);
    if (op.escolha && Array.isArray(op.escolha.opcoes)) {
      for (const e of escolhas) {
        const alt = op.escolha.opcoes.find((a) => normalizarNome(a.valor) === normalizarNome(e));
        if (alt && Array.isArray(alt.gratis)) for (const g of alt.gratis) l.push(g);
      }
    }
    return l;
  };

  const ordenadas = comprasValidas.slice().sort((a, b) => ix.ordem.get(a.op.id) - ix.ordem.get(b.op.id));
  for (const { c, op, q } of ordenadas) {
    for (const g of brindesDaOpcao(op, lista(c.escolha))) {
      const alvo = ix.porId.get(g.id);
      if (!alvo) {
        aviso('ERRO', 'Brinde de ' + op.nome + ' aponta para opção desconhecida: ' + g.id + '.');
        continue;
      }
      // Talent Sharing de graça é de um Talent com nome: não entra na conta de brinde duplicado por opção.
      if (alvo.id === ID_TALENT_SHARING && g.escolha) {
        partilharDeGraca(g.escolha, op.nome, { op: alvo, de: op, c });
        continue;
      }
      const copias = (g.quantidade || 1) * (op.escolha && op.escolha.multipla ? 1 : q);
      for (let i = 0; i < copias; i++) {
        const jaTem = posse.get(alvo.id) || 0;
        const maxAlvo = maxDe(alvo);
        if (maxAlvo === null || jaTem < maxAlvo) {
          gifts.push({ op: alvo, de: op, c });
          posse.set(alvo.id, jaTem + 1);
          cont(alvo.id, 1);
          continue;
        }
        // Não cabe mais cópia. Se a compra do perk foi feita depois do chargen e a que deu o brinde não, o brinde
        // veio antes: a compra é que sobra e sai de graça. Senão, o perk já era seu: desconto na compra que deu.
        if (!compraDepoisDoChargen.has(c) && tirarCopiaDepois(alvo.id, op.nome)) continue;
        // valor da cópia seguinte (a imunidade de uma Defense); com os dois níveis cheios, o da última
        const preco = precoDaCompra(alvo, maxAlvo === null ? jaTem + 1 : Math.min(jaTem + 1, maxAlvo), []);
        const valor = preco.ok ? preco.creditos : 0;
        if (!descontoDeBrinde.has(c)) descontoDeBrinde.set(c, []);
        descontoDeBrinde.get(c).push({ valor, de: alvo.nome });
        if (!brindeViraDesconto.has(alvo.id)) brindeViraDesconto.set(alvo.id, []);
        if (!brindeViraDesconto.get(alvo.id).includes(op.nome)) brindeViraDesconto.get(alvo.id).push(op.nome);
      }
    }
  }

  // --- Brindes do Danger Rating X: entram depois dos brindes das compras e só completam o que falta (contando as
  // compras repetidas, que já saíram de graça), então não geram desconto de brinde duplicado (nada disso foi comprado).
  if (modoDrx) {
    for (const [id, n] of brindesDrx) {
      const op = ix.porId.get(id);
      const falta = n - (posse.get(id) || 0) - (explicitasDrx.get(id) || 0);
      if (falta > 0) {
        gifts.push({ op, de: { nome: 'Danger Rating X' }, q: falta });
        posse.set(id, (posse.get(id) || 0) + falta);
        cont(id, falta);
      }
    }
    for (const id of explicitasDrx.keys()) {
      aviso('AVISO', nomeDe(ix, id) + ' já vem de graça no Danger Rating X; a compra não custa nada e pode ser tirada.');
    }
  }

  // --- Recompensas de missão e prêmios de PvP: de graça, como brinde, com os brindes delas (Mystic Tattoo ganho numa
  // missão também dá o Aesthetic Talent). Uma recompensa que você já tem não vira cópia nova: pelo documento, quem
  // ganha um item do catálogo pode recusar e levar 80% do preço ("refuse the Reward and take 80% of its credit cost").
  // Se a compra foi feita depois do chargen, pode ter sido depois da missão: aí é a compra que sobra.
  const recompensaRepetida = (alvo, de, rotulo, recusavel) => {
    const depois = comprasDe(alvo.id).some((x) => compraDepoisDoChargen.has(x.c));
    const preco = precoDaCompra(alvo, 1, []);
    const oitenta = preco.ok ? Math.floor((preco.creditos * 80) / 100 + 1e-9) : 0; // como a recusa no bloco Mission Rewards
    const partes = [alvo.nome + ' (' + rotulo + ') você já tem'];
    if (recusavel) partes.push('marque a recompensa como recusada para receber 80% do preço (' + oitenta + ' créditos)');
    if (depois) partes.push('se comprou ' + alvo.nome + ' depois disso, tire a compra');
    aviso('AVISO', partes.join('; ') + '.');
  };
  const darDeGraca = (alvo, de, escolha) => {
    gifts.push({ op: alvo, de: { nome: de }, escolha: escolha ? [escolha] : [] });
    posse.set(alvo.id, (posse.get(alvo.id) || 0) + 1);
    cont(alvo.id, 1);
  };
  const cabe = (alvo) => { const m = maxDe(alvo); return m === null || (posse.get(alvo.id) || 0) < m; };
  // Os brindes de uma recompensa: o que cabe entra de graça; o que você já tem não dá desconto (a recompensa saiu de
  // graça, não há compra para descontar).
  const brindesDaRecompensa = (alvo, escolha, de) => {
    for (const g of brindesDaOpcao(alvo, escolha ? [escolha] : [])) {
      const sub = ix.porId.get(g.id);
      if (!sub) { aviso('ERRO', 'Brinde de ' + alvo.nome + ' aponta para opção desconhecida: ' + g.id + '.'); continue; }
      if (sub.id === ID_TALENT_SHARING && g.escolha) { partilharDeGraca(g.escolha, de, { op: sub, de: { nome: de } }); continue; }
      for (let i = 0; i < (g.quantidade || 1); i++) {
        if (cabe(sub)) { darDeGraca(sub, alvo.nome + ' (' + de + ')'); continue; }
        const depois = comprasDe(sub.id).some((x) => compraDepoisDoChargen.has(x.c));
        aviso('AVISO', sub.nome + ', que viria de graça de ' + alvo.nome + ' (' + de + '), você já tem; a recompensa saiu de graça, então não há desconto' + (depois ? '; se comprou ' + sub.nome + ' depois disso, tire a compra' : '') + '.');
      }
    }
  };
  const perksDeMissao = [];
  for (const pm of deMissoes.perks) {
    const alvo = ix.porId.get(pm.id);
    if (!alvo) { aviso('ERRO', 'Recompensa da missão ' + pm.missao + ' aponta para opção desconhecida: ' + pm.id + '.'); continue; }
    const de = PREFIXO_MISSAO + pm.missao;
    if (alvo.id === ID_TALENT_SHARING && pm.escolha) {
      if (partilharDeGraca(pm.escolha, de, { op: alvo, de: { nome: de } })) perksDeMissao.push({ op: alvo, missao: pm.missao });
      continue;
    }
    if (!cabe(alvo)) { recompensaRepetida(alvo, de, 'recompensa da missão ' + pm.missao, true); continue; }
    darDeGraca(alvo, de, pm.escolha);
    perksDeMissao.push({ op: alvo, missao: pm.missao });
    brindesDaRecompensa(alvo, pm.escolha, de);
  }
  // --- Perks ganhos em PvP: a raiz da Heritage de um oponente (Arranged PvP com Ancestral Diversity). Entra de graça.
  const raizesDePvp = new Set();
  for (const pp of dePvp.perks) {
    const alvo = ix.porId.get(pp.id);
    if (!alvo) { aviso('ERRO', 'Prêmio do PvP ' + pp.batalha + ' aponta para opção desconhecida: ' + pp.id + '.'); continue; }
    const de = PREFIXO_PVP + pp.batalha;
    if (!cabe(alvo)) { recompensaRepetida(alvo, de, 'prêmio do PvP ' + pp.batalha, false); continue; }
    darDeGraca(alvo, de, pp.escolha);
    if (alvo.categoria === 'heritages' && alvo.grupoExclusivo === 'heritages-raiz') raizesDePvp.add(alvo.id);
    else aviso('AVISO', alvo.nome + ' veio do PvP ' + pp.batalha + ': o documento só dá, como prêmio de PvP, a raiz da Heritage de um oponente (Arranged PvP com Ancestral Diversity).');
    brindesDaRecompensa(alvo, pp.escolha, de);
  }

  // --- Controls que compartilham todos os Talents do contractor (Grand Tapestry: "Take a free copy of Talent Sharing
  // for all Talents you own"). Entram depois de todos os brindes, para contar os Talents que vieram de graça.
  for (const fonte of ix.porId.values()) {
    if (!fonte.compartilhaTalents || !(contagem.get(fonte.id) > 0)) continue;
    for (const t of ix.porCategoria.get('talents') || []) {
      if (contagem.get(t.id) > 0) partilharDeGraca(t.nome, fonte.nome, { op: ix.porId.get(ID_TALENT_SHARING), de: fonte });
    }
  }

  // --- Requisitos, exclusões e limites das compras explícitas
  const { liberados, dispensas } = efeitosDeRegra(idsIntensity, ix);
  const ctx = { contagem, intensity: it.conta, origemSlug, dispensas };
  const ctxIntensity = { ...ctx, intensity: it.conta };
  for (const { op, missao } of perksDeMissao) {
    if (!op.requisitos || avaliar(op.requisitos, ctxIntensity, ix, op.id, true)) continue;
    if (op.categoria === 'heritages') aviso('ERRO', 'Requisito não atendido: ' + op.nome + ' (recompensa da missão ' + missao + ') exige ' + descreverRequisito(op.requisitos, ix) + '. Perk de Heritage ganho em missão não pula requisito.');
    else aviso('AVISO', op.nome + ' veio da missão ' + missao + ' sem o requisito (' + descreverRequisito(op.requisitos, ix) + '): recompensa de missão pula requisitos.');
  }
  for (const l of intensityLinhas) {
    if (l.op.requisitos && !avaliar(l.op.requisitos, ctxIntensity, ix, l.op.id, false)) {
      aviso('ERRO', 'Requisito não atendido: ' + l.op.nome + ' exige ' + descreverRequisito(l.op.requisitos, ix) + '.');
    }
  }
  for (const { c, op, q } of ordenadas) {
    if (op.requisitos) {
      const ok = avaliar(op.requisitos, ctxIntensity, ix, op.id, false);
      if (!ok) {
        if (temDeclarado(op.requisitos) && avaliar(op.requisitos, ctxIntensity, ix, op.id, true)) {
          for (const t of textosDeclarados(op.requisitos, [])) {
            aviso('AVISO', 'Requisito que o Builder não verifica: ' + t + '. Afeta: ' + op.nome + '.');
          }
        } else {
          aviso(
            'ERRO',
            'Requisito não atendido: ' + op.nome + ' exige ' + descreverRequisito(op.requisitos, ix) + '.'
          );
        }
      }
    }
    const max = op.repeticao ? (op.repeticao.max === undefined ? 1 : op.repeticao.max) : 1;
    const total = explicitas.get(op.id) || 0;
    if (max !== null && total > max && !(op.escolha && op.escolha.multipla)) {
      aviso('ERRO', op.nome + ' comprado ' + total + ' vezes; o máximo é ' + max + '.');
    }
    if (op.soNaCriacao) {
      /* a build é só o estado de criação: nada a avisar */
    }
  }
  // Escolhas que não se repetem entre compras (`escolha.semRepetir`): no Tempest Jewelry e no Luxury Goods cada
  // tipo de joia vale uma vez só ("Select an additional jewelry type"). Save antigo com repetição não quebra: avisa.
  for (const grupo of gruposSemRepetir(comprasValidas.map(({ op }) => op), ix)) {
    const vistos = new Map();
    for (const { c, op } of comprasValidas) {
      if (!grupo.ids.has(op.id)) continue;
      for (const e of lista(c.escolha)) {
        const k = normalizarNome(e);
        if (!k) continue;
        const v = vistos.get(k) || { valor: String(e).trim(), n: 0 };
        v.n++;
        vistos.set(k, v);
      }
    }
    for (const { valor, n } of vistos.values()) {
      if (n > 1) aviso('ERRO', 'Escolha repetida em ' + grupo.nomes.join(' / ') + ': ' + valor + ' (' + n + ' vezes). Cada uma vale uma vez só.');
    }
  }
  // Template Stacking: cada template é de uma pessoa da build, tem nome, e o Template Stacking II aponta para um
  // Template Stacking I do mesmo template na mesma pessoa (Requires: Matching copy of Template Stacking I).
  {
    const nomesNaBuild = new Set(['contractor'].concat((estado.companions || []).map((cp) => normalizarNome(cp && cp.nome))));
    if (estado.origemParceiro) nomesNaBuild.add('parceiro');
    const tsI = comprasValidas.filter(({ op }) => op.id === ID_TEMPLATE_I).map(({ c }) => c);
    const jaSubidos = [];
    // Added Potential: o mesmo poder em 10 pessoas dá o poder de graça ao resto do séquito.
    const potenciais = new Map(); // poder -> { nome, pessoas: Set }
    for (const { c, op } of comprasValidas) {
      if (!op.compraPorPessoa) continue;
      const quem = pessoaDaCompraPorPessoa(op, c) || (op.id === ID_POWER_SWAP ? 'contractor' : '');
      const tpl = templateDaCompra(c);
      if (!quem) { aviso('AVISO', op.nome + ' (' + (tpl || '?') + '): falta dizer para quem é.'); continue; }
      const rotulo = (tpl || '?') + ', ' + quem;
      if (!nomesNaBuild.has(normalizarNome(quem))) aviso('AVISO', op.nome + ': a pessoa ' + quem + ' não está na build (' + (tpl || '?') + ').');
      if (op.id === ID_ADDED_POTENTIAL && tpl) {
        const k = normalizarNome(tpl);
        if (!potenciais.has(k)) potenciais.set(k, { nome: tpl, pessoas: new Set(), repetidas: new Set() });
        const pt = potenciais.get(k);
        if (pt.pessoas.has(normalizarNome(quem))) pt.repetidas.add(quem);
        pt.pessoas.add(normalizarNome(quem));
      }
      if (op.id === ID_TEMPLATE_I && !tpl) aviso('AVISO', op.nome + ': falta dizer qual é o template (pessoa: ' + quem + ').');
      if (op.id !== ID_TEMPLATE_II) continue;
      if (!tsI.some((x) => mesmoTemplate(x, c))) aviso('ERRO', op.nome + ' (' + rotulo + '): falta o ' + nomeDe(ix, ID_TEMPLATE_I) + ' desse template nessa pessoa.');
      else if (jaSubidos.some((x) => mesmoTemplate(x, c))) aviso('AVISO', op.nome + ' (' + rotulo + '): esse template já sobe para tier 5 em outra compra.');
      jaSubidos.push(c);
    }
    const opAP = ix.porId.get(ID_ADDED_POTENTIAL);
    for (const pt of potenciais.values()) {
      for (const quem of pt.repetidas) aviso('AVISO', opAP.nome + ' (' + pt.nome + '): ' + quem + ' já tem esse poder em outra compra.');
      if (pt.pessoas.size >= 10) aviso('AVISO', opAP.nome + ' (' + pt.nome + '): ' + pt.pessoas.size + ' pessoas já têm esse poder, então o resto do séquito ganha de graça.');
    }
  }
  // Cópias por pessoa (Paper Trail): uma cópia por pessoa da build; com todosCom cópias vale para todo o séquito, e
  // o que passa disso não muda nada.
  const porPessoaResumo = {};
  {
    const nomesNaBuild = new Set(['contractor'].concat((estado.companions || []).map((cp) => normalizarNome(cp && cp.nome))));
    if (estado.origemParceiro) nomesNaBuild.add('parceiro');
    const vistas = new Set();
    for (const { op } of comprasValidas) {
      if (!op.paraPessoa || vistas.has(op.id)) continue;
      vistas.add(op.id);
      const r = copiasPorPessoa(comprasValidas.map(({ c }) => c), op);
      porPessoaResumo[op.id] = r;
      for (const p of r.pessoas) {
        if (!nomesNaBuild.has(normalizarNome(p.chave))) aviso('AVISO', op.nome + ': ' + p.chave + ' não está na build.');
        if (p.n > 1 && !op.paraPessoa.repete) aviso('AVISO', op.nome + ': ' + p.chave + ' tem ' + p.n + ' cópias; uma por pessoa basta.');
      }
      if (r.todosCom && r.total > r.todosCom) aviso('AVISO', op.nome + ': com ' + r.todosCom + ' cópias já vale para todo o séquito; as ' + (r.total - r.todosCom) + ' cópias a mais não mudam nada.');
      else if (!r.todos && r.semPessoa) aviso('AVISO', op.nome + ': ' + r.semPessoa + ' cópia(s) sem pessoa. Diga para quem é cada uma.');
    }
  }
  // Talent Sharing pago: um Talent por compra, um Talent que o contractor tem, e nada de pagar pelo que já vem de graça.
  const reembolsoTS = new Map(); // compra -> quem já compartilha de graça
  {
    const vistos = new Set();
    for (const { c, op } of comprasValidas) {
      if (op.id !== ID_TALENT_SHARING) continue;
      const nome = talentDaCompra(c);
      if (!nome) { aviso('AVISO', op.nome + ': falta dizer qual Talent é compartilhado.'); continue; }
      const t = talentDoNome(nome, ix);
      const rotulo = op.nome + ' (' + (t ? t.nome : nome) + ')';
      const chave = t ? t.id : chaveDoTalentCompartilhado(nome, ix);
      if (!t || !(contagem.get(t.id) > 0)) {
        aviso('AVISO', rotulo + ': esse Talent não está na build; Talent Sharing só compartilha um Talent que você tem.');
      }
      if (partilhaGratis.has(chave)) {
        const de = partilhaGratis.get(chave).de;
        reembolsoTS.set(c, de);
        aviso('AVISO', rotulo + ': ' + de + ' já compartilha esse Talent de graça; a compra volta com reembolso total e pode ser tirada.');
      } else if (vistos.has(chave)) {
        aviso('AVISO', rotulo + ': esse Talent já é compartilhado em outra compra.');
      }
      vistos.add(chave);
    }
  }
  // Escolha de preço que só vale com outra opção (moeda mista: Sanctuary ou Stronghold por 1 IMG para quem já tem o outro).
  for (const { c, op } of comprasValidas) {
    const alts = (op.escolha && op.escolha.opcoes) || [];
    for (const e of lista(c.escolha)) {
      const alt = alts.find((a) => a.exige && normalizarNome(a.valor) === normalizarNome(e));
      if (alt && !(contagem.get(alt.exige) > 0)) aviso('ERRO', op.nome + ': o preço "' + alt.valor + '" exige ' + nomeDe(ix, alt.exige) + ' na build.');
    }
  }
  const vistos = new Set();
  const opsCompradas = [];
  for (const { op } of ordenadas) {
    if (!vistos.has(op.id)) {
      vistos.add(op.id);
      opsCompradas.push(op);
    }
  }
  if (origemOp) opsCompradas.push(origemOp);
  // No Templates: "Templates are still available as rewards for missions" — o template ganho em missão não conflita.
  const templateDeMissao = (g) => (g.op.id === ID_TEMPLATE_I || g.op.id === ID_TEMPLATE_II) && g.de && String(g.de.nome || '').startsWith(PREFIXO_MISSAO);
  for (const g of gifts) if (!vistos.has(g.op.id) && !templateDeMissao(g)) opsCompradas.push(g.op);
  // exclusões entre opções de Intensity e entre estas e as compras (Nomad, Twilight Zone, No Templates etc.)
  checarExclusoes([...intensityLinhas.map((l) => l.op), ...opsCompradas], ix, aviso, liberados);

  // opções de Intensity que bloqueiam categorias
  for (const { op: opInt, efeito } of efeitosRegra) {
    if (efeito.id === 'bloqueia-categoria') {
      const excecoes = efeito.exceto || [];
      for (const o of opsCompradas) {
        if (o.categoria === efeito.categoria && !excecoes.includes(o.id)) {
          aviso('ERRO', opInt.nome + ' bloqueia ' + efeito.categoria + ', mas a build tem ' + o.nome + '.');
        }
      }
    }
  }

  // --- Linhas de opção
  // montar por categoria, em ordem do documento
  const linhasPorCat = new Map();
  const empurra = (cat, linha) => {
    if (!linhasPorCat.has(cat)) linhasPorCat.set(cat, []);
    linhasPorCat.get(cat).push(linha);
  };
  const naoConfirmadas = new Map(); // nome -> true
  const regrasUsadas = new Map(); // id regra -> Set(nomes)
  const usaRegra = (id, nome) => {
    if (!regrasUsadas.has(id)) regrasUsadas.set(id, new Set());
    regrasUsadas.get(id).add(nome);
  };

  function linhaDeCompra(op, c, q) {
    const escolhas = lista(c.escolha);
    const multipla = !!(op.escolha && op.escolha.multipla);
    const nCompras = multipla ? 1 : q;
    const inicio = (op.__iniciais && op.__iniciais) || 0;
    let lista_ = 0;
    let img = 0;
    let fatal = null;
    let manual = false;
    // Template Stacking I: a ordem conta por pessoa (o 1º template de cada pessoa custa 20).
    const chavePreco = op.custo && op.custo.tipo === 'dobraPorPessoa' ? op.id + '|' + normalizarNome(pessoaDaCompra(c)) : op.id;
    const base = precosAnteriores.get(chavePreco) || 0;
    for (let k = 1; k <= nCompras; k++) {
      const p = precoDaCompra(op, base + k, escolhas);
      if (!p.ok) {
        if (p.manual) manual = true;
        else fatal = p.motivo;
        break;
      }
      lista_ += p.creditos;
      img += p.img;
    }
    precosAnteriores.set(chavePreco, base + nCompras);
    return { lista: lista_, img, fatal, manual, escolhas, q: nCompras, ordem: base + 1 };
  }
  const precosAnteriores = new Map();

  // Origem. Possess e Substitute pedem "Nome, tier N" e cobram o preço do tier; a obra é só rótulo.
  const linhaDeOrigem = (op, origem, cat) => {
    const rotuloEscolha = lista(origem.escolha);
    const linha = { tipo: 'opcao', nome: op.nome, escolha: rotuloEscolha, quantidade: 1, op, categoria: cat };
    let custoCred = 0;
    let custoImg = 0;
    if (op.custo && op.custo.tipo === 'precoDoTier') {
      const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(rotuloEscolha[0] || '');
      if (!m) {
        aviso('ERRO', op.nome + (cat === 'origens' ? '' : ' (' + rotuloOrigem(cat, origem) + ')') + ': informe o nome e o tier da companion, no formato "Nome, tier N".');
      } else {
        const p = precoDoTier(eco, m[2]);
        if (!p) aviso('ERRO', op.nome + ': tier inválido (' + m[2] + ').');
        else {
          custoCred = p.creditos;
          custoImg = p.img;
          linha.companion = { nome: m[1].trim(), tier: normalizarTier(m[2]) };
          const obra = typeof origem.obra === 'string' ? origem.obra.trim() : '';
          if (obra) {
            linha.companion.obra = obra;
            linha.obra = obra;
          }
          if (!(eco.precoPorTier && eco.precoPorTier.verificado)) naoConfirmadas.set('precoPorTier', true);
        }
      }
    } else {
      if (op.personagem === 'semPreco') {
        // Walk-In: o contractor é um personagem canônico. Nome, obra e tier são só rótulo; o tier não tem preço.
        const obra = typeof origem.obra === 'string' ? origem.obra.trim() : '';
        if (obra) linha.obra = obra;
      }
      const p = precoDaCompra(op, 1, rotuloEscolha);
      if (p.ok) {
        custoCred = p.creditos;
        custoImg = p.img;
      } else if (p.manual) {
        custoCred = Math.trunc(Number(origem.custoManual) || 0);
        linha.manual = true;
        usaRegra(op.regraEspecial || 'custo-textual', op.nome);
      }
    }
    linha.lista = custoCred;
    linha.custo = custoCred;
    linha.custoImg = custoImg;
    // Escolhas livres da origem (Extra: a facção ou espécie). Todas opcionais hoje; a que faltar vira aviso.
    if (op.campos) {
      const cs = camposPreenchidos(op, origem.campos);
      if (cs.length) linha.campos = cs;
      const faltam = camposQueFaltam(op, origem.campos);
      if (faltam.length) aviso('AVISO', op.nome + (cat === 'origens' ? '' : ' (' + rotuloOrigem(cat, origem) + ')') + ': falta a escolha de ' + juntarComE(faltam.map((x) => x.texto)) + '.');
    }
    if (op.regraEspecial && !regraImplementada(op.regraEspecial)) usaRegra(op.regraEspecial, op.nome);
    if (op.verificado === false) naoConfirmadas.set(op.nome, true);
    return linha;
  };
  const rotuloOrigem = (cat, origem) => (cat === 'origens-parceiro' ? 'origem do parceiro' : 'origem') + (origem && origem.nome ? ' de ' + String(origem.nome).trim() : '');
  let linhaOrigem = null;
  if (origemOp) {
    linhaOrigem = linhaDeOrigem(origemOp, estado.origem, 'origens');
    empurra('origens', linhaOrigem);
  }

  // Couple's Account: o parceiro também escolhe uma origem, e só a mais cara das duas é paga.
  // No Danger Rating X a outra metade da conta é a companion do contrato, então não há origem do parceiro.
  const temCouple = idsIntensity.includes(ID_COUPLES_ACCOUNT);
  const op2 = estado.origemParceiro && estado.origemParceiro.id ? ix.porId.get(estado.origemParceiro.id) : null;
  if (estado.origemParceiro && estado.origemParceiro.id) {
    if (!op2 || op2.categoria !== 'origens') aviso('ERRO', 'Origem do parceiro desconhecida: ' + estado.origemParceiro.id + '.');
    else if (modoDrx) aviso('AVISO', 'Origem do parceiro ignorada: no Danger Rating X a outra metade da conta é o par do contrato.');
    else if (!temCouple) aviso('AVISO', 'Origem do parceiro ignorada: ela só vale com Couple’s Account marcada em Intensity.');
    else {
      const linhaP = linhaDeOrigem(op2, estado.origemParceiro, 'origens-parceiro');
      const nomeP = String(estado.origemParceiro.nome || '').trim();
      if (nomeP) linhaP.parceiro = nomeP;
      if (linhaOrigem) {
        // A mais cara em créditos; empate, a de mais IMG; empate total, paga a do contractor.
        const maisCara = linhaP.custo > linhaOrigem.custo || (linhaP.custo === linhaOrigem.custo && (linhaP.custoImg || 0) > (linhaOrigem.custoImg || 0)) ? linhaP : linhaOrigem;
        const outra = maisCara === linhaP ? linhaOrigem : linhaP;
        if ((outra.custoImg || 0) > 0 && maisCara.custo > 0 && !(maisCara.custoImg > 0)) {
          aviso('AVISO', 'Couple’s Account: uma origem custa IMG e a outra créditos; o Builder cobrou a de mais créditos (' + maisCara.nome + '). Confira qual é a mais cara.');
        }
        if (outra.custo > 0 || (outra.custoImg || 0) > 0) {
          if (outra.custo > 0) {
            outra.descontos = (outra.descontos || []).concat([{ valor: outra.custo, motivo: 'Couple’s Account' }]);
            outra.desconto = (outra.desconto || 0) + outra.custo;
          }
          outra.custo = 0;
          outra.custoImg = 0;
          outra.naoPaga = 'couples-account';
        }
      }
      empurra('origens-parceiro', linhaP);
    }
  }

  // With A Little Help From My Friends: os outros contractors da equipe. Cada um tem o próprio jogo,
  // então a origem deles fica registrada aqui, mas não sai do saldo desta build.
  const temFriends = idsIntensity.includes(ID_MY_FRIENDS);
  const equipe = [];
  const listaEquipe = Array.isArray(estado.equipe) ? estado.equipe : [];
  if (listaEquipe.length && !temFriends && !modoDrx) aviso('AVISO', 'Equipe ignorada: ela só vale com With A Little Help From My Friends marcada em Intensity.');
  if (temFriends) {
    listaEquipe.forEach((mb, k) => {
      if (!mb || typeof mb !== 'object') return;
      const nome = String(mb.nome || '').trim();
      const opM = mb.id ? ix.porId.get(mb.id) : null;
      if (mb.id && (!opM || opM.categoria !== 'origens')) aviso('AVISO', 'Equipe: origem desconhecida para ' + (nome || 'o membro ' + (k + 2)) + ': ' + mb.id + '.');
      const escolha = String(mb.escolha || '').trim();
      const obra = String(mb.obra || '').trim();
      if (!nome && !opM) return;
      const item = { nome, id: opM ? opM.id : '', origem: opM ? opM.nome : '', escolha, obra, indice: k };
      if (opM && opM.campos) { const cs = camposPreenchidos(opM, mb.campos); if (cs.length) item.campos = cs; }
      if (opM && opM.custo && opM.custo.tipo === 'precoDoTier') {
        const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(escolha);
        if (m) item.companion = { nome: m[1].trim(), tier: normalizarTier(m[2]) };
      }
      // Tier atual (Pessoas e tags): só aparece; o jogo dele é dele, nada aqui muda de valor.
      { const ta = tierAtualValido(mb, item.companion ? item.companion.tier : null); if (ta != null) item.tierAtual = ta; }
      equipe.push(item);
    });
  }

  // O passo 1a do contractor conta os Waifu Perks da origem (Darkness leva uma Yami de Possess de T6 a T10).
  const comPerksDaOrigem = (tierBase) => {
    const o = estado.origem;
    if (tierBase == null || !o || !Array.isArray(o.waifuPerks) || !o.waifuPerks.length || !origemOp) return tierBase;
    const pessoa = pessoaDaOrigem(o, origemOp, tierBase);
    return pessoa ? aplicarWaifuPerks({ ...pessoa, tier: tierBase, waifuPerks: o.waifuPerks }, dados).tierFinal : tierBase;
  };

  // Power Swaps da build: quem recebe, o tier dela no passo 1a e o tier novo.
  const swapsDaBuild = contextosDoPowerSwap(estado, dados);
  const swapDoContractor = swapsDaBuild.final.get('contractor');

  // Desconto por arquétipo: o preço do tier do contractor no passo 1a abate as heritages do arquétipo da origem,
  // na ordem do documento, com teto de 80% por perk, até acabar. Drop-In e Walk-In só com Power Swap.
  const arquetipos = lista(estado.arquetipos).filter((a) => ARQUETIPOS.includes(a));
  let poolArquetipo = 0;
  let motivoSemArquetipo = '';
  {
    const linhaOrigem = (linhasPorCat.get('origens') || [])[0];
    const tierInformado = estado.tierContractor !== undefined && estado.tierContractor !== '' && estado.tierContractor !== null ? normalizarTier(estado.tierContractor) : null;
    // Com Power Swap, o tier do passo 1a é o do poder novo ("Your archetype qualification is affected by Power Swap").
    const tierC = swapDoContractor ? swapDoContractor.para : comPerksDaOrigem(tierInformado != null ? tierInformado : linhaOrigem && linhaOrigem.companion ? linhaOrigem.companion.tier : null);
    // Power Swap no contractor (a compra sem pessoa, de saves de antes, conta como dele).
    const temPowerSwap = comprasValidas.some(({ c, op }) => op.id === ID_POWER_SWAP && ['', 'contractor'].includes(normalizarNome(pessoaDaCopia(c))));
    if (!origemOp) motivoSemArquetipo = 'sem origem';
    else if (['drop-in', 'walk-in'].includes(origemSlug) && !temPowerSwap) motivoSemArquetipo = origemOp.nome + ' sem Power Swap não tem desconto por arquétipo';
    else if (!arquetipos.length) motivoSemArquetipo = 'nenhum arquétipo informado';
    else if (tierC == null) motivoSemArquetipo = 'tier do contractor não informado';
    else {
      const p = precoDoTier(eco, tierC);
      if (!p) motivoSemArquetipo = 'tier do contractor inválido';
      else if (ehTierImaginario(tierC) && !temPowerSwap) motivoSemArquetipo = 'tier imaginário só conta com Power Swap';
      else poolArquetipo = ehTierImaginario(tierC) ? p.img * (eco.creditosPorImg || 1000) : p.creditos;
    }
  }
  const poolArquetipoInicial = poolArquetipo;

  // Defense Rebates: cada pessoa com o traço da Defense dá o preço do tier dela no passo 1a, com teto de 40% de uma compra
  // da Defense; a soma do que uma pessoa dá não passa do preço do tier dela (menos Yeet e Slightly Used na compra dela).
  const rebatesDesligados = idsIntensity.includes('intensity/defense-rebates-disabled');
  const idDivisao = idsIntensity.find((id) => id in DIVISAO_PAGAMENTO);
  const parteCaptura = idDivisao ? DIVISAO_PAGAMENTO[idDivisao] : null;
  const saldoDeRebate = new Map(); // nome normalizado -> créditos que a pessoa ainda pode dar
  const pessoasDeRebate = new Map(); // nome normalizado -> { nome, valor } ou { nome, motivo }
  {
    const linhaOrigem = (linhasPorCat.get('origens') || [])[0];
    const tierInf = estado.tierContractor !== undefined && estado.tierContractor !== '' && estado.tierContractor !== null ? normalizarTier(estado.tierContractor) : null;
    const tierC = comPerksDaOrigem(tierInf != null ? tierInf : linhaOrigem && linhaOrigem.companion ? linhaOrigem.companion.tier : null);
    const pc = tierC != null ? precoDoTier(eco, tierC) : null;
    // `silencioso`: a pessoa não dá desconto por uma regra (situação no séquito, figurante, Walk-In, tier imaginário),
    // não por algo que falta informar. O Builder só pula o desconto, sem aviso; se ela voltar a dar, o desconto volta.
    if (origemSlug === 'walk-in') pessoasDeRebate.set('contractor', { nome: 'contractor', motivo: 'Walk-In não dá desconto de Defense', silencioso: true });
    else if (!pc || ehTierImaginario(tierC)) pessoasDeRebate.set('contractor', { nome: 'contractor', motivo: 'informe o tier do contractor na aba Origin' });
    else pessoasDeRebate.set('contractor', { nome: 'contractor', valor: pc.creditos });
    for (const cp of estado.companions || []) {
      const chave = normalizarNome(cp.nome);
      const tc = normalizarTier(cp.tier);
      const p = tc != null ? precoDoTier(eco, tc) : null;
      if ((cp.papel || 'companion') === 'figurante') pessoasDeRebate.set(chave, { nome: cp.nome, motivo: 'figurante não dá desconto de Defense', silencioso: true });
      else if (MOTIVO_SEM_REBATE[cp.estado]) pessoasDeRebate.set(chave, { nome: cp.nome, motivo: MOTIVO_SEM_REBATE[cp.estado], silencioso: true });
      else if (ehTierImaginario(tc)) pessoasDeRebate.set(chave, { nome: cp.nome, motivo: 'tier imaginário', silencioso: true });
      else if (!p) pessoasDeRebate.set(chave, { nome: cp.nome, motivo: 'tier inválido' });
      else {
        const perk = cp.entrada === 'compra' ? PERKS_DE_COMPRA[cp.perk] : null;
        const direto = perk && perk.percentual > 0 ? Math.floor((p.creditos * perk.percentual) / 100) : 0;
        pessoasDeRebate.set(chave, { nome: cp.nome, valor: Math.max(0, p.creditos - direto) });
      }
    }
    // Power Swap muda o tier do passo 1a e o cânone de quem recebe ("This is a canonicity factor and thus affected by
    // Power Swap"): o desconto que a pessoa dá passa a ser o preço do tier novo. O Walk-In que comprou Power Swap pagou
    // para ser quem é, então conta (a mesma leitura que o documento dá para o desconto por arquétipo).
    for (const [chave, sw] of swapsDaBuild.final) {
      const atual = pessoasDeRebate.get(chave);
      if (!atual) continue;
      if (atual.silencioso && !/^(Walk-In|tier imaginário)/.test(atual.motivo)) continue;
      const p = precoDoTier(eco, sw.para);
      if (ehTierImaginario(sw.para)) { pessoasDeRebate.set(chave, { nome: atual.nome, motivo: 'tier imaginário', silencioso: true }); continue; }
      if (!p) continue;
      let direto = 0;
      if (chave !== 'contractor') {
        const cp = (estado.companions || []).find((x) => normalizarNome(x.nome) === chave);
        const perk = cp && cp.entrada === 'compra' ? PERKS_DE_COMPRA[cp.perk] : null;
        const pOrig = cp ? precoDoTier(eco, cp.tier) : null;
        direto = perk && perk.percentual > 0 && pOrig ? Math.floor((pOrig.creditos * perk.percentual) / 100) : 0;
      }
      pessoasDeRebate.set(chave, { nome: atual.nome, valor: Math.max(0, p.creditos - direto), powerSwap: sw.para });
    }
    for (const [k, v] of pessoasDeRebate) if (v.valor != null) saldoDeRebate.set(k, v.valor);
  }
  const semDireitoArquetipo = !origemOp || motivoSemArquetipo.includes('sem Power Swap');
  let bindingDrxUsado = false;
  const swapsDaParceiraDrx = []; // Power Swaps para X ou Y no Danger Rating X: os da companion do contrato
  const heritagesSemArquetipo = [];

  // Intensity: linhas próprias
  // Compras explícitas, na ordem do documento
  for (const { c, op, q } of ordenadas) {
    const r = linhaDeCompra(op, c, q);
    const linha = {
      tipo: 'opcao',
      nome: op.nome,
      escolha: r.escolhas,
      quantidade: r.q > 1 ? r.q : 1,
      op,
      categoria: op.categoria,
      lista: r.lista,
      custoImg: r.img,
    };
    // Compra feita para uma pessoa (Template Stacking): quem recebe, e de quem é o template (1º, 2º...).
    if (op.compraPorPessoa) {
      if (pessoaDaCompraPorPessoa(op, c)) linha.pessoa = pessoaDaCompraPorPessoa(op, c);
      else if (op.id === ID_POWER_SWAP) linha.pessoa = 'contractor'; // sem pessoa (saves de antes): é do contractor
      if (op.custo && op.custo.tipo === 'dobraPorPessoa') linha.ordemNaPessoa = r.ordem;
    }
    // Compra de cópia por pessoa (Paper Trail): a cópia com dono diz de quem é; a sem dono fica sem o campo.
    if (op.paraPessoa && pessoaDaCopia(c)) linha.pessoa = pessoaDaCopia(c);
    // Pessoas que o usuário desmarcou de propósito no Defense Rebate (a interface marca as outras pelas tags).
    if (Array.isArray(c.rebatesTirados) && c.rebatesTirados.length) linha.semRebate = c.rebatesTirados.slice();
    // Escolhas livres (Primal Element, Domain...): saem na linha, e a que falta vira aviso.
    if (op.campos) {
      const cs = camposPreenchidos(op, c.campos);
      if (cs.length) linha.campos = cs;
      const faltam = camposQueFaltam(op, c.campos);
      if (faltam.length) aviso('AVISO', op.nome + ': falta a escolha de ' + juntarComE(faltam.map((x) => x.texto)) + '.');
    }
    if (r.fatal) aviso('ERRO', op.nome + ': ' + r.fatal + '.');
    // regras especiais
    const itens = []; // { real, motivo }
    if (op.regraEspecial && !regraImplementada(op.regraEspecial)) usaRegra(op.regraEspecial, op.nome);
    // Danger Rating X: Power Swap de outra companion para tier X ou Y é o jeito de ter a companion do contrato
    // ("Power Swapping a different companion to Tiers X or Y is allowed"). Faz parte da vaga dela, que vem de graça;
    // não sai da verba da origem nem esbarra no teto de Tier 8, que é do contractor.
    if (modoDrx && op.custo && op.custo.tipo === 'diferencaDeTier' && c.swap && (cfgDrx.tiersParceira || []).includes(String(normalizarTier(c.swap.para)))) {
      const sit = SITUACOES_SWAP.includes(c.swap.situacao) ? c.swap.situacao : 'nova';
      const ctxDrx = swapsDaBuild.porCompra.get(c) || {};
      linha.swap = { de: c.swap.de != null && c.swap.de !== '' ? normalizarTier(c.swap.de) : normalizarTier(ctxDrx.de), para: normalizarTier(c.swap.para), situacao: sit };
      linha.lista = 0;
      linha.custo = 0;
      linha.desconto = 0;
      linha.descontos = [];
      linha.swapDaParceiraDrx = true;
      swapsDaParceiraDrx.push(linha.swap);
      empurra(op.categoria, linha);
      continue;
    }
    if (op.custo && op.custo.tipo === 'diferencaDeTier') {
      const ps = custoPowerSwap(eco, c.swap, swapsDaBuild.porCompra.get(c));
      if (ps.ok) {
        r.manual = false;
        linha.lista = ps.creditos * r.q;
        linha.custoImg = ps.img * r.q;
        linha.swap = { de: ps.de, para: ps.para, situacao: ps.situacao };
        linha.swapConta = { deAuto: ps.deAuto, situacaoAuto: ps.situacaoAuto, ...ps.conta };
        // Comprado depois do chargen: o que a foto do chargen não tinha (sem foto, tudo o que veio com o chargen encerrado).
        if (estado.chargenEncerrado && (compraDepoisDoChargen.has(c) || !(estado.foto && typeof estado.foto === 'object'))) linha.depoisDoChargen = true;
      } else {
        aviso('AVISO', op.nome + ': ' + ps.motivo + (c.swap ? '.' : ' para o Builder calcular; por enquanto vale o custo informado à mão (' + (Math.trunc(Number(c.custoManual) || 0)) + ').'));
      }
    }
    if (r.manual) {
      linha.manual = true;
      linha.lista = Math.trunc(Number(c.custoManual) || 0);
      usaRegra(op.regraEspecial || 'custo-textual', op.nome);
    }
    // Talent Sharing: a linha leva o nome do Talent como o documento escreve ("Athletic" vira "Athletic Talent").
    if (op.id === ID_TALENT_SHARING && linha.escolha.length) {
      const tal = talentDoNome(linha.escolha[0], ix);
      if (tal) linha.escolha = [tal.nome];
    }
    // Talent Sharing de um Talent que já é compartilhado de graça: reembolso total, fora do teto de 80%.
    if (reembolsoTS.has(c)) {
      const de = reembolsoTS.get(c);
      linha.custo = 0;
      linha.desconto = linha.lista;
      linha.descontos = linha.lista > 0 ? [{ valor: linha.lista, motivo: 'reembolso total: ' + de + ' já compartilha esse Talent' }] : [];
      linha.reembolsoTotal = de;
      empurra(op.categoria, linha);
      continue;
    }
    // Perk comprado que outra compra também dá de graça: o valor volta como desconto nela (a interface explica).
    if (brindeViraDesconto.has(op.id)) linha.brindeViraDesconto = brindeViraDesconto.get(op.id).slice();
    // Compra que só repete o que já vinha de graça (do Danger Rating X, ou de um brinde que veio antes dela):
    // as cópias repetidas não custam nada, fora do teto de 80%.
    if (compraJaGratis.has(c) && linha.lista > 0) {
      const { de, copias } = compraJaGratis.get(c);
      linha.jaEraGratis = de;
      const valor = copias >= r.q ? linha.lista : Math.min(linha.lista, teto((linha.lista * copias) / r.q));
      if (valor >= linha.lista) {
        linha.custo = 0;
        linha.desconto = linha.lista;
        linha.descontos = [{ valor: linha.lista, motivo: 'já é seu de graça: ' + de }];
        empurra(op.categoria, linha);
        continue;
      }
      itens.push({ real: valor, motivo: 'já é seu de graça: ' + de });
    }
    // Danger Rating X: um binding-type control de graça (o primeiro da build).
    if (modoDrx && !bindingDrxUsado && op.grupoExclusivo && op.grupoExclusivo === (cfgDrx.brindes || {}).bindingGratis) {
      bindingDrxUsado = true;
      const lista1 = linha.lista;
      linha.custo = 0;
      linha.desconto = lista1;
      linha.descontos = lista1 > 0 ? [{ valor: lista1, motivo: 'Danger Rating X: binding de graça' }] : [];
      linha.gratisDrx = true;
      empurra(op.categoria, linha);
      continue;
    }
    // descontos de condição declarada
    const decl = new Set(lista(c.declaracoes));
    for (const d of op.descontos || []) {
      if (d.tipo === 'condicao') {
        if (decl.has(d.id)) itens.push({ real: (linha.lista * d.percentual) / 100, motivo: 'condição declarada: ' + d.id });
      } else if (d.tipo === 'porArquetipo') {
        /* calculado abaixo, depois dos outros descontos, para respeitar o teto de 80% */
      } else if (d.tipo === 'porMembro') {
        const nomes = [...new Set(lista(c.rebates).map((n) => normalizarNome(n)))];
        if (nomes.length && rebatesDesligados) continue; // Defense Rebates Disabled: os marcados ficam guardados e não valem
        const umaCompra = linha.lista / Math.max(1, r.q);
        const tetoPessoa = Math.floor((umaCompra * (d.percentual || 40)) / 100);
        let usado = 0;
        for (const n of nomes) {
          const pessoa = pessoasDeRebate.get(n);
          if (!pessoa) { aviso('ERRO', op.nome + ': desconto de Defense de ' + n + ', que não está na build.'); continue; }
          if (pessoa.valor == null) { if (!pessoa.silencioso) aviso('AVISO', op.nome + ': ' + pessoa.nome + ' não deu desconto (' + pessoa.motivo + ').'); continue; }
          const v = Math.min(tetoPessoa, saldoDeRebate.get(n) || 0, Math.max(0, linha.lista - usado));
          if (v <= 0) continue;
          saldoDeRebate.set(n, (saldoDeRebate.get(n) || 0) - v);
          usado += v;
          itens.push({ real: v, motivo: 'rebate: ' + pessoa.nome });
        }
      } else {
        usaRegra('custo-textual', op.nome);
      }
    }
    if (typeof c.descontoManual === 'number' && c.descontoManual > 0) {
      itens.push({ real: c.descontoManual, motivo: 'informado pelo usuário' });
    }
    // brinde duplicado
    for (const d of descontoDeBrinde.get(c) || []) {
      itens.push({ real: d.valor, motivo: 'brinde duplicado de ' + d.de });
    }
    // teto de 80% (exceto Talents e Defenses)
    const semTeto = (eco.tetoDescontos && eco.tetoDescontos.semTeto) || ['talents', 'defenses'];
    const tetoPct = (eco.tetoDescontos && eco.tetoDescontos.percentual) || 80;
    // desconto por arquétipo: o que ainda cabe sob o teto, até acabar o valor do tier
    if ((op.descontos || []).some((d) => d.tipo === 'porArquetipo') && linha.lista > 0) {
      const arq = ARQUETIPO_DO_GRUPO[op.grupo];
      if (arq && arquetipos.includes(arq) && poolArquetipo > 0) {
        const jaTem = itens.reduce((a, i) => a + i.real, 0);
        const cabe = Math.max(0, Math.floor((linha.lista * tetoPct) / 100 - jaTem));
        const usa = Math.min(poolArquetipo, cabe);
        if (usa > 0) {
          itens.push({ real: usa, motivo: 'arquétipo ' + arq });
          poolArquetipo -= usa;
        }
      } else if (arq && poolArquetipoInicial === 0 && !semDireitoArquetipo) {
        heritagesSemArquetipo.push(op.nome);
      }
    }
    let total = itens.reduce((a, i) => a + i.real, 0);
    if (linha.lista < 0) {
      // Power Swap que baixa o tier devolve crédito: custo negativo, sem desconto.
      linha.custo = linha.lista;
      linha.desconto = 0;
      linha.descontos = [];
      empurra(op.categoria, linha);
      continue;
    }
    if (!semTeto.includes(op.categoria)) {
      const max = (linha.lista * tetoPct) / 100;
      if (total > max + 1e-9) {
        aviso('AVISO', 'Descontos de ' + op.nome + ' passam de ' + tetoPct + '% do preço de lista; o motor limitou a ' + tetoPct + '%.');
        total = max;
      }
    }
    if (total > linha.lista) total = linha.lista;
    const custo = Math.max(0, teto(linha.lista - total));
    linha.custo = custo;
    linha.desconto = linha.lista - custo;
    linha.descontos = distribuirDesconto(itens, linha.desconto);
    if (op.verificado === false) naoConfirmadas.set(op.nome, true);
    empurra(op.categoria, linha);
  }
  if (heritagesSemArquetipo.length && poolArquetipoInicial === 0) {
    aviso('AVISO', 'Desconto por arquétipo não aplicado (' + motivoSemArquetipo + '). Se a origem combina com o arquétipo de uma heritage, informe na aba Origin os arquétipos e o tier do contractor. Afeta: ' + heritagesSemArquetipo.join(', ') + '.');
  }

  // Brindes
  for (const g of gifts) {
    const linha = {
      tipo: 'opcao',
      nome: g.op.nome,
      escolha: g.escolha || [],
      quantidade: g.q || 1,
      op: g.op,
      categoria: g.op.categoria,
      lista: 0,
      custo: 0,
      custoImg: 0,
      gratisDe: g.de.nome,
    };
    if (g.op.verificado === false) naoConfirmadas.set(g.op.nome, true);
    empurra(g.op.categoria, linha);
  }

  // ordenar linhas de cada categoria pela ordem do documento (brindes e compras na mesma ordem)
  for (const [, ls] of linhasPorCat) {
    ls.sort((a, b) => {
      if (a.categoria === 'origens' && b.categoria === 'origens') return 0;
      const d = ix.ordem.get(a.op.id) - ix.ordem.get(b.op.id);
      if (d !== 0) return d;
      // compra antes do brinde da mesma opção
      return (a.gratisDe ? 1 : 0) - (b.gratisDe ? 1 : 0);
    });
  }

  // --- Companions
  const companions = [];
  for (const cp of estado.companions || []) {
    const t = normalizarTier(cp.tier);
    const linha = {
      tipo: 'companion',
      nome: cp.nome,
      obra: cp.obra || '-',
      tier: t,
      entrada: cp.entrada || 'compra',
      papel: cp.papel || 'companion',
      de: cp.de || '',
      estado: cp.estado || 'no séquito',
      custo: 0,
      custoImg: 0,
      ganho: 0,
      ganhoImg: 0,
      venda: 0,
      vendaImg: 0,
      desconto: 0,
      lista: 0,
      gratisDe: cp.gratisDe || '',
      origemPvp: cp.comoPvp || '',
      perk: cp.perk || '',
      ...bonusDoMes(cp),
    };
    // O par do DR X é a outra metade da Couple's Account: um contractor como você, não uma companion (sem follower,
    // familiar ou figurante).
    if (linha.entrada === 'drx') { linha.papel = 'contractor'; linha.de = ''; }
    // O tier com que a companion ganha veio (só para mostrar) e o tier atual de Pessoas e tags (vale na venda).
    if (cp.tierOriginal != null && normalizarTier(cp.tierOriginal) != null && String(normalizarTier(cp.tierOriginal)) !== String(t)) linha.tierOriginal = normalizarTier(cp.tierOriginal);
    { const ta = tierAtualValido(cp, t); if (ta != null) linha.tierAtual = ta; }
    if (t == null) {
      aviso('ERRO', 'Companion ' + cp.nome + ': tier inválido (' + cp.tier + ').');
      companions.push(linha);
      continue;
    }
    const figurante = linha.papel === 'figurante';
    const p = precoDoTier(eco, t);
    if (linha.entrada === 'compra') {
      if (!p) aviso('ERRO', 'Companion ' + cp.nome + ': sem preço para o tier ' + t + '.');
      else {
        linha.lista = p.creditos;
        linha.listaImg = p.img;
        let cred = p.creditos;
        let img = p.img;
        if ((linha.papel === 'familiar' || linha.papel === 'follower') && linha.de) {
          const mestre = (estado.companions || []).find((x) => normalizarNome(x.nome) === normalizarNome(linha.de));
          if (mestre) {
            const desc = Math.floor(cred / 2);
            cred = cred - desc;
            linha.desconto = desc;
            linha.descontos = [{ valor: desc, motivo: '50% do mestre ' + linha.de }];
          } else {
            // O documento dá os 50% de minion e summon quando o mestre é seu ("If you own a master"): um contractor
            // (você, o parceiro, a equipe) não é do seu séquito, então a compra paga o preço cheio.
            const doContractor = nomesDosContractors(estado).includes(normalizarNome(linha.de));
            aviso('AVISO', 'Companion ' + cp.nome + ': mestre ' + linha.de + (doContractor ? ' é contractor, não companion do séquito; o desconto de 50% só vale com o mestre no séquito.' : ' não está na build; sem desconto de 50%.'));
          }
        }
        const perk = PERKS_DE_COMPRA[linha.perk];
        if (linha.perk && !perk) aviso('ERRO', 'Companion ' + cp.nome + ': perk de compra desconhecido (' + linha.perk + ').');
        else if (perk && ehTierImaginario(t)) {
          aviso('AVISO', 'Companion ' + cp.nome + ': ' + perk.nome + ' não foi aplicado, porque o tier ' + t + ' é pago em IMG; confira à mão.');
        } else if (perk) {
          const base = p.creditos;
          if (perk.percentual < 0) {
            // Yoink: acréscimo sobre o preço do tier, com mínimo de 1 (ou de graça para quem começa no mundo natal da pessoa)
            const extra = perk.gratis ? 0 : Math.max(1, Math.floor((base * -perk.percentual) / 100));
            cred += extra;
            if (extra) linha.acrescimos = [{ valor: extra, motivo: perk.nome + ', +' + -perk.percentual + '%' }];
          } else {
            const desc = Math.min(cred, Math.floor((base * perk.percentual) / 100));
            cred -= desc;
            linha.desconto += desc;
            linha.descontos = (linha.descontos || []).concat([{ valor: desc, motivo: perk.nome + ', ' + perk.percentual + '%' }]);
          }
        }
        linha.custo = cred;
        linha.custoImg = img;
        if (!ehTierImaginario(t) && !(eco.precoPorTier && eco.precoPorTier.verificado)) naoConfirmadas.set('precoPorTier', true);
      }
    } else if (linha.entrada === 'captura') {
      const pg = pagamento(eco, 'captura', t, intensity, figurante, parteCaptura);
      if (!pg) aviso('ERRO', 'Companion ' + cp.nome + ': sem valor de captura para o tier ' + t + '.');
      else {
        linha.ganho = pg.creditos;
        linha.ganhoImg = pg.img;
      }
    } else if (linha.entrada === ENTRADA_CAPTURA_ANDAMENTO) {
      // O mesmo valor da captura, só previsto: não soma no saldo até a captura terminar.
      const pg = pagamento(eco, 'captura', t, intensity, figurante, parteCaptura);
      if (!pg) aviso('ERRO', 'Companion ' + cp.nome + ': sem valor de captura para o tier ' + t + '.');
      else {
        linha.ganhoPrevisto = pg.creditos;
        linha.ganhoImgPrevisto = pg.img;
      }
    } else if (['gratis', 'origem', 'yeet'].includes(linha.entrada)) {
      /* custo 0 */
    } else if (linha.entrada === 'drx') {
      // A companion de tier imaginário que fez o contrato do Danger Rating X: entra de graça, como Walk-in da Couple's Account.
      // O tier X ou Y é conferido depois dos Waifu Perks (um perk que leva a X ou Y também vale), junto das verbas.
      if (!modoDrx) aviso('ERRO', 'Companion ' + cp.nome + ': entrada do Danger Rating X numa build que não é Danger Rating X.');
      if (linha.estado === 'vendida') aviso('ERRO', 'Companion ' + cp.nome + ': a outra metade da Couple\'s Account não pode ser vendida.');
    } else {
      aviso('ERRO', 'Companion ' + cp.nome + ': entrada desconhecida (' + linha.entrada + ').');
    }
    if (linha.estado === 'vendida') {
      // Sales: a venda paga pelo tier efetivo no passo 3 (treino e equipamento contam; Binding, Talents, Defenses e
      // outros perks não), mesmo que o passo 1a seja maior. Com tier atual em Pessoas e tags, vale ele; a captura e a
      // compra seguem o tier do cadastro.
      const tVenda = linha.tierAtual != null ? linha.tierAtual : t;
      const pg = pagamento(eco, 'venda', tVenda, intensity, figurante, parteCaptura);
      if (!pg) aviso('ERRO', 'Companion ' + cp.nome + ': sem valor de venda para o tier ' + tVenda + '.');
      else {
        linha.venda = pg.creditos;
        linha.vendaImg = pg.img;
      }
    }
    if (linha.entrada === 'captura' || linha.estado === 'vendida') {
      for (const idIt of idsIntensity) {
        const opIt = ix.porId.get(idIt);
        if (opIt && opIt.regraEspecial && !regraImplementada(opIt.regraEspecial)) usaRegra(opIt.regraEspecial, opIt.nome);
      }
      if (!ehTierImaginario(t) && !(eco.precoPorTier && eco.precoPorTier.verificado)) {
        // as tabelas de captura e venda são do documento; só a compra depende do preço por tier
      }
    }
    companions.push(linha);
  }

  // --- Specific Waifu Perks das pessoas do séquito. A origem também: "If your Origin choice is compatible with a Waifu
  // Perk of any kind, you can buy it for yourself" (suplemento). Na Couple's Account cada um compra os seus.
  const waifuPerkLinhas = [];
  const perksDaOrigem = { origens: [], 'origens-parceiro': [] }; // saem logo depois da linha da origem, como no Interactive
  {
    const todos = new Set();
    const origensComPerk = [];
    for (const [cat, o, dono] of [['origens', estado.origem, 'contractor'], ['origens-parceiro', estado.origemParceiro, 'parceiro']]) {
      if (!o || !Array.isArray(o.waifuPerks) || !o.waifuPerks.length) continue;
      const linhaO = (linhasPorCat.get(cat) || [])[0];
      if (!linhaO) continue; // origem ausente ou ignorada: o aviso já saiu
      const pessoa = pessoaDaOrigem(o, linhaO.op, dono === 'contractor' ? estado.tierContractor : null);
      const rot = dono === 'contractor' ? 'Contractor' : 'Parceiro';
      if (!pessoa) { aviso('ERRO', rot + ': Waifu Perks só valem para uma origem que é um personagem (Possess, Substitute ou Walk-In); ' + linhaO.nome + ' não é.'); continue; }
      const pago = (linhaO.custo || 0) > 0 || (linhaO.custoImg || 0) > 0;
      const cp = { ...pessoa, entrada: pago ? 'compra' : 'origem', waifuPerks: o.waifuPerks, quem: rot + ' ' + pessoa.nome, dono };
      origensComPerk.push([cp, linhaO, cat]);
    }
    for (const [cp] of origensComPerk) for (const x of cp.waifuPerks) { const p = acharWaifuPerk(dados, x); if (p) todos.add(chaveWaifuPerk(p.titulo)); }
    for (const cp of estado.companions || []) for (const x of cp.waifuPerks || []) { const p = acharWaifuPerk(dados, x); if (p) todos.add(chaveWaifuPerk(p.titulo)); }
    for (const [cp, linhaO, cat] of origensComPerk) {
      const r = aplicarWaifuPerks(cp, dados, todos);
      for (const [etq, txt] of r.avisos) aviso(etq, txt);
      linhaO.waifuPerks = r.linhas.map((l) => l.nome);
      if (r.tierFinal != null && r.tierFinal !== cp.tier) linhaO.tierFinal = r.tierFinal;
      perksDaOrigem[cat].push(...r.linhas);
    }
    (estado.companions || []).forEach((cp, i) => {
      if (!Array.isArray(cp.waifuPerks) || !cp.waifuPerks.length) return;
      const r = aplicarWaifuPerks(cp, dados, todos);
      for (const [etq, txt] of r.avisos) aviso(etq, txt);
      const linha = companions[i];
      if (linha) {
        linha.waifuPerks = r.linhas.map((l) => l.nome);
        if (r.tierFinal != null && r.tierFinal !== linha.tier) linha.tierFinal = r.tierFinal;
        // A venda é pelo tier efetivo: com os Waifu Perks, vale o tier final. O tier atual de Pessoas e tags, quando
        // existe, já é o do passo 3 e fica valendo.
        if (linha.estado === 'vendida' && linha.tierFinal != null && linha.tierAtual == null) {
          const pg = pagamento(eco, 'venda', linha.tierFinal, intensity, linha.papel === 'figurante', parteCaptura);
          if (pg) { linha.venda = pg.creditos; linha.vendaImg = pg.img; }
        }
      }
      waifuPerkLinhas.push(...r.linhas);
    });
  }

  // --- Danger Rating X: verbas por seção, a companion do contrato e o teto de tier da origem
  let resumoDrx = null;
  if (modoDrx) {
    const parceiras = companions.filter((l) => l.entrada === 'drx');
    if (!parceiras.length) aviso('ERRO', 'Danger Rating X: falta o par de tier ' + (cfgDrx.tiersParceira || []).join(' ou ') + ' que fez o contrato (na aba Origem).');
    else if (parceiras.length > 1) aviso('ERRO', 'Danger Rating X: só uma companion entra pelo contrato (' + parceiras.map((l) => l.nome).join(', ') + ').');
    // Tier da companion do contrato: X ou Y (Z não). Vale também quem chega a X ou Y por Power Swap ou Waifu Perk.
    const tiersP = (cfgDrx.tiersParceira || []).map(String);
    for (const l of parceiras) {
      const daTroca = swapsDaParceiraDrx.find((sw) => sw.de != null && String(sw.de) === String(l.tier));
      const tierP = daTroca ? daTroca.para : l.tierFinal != null ? l.tierFinal : l.tier;
      if (daTroca) l.tierDrx = daTroca.para;
      if (!tiersP.includes(String(tierP))) aviso('ERRO', 'Contractor ' + l.nome + ': no Danger Rating X o par do contrato é de tier ' + tiersP.join(' ou ') + ' (tier ' + tierP + ' não é permitido). Um personagem de outro tier pode chegar a ' + tiersP.join(' ou ') + ' por Power Swap.');
    }
    if (swapsDaParceiraDrx.length > 1) aviso('ERRO', 'Danger Rating X: só o par do contrato recebe Power Swap para tier ' + tiersP.join(' ou ') + ', e ele é um só.');
    else if (swapsDaParceiraDrx.length === 1 && parceiras.length === 1 && !parceiras[0].tierDrx) {
      const sw = swapsDaParceiraDrx[0];
      aviso('AVISO', 'Danger Rating X: o Power Swap para tier ' + sw.para + ' é o do par do contrato, mas o tier antigo dele (' + (sw.de == null ? '?' : sw.de) + ') não é o de ' + parceiras[0].nome + ' (' + parceiras[0].tier + ').');
    }
    if (!estado.chargenEncerrado) {
      const compradas = companions.filter((l) => l.entrada === 'compra');
      if (compradas.length) aviso('ERRO', 'Danger Rating X: a verba da criação não compra companions (' + compradas.map((l) => l.nome).join(', ') + ').');
    }
    // Teto da origem: até Tier 8, contando o Power Swap.
    const tetoTier = cfgDrx.tierMaximoOrigem || 8;
    const passa = (tt) => tt != null && (ehTierImaginario(tt) || tt > tetoTier);
    const lo = (linhasPorCat.get('origens') || [])[0];
    if (lo && lo.companion && passa(lo.companion.tier)) aviso('ERRO', 'Danger Rating X: a origem vai até Tier ' + tetoTier + ' (' + lo.op.nome + ' é tier ' + lo.companion.tier + ').');
    // Os Specific Waifu Perks do contractor também contam: o tier dele com os perks não passa de 8.
    if (lo && perksDaOrigem.origens.length) {
      const tf = lo.tierFinal != null ? lo.tierFinal : lo.companion ? lo.companion.tier : null;
      if (passa(tf) && !(lo.companion && passa(lo.companion.tier))) aviso('ERRO', 'Danger Rating X: a origem vai até Tier ' + tetoTier + ' (com os Waifu Perks, o contractor fica tier ' + tf + ').');
    }
    // O teto é da origem do contractor na criação ("A 50-credit budget for the contractor's Origin, including Power
    // Swap... up to Tier 8"): não vale para o Power Swap de uma companion nem para o que se compra depois do chargen.
    for (const l of linhasPorCat.get('outros-perks') || []) {
      if (!l.swap || l.swapDaParceiraDrx || l.depoisDoChargen || normalizarNome(l.pessoa || 'contractor') !== 'contractor') continue;
      if (passa(normalizarTier(l.swap.para))) aviso('ERRO', 'Danger Rating X: a origem vai até Tier ' + tetoTier + ' na criação (Power Swap para tier ' + l.swap.para + ').');
    }
    // Gasto por verba. A verba dedicada que acaba é completada pela verba livre.
    const daOrigem = new Set(cfgDrx.verbaDaOrigem || []);
    const verbaDaLinha = (l) => {
      if (l.categoria === 'origens' || daOrigem.has(l.op.id)) return 'origem';
      if (l.categoria === 'bindings' || l.categoria === 'lures') return 'bindingsELures';
      if (l.categoria === 'heritages') return 'heritages';
      if (l.categoria === 'sanctuaries-e-strongholds') return 'sanctuaries';
      return 'livre';
    };
    const gasto = {};
    for (const k of Object.keys(verbasDrx)) gasto[k] = 0;
    for (const [, ls] of linhasPorCat) for (const l of ls) { const k = verbaDaLinha(l); gasto[k] = (gasto[k] || 0) + l.custo; }
    // "A 50-credit budget for the contractor's Origin, including Power Swap or Specific Waifu Perks": os Waifu Perks do
    // contractor saem da verba da origem; os das companions, da livre.
    gasto.origem = (gasto.origem || 0) + perksDaOrigem.origens.reduce((a, l) => a + l.custo, 0);
    gasto.livre = (gasto.livre || 0) + companions.reduce((a, l) => a + l.custo, 0) + waifuPerkLinhas.concat(perksDaOrigem['origens-parceiro']).reduce((a, l) => a + l.custo, 0);
    const verbas = {};
    let estouro = 0;
    for (const k of Object.keys(verbasDrx)) {
      if (k === 'livre') continue;
      const v = verbasDrx[k];
      const g = gasto[k] || 0;
      verbas[k] = { verba: v, gasto: g, sobra: Math.max(0, v - g), daLivre: Math.max(0, g - v) };
      estouro += verbas[k].daLivre;
    }
    const livreTotal = (verbasDrx.livre || 0) + emprestimo;
    const livreRestante = livreTotal - (gasto.livre || 0) - estouro;
    verbas.livre = { verba: verbasDrx.livre || 0, gasto: gasto.livre || 0, sobra: Math.max(0, livreRestante), daLivre: 0, recebe: estouro };
    // As verbas são da criação ("at chargen"): depois do chargen encerrado, compras novas saem da conta normal e não
    // contam contra elas (abaixo, as verbas passam a ser as da foto do chargen).
    if (livreRestante < 0 && !estado.chargenEncerrado) aviso('ERRO', 'Danger Rating X: a verba livre (' + livreTotal + ') não cobre o que passou das outras verbas e as compras dela; faltam ' + -livreRestante + '.');
    // "If you start in your companion's homeworld, Yoink will automatically be applied at no cost."
    const mundoN = normalizarNome(estado.mundo || '');
    const yoinkGratis = parceiras.length === 1 && !!mundoN && parceiras[0].obra && parceiras[0].obra !== '-' && normalizarNome(parceiras[0].obra) === mundoN;
    if (yoinkGratis) parceiras[0].yoinkDrx = true;
    resumoDrx = { verbas, perdidas: verbasPerdidas, livreRestante, esperaHoras: cfgDrx.esperaDaSobraHoras || 168, yoinkGratis };
  }

  // --- Regras de Intensity que limitam compras (Intensity Options do documento)
  const cfgRI = eco.regrasDeIntensity || {};
  {
    const temI = (id) => !!id && idsIntensity.includes(id);
    const nomeI = (id) => nomeDe(ix, id);
    const compradas = companions.filter((l) => l.entrada === 'compra');
    // Submissive and Yeetable: compra de subject só por Yeet; Drop-In e Walk-In ainda usam Yoink no mundo natal.
    if (temI(cfgRI.soYeet)) {
      const yoinkOk = (cfgRI.yoinkDoMundoNatal || []).includes(origemOp && origemOp.id);
      for (const l of compradas) {
        if (l.perk === 'yeet') continue;
        if (yoinkOk && /^yoink/.test(l.perk || '')) {
          aviso('AVISO', 'Companion ' + l.nome + ': com ' + nomeI(cfgRI.soYeet) + ', o Yoink só vale para quem é do mundo natal do contractor (Walk-In só se começar num mundo novo); o Builder não confere.');
          continue;
        }
        aviso('ERRO', 'Companion ' + l.nome + ': com ' + nomeI(cfgRI.soYeet) + ', compra de companion só por Yeet.');
      }
    }
    // Snail Mail: sem nenhum Dominion, as compras de subject vêm por Yeet.
    if (temI(cfgRI.yeetSemDominion) && !temI(cfgRI.soYeet)) {
      const semYeet = compradas.filter((l) => l.perk !== 'yeet');
      if (semYeet.length) aviso('AVISO', nomeI(cfgRI.yeetSemDominion) + ': sem nenhum Dominion, companion comprada tem de vir por Yeet (' + semYeet.map((l) => l.nome).join(', ') + '). Se você tem um Dominion, ignore.');
    }
    // Heritages: árvores (grupo) com alguma compra, e raízes compradas.
    const ops = (ix.porCategoria.get('heritages') || []);
    const posseH = new Map();
    for (const l of linhasPorCat.get('heritages') || []) if (l.op) posseH.set(l.op.id, (posseH.get(l.op.id) || 0) + (l.quantidade || 1));
    const arvores = new Map(); // grupo -> { raiz, compradas, total }
    for (const o of ops) {
      if (!o.grupo) continue;
      if (!arvores.has(o.grupo)) arvores.set(o.grupo, { nome: o.grupo, raiz: null, temCompra: false, completa: true });
      const a = arvores.get(o.grupo);
      if (o.grupoExclusivo === 'heritages-raiz') a.raiz = o;
      if (posseH.has(o.id)) a.temCompra = true;
      else if (!(o.custo && o.custo.moeda === 'IMG')) a.completa = false;
    }
    const comCompra = [...arvores.values()].filter((a) => a.temCompra);
    if (temI(cfgRI.umaHeritage) && comCompra.length > 1) {
      aviso('ERRO', nomeI(cfgRI.umaHeritage) + ': só uma Heritage na build, e há ' + comCompra.length + ' (' + comCompra.map((a) => (a.raiz ? a.raiz.nome : a.nome)).join(', ') + ').');
    }
    if (temI(cfgRI.raizPorHeritageCompleta)) {
      // A raiz ganha em PvP "bypassing the Ancestral Diversity perk": não conta para o limite.
      const raizes = comCompra.filter((a) => a.raiz && posseH.has(a.raiz.id) && !raizesDePvp.has(a.raiz.id));
      const completas = raizes.filter((a) => a.completa).length;
      if (raizes.length > 1 + completas) {
        aviso('ERRO', nomeI(cfgRI.raizPorHeritageCompleta) + ': ' + raizes.length + ' raízes de Heritage, mas só ' + completas + ' Heritage completa (sem o capstone de IMG); cada Heritage completa libera uma raiz a mais.');
      }
    }
    // One Each: no máximo uma cópia comprada de Template Stacking I por pessoa (recompensa de missão não conta).
    const umaCopia = cfgRI.umaCopiaPorPessoa;
    if (umaCopia && temI(umaCopia.intensity)) {
      const porPessoa = new Map();
      for (const { c, op, q } of comprasValidas) {
        if (op.id !== umaCopia.id) continue;
        const k = normalizarNome(pessoaDaCompra(c));
        if (!porPessoa.has(k)) porPessoa.set(k, { nome: pessoaDaCompra(c), n: 0, nomeOp: op.nome });
        porPessoa.get(k).n += q;
      }
      for (const p of porPessoa.values()) {
        if (p.n > 1) aviso('ERRO', nomeI(umaCopia.intensity) + ': ' + p.nomeOp + ' só uma cópia por pessoa (' + nomeDaPessoaNoAviso(p.nome) + ' tem ' + p.n + ').');
      }
    }
    // À la carte e Expiring Warranty: uma cópia de Warranty Plan por pessoa do séquito.
    for (const op of ix.porId.values()) {
      if (!op.porPessoa) continue;
      const copias = contagem.get(op.id) || 0;
      if (!copias) continue;
      const pessoas = companions.filter((l) => (l.estado || 'no séquito') === 'no séquito').length;
      if (copias < pessoas) aviso('AVISO', nomeI(op.precoPorIntensity) + ': ' + op.nome + ' vale para uma pessoa por cópia; o séquito tem ' + pessoas + ' pessoas e há ' + copias + ' cópias.');
    }
  }

  // --- Regras da casa (fora do livro). Só quando a página entrega o catálogo e o avaliador (dados.casa, fonte/casa.js):
  // as ferramentas do livro e os testes de dados não têm casa, e aí nada muda. As linhas ficam em `casa`, fora dos blocos.
  let casa = null;
  if (dados.casa && typeof dados.casa.avaliar === 'function' && (estado.regrasDaCasa || (estado.chargenEncerrado && estado.foto && estado.foto.regrasDaCasa))) {
    let fotoCasa = null;
    if (estado.chargenEncerrado && estado.foto && typeof estado.foto === 'object' && estado.foto.regrasDaCasa) {
      try {
        fotoCasa = calcular({ ...estado.foto, foto: null, missoes: [], batalhasPvp: [], emprestimos: [], chargenEncerrado: false }, dados).casa || null;
      } catch (e) { fotoCasa = null; }
    }
    casa = dados.casa.avaliar(estado, {
      budget: modoDrx ? null : budget,
      intensity,
      dr,
      drx: modoDrx,
      chargenEncerrado: !!estado.chargenEncerrado,
      fotoCasa,
    }, dados.casa.catalogo);
  }

  // --- Saldo corrente
  let saldo = (budget == null ? 0 : budget) + emprestimo;
  if (casa) {
    for (const l of casa.linhas) {
      saldo += l.ganho || 0;
      l.saldo = saldo;
    }
  }
  let gastos = 0;
  let ganhos = 0;
  let imgGastos = 0;
  let imgGanhos = 0;
  const blocos = [];
  let parceiroFeito = false;
  // Waifu Perk da origem: custo negativo é devolução (ganho); devolve o subtotal { gastos, ganhos } das linhas.
  const somarPerks = (ls) => {
    let sg = 0;
    let sn = 0;
    for (const l of ls) {
      saldo -= l.custo;
      if (l.custo >= 0) { gastos += l.custo; sg += l.custo; } else { ganhos -= l.custo; sn -= l.custo; }
      imgGastos += l.custoImg || 0;
      l.saldo = saldo;
    }
    return { gastos: sg, ganhos: sn };
  };
  // O bloco da origem do parceiro vem logo depois do da origem (antes de Heritage).
  const empurraParceiro = () => {
    if (parceiroFeito) return;
    parceiroFeito = true;
    const lp = linhasPorCat.get('origens-parceiro') || [];
    if (!lp.length) return;
    let sub = 0;
    for (const l of lp) {
      saldo -= l.custo;
      gastos += l.custo;
      sub += l.custo;
      imgGastos += l.custoImg || 0;
      l.saldo = saldo;
    }
    const wp = perksDaOrigem['origens-parceiro'];
    const sp = somarPerks(wp);
    blocos.push({ categoria: 'origens-parceiro', titulo: 'Partner Origin', linhas: lp.concat(wp), subtotal: { gastos: sub + sp.gastos, ganhos: sp.ganhos } });
  };
  for (const b of BLOCOS) {
    if (b.categoria === 'intensity') continue;
    const ls = linhasPorCat.get(b.categoria) || [];
    if (b.categoria === 'heritages') empurraParceiro();
    if (ls.length === 0) continue;
    let sub = 0;
    for (const l of ls) {
      saldo -= l.custo;
      gastos += l.custo;
      sub += l.custo;
      imgGastos += l.custoImg || 0;
      l.saldo = saldo;
    }
    if (b.categoria === 'origens' && perksDaOrigem.origens.length) {
      const sp = somarPerks(perksDaOrigem.origens);
      blocos.push({ categoria: b.categoria, titulo: b.titulo, linhas: ls.concat(perksDaOrigem.origens), subtotal: { gastos: sub + sp.gastos, ganhos: sp.ganhos } });
      continue;
    }
    blocos.push({ categoria: b.categoria, titulo: b.titulo, linhas: ls, subtotal: { gastos: sub, ganhos: 0 } });
  }
  empurraParceiro();
  if (companions.length) {
    let sg = 0;
    let sn = 0;
    for (const l of companions) {
      const custo = l.custo;
      const ganho = l.ganho + l.venda;
      saldo = saldo - custo + ganho;
      sg += custo;
      sn += ganho;
      gastos += custo;
      ganhos += ganho;
      imgGastos += l.custoImg || 0;
      imgGanhos += (l.ganhoImg || 0) + (l.vendaImg || 0);
      l.saldo = saldo;
    }
    blocos.push({ categoria: 'companions', titulo: 'Companions', linhas: companions, subtotal: { gastos: sg, ganhos: sn } });
  }
  // Waifu Perks: custo negativo é devolução (ganho).
  if (waifuPerkLinhas.length) {
    let sg = 0;
    let sn = 0;
    for (const l of waifuPerkLinhas) {
      saldo -= l.custo;
      if (l.custo >= 0) { gastos += l.custo; sg += l.custo; } else { ganhos -= l.custo; sn -= l.custo; }
      imgGastos += l.custoImg || 0;
      l.saldo = saldo;
    }
    blocos.push({ categoria: 'waifu-perks', titulo: 'Waifu Perks', linhas: waifuPerkLinhas, subtotal: { gastos: sg, ganhos: sn } });
  }
  // Cash Still Rules: o que se gasta do signing bonus (o budget inicial) vira empréstimo, com juros de 20%.
  let bonusEmprestado = 0;
  if (cfgRI.bonusViraEmprestimo && idsIntensity.includes(cfgRI.bonusViraEmprestimo) && budget != null) {
    bonusEmprestado = Math.max(0, Math.min(budget, gastos));
  }
  // Ordem da história para a regra de dívida do Arranged PvP. O livro soma todas as compras antes das missões e lutas,
  // mas o que foi comprado depois do chargen pode ter vindo depois delas. Começa do saldo no fim do chargen (a foto
  // do Caderno, sem missões, lutas nem empréstimos depois dele) e põe as compras depois do chargen depois do diário:
  // assim só avisa quando não há ordem possível sem dívida. Sem foto, nenhuma compra fica presa antes das lutas.
  const saldoAntesDoDiario = saldo;
  let saldoNoFimDoChargen = Math.max(saldo, 0);
  if (estado.chargenEncerrado && estado.foto && typeof estado.foto === 'object' && (estado.batalhasPvp || []).length) {
    try {
      saldoNoFimDoChargen = calcular({ ...estado.foto, foto: null, missoes: [], batalhasPvp: [], emprestimos: [], chargenEncerrado: true, drxSeteDias: true }, dados).conferencia.saldoFinal;
    } catch (e) { /* foto ilegível: fica sem foto */ }
  }
  // Recompensas de missões (créditos e IMG; o resto fica escrito)
  const missoes = (estado.missoes || []).filter((m) => m && String(m.nome || '').trim());
  if (missoes.length) {
    let sn = 0;
    const ls = missoes.map((m) => {
      const situacao = SITUACOES_MISSAO.includes(m.situacao) ? m.situacao : 'concluida';
      const paga = situacao === 'concluida';
      // Itens da recompensa. Recusar um item do catálogo dá 80% do preço de lista dele em créditos (ou IMG).
      const itens = [];
      let recusaCred = 0;
      let recusaImg = 0;
      for (const it of m.itens || []) {
        if (!it) continue;
        const item = { tipo: it.tipo, recusado: !!it.recusado, valor: 0, valorImg: 0 };
        let preco = null;
        if (it.tipo === 'perk') {
          const op = ix.porId.get(it.id);
          item.nome = op ? op.nome : String(it.id || '');
          item.id = it.id;
          item.escolha = it.escolha || '';
          if (op) { const p = precoDaCompra(op, 1, it.escolha ? [it.escolha] : []); if (p.ok) preco = p; }
        } else if (it.tipo === 'companion') {
          if (!String(it.nome || '').trim()) continue;
          item.nome = String(it.nome).trim();
          item.obra = it.obra || '';
          item.tier = normalizarTier(it.tier);
          item.papel = it.papel || 'companion';
          item.estado = it.estado || 'no séquito';
          if (it.de) item.de = String(it.de);
          if (it.tierOriginal != null) item.tierOriginal = normalizarTier(it.tierOriginal);
          if (it.tierAtual != null && normalizarTier(it.tierAtual) != null) item.tierAtual = normalizarTier(it.tierAtual);
          if (item.tier != null) preco = precoDoTier(eco, item.tier);
        } else continue;
        if (item.recusado && preco) {
          item.valor = Math.floor(((preco.creditos || 0) * 80) / 100 + 1e-9);
          item.valorImg = Math.floor(((preco.img || 0) * 80) / 100 + 1e-9);
          if (paga) { recusaCred += item.valor; recusaImg += item.valorImg; }
        }
        itens.push(item);
      }
      // Objetivos extras (gerador de missões): o bônus dos que foram feitos entra com a missão concluída.
      const objetivos = (Array.isArray(m.objetivos) ? m.objetivos : []).filter((x) => x && String(x.texto || '').trim())
        .map((x) => ({ texto: String(x.texto).trim(), ...(x.extra != null ? { extra: Math.max(0, Math.trunc(Number(x.extra) || 0)), feito: !!x.feito } : {}) }));
      const bonus = objetivos.reduce((a, x) => a + (x.feito && x.extra > 0 ? x.extra : 0), 0);
      const ganho = paga ? Math.max(0, Math.trunc(Number(m.creditos) || 0)) + recusaCred + bonus : 0;
      const img = paga ? Math.max(0, Math.trunc(Number(m.img) || 0)) + recusaImg : 0;
      if (m.gerada && !(Array.isArray(m.condicoes) && m.condicoes.some((x) => String(x || '').trim()))) aviso('AVISO', 'A missão ' + String(m.nome).trim() + ' ficou sem condição: pelo documento, toda missão tem pelo menos uma.');
      saldo += ganho;
      ganhos += ganho;
      sn += ganho;
      imgGanhos += img;
      return {
        tipo: 'missao', nome: String(m.nome).trim(), local: String(m.local || '').trim(),
        escopo: ESCOPOS_MISSAO.includes(m.escopo) ? m.escopo : '', categoria: String(m.categoria || '').trim(), situacao,
        recompensa: Math.max(0, Math.trunc(Number(m.creditos) || 0)), recompensaImg: Math.max(0, Math.trunc(Number(m.img) || 0)),
        ganho, ganhoImg: img, itens, outras: String(m.outras || '').trim(), saldo,
        objetivos, bonus: paga ? bonus : 0, condicoes: (Array.isArray(m.condicoes) ? m.condicoes : []).map((x) => String(x || '').trim()).filter(Boolean),
        obrigatoria: !!m.obrigatoria,
      };
    });
    blocos.push({ categoria: 'missoes', titulo: 'Mission Rewards', linhas: ls, subtotal: { gastos: 0, ganhos: sn } });
  }
  // Diário de PvP: prêmio em créditos de quem vence, aposta do Arranged PvP, capturas e clones (estes entram como
  // companions de graça, "PvP: <nome>"), e quem do seu séquito um invasor levou.
  const batalhas = (estado.batalhasPvp || []).filter((b) => b && String(b.nome || '').trim());
  if (batalhas.length) {
    let sg = 0;
    let sn = 0;
    let defesaVencida = false;
    const txtInt = (x) => String(x == null ? '' : x).trim();
    const ls = batalhas.map((b) => {
      const nome = txtInt(b.nome);
      const tipoB = TIPOS_BATALHA_PVP.includes(b.tipo) ? b.tipo : 'outro';
      const resultado = RESULTADOS_PVP.includes(b.resultado) ? b.resultado : 'andamento';
      const venceu = resultado === 'vitoria';
      const premio = Math.max(0, Math.trunc(Number(b.creditos) || 0));
      const aposta = TIPOS_PVP_COM_APOSTA.includes(tipoB) ? Math.max(0, Math.trunc(Number(b.aposta) || 0)) : 0;
      // Em dívida não se entra em Arranged PvP (a aposta sai na entrada da partida).
      const saldoNaHistoria = saldoNoFimDoChargen + (saldo - saldoAntesDoDiario);
      if (tipoB === 'arranjada' && saldoNaHistoria < 0) aviso('AVISO', 'PvP ' + nome + ': em dívida não se entra em Arranged PvP (saldo ' + saldoNaHistoria + ' antes da partida).');
      const ganho = venceu ? premio : 0;
      saldo += ganho - aposta;
      ganhos += ganho;
      gastos += aposta;
      sn += ganho;
      sg += aposta;
      const orb = ORB_DO_TIPO_PVP[tipoB];
      if (orb && !(contagem.get(orb) > 0) && !(tipoB === 'invadido' && idsIntensity.includes(ID_NAH_ID_WIN))) {
        aviso('AVISO', 'PvP ' + nome + ': ' + (tipoB === 'aliado' ? 'atender um chamado exige o White Eye Orb' : tipoB === 'duelo' ? 'desafiar alguém exige o Blue Eye Orb' : tipoB === 'invadido' ? 'só é alvo de invasão quem tem o Red Eye Orb (ou a Intensity Nah, I\'d Win)' : 'invadir exige o Red Eye Orb') + ', e ele não está na build.');
      }
      if (tipoB === 'contra-invasao' && !defesaVencida) aviso('AVISO', 'PvP ' + nome + ': contra-invasão é de quem defendeu uma invasão com sucesso (até 7 dias depois); não há defesa vencida antes dela no diário.');
      if (tipoB === 'invadido' && venceu) defesaVencida = true;
      const itens = [];
      for (const it of b.itens || []) {
        if (!it) continue;
        if (it.tipo === 'perk') {
          const op = ix.porId.get(it.id);
          itens.push({ tipo: 'perk', id: it.id, nome: op ? op.nome : String(it.id || ''), escolha: it.escolha || '' });
        } else if (it.tipo === 'companion' && txtInt(it.nome)) {
          itens.push({ tipo: 'companion', nome: txtInt(it.nome), obra: it.obra || '', tier: normalizarTier(it.tier), papel: it.papel || 'companion', estado: it.estado || 'no séquito', ...(it.de ? { de: String(it.de) } : {}), ...(it.tierOriginal != null ? { tierOriginal: normalizarTier(it.tierOriginal) } : {}), ...(it.tierAtual != null && normalizarTier(it.tierAtual) != null ? { tierAtual: normalizarTier(it.tierAtual) } : {}), ...bonusDoMes(it) });
        }
      }
      if (itens.length && !TIPOS_PVP_COM_ITENS.includes(tipoB)) aviso('AVISO', 'PvP ' + nome + ': ' + (tipoB === 'aliado' ? 'fantasmas aliados não capturam ninguém' : 'quem defende não ganha capturas') + '; os itens desta luta não entram na build.');
      else if (itens.length && !venceu) aviso('AVISO', 'PvP ' + nome + ': só quem vence fica com capturas e clones; os itens entram quando a luta for marcada como vitória.');
      if (venceu && TIPOS_PVP_COM_APOSTA.includes(tipoB)) {
        const clones = itens.filter((i) => i.tipo === 'companion').length;
        const herancas = itens.filter((i) => i.tipo === 'perk').length;
        if (clones + herancas > 1) aviso('AVISO', 'PvP ' + nome + ': quem vence uma partida arranjada fica com um clone só (dupla ou trio vendidos juntos contam como um), ou com a raiz de uma Heritage no lugar dele.');
        if (herancas && !idsIntensity.includes(ID_ANCESTRAL_DIVERSITY)) aviso('AVISO', 'PvP ' + nome + ': trocar o clone pela Heritage de um oponente exige a Intensity Ancestral Diversity.');
      }
      if ((tipoB === 'invasao' || tipoB === 'contra-invasao') && venceu && itens.some((i) => i.tipo === 'perk')) aviso('AVISO', 'PvP ' + nome + ': em invasão o prêmio é em créditos e capturas; Heritage como prêmio é só do Arranged PvP.');
      const perdas = (Array.isArray(b.perdas) ? b.perdas : []).map(txtInt).filter(Boolean);
      if (perdas.length && tipoB !== 'invadido') aviso('AVISO', 'PvP ' + nome + ': o invasor só fica com quem capturou se vencer a invasão; as perdas valem quando você foi invadido e perdeu.');
      else if (resultado === 'derrota') for (const n of perdas) {
        const l = companions.find((c) => normalizarNome(c.nome) === normalizarNome(n));
        if (l && l.estado === 'no séquito') aviso('AVISO', 'PvP ' + nome + ': ' + l.nome + ' foi levada pelo invasor, mas continua "no séquito"; mude a situação para "levada" na aba Companions.');
      }
      return {
        tipo: 'batalhaPvp', nome, tipoBatalha: tipoB, resultado,
        local: txtInt(b.local), quando: txtInt(b.quando), oponente: txtInt(b.oponente),
        estilo: tipoB === 'arranjada' || tipoB === 'duelo' ? (ESTILOS_ARRANJADA.includes(b.estilo) ? b.estilo : '') : '',
        premio, aposta, ganho, itens, perdas,
        aliados: txtInt(b.aliados), lutaram: txtInt(b.lutaram), baixas: txtInt(b.baixas), conheceu: txtInt(b.conheceu), notas: txtInt(b.notas), outras: txtInt(b.outras),
        saldo,
      };
    });
    blocos.push({ categoria: 'batalhas-pvp', titulo: 'PvP Rewards', linhas: ls, subtotal: { gastos: sg, ganhos: sn } });
  }
  // Empréstimos, pagamentos e meses do empréstimo depois do chargen (Loans). Tudo é um saldo devedor só.
  const regraJ = regraDeJuros(estado, dados, idsIntensity);
  const emprestimos = (estado.emprestimos || []).filter((a) => a && (a.mes || Math.trunc(Number(a.valor) || 0) !== 0));
  const mundosVisitados = (estado.mundosVisitados || []).filter((m) => m && String(m.mundo || '').trim());
  const mundosNovos = mundosNovosVisitados(estado);
  const limiteAtual = limite == null ? null : Math.min(LIMITE_EMPRESTIMO_MAXIMO, Math.max(limite, limite + LIMITE_POR_MUNDO * mundosNovos));
  let devedor = emprestimo + bonusEmprestado;
  let pagoNoMes = 0;
  let meses = 0;
  const acimaDoLimite = []; // empréstimo novo com o saldo já acima do limite (overcapped)
  const passaDoLimite = []; // empréstimo novo maior do que cabia no limite
  if (emprestimos.length) {
    const ls = emprestimos.map((a) => {
      if (a.mes) {
        meses += 1;
        const n = (x) => Math.max(0, Math.trunc(Number(x) || 0));
        const taxa = Number(a.taxa) || regraJ.taxa;
        const todoMes = a.todoMes === true;
        const credito = n(a.credito), noEmprestimo = n(a.emprestimo), divida = n(a.divida);
        const certo = jurosDoMes(devedor, pagoNoMes, taxa, todoMes);
        const juros = n(a.juros);
        const isento = a.isento === true;
        if (juros !== certo.juros || isento !== certo.isento || (isento ? credito + noEmprestimo + divida : credito + noEmprestimo + divida - juros) !== 0) {
          aviso('AVISO', 'Mês ' + meses + ' do empréstimo: com o saldo devedor de ' + devedor + ' e ' + pagoNoMes + ' pagos no mês, a regra dá ' + (certo.isento ? 'mês sem juros' : certo.juros + ' de juros') + '. Algo mudou antes dele: remova esse mês do empréstimo, volte um mês no Tempo de contrato e feche o mês de novo.');
        }
        if (!todoMes && regraJ.todoMes) aviso('AVISO', 'Mês ' + meses + ' do empréstimo fechado sem Interest Enforced, mas a build tem Interest Enforced: os juros vêm todo mês. Remova esse mês do empréstimo, volte um mês no Tempo de contrato e feche o mês de novo.');
        saldo -= credito + divida;
        devedor += noEmprestimo;
        const contrato = Math.trunc(Number(a.contrato) || 0) > 0 ? Math.trunc(Number(a.contrato)) : null;
        const linha = { tipo: 'emprestimo', mes: meses, ...(contrato ? { contrato } : {}), nome: String(a.descricao || '').trim() || (contrato ? 'Contract month ' + contrato : 'Loan month ' + meses), valor: -(credito + divida), juros, isento, pago: pagoNoMes, taxa, todoMes, credito, noEmprestimo, divida, saldo, devedor };
        pagoNoMes = 0;
        return linha;
      }
      const v = Math.trunc(Number(a.valor));
      if (v > 0 && limiteAtual != null) {
        const nome = String(a.descricao || 'Loan').trim();
        if (devedor > limiteAtual) acimaDoLimite.push({ nome });
        else if (devedor + v > limiteAtual) passaDoLimite.push({ nome, cabia: limiteAtual - devedor });
      }
      if (v < 0) pagoNoMes += -v;
      saldo += v;
      devedor += v;
      const paga = v < 0 && String(a.paga || '').trim() ? String(a.paga).trim() : null;
      return { tipo: 'emprestimo', nome: String(a.descricao || '').trim() || (v > 0 ? 'Loan' : 'Loan payment'), valor: v, saldo, devedor, ...(paga ? { paga } : {}) };
    });
    blocos.push({ categoria: 'emprestimos', titulo: 'Loans', linhas: ls, subtotal: { gastos: 0, ganhos: 0 } });
  }
  if (emprestimo > 0) {
    aviso('ERRO', 'Empréstimo na criação (' + emprestimo + '): pelo livro (Loans), empréstimo só existe depois do chargen. Zere o campo na aba Contrato e pegue o empréstimo no Caderno depois de encerrar o chargen.');
  }
  if (devedor < 0) aviso('AVISO', 'Os pagamentos passam do que foi emprestado (saldo devedor ' + devedor + ').');
  if (limiteAtual != null && devedor > limiteAtual) aviso('AVISO', 'Saldo devedor (' + devedor + ') acima do limite de empréstimo (' + limiteAtual + '): sem empréstimo novo até ficar abaixo do limite, e os juros que não couberem viram dívida.');
  if (acimaDoLimite.length) aviso('ERRO', 'Com o saldo devedor acima do limite de empréstimo, não é possível pegar empréstimo novo (' + acimaDoLimite.map((x) => x.nome).join(', ') + ').');
  for (const x of passaDoLimite) aviso('ERRO', 'Empréstimo "' + x.nome + '" passa do limite de empréstimo (' + limiteAtual + '): só cabiam ' + x.cabia + ' créditos.');
  if (bonusEmprestado > 0) {
    aviso('AVISO', nomeDe(ix, cfgRI.bonusViraEmprestimo) + ': os ' + bonusEmprestado + ' créditos gastos do budget inicial viram empréstimo, com juros de ' + regraJ.taxa + '% a cada 30 dias' + (regraJ.cashStillRulesRecomprada ? ' (Cash Still Rules recomprada: a taxa volta ao normal, e o empréstimo continua)' : '') + '.');
  }

  // Ajustes de crédito (e de IMG) fora do catálogo. `img` > 0 é IMG ganho, < 0 é IMG gasto.
  // Troca de IMG (regras-basicas.md#tiers-imaginários): depois da build inicial, IMG que sobra pode
  // virar créditos pelo câmbio (1 IMG = 1000), sem volta. A linha leva `troca: true`, valor e img.
  const cambioImg = (eco.tiersImaginarios && eco.tiersImaginarios.creditosPorImg) || 1000;
  const ajustes = (estado.ajustes || []).filter((a) => a && String(a.descricao || '').trim() && (Math.trunc(Number(a.valor) || 0) !== 0 || Math.trunc(Number(a.img) || 0) !== 0));
  let temTrocaDeImg = false;
  if (ajustes.length) {
    let sg = 0;
    let sn = 0;
    const ls = ajustes.map((a) => {
      const v = Math.trunc(Number(a.valor) || 0);
      const im = Math.trunc(Number(a.img) || 0);
      saldo += v;
      if (v > 0) { ganhos += v; sn += v; } else { gastos -= v; sg -= v; }
      if (im > 0) imgGanhos += im;
      else imgGastos -= im;
      const nome = String(a.descricao).trim();
      const l = { tipo: 'ajuste', nome, valor: v, saldo };
      if (im) l.img = im;
      if (a.troca) {
        l.troca = true;
        temTrocaDeImg = true;
        if (!(im < 0) || v !== -im * cambioImg) aviso('ERRO', 'Troca de IMG "' + nome + '": cada IMG vale ' + cambioImg + ' créditos (' + -im + ' IMG dariam ' + -im * cambioImg + ').');
        if (!estado.chargenEncerrado) aviso('ERRO', 'Troca de IMG "' + nome + '": a troca só vale depois da build inicial (marque "Chargen encerrado" no Caderno).');
      }
      return l;
    });
    blocos.push({ categoria: 'ajustes', titulo: 'Specific credit modifiers', linhas: ls, subtotal: { gastos: sg, ganhos: sn } });
  }
  // Intensity Buybacks: depois de 180 dias de contrato, cada ponto de Intensity que soma pode ser pago, até +0 em cada
  // opção. O ponto custa 500, mais 500 por ponto já pago antes (500, 1000, 1500...). A conta da Intensity não muda.
  const recompras = (estado.recompras || []).filter((r) => r && r.id && Math.trunc(Number(r.pontos) || 0) > 0);
  if (recompras.length) {
    const cfgR = eco.recompraIntensity || {};
    const porPonto = cfgR.precoPorPonto || 500;
    let pagos = 0;
    let sg = 0;
    const jaPago = new Map();
    const ls = recompras.map((r) => {
      const pontos = Math.trunc(Number(r.pontos));
      const linhaI = intensityLinhas.find((l) => l.id === r.id);
      const nome = linhaI ? linhaI.nome : nomeDe(ix, r.id);
      if (!linhaI) aviso('ERRO', 'Intensity Buybacks: ' + nome + ' não está na Intensity da build.');
      else {
        const total = (jaPago.get(r.id) || 0) + pontos;
        jaPago.set(r.id, total);
        if (total > Math.max(0, linhaI.valor)) aviso('ERRO', 'Intensity Buybacks: ' + nome + ' soma ' + comSinalTxt(linhaI.valor) + '; dá para pagar no máximo ' + Math.max(0, linhaI.valor) + ' ponto(s), e há ' + total + '.');
      }
      let custo = 0;
      for (let k = 0; k < pontos; k++) custo += porPonto * (pagos + k + 1);
      pagos += pontos;
      saldo -= custo;
      gastos += custo;
      sg += custo;
      return { tipo: 'recompra', nome, id: r.id, pontos, custo, saldo };
    });
    if (!estado.chargenEncerrado) aviso('ERRO', 'Intensity Buybacks só existem depois do chargen (marque "Chargen encerrado" no Caderno).');
    else if (!jaPassaram180Dias(estado)) {
      // O documento só libera os buybacks depois de 180 dias como contractor: pontos pagos antes disso são erro.
      const dias = cfgR.diasDeContrato || 180;
      aviso('ERRO', 'Intensity Buybacks: pontos pagos antes dos ' + dias + ' dias como contractor. Marque os ' + dias + ' dias no topo do Caderno ou remova os pontos.');
    }
    blocos.push({ categoria: 'recompras', titulo: 'Intensity Buybacks', linhas: ls, subtotal: { gastos: sg, ganhos: 0 } });
  }
  // Caderno: o que só vale na criação, e o que só existe depois dela
  if (!estado.chargenEncerrado) {
    if (missoes.length) aviso('AVISO', 'Missões não existem durante a criação: marque "Chargen encerrado" no Caderno antes de lançar missões.');
    if (batalhas.length) aviso('AVISO', 'PvP acontece depois da criação: marque "Chargen encerrado" no Caderno antes de lançar lutas no diário de PvP.');
    if (emprestimos.some((a) => !a.mes && Math.trunc(Number(a.valor)) > 0)) aviso('AVISO', 'Empréstimo lançado com o chargen ainda aberto: pelo livro, empréstimo só existe depois do chargen. Marque Chargen encerrado no Caderno antes.');
    if (emprestimos.some((a) => !a.mes && Math.trunc(Number(a.valor)) < 0)) aviso('AVISO', 'Pagamento de empréstimo lançado com o chargen ainda aberto: o pagamento entra depois do chargen. Marque Chargen encerrado no Caderno antes.');
    if (emprestimos.some((a) => a.mes)) aviso('AVISO', 'Mês do empréstimo fechado com o chargen ainda aberto: os 30 dias contam depois do chargen. Marque Chargen encerrado no Caderno antes.');
  } else if (estado.foto && typeof estado.foto === 'object') {
    const f = estado.foto;
    const mudou = [];
    const conj = (x) => JSON.stringify([...new Set(x || [])].sort());
    if (conj(f.intensity) !== conj(estado.intensity)) mudou.push('Intensity');
    if (JSON.stringify(f.origem || null) !== JSON.stringify(estado.origem || null)) mudou.push('origem');
    if ((f.emprestimo || 0) !== (estado.emprestimo || 0)) mudou.push('empréstimo na criação');
    if (String(f.mundo || '') !== String(estado.mundo || '') || (f.dr || 1) !== (estado.dr || 1)) mudou.push('mundo inicial');
    if (mudou.length) aviso('AVISO', 'Mudou depois do chargen, e só vale na criação: ' + mudou.join(', ') + '. Desfaça ou refaça a foto do chargen no Caderno.');
  }
  if (temTrocaDeImg && imgGanhos - imgGastos < 0) aviso('ERRO', 'Saldo de IMG negativo (' + (imgGanhos - imgGastos) + '): a troca usa mais IMG do que há.');
  // Danger Rating X: "Once your build is finalized, any leftover credits will carry forward to your regular account.
  // This remainder may not be accessed before seven days (168 hours) have passed, but may be used for any purpose."
  // Depois do chargen, até marcar "Acabaram os 7 dias" no Caderno, a sobra da criação fica guardada: só o que entrou
  // depois (missões, vendas, empréstimos, ajustes) paga compras novas.
  if (resumoDrx) {
    const seteDias = estado.drxSeteDias === true;
    resumoDrx.seteDias = seteDias && !!estado.chargenEncerrado;
    resumoDrx.reservado = 0;
    resumoDrx.livreAgora = saldo;
    if (estado.chargenEncerrado) {
      let reservado = null;
      if (estado.foto && typeof estado.foto === 'object') {
        try {
          const rf = calcular({ ...estado.foto, foto: null, chargenEncerrado: true, drxSeteDias: true }, dados);
          reservado = Math.max(0, rf.conferencia.saldoFinal);
          // Depois do chargen, o resumo das verbas é o da criação (a foto): o que se comprou depois não gasta verba.
          const df = rf.resumo && rf.resumo.drx;
          if (df && df.verbas) {
            resumoDrx.verbas = df.verbas;
            resumoDrx.perdidas = df.perdidas;
            resumoDrx.livreRestante = df.livreRestante;
            if (df.livreRestante < 0) aviso('ERRO', 'Danger Rating X: na criação (foto do chargen), a verba livre não cobriu o que passou das outras verbas e as compras dela; faltaram ' + -df.livreRestante + '.');
          }
        } catch (e) {
          reservado = null;
        }
      }
      if (reservado == null) reservado = sobraDasVerbasDrx(resumoDrx);
      resumoDrx.sobraDaCriacao = reservado;
      if (!seteDias) {
        resumoDrx.reservado = reservado;
        resumoDrx.livreAgora = saldo - reservado;
        if (saldo >= 0 && saldo < reservado) aviso('ERRO', 'Danger Rating X: a sobra da criação (' + reservado + ') só pode ser usada depois de 7 dias (' + resumoDrx.esperaHoras + ' horas), e os gastos depois do chargen já usam ' + (reservado - saldo) + ' dela. Marque "Acabaram os 7 dias" no Caderno quando o prazo passar.');
      }
    } else if (seteDias) aviso('AVISO', 'Danger Rating X: os 7 dias contam do fim do chargen; marque "Chargen encerrado" no Caderno antes.');
  }
  const dividas = saldo < 0;
  if (dividas) aviso('ERRO', 'Saldo final negativo (' + saldo + '): com dívida não há compras.');
  // Power Swap para tier X, Y ou Z: o documento aceita "assuming that you have enough IMG".
  {
    const imgSwap = blocos.flatMap((b) => b.linhas).filter((l) => l.swap && (l.custoImg || 0) > 0);
    if (imgSwap.length && imgGanhos - imgGastos < 0) aviso('ERRO', 'Power Swap para tier ' + imgSwap.map((l) => l.swap.para).join(', ') + ': faltam ' + (imgGastos - imgGanhos) + ' IMG (o poder de tier imaginário pede IMG suficiente).');
  }

  // --- Avisos derivados
  if (naoConfirmadas.has('precoPorTier')) {
    const afetados = [];
    for (const l of companions) if (l.entrada === 'compra' && !ehTierImaginario(l.tier)) afetados.push(l.nome);
    const orig = (linhasPorCat.get('origens') || []).find((l) => l.companion);
    if (orig) afetados.unshift(orig.companion.nome);
    const aviso_ = (eco.precoPorTier && eco.precoPorTier.aviso) || '';
    const lista_ = eco.precoPorTier && eco.precoPorTier.tier ? Object.values(eco.precoPorTier.tier).join(', ') : '';
    avisos.push({
      etiqueta: 'NÃO CONFIRMADO',
      texto:
        'Preço por tier (' + lista_ + '): a tabela do documento é uma imagem e não vem no texto exportado.' +
        (afetados.length ? ' Afeta: ' + afetados.join(', ') + '.' : ''),
    });
    naoConfirmadas.delete('precoPorTier');
    void aviso_;
  }
  for (const nome of naoConfirmadas.keys()) {
    avisos.push({
      etiqueta: 'NÃO CONFIRMADO',
      texto: nome + ': custo ou requisito vieram da referência sem conferência no documento (ver docs/pendencias-de-dados.md).',
    });
  }
  for (const [id, nomes] of regrasUsadas) {
    const r = REGRAS_ESPECIAIS[id];
    if (!r) {
      avisos.push({ etiqueta: 'NÃO IMPLEMENTADA', texto: id + ': regra desconhecida do motor. Afeta: ' + [...nomes].join(', ') + '.' });
    } else if (!r.implementada) {
      avisos.push({ etiqueta: 'NÃO IMPLEMENTADA', texto: r.titulo + ': ' + r.aviso + ' Afeta: ' + [...nomes].join(', ') + '.' });
    }
  }
  // ordem fixa das etiquetas
  const ordemEtiqueta = { ERRO: 0, 'NÃO CONFIRMADO': 1, 'NÃO IMPLEMENTADA': 2, AVISO: 3 };
  avisos.forEach((a, i) => (a.__i = i));
  avisos.sort((a, b) => ordemEtiqueta[a.etiqueta] - ordemEtiqueta[b.etiqueta] || a.__i - b.__i);
  avisos.forEach((a) => delete a.__i);

  // Tempest Jewelry: joias por dia e estoque. A outra metade da Couple's Account (ou a companion do contrato no DR X)
  // conta como você para "including yourself".
  const linhaParceiraDrx = modoDrx ? companions.find((l) => l.entrada === 'drx') : null;
  const parceiroTempest = linhaParceiraDrx
    ? { nome: linhaParceiraDrx.nome || '' }
    : temCouple && !modoDrx
      ? { nome: (estado.origemParceiro && String(estado.origemParceiro.nome || '').trim()) || '' }
      : null;
  const tempest = contadorTempest(contagem, companions, estado.tempest, parceiroTempest, nomeDoContractor(estado), formasDeBinding(contagem, ix));
  const posseObj = {};
  for (const [id, n] of contagem) if (n > 0) posseObj[id] = n;
  // Para o cartão do Talent Sharing: os Talents que o contractor tem (e Sticky Fingers, como Tantric Talent) e os que
  // já são compartilhados de graça.
  const talentsDoContractor = (ix.porCategoria.get('talents') || []).filter((o) => contagem.get(o.id) > 0).map((o) => ({ id: o.id, nome: o.nome }));
  if (contagem.get(ID_STICKY_FINGERS) > 0) talentsDoContractor.push({ id: ID_STICKY_FINGERS, nome: NOME_TANTRIC });
  // Tier atual (Pessoas e tags) do contractor e do parceiro da Couple's Account: o tier efetivo no passo 3, só para
  // mostrar. Pela regra, o desconto por arquétipo e os Defense Rebates usam o passo 1a e o PvP o passo 4, então
  // nenhum valor muda. A base é o passo 1a (tier informado ou o do personagem da origem, com os Waifu Perks).
  const tiersDosContractors = {};
  {
    const lo = (linhasPorCat.get('origens') || [])[0];
    const inf = estado.tierContractor !== undefined && estado.tierContractor !== '' && estado.tierContractor !== null ? normalizarTier(estado.tierContractor) : null;
    const baseOrigem = comPerksDaOrigem(inf != null ? inf : lo && lo.companion ? lo.companion.tier : null);
    // Com Power Swap, o passo 1a passa a ser o tier do poder novo. Um tier atual guardado abaixo dele era do poder
    // antigo e sai; sem tier atual guardado, o atual mostrado é o do poder novo.
    const base = swapDoContractor ? swapDoContractor.para : baseOrigem;
    const ordemT = (x) => (x === 'X' ? 11 : x === 'Y' ? 12 : x === 'Z' ? 13 : Number(x));
    let atual = tierAtualValido({ tierAtual: estado.tierAtualContractor }, base);
    if (swapDoContractor && (atual == null || ordemT(atual) < ordemT(base))) atual = base;
    tiersDosContractors.contractor = { base: base == null ? null : normalizarTier(base), atual, ...(swapDoContractor && baseOrigem != null ? { antesDoSwap: normalizarTier(baseOrigem) } : {}) };
    const lp = (linhasPorCat.get('origens-parceiro') || [])[0];
    if (lp && estado.origemParceiro) {
      const baseP = lp.tierFinal != null ? lp.tierFinal : lp.companion ? lp.companion.tier : null;
      const atualP = tierAtualValido(estado.origemParceiro, baseP);
      tiersDosContractors.parceiro = { base: baseP == null ? null : normalizarTier(baseP), atual: atualP };
      if (atualP != null) lp.tierAtual = atualP;
    }
  }
  const talentSharing = {
    talents: talentsDoContractor,
    gratis: [...partilhaGratis].map(([chave, v]) => ({ chave, nome: v.nome, de: v.de })),
  };
  return {
    posse: posseObj,
    talentSharing,
    porPessoa: porPessoaResumo,
    origemSlug,
    resumo: {
      contractor: estado.contractor || '',
      // Quem fica no lugar de "you" no texto da build: o personagem do Walk-In, senão o campo Contractor.
      contractorQuem: nomeDoContractor(estado),
      mundo: estado.mundo || '',
      condicao: estado.condicao || '',
      dr,
      drx: resumoDrx,
      intensity,
      intensityConta: it.conta,
      budgetInicial: budget,
      emprestimo,
      limiteEmprestimo: limite,
      arquetipos,
      tierContractor: estado.tierContractor === undefined || estado.tierContractor === null ? '' : String(estado.tierContractor),
      tiersDosContractors,
      chargenEncerrado: !!estado.chargenEncerrado,
      // Os 180 dias como contractor (Intensity Buybacks): só contam com o chargen encerrado.
      passaram180Dias: jaPassaram180Dias(estado),
      // Como os 180 dias passaram: marcados à mão (a caixinha) e/ou pelo Tempo de contrato (6 meses fechados).
      passaram180Marcado: estado.passaram180Dias === true && !!estado.chargenEncerrado,
      passaram180PeloContrato: passaram180PeloContrato(estado),
      mesesDeContrato: estado.chargenEncerrado ? Math.max(0, Math.trunc(Number(estado.mesesDeContrato) || 0)) : 0,
      mundosVisitados: mundosVisitados.map((m) => ({ mundo: String(m.mundo).trim(), condicao: String(m.condicao || '').trim(), dr: Number.isInteger(m.dr) ? m.dr : null })),
      // Onde o contractor está (botão "Estou aqui" do Caderno): indice 0 é o mundo inicial, n é mundosVisitados[n - 1].
      mundoAtual: mundoAtualDoEstado(estado, mundosVisitados),
      limiteEmprestimoAtual: limiteAtual,
      saldoDevedor: devedor,
      emprestimoNome: String(estado.emprestimoNome || '').trim(),
      emprestimosAbertos: emprestimosAbertos(estado, emprestimo, bonusEmprestado),
      bonusEmprestado,
      jurosPor30Dias: regraJ.taxa,
      // Juros todo mês (Interest Enforced) e o mês do empréstimo que está correndo: meses já fechados e o que foi
      // pago do principal desde o último fechamento (para a isenção de Loans).
      jurosTodoMes: regraJ.todoMes,
      regraDeJuros: regraJ,
      mesesDoEmprestimo: meses,
      pagoNoMes,
      mundosNovos,
      descontoArquetipo: { total: poolArquetipoInicial, sobra: poolArquetipo },
      equipe,
      ordemContractors: ordemDosContractors(estado),
      // Linha k do bloco Companions: { p } = estado.companions[p], { g } = a ganha g (missões, depois PvP).
      ordemCompanions,
      tempest,
      tagsPessoas: limparTagsPessoas(estado.tagsPessoas),
      pvp: estado.pvp && typeof estado.pvp === 'object' ? estado.pvp : null,
      // Contractor Salary: meses fechados no Caderno, salário e bônus das capturas.
      salario: resumoDoSalario(estadoBruto, dados),
    },
    intensity: { linhas: intensityLinhas, soma, conta: it.conta, base: it.base, valida: it.valida },
    blocos,
    ...(casa ? { casa } : {}),
    conferencia: {
      budgetInicial: budget == null ? 0 : budget,
      ...(casa && casa.mostrar ? { regrasDaCasa: casa.total } : {}),
      emprestimo: devedor,
      ganhos,
      gastos,
      saldoFinal: saldo,
      divida: dividas,
      img: { gastos: imgGastos, ganhos: imgGanhos, saldo: imgGanhos - imgGastos },
      // Capturas em andamento: o que elas vão render quando terminarem (fora do saldo e do IMG acima).
      emAndamento: capturasEmAndamento(companions),
    },
    avisos,
  };
}

// Reparte o desconto inteiro entre os itens (cada item entra com o piso do seu valor real;
// a sobra vai para o primeiro, e um corte do teto sai dos últimos).
export function distribuirDesconto(itens, totalInteiro) {
  const ints = itens.map((i) => ({ valor: Math.floor(i.real + 1e-9), motivo: i.motivo }));
  let soma = ints.reduce((a, i) => a + i.valor, 0);
  if (soma < totalInteiro && ints.length) {
    ints[0].valor += totalInteiro - soma;
    soma = totalInteiro;
  }
  for (let k = ints.length - 1; k >= 0 && soma > totalInteiro; k--) {
    const tira = Math.min(ints[k].valor, soma - totalInteiro);
    ints[k].valor -= tira;
    soma -= tira;
  }
  return ints.filter((i) => i.valor > 0);
}

function checarExclusoes(ops, ix, aviso, liberados = new Set()) {
  const ids = new Set(ops.map((o) => o.id));
  const grupos = new Map();
  const vistos = new Set();
  for (const o of ops) {
    for (const x of o.exclusoes || []) {
      if (ids.has(x)) {
        const par = [o.id, x].sort().join('|');
        if (vistos.has(par)) continue;
        vistos.add(par);
        const outro = ix.porId.get(x);
        aviso('ERRO', o.nome + ' e ' + (outro ? outro.nome : x) + ' não podem estar na mesma build.');
      }
    }
    if (o.grupoExclusivo && !liberados.has(o.grupoExclusivo)) {
      if (!grupos.has(o.grupoExclusivo)) grupos.set(o.grupoExclusivo, []);
      grupos.get(o.grupoExclusivo).push(o);
    }
  }
  for (const [g, os] of grupos) {
    if (os.length > 1) aviso('ERRO', os.map((o) => o.nome).join(' e ') + ' se excluem (grupo ' + g + '); só uma pode estar na build.');
  }
}
