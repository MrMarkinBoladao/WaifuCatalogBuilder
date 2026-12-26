// Gerador de missões: monta a lista de missões disponíveis no app da Company a partir do mundo e da build, pelas
// regras de Missions do Main Sourcebook. Puro: sem DOM. A mesma semente dá sempre a mesma lista.
//
// Regras do documento que o gerador segue:
// - Fora do CHARGEN, até 9 missões disponíveis, menos durante uma invasão ativa. Até 3 aceitas ao mesmo tempo. Com pelo
//   menos uma vaga livre, a lista pode ser trocada até 3 vezes por dia. Quem você recusou ao aceitar a 3ª pode sumir.
// - Toda missão tem escopo, categoria, local, objetivo, recompensa e pelo menos uma condição; objetivos extras
//   aninhados (o app não diz qual é pista e qual é bônus).
// - Quick: 1 objetivo principal, 0-3 extras, teto de 100 créditos. Standard: 1-3 principais, 0-5 extras, teto de 500.
//   Grand: 1-10 principais, 0-20 extras, sem teto, só uma por vez.
// - Quick só em mundos que você já acessa (paralelos e mundos ligados contam); Open Exploration libera Quick em mundos
//   novos. Standard e Grand em qualquer mundo, com coordenadas ou transporte dados; o estado do mundo já vem definido
//   (Randomizer, World Variance e Universal Calibration não mexem). Limited Exploration: mundo novo só em missão
//   obrigatória de devedor. Devedor recebe missões obrigatórias, que seguem a regra de local de Standard e Grand.
// - Compra recomendada nunca passa do saldo na hora mais o valor dos objetivos que a missão exige.
// - Recompensa: créditos ou um item. Item do catálogo recusado vale 80% do preço. Standard ou Grand concluída num mundo
//   que você já acessa abre um mundo novo (Rainbow Bridge ou Exit Stage Left). Mantling dá templates, poderes e
//   heritages; perk de Heritage de missão não pula requisito. Templates continuam como recompensa com One Each e
//   No Templates.

import { indexarDados, normalizarNome, normalizarTier, precoDoTier, precoDaCompra, requisitoAtendido, bloqueiosDeIntensity, ID_TEMPLATE_I, ID_TEMPLATE_II, indiceDoMundoAtual } from './motor.js';

export const LIMITES_MISSAO = { disponiveis: 9, aceitas: 3, trocasPorDia: 3, teto: { quick: 100, standard: 500, grand: null } };

const MG_INT = {
  aberta: 'intensity/open-exploration',
  atrasada: 'intensity/delayed-exploration',
  limitada: 'intensity/limited-exploration',
  semBindings: 'intensity/no-bindings',
  semHeritages: 'intensity/heritages-banned',
  tempos: 'intensity/interesting-times',
  oneEach: 'intensity/one-each',
  semTemplates: 'intensity/no-templates',
  closer: 'intensity/closer-than-they-appear',
  brave: 'intensity/brave-new-worlds',
};
const MG_TIPOS_INVASAO = ['invadido', 'invasao', 'contra-invasao', 'aliado'];

// ---------------------------------------------------------------------------------------------------------------
// Sorteio com semente (mulberry32)

export function sorteadorDeMissoes(semente) {
  let a = (Math.trunc(Number(semente)) || 1) >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const s = {
    r,
    int: (min, max) => min + Math.floor(r() * (max - min + 1)),
    um: (lista) => (lista && lista.length ? lista[Math.floor(r() * lista.length)] : undefined),
    peso: (pares) => {
      const tot = pares.reduce((x, [, p]) => x + Math.max(0, p), 0);
      let v = r() * tot;
      for (const [k, p] of pares) { v -= Math.max(0, p); if (v < 0) return k; }
      return pares.length ? pares[pares.length - 1][0] : undefined;
    },
    alguns: (lista, n) => {
      const c = lista.slice();
      const out = [];
      while (c.length && out.length < n) out.push(c.splice(Math.floor(r() * c.length), 1)[0]);
      return out;
    },
  };
  return s;
}

const mgSemAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const mgTierNum = (t) => { const n = normalizarTier(t); return n === 'X' ? 11 : n === 'Y' ? 12 : n === 'Z' ? 13 : Number(n) || 0; };
const mgRotuloMundo = (m) => (m.condicao ? m.mundo + ' (' + m.condicao + ')' : m.mundo);
const mgRedondo = (v, passo) => Math.max(passo, Math.round(v / passo) * passo);

// ---------------------------------------------------------------------------------------------------------------
// Contexto: o que da build e da história importa para as missões

export function contextoDasMissoes(estado, resultado, dados) {
  const e = estado || {};
  const R = resultado || { posse: {}, conferencia: {}, resumo: {} };
  const ix = indexarDados(dados);
  const intensity = new Set(e.intensity || []);
  const inicial = { mundo: String(e.mundo || '').trim(), condicao: String(e.condicao || '').trim(), dr: Number.isInteger(e.dr) ? e.dr : 1 };
  const visitados = (e.mundosVisitados || []).filter((m) => m && String(m.mundo || '').trim())
    .map((m) => ({ mundo: String(m.mundo).trim(), condicao: String(m.condicao || '').trim(), dr: Number.isInteger(m.dr) ? m.dr : inicial.dr }));
  const acessiveis = [];
  for (const m of [inicial].concat(visitados)) {
    if (!m.mundo) continue;
    const k = mgSemAcento(m.mundo) + '|' + mgSemAcento(m.condicao);
    const ja = acessiveis.findIndex((x) => x.chave === k);
    if (ja >= 0) acessiveis.splice(ja, 1);
    acessiveis.push({ ...m, chave: k });
  }
  // O mundo atual é o que o contractor marcou com "Estou aqui" no Caderno; sem marca (saves antigos), o último aberto.
  let atual = acessiveis.length ? acessiveis[acessiveis.length - 1] : null;
  if (Number.isInteger(e.mundoAtual) && indiceDoMundoAtual(e) === e.mundoAtual) {
    const m = e.mundoAtual === 0 ? inicial : e.mundosVisitados[e.mundoAtual - 1];
    const k = m && String(m.mundo || '').trim() ? mgSemAcento(String(m.mundo).trim()) + '|' + mgSemAcento(String(m.condicao || '').trim()) : null;
    const achado = k && acessiveis.find((x) => x.chave === k);
    if (achado) atual = achado;
  }
  const drMaximo = Math.max(inicial.dr, ...visitados.map((m) => m.dr));
  // Séquito: companions no séquito, e as ganhas em missões e lutas que ninguém recusou.
  const sequito = [];
  const poe = (c) => {
    if (!c || !String(c.nome || '').trim()) return;
    if ((c.estado || 'no séquito') !== 'no séquito' || c.recusado) return;
    if (sequito.some((x) => normalizarNome(x.nome) === normalizarNome(c.nome))) return;
    sequito.push({ nome: String(c.nome).trim(), obra: String(c.obra || '').trim(), tier: normalizarTier(c.tier) });
  };
  (e.companions || []).forEach(poe);
  for (const m of e.missoes || []) if ((m.situacao || 'concluida') === 'concluida') for (const it of m.itens || []) if (it && it.tipo === 'companion') poe(it);
  for (const b of e.batalhasPvp || []) if (b.resultado === 'vitoria') for (const it of b.itens || []) if (it && it.tipo === 'companion') poe(it);
  const tierMaximo = sequito.reduce((x, c) => Math.max(x, mgTierNum(c.tier)), 0);
  const posse = R.posse || {};
  const idsComprados = Object.keys(posse).filter((id) => posse[id] > 0);
  const missoes = (e.missoes || []).filter((m) => m && String(m.nome || '').trim());
  const aceitas = missoes.filter((m) => m.situacao === 'andamento');
  const saldo = Number((R.conferencia || {}).saldoFinal) || 0;
  return {
    chargenEncerrado: !!e.chargenEncerrado,
    invasaoAtiva: (e.batalhasPvp || []).some((b) => b && b.resultado === 'andamento' && MG_TIPOS_INVASAO.includes(b.tipo)),
    saldo,
    divida: saldo < 0,
    intensity,
    acessiveis,
    atual,
    noMundoInicial: !visitados.length,
    drMaximo,
    sequito,
    tierMaximo,
    contractor: String((R.resumo && R.resumo.contractorQuem) || e.contractor || '').trim(),
    posse,
    idsComprados: new Set(idsComprados),
    bloqueios: bloqueiosDeIntensity([...intensity], ix, idsComprados),
    aceitas: aceitas.length,
    // Ganchos da história para missões ligadas à build: missões passadas, adversários de PvP, Talents e Heritages.
    passadas: missoes.filter((m) => (m.situacao || 'concluida') !== 'andamento' && String(m.local || '').trim()).map((m) => ({ nome: String(m.nome).trim(), local: String(m.local).trim(), falhou: m.situacao === 'falhou' })),
    oponentes: [...new Set((e.batalhasPvp || []).map((b) => String((b && b.oponente) || '').trim()).filter(Boolean))],
    talentos: idsComprados.filter((id) => id.startsWith('talents/')).map((id) => (ix.porId.get(id) || {}).nome).filter(Boolean),
    arvores: [...new Set(idsComprados.filter((id) => id.startsWith('heritages/')).map((id) => (ix.porId.get(id) || {}).grupo).filter((g) => g && g !== 'heritages-raiz'))],
    grandAberta: aceitas.some((m) => m.escopo === 'grand'),
    nomesUsados: new Set(missoes.map((m) => normalizarNome(m.nome))),
    resultado: R,
    dados,
    ix,
    banco: dados && dados.banco && Array.isArray(dados.banco.personagens) ? dados.banco : null,
    mundos: dados && dados.mundos && Array.isArray(dados.mundos.mundos) ? dados.mundos.mundos : [],
  };
}

