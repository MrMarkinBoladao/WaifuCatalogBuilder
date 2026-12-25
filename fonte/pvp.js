// pvp.js — valores de PvP pelas regras de "Other Contractors" do Main Sourcebook oficial.
//
//  - PvP Asset Value: a soma dos preços de lista dos tiers efetivos do séquito depois do passo 4, mais os preços de
//    lista dos Scanned Rides como Patterns. Tier imaginário vale o câmbio do IMG (1 IMG = 1000 créditos).
//    Se só parte do séquito vai para a luta, só ela conta.
//  - PvP Credit Value: o PvP Asset Value total, mais os preços de lista dos Controls (Bindings, Lures e Other
//    Controls), dos Talents, dos perks de Sanctuaries & Strongholds e do primeiro nível de cada Defense.
//  - Invasão (Red Eye Orb, 100): o PvP Credit Value do alvo e o PvP Asset Value da sua força não diferem mais de 25%
//    (o maior não passa de 125% do menor). Quem vence leva 25% da soma do Asset Value de todas as forças fantasmas e
//    do Credit Value do defensor; se o lado defensor vence, o prêmio é dividido igualmente entre defensor e aliados.
//  - White Eye Orb (75): a força do aliado fica entre 80% do maior e 125% do menor valor (defensor e invasor).
//  - Arranged PvP: cada um aposta uma parte do PvP Credit Value (Casual 5%, Average 10%, Hardcore 15%; você é
//    Average), arredondada para o múltiplo de 5 mais perto. O orçamento de cada oponente é o seu PvP Credit Value vezes
//    o multiplicador da força (1 a 9), também arredondado para o múltiplo de 5. Quem vence leva todas as apostas mais
//    50% (arredondado para baixo). Em dívida não se entra em Arranged PvP.

import { normalizarNome, normalizarTier, ehTierImaginario, precoDoTier, tierComWaifuPerks, recompensasDeMissoes, recompensasDePvp } from './motor.js';

export const ORBS_PVP = {
  'servicos-e-missoes/green-eye-orb': { nome: 'Green Eye Orb', custo: 10 },
  'servicos-e-missoes/red-eye-orb': { nome: 'Red Eye Orb', custo: 100 },
  'servicos-e-missoes/white-eye-orb': { nome: 'White Eye Orb', custo: 75 },
  'servicos-e-missoes/blue-eye-orb': { nome: 'Blue Eye Orb', custo: 15 },
};
// A tabela de força do Arranged PvP é uma imagem no documento; estes multiplicadores são os do Interactive.
export const FORCA_PVP = [null, 1 / 3, 2 / 5, 1 / 2, 2 / 3, 1, 1.5, 2, 2.5, 3];
export const FORCA_PVP_TXT = [null, '×1/3', '×2/5', '×1/2', '×2/3', '×1', '×1,5', '×2', '×2,5', '×3'];
export const APOSTA_PVP = { casual: 0.05, average: 0.1, hardcore: 0.15 };
const CATEGORIAS_CONTROLE_PVP = ['bindings', 'lures', 'outros-controles'];

const multiploDe5 = (n) => Math.round(n / 5) * 5;

export function pvpPadrao() {
  return { contractor: true, tierContractor: null, fora: {}, tiers: {}, rides: 0 };
}

export function limparPvpEstado(p) {
  const r = pvpPadrao();
  if (!p || typeof p !== 'object') return r;
  r.contractor = p.contractor !== false;
  r.tierContractor = normalizarTier(p.tierContractor);
  for (const [k, v] of Object.entries(p.fora || {})) if (v) r.fora[k] = true;
  for (const [k, v] of Object.entries(p.tiers || {})) { const tn = normalizarTier(v); if (tn != null) r.tiers[k] = tn; }
  r.rides = Math.max(0, Math.trunc(Number(p.rides) || 0));
  return r;
}

// Preço de lista de um tier em créditos; tier imaginário pelo câmbio do IMG.
export function valorPvpDoTier(economia, tier) {
  const p = precoDoTier(economia, tier);
  if (!p) return 0;
  if (ehTierImaginario(normalizarTier(tier))) {
    const cambio = (economia.tiersImaginarios && economia.tiersImaginarios.creditosPorImg) || 1000;
    return p.img * cambio;
  }
  return p.creditos;
}