// O que o app deixa fazer agora: se há lista, quantas vagas e quantas trocas restam.
export function situacaoDasMissoes(ctx, quadro) {
  const q = quadro && typeof quadro === 'object' ? quadro : {};
  const motivo = !ctx.chargenEncerrado ? 'chargen' : ctx.invasaoAtiva ? 'invasao' : null;
  const vagas = Math.max(0, LIMITES_MISSAO.aceitas - ctx.aceitas);
  const trocas = Math.max(0, Math.trunc(Number(q.trocas) || 0));
  const trocasRestantes = Math.max(0, LIMITES_MISSAO.trocasPorDia - trocas);
  return { pode: !motivo, motivo, vagas, trocas, trocasRestantes, podeTrocar: !motivo && vagas > 0 && trocasRestantes > 0, grandAberta: ctx.grandAberta };
}

// Se a oferta pode ser aceita agora (vaga livre, uma Grand por vez).
export function podeAceitarOferta(ctx, oferta) {
  if (!ctx.chargenEncerrado || ctx.invasaoAtiva) return { ok: false, motivo: ctx.chargenEncerrado ? 'invasao' : 'chargen' };
  if (ctx.aceitas >= LIMITES_MISSAO.aceitas) return { ok: false, motivo: 'cheio' };
  if (oferta && oferta.escopo === 'grand' && ctx.grandAberta) return { ok: false, motivo: 'grand' };
  return { ok: true, motivo: null };
}

// ---------------------------------------------------------------------------------------------------------------
// Textos (português e inglês). {x} é trocado pelo valor; os nomes de obra e personagem ficam como estão.

const MG_TXT = {
  pt: {
    titulos: {
      Interventions: ['O coração de {alvo}', 'Salvar {alvo}', 'O destino de {alvo}', 'Um favor para {alvo}'],
      Diversions: ['Outro rumo para {mundo}', 'Virada em {mundo}', 'A história que {mundo} não contou'],
      Retrievals: ['Encomenda em {mundo}', 'Busca em {mundo}', 'Entrega especial'],
      Incursions: ['Fronteira: {obra2} em {mundo}', 'Quando {obra2} chegou'],
      Mantling: ['O manto de {entidade}', 'No lugar de {entidade}'],
      'Challenge Runs': ['Desafio em {mundo}', 'Aposta do cliente'],
      'Contractor Requests': ['Pedido de {cliente}', '{cliente} pede ajuda'],
      Other: ['Trabalho estranho em {mundo}', 'Serviço fora do comum'],
    },
    obj: {
      Interventions: [
        { t: 'Curar o coração partido de {alvo}.' },
        { t: 'Ajudar {alvo} a se recuperar de um trauma recente.' },
        { t: 'Impedir o acontecimento que marcaria {alvo} para sempre.' },
        { t: 'Eliminar {alvo}.', mata: true, raro: true },
        { t: 'Capturar todos os interesses amorosos canônicos de {alvo} e contar a {alvo} que agora são seus.', captura: true },
        { t: 'Ajudar o grupo de {alvo} a {meta}.' },
        { t: 'Convencer {alvo} a largar o caminho que leva ao pior final da obra.' },
        { t: 'Reunir {alvo} com alguém que a obra separou para sempre.' },
        { t: 'Proteger {alvo} até o fim do arco atual de {mundo}.' },
        { t: 'Fazer {alvo} confessar o que sente a quem importa.' },
      ],
      Diversions: [
        { t: 'Derrotar {alvo} em {conflito}.' },
        { t: 'Ajudar o vilão do arco atual de {mundo} a vencer.' },
        { t: 'Levar {populacao} para um novo lar seguro.' },
        { t: 'Defender {alvo} de {ameaca}.' },
        { t: 'Virar o arco atual de {mundo} em {genero}.' },
        { t: 'Explorar um lugar de {mundo} que a obra deixou de lado e contar ao cliente o que existe lá.' },
        { t: 'Salvar uma personagem que a obra matou cedo demais e ver o que muda em {mundo}.' },
        { t: 'Fazer duas facções inimigas de {mundo} lutarem do mesmo lado por um arco.' },
        { t: 'Impedir a grande tragédia do arco atual de {mundo}.' },
      ],
      Retrievals: [
        { t: 'Achar e obter {objeto}.' },
        { t: 'Achar e trazer {alvo} até o cliente.' },
        { t: 'Achar e obter {veiculo}.' },
        { t: 'Achar {lugar} e obter {objeto} lá dentro.' },
        { t: 'Achar e obter um exemplar de {raca}.' },
        { t: 'Achar e obter {conhecimento}.' },
        { t: 'Aprender e entregar ao cliente a técnica mais famosa de {alvo}.' },
        { t: 'Recuperar {objeto} roubado de {alvo} e devolver ao cliente, não a {alvo}.' },
        { t: 'Mapear {lugar} inteiro para o cliente.' },
      ],
      Incursions: [
        { t: 'Proteger {mundo} da invasão vinda de {obra2}.' },
        { t: 'Proteger a cidade principal de {mundo} dos invasores de {obra2}.' },
        { t: 'Proteger os invasores de {obra2} que ficaram presos em {mundo}.' },
        { t: 'Destruir a força invasora de {obra2}.', mata: true },
        { t: 'Fazer a paz entre {mundo} e os invasores de {obra2}.' },
      ],
      Mantling: [
        { t: 'Mover-se como {entidade}: viver uma semana seguindo o código de {entidade}.' },
        { t: 'Agir como {entidade}: repetir um feito famoso de {entidade} diante de testemunhas.' },
        { t: 'Ser como {entidade}: fazer o povo de {mundo} reconhecer em você o legado de {entidade}.' },
        { t: 'Vestir-se, falar e lutar como {entidade} durante um mês sem ninguém desconfiar.' },
        { t: 'Vencer um rival de {entidade} do jeito que {entidade} venceria.' },
      ],
      'Challenge Runs': [
        { t: 'Atravessar {lugar} de ponta a ponta sem voltar para descansar.' },
        { t: 'Vencer {alvo} num desafio escolhido pelo cliente.' },
        { t: 'Sobreviver 72 horas no lugar mais perigoso de {mundo}.' },
        { t: 'Fechar o arco atual de {mundo} mais rápido que o recorde do cliente.' },
        { t: 'Passar uma semana em {mundo} sem gastar nenhum crédito nem usar nada da Company.' },
        { t: 'Ganhar o respeito de {alvo} sem lutar.' },
      ],
      'Contractor Requests': [
        { t: 'Treinar durante uma semana o séquito de {cliente}, outro contractor.' },
        { t: 'Fazer uma luta de treino contra o séquito de {cliente}, outro contractor.' },
        { t: 'Ajudar {cliente}, outro contractor, com um problema em {mundo} que não dá para resolver sozinho.' },
        { t: 'Escoltar a companion recém-comprada de {cliente}, outro contractor, até a base em {mundo}.' },
      ],
      Other: [
        { t: 'Abrir um café em {mundo} e mantê-lo aberto por um mês.' },
        { t: 'Organizar um festival em {mundo} que reúna grupos rivais.' },
        { t: 'Catalogar a fauna e a flora {deLugar} para o arquivo da Company.' },
        { t: 'Estrelar um filme, peça ou show em {mundo} que vire sucesso local.' },
        { t: 'Entregar uma carta da Company a {alvo} e trazer a resposta.' },
        { t: 'Cozinhar o prato mais famoso de {mundo} para um cliente exigente.' },
      ],
    },
    extras: [
      'Ganhar a confiança de {alvo2}.', 'Ninguém do séquito sair ferido.', 'Terminar antes do prazo do cliente.',
      'Falar com {alvo2}, que sabe por onde começar.', 'Achar o mapa antigo escondido {emLugar}.', 'Recuperar a carta perdida de {alvo2}.',
      'Não deixar {alvo2} descobrir quem mandou você.', 'Trazer uma lembrança {deLugar} para o cliente.', 'Descobrir quem mais quer o mesmo alvo.',
      'Salvar os civis presos no caminho.', 'Deixar {alvo2} em dívida com você.', 'Anotar tudo o que achar de estranho em {mundo}.',
    ],
    cond: {
      'sem-rastro': 'Sem rastro: nada de capturas, mortes ou ser visto.',
      'sem-voce': 'Sem envolvimento pessoal: o séquito faz tudo.',
      'so-voce': 'Se quer bem feito, faça você mesmo: o séquito não pode ajudar.',
      forage: 'Coleta: só capturas feitas no local podem ajudar.',
      desligado: '{perk} fica desligado por padrão; usar dá penalidade, até a falha da missão.',
      nerf: 'Nerf: todo o séquito limitado a tier {tier} em {mundo}.',
      contexto: 'Contexto interno: só poderes e tecnologia nativos de {mundo}.',
      'tempo-duro': 'Prazo fixo: terminar em até {tempo}.',
      'tempo-certo': 'Hora marcada: terminar {quando}.',
      'tempo-suave': 'Corrida: terminar {rival}.',
      surpresa: 'Surpresa: pelo menos uma complicação extra vai aparecer no meio.',
      divida: 'Obrigatória enquanto você estiver em dívida; falhar traz penalidade extra.',
    },
    tempos: { quick: ['24 horas', '3 dias'], standard: ['2 semanas', '1 mês'], grand: ['6 meses', '1 ano'] },
    quando: ['na próxima lua cheia', 'na noite do festival local', 'no dia da coroação', 'quando o eclipse começar'],
    rival: ['antes de outro contractor que pegou a mesma missão', 'antes da facção rival', 'antes do grupo de heróis local'],
    metas: ['tomar o controle da cidade', 'vencer a guerra em curso', 'recuperar o território perdido', 'derrubar o líder corrupto'],
    conflitos: ['um duelo público', 'uma guerra aberta', 'uma disputa política', 'um torneio', 'uma batalha de inteligência'],
    ameacas: ['um assassino contratado', 'uma horda de monstros', 'uma conspiração da nobreza', 'um culto que quer sacrificá-la'],
    generos: ['comédia romântica', 'terror', 'slice of life', 'épico de guerra', 'mistério policial'],
    populacoes: ['os refugiados da última guerra', 'uma vila ameaçada', 'uma tribo expulsa das terras dela'],
    objetos: ['um artefato perdido', 'uma relíquia selada', 'um diário que reescreve o passado', 'uma arma lendária', 'uma semente de um mundo morto'],
    veiculos: ['uma nave abandonada', 'um navio-fantasma', 'um mecha experimental', 'uma carruagem encantada'],
    lugares: [['as ruínas esquecidas', 'nas ruínas esquecidas', 'das ruínas esquecidas'], ['a masmorra mais funda', 'na masmorra mais funda', 'da masmorra mais funda'], ['a fortaleza do inimigo', 'na fortaleza do inimigo', 'da fortaleza do inimigo'], ['o bairro proibido', 'no bairro proibido', 'do bairro proibido'], ['a floresta sem mapa', 'na floresta sem mapa', 'da floresta sem mapa']],
    racas: ['uma criatura rara de {mundo}', 'uma raça que se acha extinta', 'um espírito local'],
    conhecimentos: ['o segredo que a obra nunca explicou', 'a receita de um feitiço proibido', 'os planos da facção mais forte'],
    figurantes: ['a líder local', 'o herdeiro do trono', 'a cientista desaparecida', 'o capitão da guarda', 'a sacerdotisa do templo'],
    clientes: ['Lótus', 'Corvo', 'Âncora', 'Sakura', 'Brasa', 'Nébula'],
    entidades: ['o Rei Demônio', 'a deusa da guerra', 'o herói lendário', 'o dragão ancião'],
    ganchos: {
      companion: {
        titulos: ['Volta para casa: {comp}', 'O passado de {comp}', 'Contas antigas de {comp}'],
        obj: ['Levar {comp} de volta a {mundo} para resolver uma pendência do passado.', 'Proteger as pessoas que {comp} deixou para trás em {mundo}.', 'Ajudar {comp} a encarar {alvo}, que ainda tem contas a acertar.', 'Fazer {comp} se despedir direito de quem ficou em {mundo}.', 'Impedir que o pior final da história de {comp} aconteça nesta versão de {mundo}.'],
      },
      sequencia: {
        titulos: ['Depois de “{missao}”', 'O eco de “{missao}”'],
        tituloFalha: ['Segunda chance: {missao}', 'O que sobrou de “{missao}”'],
        obj: ['Lidar com o que mudou em {mundo} depois de “{missao}”.', 'Proteger o que você conquistou em “{missao}” de quem quer desfazer tudo.', 'Descobrir quem está se aproveitando do que aconteceu em “{missao}”.'],
        objFalha: ['Terminar o que ficou pela metade em “{missao}”.', 'Consertar o estrago que sobrou de “{missao}”.', 'Achar quem fez “{missao}” dar errado e acertar as contas.'],
      },
      pvp: {
        titulos: ['Revanche amistosa com {cliente}', '{cliente} chama de novo'],
        obj: ['Fazer uma luta de treino contra o séquito de {cliente}, que você já enfrentou.', 'Ajudar {cliente}, seu antigo adversário, com um problema em {mundo}.', 'Treinar o séquito de {cliente} para a próxima invasão que vier.', 'Escoltar {cliente} por {lugar} sem que ninguém saiba da trégua.'],
      },
      talento: {
        titulos: ['Só no {talento}', 'Desafio do {talento}'],
        obj: ['Vencer o maior torneio de {mundo} usando só o que o {talento} te dá.', 'Provar ao cliente, num desafio em {mundo}, que o {talento} vale mais que qualquer poder.', 'Ensinar a alguém de {mundo} o que o {talento} te ensinou, até ganhar dele uma vez.'],
      },
      arvore: {
        entidades: { 'heritages-dragon': 'um dragão ancião', 'heritages-lunarian': 'a corte da Lua', 'heritages-machina': 'uma máquina divina', 'heritages-theos': 'um deus esquecido' },
      },
    },
    alvoGenerico: 'uma figura importante de {mundo}',
    mundoAtual: 'o seu mundo atual',
  },
  en: {
    titulos: {
      Interventions: ['The heart of {alvo}', 'Saving {alvo}', 'The fate of {alvo}', 'A favor for {alvo}'],
      Diversions: ['A new course for {mundo}', 'Twist in {mundo}', 'The story {mundo} never told'],
      Retrievals: ['Delivery in {mundo}', 'Search in {mundo}', 'Special delivery'],
      Incursions: ['Frontier: {obra2} in {mundo}', 'When {obra2} arrived'],
      Mantling: ['The mantle of {entidade}', 'In the place of {entidade}'],
      'Challenge Runs': ['Challenge in {mundo}', "The client's bet"],
      'Contractor Requests': ["Contractor {cliente}'s request", 'Contractor {cliente} needs help'],
      Other: ['Odd job in {mundo}', 'Unusual service'],
    },
    obj: {
      Interventions: [
        { t: "Fix {alvo}'s broken heart." },
        { t: 'Help {alvo} heal from a recent trauma.' },
        { t: 'Prevent the event that would scar {alvo} for life.' },
        { t: 'Kill {alvo}.', mata: true, raro: true },
        { t: "Capture all canon love interests of {alvo}. Let {alvo} know you've enslaved them.", captura: true },
        { t: "Help {alvo}'s faction {meta}." },
        { t: "Convince {alvo} to leave the path that leads to the work's worst ending." },
        { t: 'Reunite {alvo} with someone the work separated for good.' },
        { t: 'Protect {alvo} until the end of the current arc of {mundo}.' },
        { t: 'Get {alvo} to confess their feelings to the one who matters.' },
      ],
      Diversions: [
        { t: 'Defeat {alvo} in {conflito}.' },
        { t: "Help the current arc's antagonist in {mundo} win." },
        { t: 'Resettle {populacao} to a suitable new home.' },
        { t: 'Defend {alvo} against {ameaca}.' },
        { t: 'Twist the current arc of {mundo} into {genero}.' },
        { t: 'Explore a place in {mundo} that the work left behind and tell the client what is there.' },
        { t: 'Save a character the work killed too early and see what changes in {mundo}.' },
        { t: 'Make two enemy factions of {mundo} fight on the same side for an arc.' },
        { t: 'Stop the great tragedy of the current arc of {mundo}.' },
      ],
      Retrievals: [
        { t: 'Find and obtain {objeto}.' },
        { t: 'Find and bring {alvo} to the client.' },
        { t: 'Find and obtain {veiculo}.' },
        { t: 'Find {lugar} and obtain {objeto} within.' },
        { t: 'Find and obtain a specimen of {raca}.' },
        { t: 'Find and obtain {conhecimento}.' },
        { t: "Learn {alvo}'s most famous technique and deliver it to the client." },
        { t: 'Recover {objeto} stolen from {alvo} and hand it to the client, not to {alvo}.' },
        { t: 'Map all of {lugar} for the client.' },
      ],
      Incursions: [
        { t: 'Protect {mundo} from the invasion coming from {obra2}.' },
        { t: "Protect {mundo}'s main city from the invaders from {obra2}." },
        { t: 'Protect the invaders from {obra2} stranded in {mundo}.' },
        { t: 'Destroy the invading force from {obra2}.', mata: true },
        { t: 'Make peace between {mundo} and the invaders from {obra2}.' },
      ],
      Mantling: [
        { t: "Move like {entidade}: live a week by {entidade}'s code." },
        { t: 'Act like {entidade}: repeat a famous feat of {entidade} in front of witnesses.' },
        { t: 'Be like {entidade}: make the people of {mundo} recognize you as the heir of {entidade}.' },
        { t: 'Dress, speak and fight like {entidade} for a month without anyone suspecting.' },
        { t: 'Beat a rival of {entidade} the way {entidade} would.' },
      ],
      'Challenge Runs': [
        { t: 'Cross {lugar} end to end without going back to rest.' },
        { t: 'Beat {alvo} in a challenge picked by the client.' },
        { t: 'Survive 72 hours in the most dangerous place in {mundo}.' },
        { t: "Finish the current arc of {mundo} faster than the client's record." },
        { t: 'Spend a week in {mundo} without spending credits or using anything from the Company.' },
        { t: "Earn {alvo}'s respect without fighting." },
      ],
      'Contractor Requests': [
        { t: "Train contractor {cliente}'s retinue for a week." },
        { t: "Spar against contractor {cliente}'s retinue." },
        { t: "Help contractor {cliente} with a problem in {mundo} they can't handle alone." },
        { t: "Escort contractor {cliente}'s newly bought companion to their base in {mundo}." },
      ],
      Other: [
        { t: 'Open a café in {mundo} and keep it running for a month.' },
        { t: 'Organize a festival in {mundo} that brings rival groups together.' },
        { t: "Catalog the fauna and flora {deLugar} for the Company's archive." },
        { t: 'Star in a film, play or show in {mundo} that becomes a local hit.' },
        { t: 'Deliver a Company letter to {alvo} and bring back the answer.' },
        { t: 'Cook the most famous dish of {mundo} for a picky client.' },
      ],
    },
    extras: [
      "Earn {alvo2}'s trust.", 'Nobody in the retinue gets hurt.', "Finish before the client's deadline.",
      'Talk to {alvo2}, who knows where to start.', 'Find the old map hidden {emLugar}.', "Recover {alvo2}'s lost letter.",
      "Don't let {alvo2} find out who sent you.", 'Bring the client a keepsake {deLugar}.', 'Find out who else wants the same target.',
      'Save the civilians caught in the way.', 'Leave {alvo2} owing you a favor.', 'Write down everything strange you find in {mundo}.',
    ],
    cond: {
      'sem-rastro': 'Leave no trace. No captures, no kills, and no detection allowed.',
      'sem-voce': 'No personal involvement. Your retinue must do everything.',
      'so-voce': "If you want it done right, do it yourself. Your retinue can't help.",
      forage: 'Forage: Only local captures may help.',
      desligado: '{perk} is disabled by default, and use of it results in a penalty up to and including mission failure.',
      nerf: 'Nerf: All retinue members limited to tier {tier} while in {mundo}.',
      contexto: 'Inside Context: Use only powers/technology native to {mundo}.',
      'tempo-duro': 'Time Limit, hard: must be completed within {tempo}.',
      'tempo-certo': 'Time Limit, specific: must complete {quando}.',
      'tempo-suave': 'Time Limit, soft: you must complete it {rival}.',
      surpresa: 'Surprise: At least one additional complication may arise part-way through.',
      divida: 'Mandatory while you are in debt; failure brings additional penalties.',
    },
    tempos: { quick: ['24 hours', '3 days'], standard: ['2 weeks', '1 month'], grand: ['6 months', '1 year'] },
    quando: ['at the next full moon', 'on the night of the local festival', 'on coronation day', 'when the eclipse begins'],
    rival: ['before another contractor who took the same mission', 'before the rival faction', 'before the local hero team'],
    metas: ['take control of the city', 'win the ongoing war', 'reclaim lost territory', 'topple the corrupt leader'],
    conflitos: ['a public duel', 'open war', 'a political contest', 'a tournament', 'a battle of wits'],
    ameacas: ['a hired assassin', 'a monster horde', 'a noble conspiracy', 'a cult that wants to sacrifice them'],
    generos: ['a romantic comedy', 'horror', 'slice of life', 'a war epic', 'a detective mystery'],
    populacoes: ['the refugees of the last war', 'a threatened village', 'a tribe driven from its land'],
    objetos: ['a lost artifact', 'a sealed relic', 'a diary that rewrites the past', 'a legendary weapon', 'a seed from a dead world'],
    veiculos: ['an abandoned starship', 'a ghost ship', 'an experimental mecha', 'an enchanted carriage'],
    lugares: [['the forgotten ruins', 'in the forgotten ruins', 'from the forgotten ruins'], ['the deepest dungeon', 'in the deepest dungeon', 'from the deepest dungeon'], ["the enemy's fortress", "in the enemy's fortress", "from the enemy's fortress"], ['the forbidden district', 'in the forbidden district', 'from the forbidden district'], ['the unmapped forest', 'in the unmapped forest', 'from the unmapped forest']],
    racas: ['a rare creature of {mundo}', 'a race thought extinct', 'a local spirit'],
    conhecimentos: ['the secret the work never explained', 'the recipe for a forbidden spell', "the strongest faction's plans"],
    figurantes: ['the local leader', 'the heir to the throne', 'the missing scientist', 'the captain of the guard', 'the temple priestess'],
    clientes: ['Lotus', 'Raven', 'Anchor', 'Sakura', 'Ember', 'Nebula'],
    entidades: ['the Demon King', 'the war goddess', 'the legendary hero', 'the elder dragon'],
    ganchos: {
      companion: {
        titulos: ['Homecoming: {comp}', "{comp}'s past", "{comp}'s old debts"],
        obj: ['Take {comp} back to {mundo} to settle unfinished business.', '{comp} left people behind in {mundo}: protect them.', 'Help {comp} face {alvo}, who still has a score to settle.', 'Let {comp} say a proper goodbye to the people of {mundo}.', "Stop the worst ending of {comp}'s story from happening in this version of {mundo}."],
      },
      sequencia: {
        titulos: ['After “{missao}”', 'Echoes of “{missao}”'],
        tituloFalha: ['Second chance: {missao}', 'What was left of “{missao}”'],
        obj: ['Deal with what changed in {mundo} after “{missao}”.', 'Protect what you won in “{missao}” from those who want to undo it.', 'Find out who is profiting from what happened in “{missao}”.'],
        objFalha: ['Finish what was left undone in “{missao}”.', 'Fix the damage left over from “{missao}”.', 'Find who made “{missao}” go wrong and settle the score.'],
      },
      pvp: {
        titulos: ['Friendly rematch with {cliente}', '{cliente} calls again'],
        obj: ["Spar against the retinue of {cliente}, whom you have fought before.", 'Help {cliente}, your old opponent, with a problem in {mundo}.', "Train {cliente}'s retinue for the next invasion.", 'Escort {cliente} through {lugar} without anyone learning of the truce.'],
      },
      talento: {
        titulos: ['Only {talento}', 'The {talento} challenge'],
        obj: ['Win the biggest tournament in {mundo} using only what {talento} gives you.', 'Prove to the client, in a challenge in {mundo}, that {talento} beats any power.', 'Teach someone in {mundo} what {talento} taught you, until they beat you once.'],
      },
      arvore: {
        entidades: { 'heritages-dragon': 'an elder dragon', 'heritages-lunarian': 'the court of the Moon', 'heritages-machina': 'a divine machine', 'heritages-theos': 'a forgotten god' },
      },
    },
    alvoGenerico: 'an important figure of {mundo}',
    mundoAtual: 'your current world',
  },
};