export function chaveMembroPvp(nome, vistas) {
  const base = 'm:' + normalizarNome(nome);
  const n = (vistas[base] = (vistas[base] || 0) + 1);
  return n > 1 ? base + '#' + n : base;
}

// Preço de lista de uma linha de compra, sem descontos; o que veio de graça conta pelo preço do catálogo.
function listaDaLinha(l) {
  if (l.lista > 0) return l.lista;
  const c = l.op && l.op.custo;
  const q = l.quantidade || 1;
  if (!c) return 0;
  if (c.tipo === 'fixo') return (c.valor || 0) * q;
  if (c.tipo === 'porCompra' && Array.isArray(c.valores)) return c.valores.slice(0, q).reduce((a, v) => a + (v || 0), 0);
  return 0;
}

// Primeiro nível de uma Defense.
function primeiroNivel(l) {
  const c = l.op && l.op.custo;
  if (c && c.tipo === 'porCompra' && Array.isArray(c.valores)) return c.valores[0] || 0;
  if (c && c.tipo === 'fixo') return c.valor || 0;
  return Math.round(listaDaLinha(l) / (l.quantidade || 1));
}

export function calcularValoresPvp(r, estado, dados) {
  const economia = dados.economia;
  const op = limparPvpEstado(estado.pvp);
  const membros = [];
  const blocoOrigem = r.blocos.find((b) => b.categoria === 'origens');
  const linhaOrigem = blocoOrigem && blocoOrigem.linhas[0];
  let tierC = normalizarTier(r.resumo.tierContractor);
  if (tierC == null && linhaOrigem && linhaOrigem.companion) tierC = normalizarTier(linhaOrigem.companion.tier);
  if (linhaOrigem && linhaOrigem.tierFinal != null) tierC = normalizarTier(linhaOrigem.tierFinal); // com os Waifu Perks da origem
  if (tierC == null) tierC = op.tierContractor;
  const tierCEf = op.tiers.contractor != null ? op.tiers.contractor : tierC;
  membros.push({
    chave: 'contractor', nome: estado.contractor || 'Contractor', tipo: 'contractor', tier1a: tierC, tier: tierCEf,
    conta: op.contractor && tierCEf != null, naForca: op.contractor && !op.fora.contractor, mexido: op.tiers.contractor != null,
  });
  const vistas = {};
  // O séquito todo: as companions da build e as ganhas em missão e em PvP (clones e capturas), na ordem do motor.
  const sequito = (estado.companions || []).concat(recompensasDeMissoes(estado).companions, recompensasDePvp(estado).companions);
  for (const cp of sequito) {
    if (!cp || !String(cp.nome || '').trim()) continue;
    const chave = chaveMembroPvp(cp.nome, vistas);
    const ativo = (cp.estado || 'no séquito') === 'no séquito' && cp.entrada !== 'yeet' && cp.entrada !== 'andamento';
    const tier1a = tierComWaifuPerks(cp, dados); // passo 1a: com os Waifu Perks
    const tier = op.tiers[chave] != null ? op.tiers[chave] : tier1a;
    membros.push({ chave, nome: cp.nome, tipo: cp.papel || 'companion', estado: cp.estado || 'no séquito', tier1a, tier, conta: ativo && tier != null, naForca: ativo && !op.fora[chave], mexido: op.tiers[chave] != null });
  }
  let ativoTotal = op.rides;
  let ativoForca = op.rides;
  let tierMax = 0;
  for (const m of membros) {
    m.valor = m.conta ? valorPvpDoTier(economia, m.tier) : 0;
    ativoTotal += m.valor;
    if (m.conta && m.naForca) {
      ativoForca += m.valor;
      const tn = ehTierImaginario(m.tier) ? 10 + 'XYZ'.indexOf(m.tier) + 1 : m.tier;
      if (tn > tierMax) tierMax = tn;
    }
  }
  const grupo = () => ({ itens: [], total: 0 });
  const controles = grupo();
  const talents = grupo();
  const santuarios = grupo();
  const defesas = grupo();
  const orbs = [];
  for (const b of r.blocos) {
    for (const l of b.linhas) {
      if (l.tipo !== 'opcao' || !l.op) continue;
      const cat = l.op.categoria;
      let g = null;
      let v = 0;
      if (CATEGORIAS_CONTROLE_PVP.includes(cat)) { g = controles; v = listaDaLinha(l); }
      else if (cat === 'talents') { g = talents; v = listaDaLinha(l); }
      else if (cat === 'sanctuaries-e-strongholds') { g = santuarios; v = listaDaLinha(l); }
      else if (cat === 'defenses') { g = defesas; v = primeiroNivel(l); }
      if (ORBS_PVP[l.op.id]) orbs.push(l.op.id);
      if (!g) continue;
      g.itens.push({ nome: l.nome, valor: v, quantidade: l.quantidade || 1 });
      g.total += v;
    }
  }
  const creditValue = ativoTotal + controles.total + talents.total + santuarios.total + defesas.total;
  const nahIdWin = (estado.intensity || []).includes('intensity/nah-id-win');
  return {
    op, membros, ativoTotal, ativoForca, tierMax, rides: op.rides,
    controles, talents, santuarios, defesas, creditValue,
    orbs, nahIdWin, saldo: r.conferencia.saldoFinal, divida: r.conferencia.saldoFinal < 0,
    semTierContractor: tierC == null,
  };
}