const MG_CATEGORIAS = ['Interventions', 'Diversions', 'Retrievals', 'Incursions', 'Mantling', 'Challenge Runs', 'Contractor Requests', 'Other'];

function mgPreencher(txt, v) {
  let s = String(txt);
  for (let i = 0; i < 3; i++) s = s.replace(/\{(\w+)\}/g, (m, k) => (v[k] != null ? String(v[k]) : m));
  return s;
}

// ---------------------------------------------------------------------------------------------------------------
// Mundos e personagens

// Personagens do banco separados por obra (feito uma vez por banco).
const MG_POR_OBRA = new WeakMap();
function mgPorObra(banco) {
  let m = MG_POR_OBRA.get(banco);
  if (!m) {
    m = new Map();
    for (const p of banco.personagens) { if (!m.has(p[1])) m.set(p[1], []); m.get(p[1]).push(p); }
    MG_POR_OBRA.set(banco, m);
  }
  return m;
}

// Obra do banco que é o mundo da missão: nome igual, ou um contém o outro como palavras inteiras
// ("Fate" acha "Fate/stay night", mas não "Unfated"). Guardado por banco e por mundo.
const MG_OBRAS = new WeakMap();
const mgTokens = (x) => ' ' + mgSemAcento(x).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function mgObrasDoBanco(banco, mundo) {
  if (!banco || !mundo) return [];
  let c = MG_OBRAS.get(banco);
  if (!c) { c = { tokens: banco.obras.map(mgTokens), porMundo: new Map() }; MG_OBRAS.set(banco, c); }
  const alvo = mgTokens(mundo);
  if (c.porMundo.has(alvo)) return c.porMundo.get(alvo);
  const iguais = [];
  const parecidas = [];
  if (alvo.trim()) c.tokens.forEach((s, i) => {
    if (!s.trim()) return;
    if (s === alvo) iguais.push(i);
    else if ((alvo.trim().length >= 4 && s.includes(alvo)) || (s.trim().length >= 4 && alvo.includes(s))) parecidas.push(i);
  });
  const out = iguais.length ? iguais : parecidas;
  c.porMundo.set(alvo, out);
  return out;
}

function mgPersonagensDoMundo(ctx, mundo) {
  if (!ctx.cachePersonagens) ctx.cachePersonagens = new Map();
  const chave = mgSemAcento(mundo);
  if (!ctx.cachePersonagens.has(chave)) ctx.cachePersonagens.set(chave, mgPersonagensSemCache(ctx, mundo));
  return ctx.cachePersonagens.get(chave);
}

function mgPersonagensSemCache(ctx, mundo) {
  const obras = new Set(mgObrasDoBanco(ctx.banco, mundo));
  if (!obras.size) return [];
  const doSequito = new Set(ctx.sequito.map((c) => normalizarNome(c.nome)));
  const porObra = mgPorObra(ctx.banco);
  const out = [];
  for (const o of obras) for (const p of porObra.get(o) || []) {
    if (doSequito.has(normalizarNome(p[0]))) continue;
    out.push({ nome: p[0], obra: ctx.banco.obras[p[1]] || '', tier: normalizarTier(p[3]), oficial: p[5] === 'o' });
  }
  return out;
}

// Mundo novo para Standard e Grand: um mundo da planilha que você ainda não acessa, perto do DR de agora.
function mgMundoNovo(ctx, s) {
  if (!ctx.mundos.length) return null;
  const drBase = ctx.atual ? ctx.atual.dr : 1;
  const obrasAcessadas = new Set(ctx.acessiveis.map((m) => mgSemAcento(m.mundo)));
  let cand = ctx.mundos.filter((m) => !obrasAcessadas.has(mgSemAcento(m[0])) && m[2] >= drBase - 1 && m[2] <= drBase + 2);
  if (!cand.length) cand = ctx.mundos.filter((m) => !obrasAcessadas.has(mgSemAcento(m[0])));
  const m = s.um(cand);
  if (!m) return null;
  // Interesting Times: o DR de cada mundo novo é o maior DR já visitado.
  const dr = ctx.intensity.has(MG_INT.tempos) ? Math.max(m[2], ctx.drMaximo) : m[2];
  return { mundo: m[0], condicao: m[1] || '', dr, novo: true, drPlanilha: m[2] };
}

// Paralelo de um mundo acessível (mesma obra, outra condição da planilha): conta como mundo que você acessa.
function mgParalelo(ctx, base, s) {
  if (!base || !ctx.mundos.length) return null;
  const alvo = mgSemAcento(base.mundo);
  const cand = ctx.mundos.filter((m) => mgSemAcento(m[0]) === alvo && mgSemAcento(m[1]) !== mgSemAcento(base.condicao));
  const m = s.um(cand);
  return m ? { mundo: m[0], condicao: m[1] || '', dr: m[2], paralelo: true, de: base.mundo } : null;
}

function mgLocal(ctx, escopo, obrigatoria, s) {
  const acessivel = () => {
    if (!ctx.acessiveis.length) return null;
    // O mundo atual vem mais vezes; os outros acessíveis e os paralelos também aparecem.
    const base = s.r() < 0.6 ? ctx.atual : s.um(ctx.acessiveis);
    if (s.r() < 0.2) { const p = mgParalelo(ctx, base, s); if (p) return p; }
    return { mundo: base.mundo, condicao: base.condicao, dr: base.dr };
  };
  let novoPermitido;
  if (obrigatoria) novoPermitido = true; // devedor: regra de Standard e Grand, mesmo com Limited Exploration
  else if (escopo === 'quick') novoPermitido = ctx.intensity.has(MG_INT.aberta);
  else novoPermitido = !ctx.intensity.has(MG_INT.limitada);
  const chanceNovo = escopo === 'quick' ? 0.25 : escopo === 'grand' ? 0.55 : 0.45;
  if (novoPermitido && (s.r() < chanceNovo || !ctx.acessiveis.length)) {
    const n = mgMundoNovo(ctx, s);
    if (n) return n;
  }
  return acessivel();
}

// ---------------------------------------------------------------------------------------------------------------
// Recompensas do catálogo