// Faixa de PvP Credit Value que um alvo de invasão pode ter para a sua força (o maior até 125% do menor).
export function faixaDeInvasao(ativoForca) {
  if (!(ativoForca > 0)) return null;
  return { min: Math.ceil(ativoForca / 1.25), max: Math.floor(ativoForca * 1.25) };
}

export function dentroDe25(a, b) {
  if (!(a > 0) || !(b > 0)) return false;
  return Math.max(a, b) <= Math.min(a, b) * 1.25;
}

// Prêmio da invasão: 25% da soma do Asset Value das forças fantasmas (invasor e aliados) e do Credit Value do defensor.
export function premioDeInvasao({ invasor, aliados, defensor, nAliados }) {
  const pote = Math.floor(0.25 * ((invasor || 0) + (aliados || 0) + (defensor || 0)));
  const n = Math.max(0, Math.min(3, Math.trunc(nAliados || 0)));
  return { pote, invasorLeva: pote, cadaDefensor: Math.floor(pote / (1 + n)) };
}

// Força que um aliado (White Eye Orb) pode levar: entre 80% do maior e 125% do menor valor.
export function faixaDeAliado(defensor, invasor) {
  if (!(defensor > 0) || !(invasor > 0)) return null;
  const maior = Math.max(defensor, invasor);
  const menor = Math.min(defensor, invasor);
  return { min: Math.ceil(maior * 0.8), max: Math.floor(menor * 1.25) };
}

// Arranged PvP: orçamento e aposta de cada oponente, a sua aposta e o prêmio.
export function partidaArranjada(creditValue, oponentes) {
  const suaAposta = multiploDe5(creditValue * APOSTA_PVP.average);
  const lista = (oponentes || []).slice(0, 11).map((o) => {
    const forca = Math.max(1, Math.min(9, Math.trunc(Number(o && o.forca)) || 5));
    const habilidade = APOSTA_PVP[o && o.habilidade] != null ? o.habilidade : 'average';
    const orcamento = multiploDe5(creditValue * FORCA_PVP[forca]);
    return { forca, habilidade, orcamento, aposta: multiploDe5(orcamento * APOSTA_PVP[habilidade]) };
  });
  const pote = suaAposta + lista.reduce((a, o) => a + o.aposta, 0);
  return { suaAposta, oponentes: lista, pote, premio: pote + Math.floor(pote * 0.5) };
}

// Diário de PvP: quanto cabe a você no prêmio de uma partida arranjada vencida. O pote (todas as apostas) mais 50%,
// arredondado para baixo, vai para o vencedor; um time vencedor divide igualmente.
export function premioDeArranjada(pote, vencedores = 1) {
  const p = Math.max(0, Math.trunc(Number(pote) || 0));
  const n = Math.max(1, Math.min(12, Math.trunc(Number(vencedores) || 1)));
  const total = p + Math.floor(p * 0.5);
  return { total, cada: Math.floor(total / n) };
}

// A sua aposta numa partida arranjada: você conta como Average (10% do PvP Credit Value, múltiplo de 5).
export function apostaDoContractor(creditValue) {
  return multiploDe5((Number(creditValue) || 0) * APOSTA_PVP.average);
}