function mgPrecoCatalogo(ctx, op) {
  const k = (ctx.posse[op.id] || 0) + 1;
  const p = precoDaCompra(op, k, []);
  return p && p.ok ? p : null;
}

function mgItensDoCatalogo(ctx, categoria) {
  if (!ctx.cacheItens) ctx.cacheItens = new Map();
  const chave = categoria === 'Mantling' ? 'Mantling' : 'outros';
  if (!ctx.cacheItens.has(chave)) ctx.cacheItens.set(chave, mgItensSemCache(ctx, categoria));
  return ctx.cacheItens.get(chave);
}

function mgItensSemCache(ctx, categoria) {
  const out = [];
  const lista = (cat) => ctx.ix.porCategoria.get(cat) || [];
  const ok = (op, liberarTemplate) => {
    if (ctx.bloqueios.has(op.id) && !(liberarTemplate && (op.id === ID_TEMPLATE_I || op.id === ID_TEMPLATE_II))) return false;
    return true;
  };
  if (categoria === 'Mantling') {
    // Heritage: o perk ganho em Mantling não pula requisito; Heritages Banned não deixa.
    if (!ctx.intensity.has(MG_INT.semHeritages)) {
      for (const op of lista('heritages')) {
        if (ctx.idsComprados.has(op.id) || !ok(op)) continue;
        if (op.requisitos && !requisitoAtendido(op, ctx.resultado, ctx.dados).ok) continue;
        out.push(op);
      }
    }
    const ts = ctx.ix.porId.get(ID_TEMPLATE_I);
    if (ts && ok(ts, true)) out.push(ts); // templates continuam como recompensa com One Each e No Templates
    return out;
  }
  for (const cat of ['talents', 'defenses']) for (const op of lista(cat)) {
    if (!ok(op)) continue;
    if (ctx.idsComprados.has(op.id) && (!op.repeticao || op.repeticao.max === 1)) continue;
    out.push(op);
  }
  return out;
}

// Companion de recompensa: alguém do mundo da missão (que não seja o alvo), com o preço perto do valor.
function mgCompanionDeRecompensa(ctx, local, valor, evitar, s) {
  const eco = ctx.dados.economia;
  const gente = mgPersonagensDoMundo(ctx, local && local.mundo).filter((p) => !evitar.has(normalizarNome(p.nome)));
  const cabe = gente.filter((p) => {
    const pr = precoDoTier(eco, p.tier);
    return pr && !pr.img && pr.creditos >= valor * 0.5 && pr.creditos <= valor * 1.25;
  });
  return s.um(cabe) || null;
}

// ---------------------------------------------------------------------------------------------------------------
// Geração

export function gerarOfertas(ctx, opcoes = {}) {
  const idioma = opcoes.idioma === 'en' ? 'en' : 'pt';
  const L = MG_TXT[idioma];
  const s = sorteadorDeMissoes(opcoes.semente || 1);
  const quantos = Math.max(0, Math.min(LIMITES_MISSAO.disponiveis, opcoes.quantidade == null ? LIMITES_MISSAO.disponiveis : opcoes.quantidade));
  if (!ctx.chargenEncerrado || ctx.invasaoAtiva) return [];
  const out = [];
  const nomes = new Set(ctx.nomesUsados);
  const obrigatorias = ctx.divida ? Math.min(quantos, s.int(1, 2)) : 0;
  let grandNaLista = 0;
  for (let i = 0; i < quantos * 3 && out.length < quantos; i++) {
    const obrigatoria = out.length < obrigatorias;
    let escopo = s.peso([['quick', 45], ['standard', 40], ['grand', ctx.grandAberta || grandNaLista >= 2 ? 0 : 15]]);
    if (obrigatoria && escopo === 'quick') escopo = 'standard';
    const o = mgUmaMissao(ctx, L, idioma, escopo, obrigatoria, s, nomes);
    if (!o) continue;
    if (o.escopo === 'grand') grandNaLista++;
    nomes.add(normalizarNome(o.nome));
    o.id = 'of' + (Math.trunc(Number(opcoes.semente) || 1) >>> 0).toString(36) + '-' + out.length;
    out.push(o);
  }
  return out;
}

// Gancho da história: uma missão ligada a algo da build (companion, missão passada, adversário de PvP, Talent,
// Heritage). Devolve null quando não há gancho que caiba nas regras de local do escopo.
function mgGancho(ctx, L, escopo, obrigatoria, s) {
  const opcoes = [];
  const novoPermitido = obrigatoria || (escopo === 'quick' ? ctx.intensity.has(MG_INT.aberta) : !ctx.intensity.has(MG_INT.limitada));
  const acessaObra = (obra) => ctx.acessiveis.some((m) => mgTokens(m.mundo) === mgTokens(obra));
  // Companion: volta ao mundo de origem dela (mundo da planilha com a mesma obra).
  const comMundo = ctx.sequito.filter((c) => c.obra && ctx.mundos.some((m) => mgTokens(m[0]) === mgTokens(c.obra)) && (acessaObra(c.obra) || novoPermitido));
  if (comMundo.length) opcoes.push(['companion', 5]);
  if (ctx.passadas.length) opcoes.push(['sequencia', 4]);
  if (ctx.oponentes.length) opcoes.push(['pvp', 3]);
  if (ctx.talentos.length) opcoes.push(['talento', 2]);
  if (ctx.arvores.length && !ctx.intensity.has(MG_INT.semHeritages)) opcoes.push(['arvore', 3]);
  if (!opcoes.length) return null;
  const tipo = s.peso(opcoes);
  const G = L.ganchos[tipo];
  if (tipo === 'companion') {
    const c = s.um(comMundo);
    const linhas = ctx.mundos.filter((m) => mgTokens(m[0]) === mgTokens(c.obra));
    const drBase = ctx.atual ? ctx.atual.dr : 5;
    const perto = linhas.slice().sort((a, b) => Math.abs(a[2] - drBase) - Math.abs(b[2] - drBase)).slice(0, 3);
    const m = s.um(perto);
    const acessivel = acessaObra(c.obra);
    const dr = !acessivel && ctx.intensity.has(MG_INT.tempos) ? Math.max(m[2], ctx.drMaximo) : m[2];
    return { tipo, categoria: 'Interventions', local: { mundo: m[0], condicao: m[1] || '', dr, novo: !acessivel }, titulos: G.titulos, obj: G.obj, vars: { comp: c.nome } };
  }
  if (tipo === 'sequencia') {
    const pm = s.um(ctx.passadas);
    const ac = ctx.acessiveis.find((m) => mgTokens(mgRotuloMundo(m)) === mgTokens(pm.local) || mgTokens(m.mundo) === mgTokens(pm.local));
    const local = ac ? { mundo: ac.mundo, condicao: ac.condicao, dr: ac.dr } : { mundo: pm.local, condicao: '', dr: ctx.atual ? ctx.atual.dr : 1 };
    return { tipo, categoria: pm.falhou ? 'Other' : 'Diversions', local, titulos: pm.falhou ? G.tituloFalha : G.titulos, obj: pm.falhou ? G.objFalha : G.obj, vars: { missao: pm.nome } };
  }
  if (tipo === 'pvp') return { tipo, categoria: 'Contractor Requests', titulos: G.titulos, obj: G.obj, vars: { cliente: s.um(ctx.oponentes) } };
  if (tipo === 'talento') return { tipo, categoria: 'Challenge Runs', titulos: G.titulos, obj: G.obj, vars: { talento: s.um(ctx.talentos) } };
  const arvore = s.um(ctx.arvores);
  return { tipo, categoria: 'Mantling', arvore, vars: { entidade: G.entidades[arvore] || s.um(L.entidades) } };
}

// Alvo do mundo: os mais conhecidos pesam mais (planilha oficial e tier mais alto), dentro do que o séquito encara.
function mgSortearAlvo(gente, limiteTier, s) {
  const dentro = gente.filter((p) => mgTierNum(p.tier) <= limiteTier);
  const lista = dentro.length ? dentro : gente;
  if (!lista.length) return null;
  const peso = (p) => { const tn = mgTierNum(p.tier); return (tn <= 2 ? 0.3 : tn <= 5 ? 1 : 2) * (p.oficial ? 1.5 : 1); };
  return s.peso(lista.map((p) => [p, peso(p)]));
}

function mgUmaMissao(ctx, L, idioma, escopo, obrigatoria, s, nomes) {
  const gancho = s.r() < 0.4 ? mgGancho(ctx, L, escopo, obrigatoria, s) : null;
  const local = gancho && gancho.local ? gancho.local : mgLocal(ctx, escopo, obrigatoria, s);
  const nomeMundo = local ? mgRotuloMundo(local) : L.mundoAtual;
  const mundoCurto = local ? local.mundo : L.mundoAtual;
  const dr = local ? local.dr : 1;
  // Categoria: pesos com o que a build tem. Incursion precisa de outro mundo; Mantling fica mais comum com heritages.
  const temHeritage = [...ctx.idsComprados].some((id) => id.startsWith('heritages/'));
  const cat = gancho ? gancho.categoria : s.peso([
    ['Interventions', 18], ['Diversions', 15], ['Retrievals', 16], ['Incursions', ctx.mundos.length ? 10 : 0],
    ['Mantling', temHeritage ? 12 : 7], ['Challenge Runs', 9], ['Contractor Requests', 8], ['Other', 5],
  ]);
  const gente = mgPersonagensDoMundo(ctx, local && local.mundo);
  const limiteTier = Math.max(4, Math.min(13, (ctx.tierMaximo || 4) + 1));
  const escolherAlvo = () => { const p = mgSortearAlvo(gente, limiteTier, s); return p ? p.nome : mgPreencher(s.um(L.figurantes) || L.alvoGenerico, { mundo: mundoCurto }); };
  const alvo = escolherAlvo();
  let alvo2 = escolherAlvo();
  if (alvo2 === alvo) alvo2 = mgPreencher(s.um(L.figurantes), {});
  const forte = gente.slice().sort((a, b) => mgTierNum(b.tier) - mgTierNum(a.tier)).slice(0, 8);
  const outroMundo = ctx.mundos.length ? s.um(ctx.mundos.filter((m) => !local || mgSemAcento(m[0]) !== mgSemAcento(local.mundo))) : null;
  const lugar = s.um(L.lugares);
  const v = {
    mundo: nomeMundo, alvo, alvo2, obra2: outroMundo ? outroMundo[0] : '?',
    entidade: (s.um(forte) || {}).nome || s.um(L.entidades), cliente: s.um(L.clientes),
    meta: s.um(L.metas), conflito: s.um(L.conflitos), ameaca: s.um(L.ameacas), genero: s.um(L.generos), populacao: s.um(L.populacoes),
    objeto: s.um(L.objetos), veiculo: s.um(L.veiculos), lugar: lugar[0], emLugar: lugar[1], deLugar: lugar[2], raca: mgPreencher(s.um(L.racas), { mundo: mundoCurto }),
    conhecimento: s.um(L.conhecimentos),
    ...(gancho ? gancho.vars : {}),
  };
  // Objetivos principais: o 1º vem do gancho, quando há; "eliminar" sai pouco (é raro um cliente pedir uma morte).
  const nPrincipais = escopo === 'quick' ? 1 : escopo === 'standard' ? s.int(1, 3) : s.int(2, 5);
  const semBindings = ctx.intensity.has(MG_INT.semBindings);
  const valido = (x) => !(x.captura && semBindings) && !(x.raro && s.r() < 0.7);
  const daCategoria = L.obj[cat].filter((x) => !(x.captura && semBindings));
  const outras = escopo === 'grand' ? MG_CATEGORIAS.filter((c) => c !== cat && c !== 'Incursions' && c !== 'Mantling').flatMap((c) => L.obj[c]).filter((x) => !(x.captura && semBindings)) : [];
  const sortear = (pool) => { const bons = pool.filter(valido); return s.um(bons.length ? bons : pool.filter((x) => !x.raro)); };
  // Do gancho, os objetivos seguintes vêm de preferência da mesma história.
  const doGancho = gancho && gancho.obj ? s.alguns(gancho.obj, gancho.obj.length).map((t) => ({ t })) : [];
  const principais = [doGancho.length ? doGancho.shift() : sortear(daCategoria)];
  while (principais.length < nPrincipais) {
    if (doGancho.length && s.r() < 0.65) { principais.push(doGancho.shift()); continue; }
    const pool = (s.r() < 0.6 ? daCategoria : outras.length ? outras : daCategoria).filter((x) => !principais.includes(x));
    if (!pool.length) break;
    const x = sortear(pool);
    if (!x) break;
    principais.push(x);
  }
  const alvosExtras = [];
  for (let k = 1; k < principais.length; k++) {
    let a = escolherAlvo();
    for (let t = 0; t < 4 && (a === alvo || a === alvo2 || alvosExtras.includes(a)); t++) a = escolherAlvo();
    alvosExtras.push(a);
  }
  const objetosExtras = principais.slice(1).map(() => s.um(L.objetos.filter((o) => o !== v.objeto)));
  const mata = principais.some((x) => x.mata);
  const captura = principais.some((x) => x.captura);
  // Objetivos extras: o app não diz qual é pista e qual é bônus.
  const nExtras = escopo === 'quick' ? s.int(0, 3) : escopo === 'standard' ? s.int(0, 5) : s.int(2, 8);
  const extrasTxt = s.alguns(L.extras, nExtras).map((x) => mgPreencher(x, s.r() < 0.5 ? { ...v, alvo2: alvo } : v));
  // Condições: pelo menos uma.
  const nCond = escopo === 'quick' ? 1 : escopo === 'standard' ? s.int(1, 2) : s.int(2, 3);
  const temSequito = ctx.sequito.length > 0;
  const perks = [...ctx.idsComprados].map((id) => ctx.ix.porId.get(id)).filter((op) => op && ['bindings', 'lures', 'outros-perks', 'outros-controles'].includes(op.categoria));
  const conds = [];
  if (obrigatoria) conds.push({ k: 'divida', t: L.cond.divida });
  const candidatos = [
    ['sem-rastro', !mata && !captura],
    ['sem-voce', temSequito && cat !== 'Mantling'],
    ['so-voce', true],
    ['forage', !semBindings],
    ['desligado', perks.length > 0],
    ['nerf', temSequito && ctx.tierMaximo >= 4],
    ['contexto', true],
    ['tempo-duro', true], ['tempo-certo', escopo !== 'quick'], ['tempo-suave', true],
    ['surpresa', escopo !== 'quick'],
  ].filter(([, ok]) => ok).map(([k]) => k);
  const incompat = { 'sem-voce': ['so-voce'], 'so-voce': ['sem-voce', 'forage', 'nerf'], forage: ['so-voce', 'sem-rastro'], 'sem-rastro': ['forage'], nerf: ['so-voce'], 'tempo-duro': ['tempo-certo', 'tempo-suave'], 'tempo-certo': ['tempo-duro', 'tempo-suave'], 'tempo-suave': ['tempo-duro', 'tempo-certo'] };
  while (conds.filter((c) => c.k !== 'divida').length < nCond) {
    const usados = conds.map((c) => c.k);
    const pool = candidatos.filter((k) => !usados.includes(k) && !usados.some((u) => (incompat[u] || []).includes(k)));
    if (!pool.length) break;
    const k = s.um(pool);
    const tierNerf = Math.max(2, Math.min(9, Math.min(ctx.tierMaximo, 11) - s.int(1, 3)));
    const txt = mgPreencher(L.cond[k], {
      perk: (s.um(perks) || {}).nome, tier: tierNerf, mundo: nomeMundo, tempo: s.um(L.tempos[escopo]), quando: s.um(L.quando), rival: s.um(L.rival),
    });
    conds.push({ k, t: txt });
  }
  // Recompensa
  const nCondPesadas = conds.filter((c) => ['nerf', 'so-voce', 'sem-rastro', 'contexto'].includes(c.k)).length;
  const intensityConta = (ctx.resultado.resumo && ctx.resultado.resumo.intensityConta) || 0;
  let valor;
  if (escopo === 'quick') valor = Math.min(100, mgRedondo(20 + dr * 6 + nCondPesadas * 8 + nExtras * 3 + s.int(0, 15), 5));
  else if (escopo === 'standard') valor = Math.min(500, mgRedondo(110 + dr * 28 + nPrincipais * 25 + nCondPesadas * 20 + s.int(0, 60), 10));
  else valor = mgRedondo(500 + dr * 160 + nPrincipais * 120 + nCondPesadas * 80 + intensityConta * 20 + s.int(0, 300), 50);
  // Parte do teto fica para os extras que forem bônus (o app não mostra quais).
  const bonusTotal = nExtras ? Math.max(0, Math.round(valor * (escopo === 'grand' ? 0.25 : 0.2) / nExtras / 5) * 5) * nExtras : 0;
  const teto = LIMITES_MISSAO.teto[escopo];
  let creditos = Math.max(5, valor - bonusTotal);
  if (teto != null && creditos + bonusTotal > teto) creditos = teto - bonusTotal;
  const extrasDistribuidos = mgDistribuirBonus(extrasTxt, bonusTotal, s);
  // Item no lugar dos créditos, às vezes: companion do mundo da missão ou opção do catálogo que combine.
  let item = null;
  if (s.r() < (cat === 'Mantling' ? 0.85 : 0.4)) {
    const evitar = new Set([normalizarNome(alvo), normalizarNome(alvo2)]);
    const escolhaCompanion = ['Interventions', 'Retrievals', 'Incursions', 'Diversions'].includes(cat) && s.r() < 0.6;
    if (escolhaCompanion) {
      const p = mgCompanionDeRecompensa(ctx, local, creditos, evitar, s);
      if (p) item = { tipo: 'companion', nome: p.nome, obra: p.obra, tier: p.tier, papel: 'companion' };
    }
    if (!item) {
      const ops = mgItensDoCatalogo(ctx, cat).map((op) => ({ op, p: mgPrecoCatalogo(ctx, op) }))
        .filter(({ p }) => p && !p.img && p.creditos > 0 && p.creditos * 0.8 <= (teto == null ? Infinity : teto) && p.creditos >= creditos * 0.3 && p.creditos <= creditos * 1.6);
      // Mantling ligado a uma Heritage da build: de preferência um perk da mesma árvore.
      const daArvore = gancho && gancho.arvore ? ops.filter(({ op }) => op.grupo === gancho.arvore) : [];
      const pick = s.um(daArvore.length ? daArvore : ops);
      if (pick) {
        item = { tipo: 'perk', id: pick.op.id };
        if (pick.op.id === ID_TEMPLATE_I) item.escolha = v.entidade;
      }
    }
  }
  if (item) creditos = 0;
  // IMG: algumas missões dão IMG; aqui só Grand em mundo perigoso.
  const img = escopo === 'grand' && dr >= 8 && s.r() < 0.35 ? 1 : 0;
  // Compra recomendada: até o saldo de agora mais o valor dos objetivos exigidos. Devedor não compra.
  let recomendada = null;
  if (!ctx.divida && s.r() < 0.45) {
    const limite = Math.max(0, ctx.saldo) + creditos + (item ? mgValorDoItem(ctx, item) : 0);
    const temas = { Retrievals: ['talents/exploration-talent', 'talents/covert-talent'], Interventions: ['talents/communication-talent', 'talents/aesthetic-talent'], Diversions: ['talents/martial-talent', 'talents/administrative-talent'], Incursions: ['talents/martial-talent', 'talents/engineering-talent'], 'Challenge Runs': ['talents/athletic-talent', 'talents/martial-talent'], 'Contractor Requests': ['talents/martial-talent', 'talents/communication-talent'], Mantling: ['talents/performance-talent', 'talents/soul-talent'], Other: ['talents/engineering-talent', 'talents/land-talent', 'talents/administrative-talent'] };
    const ops = (temas[cat] || []).map((id) => ctx.ix.porId.get(id)).filter((op) => op && !ctx.idsComprados.has(op.id) && !ctx.bloqueios.has(op.id) && !(item && item.id === op.id));
    const pick = s.um(ops.filter((op) => { const p = mgPrecoCatalogo(ctx, op); return p && !p.img && p.creditos <= limite; }));
    if (pick) recomendada = { id: pick.id, nome: pick.nome, custo: mgPrecoCatalogo(ctx, pick).creditos };
  }
  // Nome
  let nome = mgPreencher(s.um(gancho && gancho.titulos ? gancho.titulos : L.titulos[cat]), { ...v, mundo: mundoCurto });
  if (nomes.has(normalizarNome(nome))) { let k = 2; while (nomes.has(normalizarNome(nome + ' ' + k))) k++; nome = nome + ' ' + k; }
  const dificuldade = mgDificuldade(ctx, escopo, dr, nCondPesadas, local);
  return {
    nome,
    escopo,
    categoria: cat,
    local: nomeMundo,
    dr,
    mundoNovo: !!(local && local.novo),
    paralelo: !!(local && local.paralelo),
    abreMundo: !!(local && !local.novo) && escopo !== 'quick',
    saidaDoInicial: !!(local && local.novo) && ctx.noMundoInicial && ctx.intensity.has(MG_INT.atrasada),
    obrigatoria,
    gancho: gancho ? gancho.tipo : null,
    // O 1º objetivo usa o alvo do título; os outros, alvos novos (para não pedir "salvar" e "eliminar" a mesma pessoa).
    objetivos: principais.map((x, k) => ({ texto: mgPreencher(x.t, k === 0 ? v : { ...v, alvo: alvosExtras[k - 1] || v.alvo, objeto: objetosExtras[k - 1] || v.objeto }) })).concat(extrasDistribuidos.map((x) => ({ texto: x.texto, extra: x.bonus }))),
    condicoes: conds.map((c) => c.t),
    creditos,
    bonusMaximo: bonusTotal,
    img,
    itens: item ? [item] : [],
    recomendada,
    dificuldade,
    idioma,
  };
}

function mgDistribuirBonus(textos, total, s) {
  if (!textos.length) return [];
  // Alguns extras são pistas (0) e outros bônus; o total fica igual ao combinado.
  const pesos = textos.map(() => (s.r() < 0.35 ? 0 : 1));
  if (!pesos.some(Boolean)) pesos[0] = 1;
  const n = pesos.filter(Boolean).length;
  const cada = n ? Math.floor(total / n / 5) * 5 : 0;
  let resto = total - cada * n;
  return textos.map((texto, i) => {
    let bonus = pesos[i] ? cada : 0;
    if (pesos[i] && resto > 0) { bonus += resto; resto = 0; }
    return { texto, bonus };
  });
}

function mgValorDoItem(ctx, item) {
  if (item.tipo === 'companion') { const p = precoDoTier(ctx.dados.economia, item.tier); return p ? p.creditos : 0; }
  const op = ctx.ix.porId.get(item.id);
  const p = op ? mgPrecoCatalogo(ctx, op) : null;
  return p ? p.creditos : 0;
}

function mgDificuldade(ctx, escopo, dr, pesadas, local) {
  let n = (escopo === 'quick' ? 0 : escopo === 'standard' ? 1 : 2) + pesadas + (local && local.novo ? 1 : 0);
  const forca = Math.min(ctx.tierMaximo || 1, 10);
  if (dr >= forca) n += 1;
  if (dr >= forca + 2) n += 1;
  return n <= 1 ? 'algum' : n <= 3 ? 'medio' : 'muito';
}

// Missão para a lista do Caderno (E.missoes) a partir de uma oferta aceita: em andamento, com objetivos e condições.
export function missaoDaOferta(o) {
  const m = { nome: o.nome, local: o.local, escopo: o.escopo, categoria: o.categoria, situacao: 'andamento', creditos: Math.max(0, Math.trunc(Number(o.creditos) || 0)) };
  if (o.img) m.img = o.img;
  if (o.itens && o.itens.length) m.itens = o.itens.map((it) => ({ ...it }));
  m.objetivos = (o.objetivos || []).map((x) => (x.extra != null ? { texto: x.texto, extra: Math.max(0, Math.trunc(Number(x.extra) || 0)) } : { texto: x.texto }));
  m.condicoes = (o.condicoes || []).slice();
  if (o.obrigatoria) m.obrigatoria = true;
  m.gerada = true;
  return m;
}
