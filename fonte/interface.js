// Interface do Waifu Catalog Builder. Só roda no navegador (WCB.iniciar(document)).
// Todo texto visível passa por t() (idiomas.js). Nomes de opção ficam em inglês, como no documento.
import { BLOCOS, rotuloTierGanho, rotuloDeTiers, tierAtualValido, VERSAO_BUILDER, PERKS_DE_COMPRA, ESTADOS_COMPANION, ESCOPOS_MISSAO, SITUACOES_MISSAO, CATEGORIAS_MISSAO, ARQUETIPOS, precoDoTier, custoPowerSwap, SITUACOES_SWAP, calcular, estadoVazio, normalizarNome, normalizarTier, recompensasDeMissoes, recompensasDePvp, podarRebates, TIPOS_BATALHA_PVP, RESULTADOS_PVP, ESTILOS_ARRANJADA, TIPOS_PVP_COM_APOSTA, TIPOS_PVP_COM_ITENS, ORB_DO_TIPO_PVP, requisitoAtendido, partesDoRequisito, precoDaCompra, indexarDados, regraImplementada, intensityDaConta, budgetInicial, verbasDoDrx, intensityAoEscolherDrx, indiceComIntensity, trocaDeImg, ID_COUPLES_ACCOUNT, ID_MY_FRIENDS, listaDeWaifuPerks, acharWaifuPerk, aplicarWaifuPerks, waifuPerksDaPessoa, custoDoWaifuPerk, chaveWaifuPerk, pessoaDaOrigem, ID_TEMPLATE_I, ID_TEMPLATE_II, pessoaDaCompra, templateDaCompra, mesmoTemplate, migrarTemplateStacking, ID_TALENT_SHARING, talentDaCompra, talentDoNome, chaveDoTalentCompartilhado, migrarTalentSharing, ID_POWER_SWAP, contextosDoPowerSwap, chaveDaPessoaDoSwap, idsCompradosPelaLista, migrarCompraPelaLista, bloqueiosDeIntensity, ehBinding, planoDeTrocaDeBinding, ID_TEMPEST, normalizarTempest, pessoaDaCopia, copiasPorPessoa, pessoaDaCompraPorPessoa, dividirJuros, jurosDoMes, mesDoEmprestimoAgora, fecharMesDoContrato, jaPassaram180Dias, passaram180PeloContrato, ordemDosContractors, moverContractor, ordemSemMembro, indiceDoMundoAtual, PREFIXO_MISSAO, PREFIXO_PVP, ordemDasCompanions, chavesDasGanhas, tokensDaOrdemDeCompanions } from './motor.js';
import { renderizar, importarEConferir, ErroDeImportacao } from './texto.js';
import { gerarBuildColar } from './build-colar.js';
import { LIMITES_MISSAO, contextoDasMissoes, situacaoDasMissoes, podeAceitarOferta, gerarOfertas, missaoDaOferta } from './missoes-gerador.js';
import { CAMPOS_DO_LOTE, linhaDeLoteVazia, linhasColadasParaLote, missoesDoLote, passaDoTetoNoLote, resumoDoLote } from './missoes-lote.js';
import { CAMPOS_DO_LOTE_CP, ENTRADAS_DO_LOTE_CP, PAPEIS_DO_LOTE_CP, TIERS_DO_LOTE_CP, PAPEIS_COM_MESTRE, tierDoLoteCp, linhaDeCompanionVazia, linhasColadasParaCompanions, companionsDoLote, problemaDaLinhaDeCompanion, resumoDoLoteDeCompanions } from './companions-lote.js';
import { enderecoDaAba, lerEndereco, lerRolagens } from './endereco.js';
import { CONFERIR_VERSAO_A_CADA, INTERVALO_MINIMO_VERSAO, montagemValida, lerVersaoPublicada, haVersaoNova, montagemDoHtml, enderecoDaVersao } from './versao-site.js';
import { pareceTextoDoInteractive, importarDoInteractive } from './interactive.js';
import { comCasa, normalizarRegrasDaCasa, sorteiosAposDesfazer, regraDoCatalogo, pesoDoFiltro, sortearMundo, totalDeSorteios, porcentagemDoPeso, ID_SORTEIO, BASE_PADRAO } from './casa.js';
import { TAGS_PERSONAGEM, TAG_ARQUETIPO, registroMeu, novoIdMeu, lerImportacaoMeus, mesclarMeus, backupMeus, lerMeusGuardados, buscarNosMeus, acharNosMeus, importarMeusSemConflito, MODOS_IMPORTAR_MEUS, meusSelecionados, conteudoMeu } from './personagens.js';
import { limparPvpEstado, calcularValoresPvp, valorPvpDoTier, faixaDeInvasao, premioDeInvasao, faixaDeAliado, partidaArranjada, dentroDe25, ORBS_PVP, FORCA_PVP_TXT, APOSTA_PVP, premioDeArranjada, apostaDoContractor } from './pvp.js';
import { t, tm, tmExato, definirIdioma, idiomaAtual, definirTraducaoDeDados, IDIOMAS_INFO, BANDEIRAS } from './idiomas.js';
import {
  ErroDeBackup, criarSalvamento, atualizarSalvamento, renomearSalvamento, apagarSalvamento, acharSalvamento, lerListaGuardada, guardarLista, montarBackup, lerBackup,
  mesclarSalvamentos, nomeDeArquivoDoSalvamento, nomeDeArquivoDoBackup, codigoDaBuild, lerCodigoDaBuild, pareceCodigoDaBuild,
  codigoDosMeus, lerCodigoDosMeus, pareceCodigoDosMeus,
} from './saves.js';
import { GOOGLE_CLIENT_ID, SERVIDOR_NUVEM } from './nuvem-config.js';
import { ESCOPO_DRIVE, ErroDeNuvem, clienteDoDrive, sincronizarComNuvem, revDoSave, revDoMeu, temPendenciaParaNuvem, assinaturaDosArquivos, clienteDoServidor, lerRenovacaoDaConta, gravarRenovacaoNaConta } from './nuvem.js';

const CHAVE_RASCUNHO = 'wcb:rascunho';
const CHAVE_IDIOMA = 'wcb:idioma';
const CHAVE_SALVAMENTOS = 'wcb:saves';
const CHAVE_PREFS = 'wcb:prefs';
const CHAVE_MEUS = 'wcb:meus';
const CHAVE_RECENTES = 'wcb:recentes'; // personagens escolhidos por último nas buscas: [{ nome, obra }]
const CHAVE_SAVE_EM_USO = 'wcb:saveEmUso';
const CHAVE_NUVEM = 'wcb:nuvem'; // login com Google: { ligado, email, ultimo }
const CHAVE_NUVEM_TOKEN = 'wcb:nuvemToken'; // acesso ao Drive (vale uma hora): { token, expira }
const CHAVE_NUVEM_BASE = 'wcb:nuvemBase'; // id -> versão de cada build vista na conta da última vez
const CHAVE_NUVEM_APAGADOS = 'wcb:nuvemApagados'; // id -> quando foi apagada aqui
const CHAVE_NUVEM_BASE_MEUS = 'wcb:nuvemBaseMeus'; // o mesmo para Meus personagens: id -> versão vista na conta
const CHAVE_NUVEM_APAGADOS_MEUS = 'wcb:nuvemApagadosMeus'; // id -> quando o personagem foi apagado aqui
const CHAVE_APARELHO = 'wcb:aparelho'; // nome deste aparelho, que vai nas builds que ele muda
const CHAVE_ROLAGEM = 'wcb:rolagem'; // sessionStorage: posição da rolagem de cada aba, para o F5 voltar ao mesmo ponto
const CHAVE_VERSAO_DISPENSADA = 'wcb:versaoDispensada'; // sessionStorage: versão nova cujo aviso a pessoa fechou nesta aba
const TIERS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'X', 'Y', 'Z'];

let doc = null;
let D = null; // dados
let IX = null; // índice
let IXP = null; // índice com os preços que a Intensity escolhida muda (À la carte, No Skill Framework)
let BLOQ = new Map(); // id da opção -> opção de Intensity que a tira da loja (What You See Is What You Get, Twilight Zone...)
let E = estadoVazio(); // estado da build
let R = null; // resultado do cálculo
let aba = 'contrato';
let wpListaToda = -1; // cartão de companion com a lista inteira de Waifu Perks aberta (a lista tem mais de 150)
let busca = '';
let recentesPersonagem = [];
let filtroPersonagem = { tier: '', obra: '' }; // filtros da busca de personagens, os mesmos em todas as buscas
let subLivro = 'livro';
let livroAberto = false;
let subLivroDesenhado = null; // aba do livro-caixa no último desenho, para voltar ao começo ao trocar
let mensagemImportacao = null; // { erro, textos }
let salvamentos = []; // versões salvas (fonte/saves.js)
let saveEmUso = null; // id do salvamento carregado ou criado por último: o botão Salvar grava nele
let renomeando = null; // id do salvamento com o campo de nome aberto
let mensagemSaves = null; // { erro, textos }
let confirmandoApagar = null; // id do salvamento à espera de confirmação
let companionEmEdicao = null; // índice ou null
let companionGanhaEmEdicao = null; // { de, i, k } da companion ganha em missão ou PvP sendo editada, ou null
let meus = []; // Meus personagens (fonte/personagens.js)
let meusGravados = new Map(); // id -> conteúdo de cada personagem na última gravação (para saber o que mudou)
let versaoMeus = 0; // conta as gravações de Meus personagens feitas aqui
let meuEmEdicao = null; // registro em edição (cópia) ou null
let mensagemMeus = null; // { erro, texto }
let meusMarcados = new Set(); // ids marcados para exportar
let codigoMeus = ''; // último código gerado em Meus personagens
let codigoMeusQtd = 0;
let conflitosMeus = []; // [{ importado, atual }] da última importação, esperando a pessoa escolher
// texto: 'completo' (documento + resumo) ou 'resumo'; filtro: 'todas', 'disponiveis' ou 'compradas'.
// esconderBloqueadas é o nome antigo do filtro 'disponiveis' e continua gravado para quem volta a uma versão anterior.
let prefs = { texto: 'completo', esconderBloqueadas: false, filtro: 'todas' };
const textosAbertos = new Set(); // ids de opção com o texto longo aberto
const TAMANHO_DO_TRECHO = 900; // caracteres do texto do documento mostrados antes de "Ler tudo"
const hist = { passado: [], futuro: [] };
let destaqueOpcao = null; // id da opção que acabou de mudar (o cartão pisca uma vez)
let saldoMostrado = null; // último saldo desenhado, para animar a diferença
let intensityMostrada = null; // última Intensity desenhada, para a barra do celular piscar quando muda
let abaDesenhada = null; // aba do último desenho, para a transição de etapa

// ---------------------------------------------------------------------------
// Ícones (SVG em linha, traço na cor do texto). Um por etapa e alguns da interface.

const ICONES_SVG = {
  contrato: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  intensity: '<path d="M12 3c1 3 5 5.2 5 10a5 5 0 0 1-10 0c0-2 .9-3.5 2-4.6.1 2 1 3.1 2 3.1 0-3-1.2-5.2 1-8.5z"/>',
  origens: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  heritages: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  bindings: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  lures: '<path d="M6 4h4v7a2 2 0 0 0 4 0V4h4v7a6 6 0 0 1-12 0z"/><path d="M6 8h4M14 8h4"/>',
  'outros-controles': '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  'sanctuaries-e-strongholds': '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
  talents: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3l-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>',
  defenses: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  'outros-perks': '<path d="M11 3l1.8 4.7 4.7 1.8-4.7 1.8L11 16l-1.8-4.7L4.5 9.5l4.7-1.8z"/><path d="M18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  'servicos-e-missoes': '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  companions: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3A6.5 6.5 0 0 1 21.5 20"/>',
  missoes: '<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  caderno: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>',
  pessoas: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8" r="1.5"/>',
  pvp: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/>',
  meus: '<circle cx="10" cy="8" r="4"/><path d="M3 21a7 7 0 0 1 14 0"/><path d="M19 8v6M16 11h6"/>',
  busca: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  ok: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  moedas: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  presente: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8S10.5 4 8 4a2 2 0 0 0 0 4M12 8s1.5-4 4-4a2 2 0 0 1 0 4"/>',
  repetir: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  esquerda: '<path d="M15 6l-6 6 6 6"/>',
  direita: '<path d="M9 6l6 6-6 6"/>',
  desfazer: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  refazer: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  salvar: '<path d="M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8M7 21v-7h10v7"/>',
  copiar: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  lixeira: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1l1-13M9 7V4h6v3"/>',
  alerta: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.2v.3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.6v.3"/>',
  editar: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  carteira: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16" cy="14.5" r="1.2"/>',
  desconto: '<path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  bilhete: '<path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4z"/><path d="M14 6v2M14 11v2M14 16v2"/>',
  linhas: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/>',
  nuvem: '<path d="M7 18.5a4.5 4.5 0 0 1-.7-8.95A6 6 0 0 1 17.8 8a4.75 4.75 0 0 1-.3 10.5z"/>',
  // Regras da casa (fora do livro): um dado.
  casa: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8.6 8.6h.01M15.4 8.6h.01M12 12h.01M8.6 15.4h.01M15.4 15.4h.01" stroke-width="2.8"/>',
};

function svgIcone(nome, classe) {
  const p = ICONES_SVG[nome] || ICONES_SVG.talents;
  return '<svg class="ico' + (classe ? ' ' + classe : '') + '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
}

// Marca do app: um caderno estilizado sobre um quadrado na cor de destaque.
const LOGO_SVG = '<svg class="logo" viewBox="0 0 32 32" width="34" height="34" aria-hidden="true" focusable="false"><rect width="32" height="32" rx="9" fill="var(--accent)"/>' +
  '<path d="M9 8.5h11.5a2.5 2.5 0 0 1 2.5 2.5v12.5H11.5A2.5 2.5 0 0 1 9 21z" fill="none" stroke="var(--accent-text)" stroke-width="2" stroke-linejoin="round"/>' +
  '<path d="M13 13h6M13 17h4" stroke="var(--accent-text)" stroke-width="2" stroke-linecap="round"/></svg>';

// Nome com o termo da busca marcado (sem diferenciar maiúsculas).
function destacarBusca(texto) {
  const s = String(texto == null ? '' : texto);
  if (!busca) return esc(s);
  const k = s.toLowerCase().indexOf(busca.toLowerCase());
  if (k < 0) return esc(s);
  return esc(s.slice(0, k)) + '<mark>' + esc(s.slice(k, k + busca.length)) + '</mark>' + esc(s.slice(k + busca.length));
}

// ---------------------------------------------------------------------------
// Utilidades

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const semAcento = (s) => normalizarNome(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
const $ = (sel, raiz) => (raiz || doc).querySelector(sel);
const fmt = (n) => (typeof n === 'number' ? n.toLocaleString(idiomaAtual()) : String(n));
const comSinal = (n) => (n >= 0 ? '+' + n : '−' + Math.abs(n));

function lerLocal(chave) {
  try {
    return window.localStorage.getItem(chave);
  } catch (e) {
    return null;
  }
}
function gravarLocal(chave, valor) {
  try {
    window.localStorage.setItem(chave, valor);
    return true;
  } catch (e) {
    return false;
  }
}

function lerSessao(chave) {
  try {
    return window.sessionStorage.getItem(chave);
  } catch (e) {
    return null;
  }
}

function gravarSessao(chave, valor) {
  try {
    window.sessionStorage.setItem(chave, valor);
  } catch (e) { /* navegador sem sessionStorage: só não lembra a rolagem */ }
}

// ---------------------------------------------------------------------------
// Endereço da aba no link (#defenses, #caderno, #pvp/calculadora) e rolagem de cada aba (fonte/endereco.js)

let rolagens = {}; // endereço -> posição da rolagem
let timerRolagem = null;

function abasValidas() {
  return listaDeAbas().map((a) => a.id).concat(abasDoCaderno().map((a) => a.id), abasForaDoLivro().map((a) => a.id));
}

function enderecoAtual() {
  return enderecoDaAba(aba, pvpVista);
}

// Põe a aba atual no link. Trocar de aba cria uma entrada no histórico (o voltar do celular volta para a aba anterior);
// substituir = true só corrige o link sem criar entrada (abertura da página, endereço desconhecido).
function sincronizarEndereco(substituir) {
  const alvo = enderecoAtual();
  if (window.location.hash === alvo) return;
  try {
    if (substituir) window.history.replaceState(null, '', alvo);
    else window.history.pushState(null, '', alvo);
  } catch (e) { /* página aberta de um arquivo local em alguns navegadores: segue sem mudar o link */ }
}

// chave: o endereço da aba em que a rolagem aconteceu (a aba pode ter mudado nos 200 ms do temporizador).
function guardarRolagem(chave) {
  if (timerRolagem) clearTimeout(timerRolagem);
  timerRolagem = null;
  rolagens[chave || enderecoAtual()] = Math.max(0, Math.round(window.scrollY || 0));
  gravarSessao(CHAVE_ROLAGEM, JSON.stringify(rolagens));
}

function voltarARolagem(endereco) {
  const y = rolagens[endereco] || 0;
  window.scrollTo(0, y);
  // Num segundo quadro, caso algo (fonte, barra do navegador) tenha mudado a altura da página.
  if (y && window.requestAnimationFrame) window.requestAnimationFrame(() => { if (enderecoAtual() === endereco) window.scrollTo(0, y); });
}

// Voltar e avançar do navegador, ou endereço digitado no link.
function aoMudarEndereco() {
  const lido = lerEndereco(window.location.hash, abasValidas());
  if (!lido) { sincronizarEndereco(true); return; } // #conteudo, #op-..., aba que não existe: o link volta a mostrar a aba atual
  if (lido.aba === aba && lido.vistaPvp === pvpVista) return;
  aba = lido.aba;
  pvpVista = lido.vistaPvp;
  busca = '';
  const campo = $('#busca');
  if (campo) campo.value = '';
  companionEmEdicao = null; companionGanhaEmEdicao = null;
  renderizarTudo();
  voltarARolagem(enderecoAtual());
}

// Adicionar um mundo novo não muda onde o contractor está: antes, um save sem marca (o último mundo era o atual)
// ganha a marca no mundo em que estava.
function fixarMundoAtual(e) {
  e.mundoAtual = indiceDoMundoAtual(e);
}

// Tirar um mundo da lista mantém a marca no mesmo mundo; tirar o mundo atual põe a marca no mundo de antes dele.
function removerMundoVisitado(e, i) {
  if (!(Number.isInteger(i) && i >= 0 && i < e.mundosVisitados.length)) return;
  const k = indiceDoMundoAtual(e);
  e.mundosVisitados.splice(i, 1);
  e.mundoAtual = k > i ? k - 1 : k;
}

function normalizarEstado(e) {
  const base = estadoVazio();
  const out = Object.assign(base, e || {});
  for (const k of ['intensity', 'compras', 'companions', 'arquetipos', 'missoes', 'emprestimos', 'ajustes', 'recompras', 'mundosVisitados', 'equipe', 'batalhasPvp']) if (!Array.isArray(out[k])) out[k] = [];
  out.batalhasPvp = out.batalhasPvp.filter((b) => b && typeof b === 'object');
  // Onde o contractor está (Caderno). Sem marca (null), o último mundo da lista é o atual, como era antes do botão.
  if (!(Number.isInteger(out.mundoAtual) && out.mundoAtual >= 0 && out.mundoAtual <= out.mundosVisitados.length)) out.mundoAtual = null;
  delete out.pvpNaHistoria;
  if (!out.origemParceiro || typeof out.origemParceiro !== 'object' || Array.isArray(out.origemParceiro)) out.origemParceiro = null;
  out.equipe = out.equipe.filter((m) => m && typeof m === 'object');
  out.ordemContractors = Array.isArray(out.ordemContractors) ? out.ordemContractors.filter((k) => typeof k === 'string') : [];
  out.ordemCompanions = Array.isArray(out.ordemCompanions) ? out.ordemCompanions.filter((k) => typeof k === 'string') : [];
  // O par do DR X é contractor (a outra metade da Couple's Account): saves antigos o guardavam com papel Companion.
  for (const c of out.companions) if (c && c.entrada === 'drx') { c.papel = 'contractor'; delete c.de; }
  if (!out.tagsPessoas || typeof out.tagsPessoas !== 'object' || Array.isArray(out.tagsPessoas)) out.tagsPessoas = {};
  out.dr = Number.isInteger(out.dr) && out.dr >= 1 && out.dr <= 10 ? out.dr : 1;
  out.drx = out.drx === true;
  out.drxSeteDias = out.drxSeteDias === true;
  out.passaram180Dias = out.passaram180Dias === true;
  out.mesesDeContrato = Math.max(0, Math.trunc(Number(out.mesesDeContrato) || 0));
  out.tempest = normalizarTempest(out.tempest);
  out.emprestimo = Math.max(0, Math.trunc(Number(out.emprestimo) || 0));
  out.emprestimoNome = typeof out.emprestimoNome === 'string' ? out.emprestimoNome : '';
  out.compras = migrarCompraPelaLista(migrarTalentSharing(migrarTemplateStacking(out.compras)), D ? idsCompradosPelaLista(D) : null);
  // Regras da casa (fora do livro): só o que os limites do catálogo deixam; sem nada, o campo some (build igual à de antes).
  const casa = normalizarRegrasDaCasa(out.regrasDaCasa, D && D.casa ? D.casa.catalogo : null);
  if (casa) out.regrasDaCasa = casa;
  else delete out.regrasDaCasa;
  return out;
}

function tituloGrupo(grupo) {
  const g = D && D.documento && D.documento.grupos && D.documento.grupos[grupo];
  return g || humanizar(grupo);
}

function humanizar(slug) {
  const s = String(slug || '').replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------------------------------------------------------------------------
// Estado e histórico

export function estadoAtual() {
  return E;
}

function recalcular() {
  if (IX && D) sincronizarRebates();
  R = calcular(E, D);
  IXP = IX ? indiceComIntensity(IX, E.intensity || [], D.economia) : null;
  BLOQ = IX ? bloqueiosDeIntensity((E.intensity || []).filter((id) => !proibidaNoDrx(id)), IX, (E.compras || []).map((c) => c.id)) : new Map();
  planosDeBinding = new Map();
}

// Uma binding por vez: o que sai se esta binding entrar (a antiga e as expansões dela, com a devolução de 80% depois
// do chargen). null quando a opção não é binding, já está na build ou não há outra binding para trocar.
let planosDeBinding = new Map();
function trocaDeBinding(op) {
  if (!op || !ehBinding(op) || !D || comprasDe(op.id).length) return null;
  if (!planosDeBinding.has(op.id)) {
    let p = null;
    try { p = planoDeTrocaDeBinding(E, D, op.id); } catch (e) { p = null; }
    planosDeBinding.set(op.id, p && p.troca ? p : null);
  }
  return planosDeBinding.get(op.id);
}

// Intensity marcada que tira esta opção da loja, ou null. O que vem de graça de outra compra não conta.
function bloqueioDeIntensity(id) {
  return BLOQ.get(id) || null;
}

// Defense Rebates Disabled marcada (e valendo): a opção de Intensity, ou null.
const ID_REBATES_DESLIGADOS = 'intensity/defense-rebates-disabled';
function rebatesDesligados() {
  return (E.intensity || []).includes(ID_REBATES_DESLIGADOS) && !proibidaNoDrx(ID_REBATES_DESLIGADOS) ? IX.porId.get(ID_REBATES_DESLIGADOS) || null : null;
}

// Submissive and Yeetable marcada: a opção de Intensity, ou null. Com ela, compra de companion só por Yeet;
// Drop-In e Walk-In ainda podem usar Yoink para quem é do mundo natal.
function intensitySoYeet() {
  const id = ((D && D.economia && D.economia.regrasDeIntensity) || {}).soYeet;
  return id && (E.intensity || []).includes(id) && !proibidaNoDrx(id) ? IX.porId.get(id) || null : null;
}
function perkValeComSoYeet(perk) {
  if (perk === 'yeet') return true;
  const origens = ((D.economia.regrasDeIntensity || {}).yoinkDoMundoNatal) || [];
  return /^yoink/.test(perk || '') && origens.includes(E.origem && E.origem.id);
}

// Faixa do cartão bloqueado pela Intensity: sem a opção, só a nota; com a opção num save antigo, a nota pede para tirar.
function faixaDeBloqueio(opInt, comprada, chave) {
  return '<p class="faixa bloqueio bloqueio-intensity">' + svgIcone('cadeado') + '<span>' + esc(t(comprada ? chave + 'Comprada' : chave, opInt.nome)) + '</span></p>';
}

// Companions da build, contando as que vieram de missão e de PvP (essas não estão em E.companions).
function companionsDaBuild() {
  return E.companions.concat(recompensasDeMissoes(E).companions, recompensasDePvp(E).companions);
}

// Companions ganhas em missão concluída ou em luta de PvP vencida, na mesma ordem em que o motor as põe depois de
// E.companions (recompensasDeMissoes e recompensasDePvp). Cada uma aponta para o item que a guarda.
function companionsGanhas(e = E) {
  const out = [];
  (e.missoes || []).forEach((m, i) => {
    const nome = m && String(m.nome || '').trim();
    if (!nome || (m.situacao || 'concluida') !== 'concluida') return;
    (m.itens || []).forEach((it, k) => {
      if (it && !it.recusado && it.tipo === 'companion' && String(it.nome || '').trim()) out.push({ c: it, de: 'missao', i, k, origem: nome });
    });
  });
  (e.batalhasPvp || []).forEach((b, i) => {
    const nome = b && String(b.nome || '').trim();
    if (!nome || b.resultado !== 'vitoria' || !TIPOS_PVP_COM_ITENS.includes(b.tipo)) return;
    const como = TIPOS_PVP_COM_APOSTA.includes(b.tipo) ? 'clone' : b.tipo === 'outro' ? 'pvp' : 'captura';
    (b.itens || []).forEach((it, k) => {
      if (it && it.tipo === 'companion' && String(it.nome || '').trim()) out.push({ c: it, de: 'pvp', i, k, origem: nome, como });
    });
  });
  return out;
}

// A ordem do séquito, com as ganhas no lugar escolhido (setas ↑ ↓ da aba Companions). Cada posição é { p } (índice em
// e.companions) ou { g } (índice em ganhas); a mesma ordem das linhas do bloco Companions do motor.
function ordemDoSequito(e = E) {
  const ganhas = companionsGanhas(e);
  const comoNoMotor = ganhas.map((g) => ({ gratisDe: (g.de === 'missao' ? PREFIXO_MISSAO : PREFIXO_PVP) + g.origem, nome: String(g.c.nome).trim() }));
  return { ordem: ordemDasCompanions(e, comoNoMotor), ganhas, chaves: chavesDasGanhas(comoNoMotor) };
}

function itemDaCompanionGanha(e, de, i, k) {
  const lista = de === 'missao' ? e.missoes : e.batalhasPvp;
  const dono = lista && lista[i];
  const it = dono && dono.itens && dono.itens[k];
  return it && it.tipo === 'companion' ? it : null;
}

function rotuloDeCompanionGanha(g) {
  return g.de === 'missao' ? t('cp.ganhoMissao', g.origem) : t('cp.ganho.' + g.como, g.origem);
}

// Seletor da situação de uma companion ganha: muda o item da missão ou da luta (vender, morrer, exilar...).
function seletorDeSituacaoGanha(g, extra) {
  return '<select data-a="ganho-situacao" data-de="' + g.de + '" data-i="' + g.i + '" data-k="' + g.k + '" aria-label="' + esc(t('cp.estado') + ': ' + g.c.nome) + '"' + (extra || '') + '>' +
    ESTADOS_COMPANION.map((s) => '<option value="' + s + '"' + ((g.c.estado || 'no séquito') === s ? ' selected' : '') + '>' + esc(t('cp.estado.' + s)) + '</option>').join('') + '</select>';
}

// Defense Rebates automáticos: em cada Defense com desconto por pessoa, marca quem tem a tag dela
// (banco de personagens, Meus personagens ou ajuste à mão em Pessoas e tags). Quem o usuário desmarcou
// fica em rebatesTirados e não volta sozinho.
function sincronizarRebates() {
  if (!Array.isArray(E.compras) || !E.compras.length) return;
  limparRebatesDeQuemSaiu();
  if (rebatesDesligados()) return; // Defense Rebates Disabled: nada é marcado sozinho.
  let pessoas = null;
  E.compras.forEach((c) => {
    const op = IX.porId.get(c.id);
    if (!op || !(op.descontos || []).some((d) => d.tipo === 'porMembro')) return;
    if (!pessoas) pessoas = pessoasDaBuild().filter((p) => p.ativo);
    const tirados = new Set((c.rebatesTirados || []).map(normalizarNome));
    const l = Array.isArray(c.rebates) ? c.rebates.slice() : [];
    let mudou = false;
    for (const p of pessoas) {
      const n = normalizarNome(p.rebate);
      if (tirados.has(n) || l.some((x) => normalizarNome(x) === n)) continue;
      if (!sugereRebatePessoa(p, op.id)) continue;
      l.push(p.rebate);
      mudou = true;
    }
    if (mudou) c.rebates = l;
  });
}

// Quem saiu da build (companion removida, missão ou luta de PvP apagada) sai também dos descontos de Defense,
// marcados ou tirados. Quem só mudou de situação (vendida, levada...) fica: volta a dar desconto se voltar ao séquito.
function limparRebatesDeQuemSaiu() {
  if (!E.compras.some((c) => c && (Array.isArray(c.rebates) || Array.isArray(c.rebatesTirados)))) return;
  podarRebates(E.compras, pessoasDaBuild().map((p) => p.rebate));
}

function guardarRascunho() {
  gravarLocal(CHAVE_RASCUNHO, JSON.stringify(E));
  agendarAutoSalvar();
}

function aplicar(mutador) {
  const antes = JSON.stringify(E);
  mutador(E);
  const depois = JSON.stringify(E);
  if (antes === depois) return;
  hist.passado.push(antes);
  if (hist.passado.length > 200) hist.passado.shift();
  hist.futuro = [];
  recalcular();
  guardarRascunho();
  renderizarTudo();
}

// Desfazer e Refazer não apagam os sorteios do mundo (regras da casa) da mesma build: a lista só cresce.
function manterSorteios(atual, restaurado) {
  const m = sorteiosAposDesfazer(atual.regrasDaCasa, restaurado.regrasDaCasa);
  if (!m) return restaurado;
  const cr = restaurado.regrasDaCasa || { ligado: true, regras: [] };
  return normalizarEstado({ ...restaurado, regrasDaCasa: { ...cr, sorteios: m.sorteios, antes: m.antes } });
}

function desfazer() {
  if (!hist.passado.length) return;
  hist.futuro.push(JSON.stringify(E));
  E = manterSorteios(E, normalizarEstado(JSON.parse(hist.passado.pop())));
  recalcular();
  guardarRascunho();
  renderizarTudo();
}
function refazer() {
  if (!hist.futuro.length) return;
  hist.passado.push(JSON.stringify(E));
  E = manterSorteios(E, normalizarEstado(JSON.parse(hist.futuro.pop())));
  recalcular();
  guardarRascunho();
  renderizarTudo();
}

// ---------------------------------------------------------------------------
// Texto de preço

function precoTexto(op) {
  const c = op.custo || {};
  const moeda = c.moeda === 'IMG' ? ' IMG' : '';
  switch (c.tipo) {
    case 'gratis':
      return t('preco.gratis');
    case 'fixo':
      return c.valor + moeda;
    case 'sequencia':
    case 'porCompra': {
      const dep = c.depois ? ' +' + c.depois.incremento + '…' : '';
      return textoDaSequencia(c.valores || [], c.valoresImg) + dep + moeda;
    }
    case 'porEscolha':
      return t('preco.porEscolha');
    case 'dobraPorPessoa':
      return t('preco.dobraPorPessoa', c.valor + moeda);
    case 'precoDoTier':
      return t('preco.doTier');
    default:
      return t('preco.varia');
  }
}

// Preço de cada compra em sequência. Sequências longas juntam os valores repetidos ("200 + 11×100") para o preço caber no
// cartão; uma compra que também custa IMG vai entre parênteses com o crédito que ela cobra ou devolve ("(1 IMG − 900)").
export function textoDaSequencia(valores, valoresImg) {
  const imgs = valoresImg || [];
  const rotulo = (k) => {
    const v = valores[k];
    const img = imgs[k] || 0;
    if (!img) return String(v);
    return '(' + img + ' IMG' + (v ? (v < 0 ? ' − ' + -v : ' + ' + v) : '') + ')';
  };
  if (valores.length <= 4) return valores.map((v, k) => rotulo(k)).join(' + ');
  const grupos = [];
  valores.forEach((v, k) => {
    const r = rotulo(k);
    const g = grupos[grupos.length - 1];
    if (g && g.r === r) g.n++;
    else grupos.push({ r, n: 1 });
  });
  return grupos.map((g) => (g.n > 1 ? g.n + '×' + g.r : g.r)).join(' + ');
}

function custoEhManual(op) {
  return ['formula', 'diferencaDeTier', 'percentualDoTier'].includes((op.custo || {}).tipo);
}

// ---------------------------------------------------------------------------
// Consultas ao estado

function comprasDe(id) {
  const r = [];
  E.compras.forEach((c, idx) => {
    if (c.id === id) r.push({ c, idx });
  });
  return r;
}

function brindesPorId() {
  const m = new Map();
  for (const b of R.blocos) for (const l of b.linhas) if (l.gratisDe && l.op) m.set(l.op.id, l.gratisDe);
  return m;
}

function maxCompras(op) {
  if (!op.repeticao) return 1;
  return op.repeticao.max === undefined ? 1 : op.repeticao.max;
}

// Quantas cópias de cada opção já vêm de graça nesta build (de outra compra, do Danger Rating X, de missão ou PvP).
let gratisDoR = null;
function copiasGratisPorId() {
  if (gratisDoR && gratisDoR.R === R) return gratisDoR.m;
  const m = new Map();
  for (const b of (R && R.blocos) || []) for (const l of b.linhas) if (l.gratisDe && l.op) m.set(l.op.id, (m.get(l.op.id) || 0) + (l.quantidade || 1));
  gratisDoR = { R, m };
  return m;
}

// Quantas cópias ainda dá para comprar, tirando as que já vêm de graça (null = sem limite). Talent Sharing conta
// por Talent, no painel dele.
function maxComprasPagas(op) {
  const max = maxCompras(op);
  if (max === null || op.id === ID_TALENT_SHARING) return max;
  return Math.max(0, max - (copiasGratisPorId().get(op.id) || 0));
}

// Linhas pagas (as compras, sem os brindes) de uma opção no livro-caixa.
function linhasPagasDe(id) {
  const out = [];
  for (const b of (R && R.blocos) || []) for (const l of b.linhas) if (l.op && l.op.id === id && !l.gratisDe) out.push(l);
  return out;
}

function contagemDaAba(id) {
  if (id === 'contrato') return 0;
  if (id === 'intensity') return E.intensity.length;
  if (id === 'origens') return E.origem && E.origem.id ? 1 : 0;
  if (id === 'companions') return companionsDaBuild().length;
  let n = 0;
  for (const c of E.compras) {
    const op = IX.porId.get(c.id);
    if (op && op.categoria === id) n += 1;
  }
  return n;
}

// ---------------------------------------------------------------------------
// Renderização: topo

function renderTopo() {
  const btnIcone = (acao, icone, rotulo, extra) =>
    '<button class="btn icone" data-a="' + acao + '" data-foco="' + acao + '" title="' + esc(rotulo) + '" aria-label="' + esc(rotulo) + '"' + (extra || '') + '>' + svgIcone(icone) + '</button>';
  return (
    '<div class="topo-linha">' +
    '<div class="marca-app">' + LOGO_SVG + '<div class="marca-textos"><h1>' + esc(t('app.titulo')) + '</h1><span>' + esc(t('app.sub')) + '</span></div></div>' +
    '<div class="acoes-topo">' +
    '<div class="grupo-historico">' +
    btnIcone('desfazer', 'desfazer', t('topo.desfazer') + ' (Ctrl+Z)', hist.passado.length ? '' : ' disabled') +
    btnIcone('refazer', 'refazer', t('topo.refazer') + ' (Ctrl+Y)', hist.futuro.length ? '' : ' disabled') +
    '</div>' +
    '<button class="btn primario' + (temMudancaNaoSalva() ? ' pendente' : '') + '" data-a="salvar-topo" data-foco="salvar-topo" title="' + esc(t('topo.salvarDica')) + ' (Ctrl+S)" aria-label="' + esc(t('topo.salvar')) + '">' + svgIcone('salvar') + '<span class="rot">' + esc(t('topo.salvar')) + '</span></button>' +
    botaoNuvemDoTopo() +
    '<button class="btn" data-a="copiar-topo" data-foco="copiar-topo" title="' + esc(t('topo.copiarDica')) + '" aria-label="' + esc(t('topo.copiar')) + '">' + svgIcone('copiar') + '<span class="rot">' + esc(t('topo.copiar')) + '</span></button>' +
    '<div class="limpar-ancora">' +
    '<button class="btn perigo-suave" data-a="limpar" data-foco="limpar" title="' + esc(t('topo.limparDica')) + '" aria-label="' + esc(t('topo.limpar')) + '" aria-expanded="' + (confirmarLimpar ? 'true' : 'false') + '">' + svgIcone('lixeira') + '<span class="rot">' + esc(t('topo.limpar')) + '</span></button>' +
    (confirmarLimpar
      ? '<div class="confirmar-limpar" role="alertdialog" aria-label="' + esc(t('topo.limpar')) + '"><p><b>' + esc(t('topo.limparPergunta')) + '</b></p><p class="dica">' + esc(t('topo.limparDica')) + '</p><div class="linha-botoes"><button class="btn perigo" data-a="limpar-sim" data-foco="limpar-sim">' + esc(t('topo.limparSim')) + '</button><button class="btn" data-a="limpar-nao" data-foco="limpar-nao">' + esc(t('cp.cancelar')) + '</button></div></div>'
      : '') +
    '</div>' +
    '</div>' +
    '<div class="acoes-fixas">' + seletorDeIdioma() + '</div>' +
    '</div>' +
    '<p class="msg-topo" id="msg-topo" role="status" aria-live="polite"></p>'
  );
}

// ---------------------------------------------------------------------------
// Renderização: abas

function listaDeAbas() {
  const abas = [{ id: 'contrato', rotulo: t('aba.contrato') }];
  for (const b of BLOCOS) abas.push({ id: b.categoria, rotulo: b.titulo });
  abas.push({ id: 'companions', rotulo: t('aba.companions') });
  return abas;
}

// Abas do Caderno, depois dos passos da criação.
function abasDoCaderno() {
  return [
    { id: 'caderno', rotulo: t('aba.caderno'), n: 0 },
    { id: 'missoes', rotulo: t('aba.missoes'), n: E.missoes.length },
    { id: 'pvp', rotulo: 'PvP', n: (E.batalhasPvp || []).length },
    { id: 'pessoas', rotulo: t('aba.pessoas'), n: 0 },
    { id: 'meus', rotulo: t('aba.meus'), n: meus.length },
  ];
}

function renderAbas() {
  const etapas = listaDeAbas();
  const feitas = etapas.filter((a) => etapaTemEscolha(a.id)).length;
  const pct = Math.round((feitas / etapas.length) * 100);
  const botao = (a, marcador, n, caderno) => {
    const ativa = aba === a.id && !busca;
    return '<button class="aba' + (caderno ? ' caderno' : '') + (caderno === 'fora' ? ' fora-do-livro' : '') + (marcador === 'ok' ? ' feita' : '') + '" role="tab" data-a="aba" data-id="' + esc(a.id) + '" data-foco="aba:' + esc(a.id) +
      '" aria-selected="' + (ativa ? 'true' : 'false') + '"' + (ativa ? ' aria-current="step"' : '') + '>' +
      (marcador != null ? '<span class="num-passo" aria-hidden="true">' + (marcador === 'ok' ? svgIcone('ok') : marcador) + '</span>' : '') +
      '<span class="aba-icone">' + svgIcone(a.id) + '</span>' +
      '<span class="aba-rotulo">' + esc(a.rotulo) + '</span>' +
      (n ? '<span class="conta">' + n + '</span>' : '') + '</button>';
  };
  return (
    '<nav class="trilha" aria-label="' + esc(t('trilha.rotulo')) + '">' +
    '<div class="trilha-progresso"><div class="trilha-progresso-texto"><span>' + esc(t('trilha.progresso')) + '</span><b class="numero">' + feitas + '/' + etapas.length + '</b></div>' +
    '<div class="barra-progresso" role="progressbar" aria-valuemin="0" aria-valuemax="' + etapas.length + '" aria-valuenow="' + feitas + '" aria-label="' + esc(t('trilha.progressoTexto', feitas, etapas.length)) + '"><span style="width:' + pct + '%"></span></div></div>' +
    '<p class="trilha-titulo" aria-hidden="true">' + esc(t('trilha.criacao')) + '</p>' +
    '<div class="abas" role="tablist" aria-label="' + esc(t('aba.categorias')) + '">' +
    etapas.map((a, k) => botao(a, etapaTemEscolha(a.id) ? 'ok' : k + 1, contagemDaAba(a.id), false)).join('') +
    '</div>' +
    '<span class="divisor-abas" aria-hidden="true"></span>' +
    '<p class="trilha-titulo" aria-hidden="true">' + esc(t('trilha.caderno')) + '</p>' +
    '<div class="abas" role="tablist" aria-label="' + esc(t('aba.caderno')) + '">' +
    abasDoCaderno().map((a) => botao(a, null, a.n, true)).join('') +
    '</div>' +
    '<span class="divisor-abas" aria-hidden="true"></span>' +
    '<p class="trilha-titulo" aria-hidden="true">' + esc(t('trilha.foraDoLivro')) + '</p>' +
    '<div class="abas" role="tablist" aria-label="' + esc(t('trilha.foraDoLivro')) + '">' +
    abasForaDoLivro().map((a) => botao(a, null, a.n, 'fora')).join('') +
    '</div>' +
    '</nav>'
  );
}

// Uma etapa "tem escolha" quando a build já tem algo nela. O contrato conta quando o mundo ou o contractor foi preenchido.
function etapaTemEscolha(id) {
  if (id === 'contrato') return Boolean((E.mundo || '').trim() || (E.contractor || '').trim());
  return contagemDaAba(id) > 0;
}

// ---------------------------------------------------------------------------
// Renderização: opções

// Quem da build pode dar o Defense Rebate desta opção: quem está no séquito (ou a Origin) e tem a tag dela,
// mais quem já está marcado numa compra dela. Walk-In não conta ("having paid nothing to be themselves"), a não ser
// com Power Swap (como no motor), e com Defense Rebates Disabled ninguém dá desconto.
function quemDaRebate(op) {
  if (rebatesDesligados()) return [];
  const walkIn = !!(E.origem && E.origem.id === 'origens/walk-in');
  const pessoas = pessoasDaBuild().filter((p) => p.ativo && !(walkIn && p.rebate === 'contractor' && !swapDaPessoa(p)));
  const marcados = new Set();
  for (const c of E.compras || []) if (c && c.id === op.id) for (const n of c.rebates || []) marcados.add(normalizarNome(n));
  return pessoas.filter((p) => marcados.has(normalizarNome(p.rebate)) || sugereRebatePessoa(p, op.id)).map((p) => p.nome);
}

function marcasDe(op, brinde, falta) {
  const m = [];
  for (const tp of op.tipo || []) m.push('<span class="marca">' + esc(tp) + '</span>');
  if (op.soNaCriacao) m.push('<span class="marca">' + esc(t('marca.soCriacao')) + '</span>');
  if (op.repeticao) {
    const max = maxCompras(op);
    if (max === null) m.push('<span class="marca rep">' + svgIcone('repetir') + esc(t('marca.repetivel')) + '</span>');
    else if (max > 1) m.push('<span class="marca rep">' + svgIcone('repetir') + esc(t('marca.ateVezes', max)) + '</span>');
  }
  const descontos = (op.descontos || []).map((d) => {
    // Defense Rebate: a marca só aparece quando alguém da build tem a tag da Defense ou já está marcado nela.
    if (d.tipo === 'porMembro') {
      const quem = quemDaRebate(op);
      return quem.length ? d.percentual + '%' + (d.condicao ? ': ' + tm(d.condicao) : '') + ' (' + quem.join(', ') + ')' : '';
    }
    return d.tipo === 'porArquetipo' ? t('marca.descontoArquetipo') : d.percentual ? d.percentual + '%' + (d.condicao ? ': ' + tm(d.condicao) : '') : tm(d.condicao || d.motivo || '');
  }).filter(Boolean);
  if (descontos.length) m.push('<span class="marca desc" title="' + esc(t('marca.descontoDica', descontos.join('; '))) + '">' + svgIcone('desconto') + esc(t('marca.desconto')) + '</span>');
  if (op.verificado === false) m.push('<span class="marca nc" title="' + esc(t('marca.ncDica')) + '">' + esc(t('marca.naoConfirmado')) + '</span>');
  if (op.regraEspecial && !regraImpl(op.regraEspecial)) m.push('<span class="marca ni">' + esc(t('marca.naoImplementada')) + '</span>');
  if (brinde) m.push('<span class="marca grat">' + svgIcone('presente') + esc(t('marca.gratisDe', brinde)) + '</span>');
  if (falta && !falta.ok) m.push('<span class="marca falta">' + esc(t('marca.falta', tm(falta.falta))) + '</span>');
  if (falta && falta.declarado) m.push('<span class="marca nc">' + esc(t('marca.declarado', falta.declarado.map(tm).join('; '))) + '</span>');
  return m.length ? '<div class="marcas">' + m.join('') + '</div>' : '';
}

// Em que pé a opção está para esta build: comprada, grátis (dada por outra compra), bloqueada por requisito,
// sem créditos para a primeira compra, ou disponível.
function estadoDaOpcao(op, compras, brinde, falta, bloq) {
  if (compras.length) return 'comprada';
  if (brinde) return 'gratis';
  if (bloq) return 'bloqueada';
  if (falta && !falta.ok) return 'bloqueada';
  if (!cabeNoSaldo(op)) return 'sem-saldo';
  return 'disponivel';
}

const ROTULO_DO_ESTADO = { comprada: 'estado.comprada', gratis: 'estado.gratis', bloqueada: 'estado.bloqueada', 'sem-saldo': 'estado.semSaldo', disponivel: 'estado.disponivel' };
const ICONE_DO_ESTADO = { comprada: 'ok', gratis: 'presente', bloqueada: 'cadeado', 'sem-saldo': 'moedas', disponivel: 'mais' };

function seloDeEstado(estado) {
  return '<span class="selo-estado ' + estado + '">' + svgIcone(ICONE_DO_ESTADO[estado]) + esc(t(ROTULO_DO_ESTADO[estado])) + '</span>';
}

// Quanto falta para pagar a primeira compra agora, ou null quando o preço depende de escolha ou desconto.
function faltaParaComprar(op) {
  let p;
  try { p = precoDaCompra(op, 1, []); } catch (e) { return null; }
  if (!p || !p.ok) return null;
  const c = R.conferencia || {};
  if ((p.creditos || 0) > (c.saldoFinal || 0)) return { creditos: p.creditos - (c.saldoFinal || 0) };
  if ((p.img || 0) > ((c.img || {}).saldo || 0)) return { img: true };
  return null;
}

function regraImpl(id) {
  return regraImplementada(id);
}

// Escolhas já feitas por outras compras do grupo `escolha.semRepetir` (ex.: o tipo de joia do Tempest Jewelry e
// dos outros Luxury Goods), em forma normalizada. null quando a opção não tem esse grupo.
function escolhasTomadas(op, idx) {
  const extra = op.escolha && !op.escolha.multipla && op.escolha.semRepetir;
  if (!Array.isArray(extra)) return null;
  const ids = new Set([op.id, ...extra]);
  const r = new Set();
  E.compras.forEach((c, i) => {
    if (i === idx || !ids.has(c.id)) return;
    for (const x of Array.isArray(c.escolha) ? c.escolha : [c.escolha]) {
      const k = x ? normalizarNome(x) : '';
      if (k) r.add(k);
    }
  });
  return r;
}

// ---------------------------------------------------------------------------
// Resumo de cada alternativa de escolha (`escolha.opcoes[].resumo`): uma frase do documento que diz o que ela é ou
// faz, mostrada junto do botão, embaixo da lista de escolha e no quadro "O que é cada opção". No celular não há
// hover, então o texto fica à vista (ou num <details>, que abre com um toque).

function alternativaDaEscolha(op, valor) {
  if (!op.escolha || !valor) return null;
  const n = normalizarNome(valor);
  return (op.escolha.opcoes || []).find((o) => normalizarNome(o.valor) === n) || null;
}

// A frase da alternativa no idioma da interface, com os brindes dela (Elemental Shroud, Stronghold Themes) no fim.
function textoDaAlternativa(o) {
  if (!o) return '';
  const partes = [];
  if (o.resumo) partes.push(tmExato(o.resumo));
  if (Array.isArray(o.gratis) && o.gratis.length) {
    const nomes = o.gratis.map((g) => {
      const x = IX.porId.get(g.id);
      return (x ? x.nome : g.id) + ((g.quantidade || 1) > 1 ? ' ×' + g.quantidade : '');
    });
    partes.push(t('op.escolhaGratis', nomes.join(', ')));
  }
  return partes.join(' ');
}

const escolhaComResumo = (op) => !!(op.escolha && op.escolha.tipo === 'lista' && (op.escolha.opcoes || []).some((o) => o.resumo));

// Id do texto de uma alternativa, para o aria-describedby do botão que a compra.
const idDoResumo = (op, valor) => 'res-' + String(op.id + '-' + valor).replace(/[^A-Za-z0-9_-]+/g, '-');

// O que o jogador abriu ou fechou nos quadros "O que é cada opção" (o cartão é redesenhado a cada mudança).
const guiasAbertas = new Map();

// Quadro "O que é cada opção": a lista inteira, com a frase de cada uma. Abre sozinho quando há uma compra esperando a
// escolha, até o jogador fechar.
function guiaDaEscolha(op, chave, abertoPadrao) {
  if (!escolhaComResumo(op)) return '';
  const ops = op.escolha.opcoes || [];
  const aberto = guiasAbertas.has(chave) ? guiasAbertas.get(chave) : abertoPadrao;
  return (
    '<details class="guia-escolha" data-guia="' + esc(chave) + '"' + (aberto ? ' open' : '') + '><summary>' + svgIcone('info') + '<span>' + esc(t('op.guiaEscolha', ops.length)) + '</span></summary>' +
    '<ul>' + ops.map((o) => {
      const txt = textoDaAlternativa(o);
      return '<li><b>' + esc(tm(o.valor)) + (typeof o.custo === 'number' ? ' (' + esc(fmt(o.custo)) + ')' : '') + '</b>' + (txt ? ': ' + esc(txt) : '') + '</li>';
    }).join('') + '</ul></details>'
  );
}

// Escolhas livres de uma opção (`campos` nos dados: o Primal Element e a forma de dragão do Dragon Heart, o Domain e a
// Sacred Beast da Ascension). Uma caixa de texto por escolha, com as sugestões do documento (datalist) e a frase do
// documento embaixo. `attrs` leva o data-a e o que identifica quem guarda o valor (a compra, a origem ou o parceiro);
// `chave` faz os ids únicos na página. Escolha obrigatória em branco leva a marca "falta escolher".
function camposLivresHtml(op, valores, attrs, chave) {
  if (!op || !Array.isArray(op.campos) || !op.campos.length) return '';
  const v = valores && typeof valores === 'object' && !Array.isArray(valores) ? valores : {};
  const base = 'cl-' + String(chave).replace(/[^a-z0-9]+/gi, '-');
  const itens = op.campos.map((c) => {
    const valor = typeof v[c.chave] === 'string' ? v[c.chave] : '';
    const id = base + '-' + c.chave;
    const sug = Array.isArray(c.sugestoes) ? c.sugestoes : [];
    const falta = !c.opcional && !valor.trim();
    const marca = falta ? ' <span class="marca falta">' + esc(t('campo.falta')) + '</span>' : c.opcional ? ' <span class="opcional">' + esc(t('campo.opcional')) + '</span>' : '';
    const dica = c.dica ? '<p class="dica" id="' + esc(id) + '-dica">' + esc(tm(c.dica)) + '</p>' : '';
    // Exemplos que cabem na caixa do celular: até três, sem passar de uns 24 caracteres (pelo menos um).
    const ex = sug.reduce((acc, x) => (acc.length < 3 && (!acc.length || (acc.join(', ') + ', ' + x).length <= 24) ? acc.concat([x]) : acc), []);
    const ph = ex.length ? t('campo.exemplos', ex.join(', ')) : t('campo.escreva');
    const comum = ' id="' + esc(id) + '" ' + attrs + ' data-k="' + esc(c.chave) + '" data-foco="' + esc(id) + '" placeholder="' + esc(ph) + '" maxlength="' + (c.longo ? 600 : 160) + '"' +
      (c.dica ? ' aria-describedby="' + esc(id) + '-dica"' : '') + (falta ? ' aria-invalid="true"' : '');
    const caixa = c.longo
      ? '<textarea rows="3"' + comum + '>' + esc(valor) + '</textarea>'
      : '<input type="text" autocomplete="off"' + (sug.length ? ' list="' + esc(id) + '-sug"' : '') + comum + ' value="' + esc(valor) + '">' +
        (sug.length ? '<datalist id="' + esc(id) + '-sug">' + sug.map((x) => '<option value="' + esc(x) + '"></option>').join('') + '</datalist>' : '');
    return '<div class="campo-livre"><label class="campo largo" for="' + esc(id) + '"><span class="campo-livre-rotulo">' + esc(tm(c.rotulo)) + marca + '</span></label>' + caixa + dica + '</div>';
  });
  return '<fieldset class="campos-livres"><legend>' + esc(t('campo.titulo', op.campos.length)) + '</legend>' + itens.join('') + '</fieldset>';
}

// Guarda uma escolha livre em `campos` (compra ou origem): texto em branco apaga a chave, e sem nenhuma o campo sai.
function mudarCampoLivre(alvo, chave, valor) {
  if (!alvo || !chave) return;
  const txt = String(valor || '').trim();
  const cs = alvo.campos && typeof alvo.campos === 'object' && !Array.isArray(alvo.campos) ? { ...alvo.campos } : {};
  if (txt) cs[chave] = txt;
  else delete cs[chave];
  if (Object.keys(cs).length) alvo.campos = cs;
  else delete alvo.campos;
}

// A frase da alternativa escolhida numa compra, embaixo da lista de escolha.
function resumoDaEscolhida(op, valor) {
  const txt = textoDaAlternativa(alternativaDaEscolha(op, valor));
  return txt ? '<p class="resumo-escolha">' + esc(txt) + '</p>' : '';
}

// `escolha.comprarPelaLista` (Elemental Inkarnation): o cartão mostra os valores que ainda dá para comprar, cada um
// um botão que compra já com o valor escolhido. O que outra compra já tem some da lista; com tudo comprado, nada.
function listaDeCompra(op, compras, fraco) {
  if (bloqueioDeIntensity(op.id)) return '';
  const e = op.escolha;
  const tomadas = escolhasTomadas(op, -1) || new Set();
  const livres = (e.opcoes || []).filter((o) => !tomadas.has(normalizarNome(o.valor)));
  const max = maxCompras(op);
  if (!livres.length || (max !== null && compras.length >= max)) return '';
  const feitas = compras.reduce((n, { c }) => n + Math.max(1, Math.trunc(Number(c.quantidade) || 1)), 0);
  const p = precoDaCompra(op, feitas + 1, []);
  const preco = p && p.ok ? fmt(p.creditos) : precoTexto(op);
  const titulo = t(compras.length ? 'op.listaOutro' : 'op.listaPrimeiro', preco);
  // Com resumo, cada botão leva o nome e, embaixo, a frase do que o valor é (no celular não há hover para dizer isso).
  const comResumo = escolhaComResumo(op);
  const botao = (o) => {
    const txt = comResumo ? textoDaAlternativa(o) : '';
    const id = idDoResumo(op, o.valor);
    // O botão com frase é um cartãozinho claro (tingido de roxo quando dá para comprar): doze blocos roxos cheios
    // pesariam demais no cartão.
    const classe = txt ? ' escolha-btn' + (fraco ? '' : ' escolha-livre') : fraco ? '' : ' primario';
    return '<button class="btn mini' + classe + '" data-a="adicionar-escolha" data-id="' + esc(op.id) + '" data-v="' + esc(o.valor) + '" data-foco="adicionar-escolha:' + esc(op.id) + ':' + esc(o.valor) + '" aria-label="' + esc(t('op.adicionar') + ': ' + op.nome + ' (' + tm(o.valor) + ')') + '"' + (txt ? ' aria-describedby="' + esc(id) + '"' : '') + '>' + svgIcone('mais') +
      (txt ? '<span class="escolha-texto"><span class="escolha-nome">' + esc(tm(o.valor)) + '</span><span class="escolha-resumo" id="' + esc(id) + '">' + esc(txt) + '</span></span>' : '<span>' + esc(tm(o.valor)) + '</span>') + '</button>';
  };
  return (
    '<div class="lista-compra" role="group" aria-label="' + esc(titulo) + '"><p class="dica">' + esc(titulo) + '</p><div class="lista-compra-botoes' + (comResumo ? ' com-resumo' : '') + '">' +
    livres.map(botao).join('') +
    '</div></div>'
  );
}

function controlesDaCompra(op, c, idx) {
  const h = [];
  const max = maxCompras(op);
  const multipla = !!(op.escolha && op.escolha.multipla);
  const tomadas = escolhasTomadas(op, idx);
  // Com escolha que não se repete (Luxury Goods), cada compra é uma linha com o seu tipo: sem contador, a não
  // ser num save antigo que já tem mais de uma na mesma linha (para poder baixar).
  // Compra feita para uma pessoa (Added Potential, Power Swap): uma compra por pessoa, sem contador, a não ser num
  // save antigo que já tem mais de uma na mesma linha.
  const porPessoa = op.compraPorPessoa && op.id !== ID_TEMPLATE_I && op.id !== ID_TEMPLATE_II;
  const semContador = (tomadas || porPessoa) && (c.quantidade || 1) <= 1;
  if (porPessoa) {
    const quem = pessoaDaCompraPorPessoa(op, c);
    const pessoas = pessoasParaTemplate();
    const conhecida = !quem || pessoas.some((p) => normalizarNome(p.chave) === normalizarNome(quem));
    const lista = conhecida ? pessoas : pessoas.concat([{ chave: quem, rotulo: t('ts.foraDaBuild', quem) }]);
    h.push('<label class="campo">' + esc(t('ts.pessoa')) + '<select data-a="compra-pessoa" data-i="' + idx + '" data-foco="compra-pessoa:' + idx + '">' +
      '<option value=""' + (quem ? '' : ' selected') + '>' + esc(t('op.escolherPessoa')) + '</option>' +
      lista.map((p) => '<option value="' + esc(p.chave) + '"' + (quem && normalizarNome(p.chave) === normalizarNome(quem) ? ' selected' : '') + '>' + esc(p.rotulo) + '</option>').join('') + '</select></label>');
  }
  if (!multipla && !semContador && (max === null || max > 1)) {
    const q = c.quantidade || 1;
    h.push(
      '<span class="stepper"><button class="btn mini" data-a="menos" data-i="' + idx + '" data-foco="menos:' + idx + '" aria-label="' + esc(t('op.menos')) + '"' + (q <= 1 ? ' disabled' : '') + '>−</button>' +
      '<output aria-label="' + esc(t('op.quantidade')) + '">' + q + '</output>' +
      '<button class="btn mini" data-a="mais" data-i="' + idx + '" data-foco="mais:' + idx + '" aria-label="' + esc(t('op.mais')) + '"' + ((maxComprasPagas(op) !== null && q >= maxComprasPagas(op)) || bloqueioDeIntensity(op.id) ? ' disabled' : '') + '>+</button></span>'
    );
  }
  if (op.escolha) {
    const e = op.escolha;
    const atual = Array.isArray(c.escolha) ? c.escolha : c.escolha ? [c.escolha] : [];
    if (e.tipo === 'lista') {
      if (multipla) {
        h.push(
          '<fieldset class="campo" style="border:0;padding:0;margin:0"><legend>' + esc(tm(e.rotulo) || t('op.escolha')) + '</legend>' +
          (e.opcoes || [])
            .map((o) => {
              const marcado = atual.some((x) => normalizarNome(x) === normalizarNome(o.valor));
              const rotulo = esc(tm(o.valor)) + (typeof o.custo === 'number' ? ' (' + o.custo + ')' : '');
              const txt = textoDaAlternativa(o);
              // Com resumo (Personal Shipwright), a frase fica embaixo do nome, dentro da mesma caixa.
              return '<label class="check' + (txt ? ' check-com-resumo' : '') + '"><input type="checkbox" data-a="escolha-multi" data-i="' + idx + '" data-v="' + esc(o.valor) + '"' + (marcado ? ' checked' : '') + '> ' +
                (txt ? '<span class="escolha-texto"><span class="escolha-nome">' + rotulo + '</span><span class="escolha-resumo">' + esc(txt) + '</span></span>' : rotulo) + '</label>';
            })
            .join('') + '</fieldset>'
        );
      } else {
        // Com `semRepetir`, some da lista o que outra compra do grupo já escolheu; a escolha desta compra fica,
        // marcada como repetida quando outra também a tem (save antigo), para dar para trocar.
        const minha = atual[0] ? normalizarNome(atual[0]) : '';
        const repetida = !!(tomadas && minha && tomadas.has(minha));
        const visiveis = (e.opcoes || []).filter((o) => !tomadas || !tomadas.has(normalizarNome(o.valor)) || normalizarNome(o.valor) === minha);
        h.push(
          '<label class="campo">' + esc(tm(e.rotulo) || t('op.escolha')) + '<select data-a="escolha" data-i="' + idx + '" data-foco="escolha:' + idx + '">' +
          '<option value="">' + esc(t('op.escolher')) + '</option>' +
          visiveis.map((o) => {
            const sel = minha && minha === normalizarNome(o.valor);
            return '<option' + (sel ? ' selected' : '') + ' value="' + esc(o.valor) + '">' + esc(tm(o.valor)) + (typeof o.custo === 'number' ? ' (' + o.custo + ')' : '') + (sel && repetida ? ' (' + esc(t('op.repetida')) + ')' : '') + '</option>';
          }).join('') +
          '</select></label>'
        );
        if (repetida) h.push('<span class="ficha ruim">' + esc(t('op.repetidaDica')) + '</span>');
        // O que a alternativa escolhida é, logo embaixo da lista (a lista do celular só mostra os nomes).
        h.push(resumoDaEscolhida(op, atual[0]));
      }
    } else {
      h.push('<label class="campo largo">' + esc(tm(e.rotulo) || t('op.escolha')) + '<input type="text" data-a="escolha" data-i="' + idx + '" data-foco="escolha:' + idx + '" value="' + esc(atual[0] || '') + '"></label>');
    }
  }
  if (op.campos) h.push(camposLivresHtml(op, c.campos, 'data-a="campo-livre" data-i="' + idx + '"', 'compra-' + idx));
  const rebate = (op.descontos || []).find((d) => d.tipo === 'porMembro');
  if (rebate) {
    const marcados = new Set((Array.isArray(c.rebates) ? c.rebates : []).map((x) => normalizarNome(x)));
    // Defense Rebates Disabled: as caixas ficam desativadas; a que já vem marcada de um save antigo fica livre para desmarcar.
    const desligados = rebatesDesligados();
    const pessoas = [{ nome: 'contractor', rotulo: t('rebate.contractor') }].concat(
      companionsDaBuild().filter((cp) => cp.papel !== 'figurante' && (cp.estado || 'no séquito') === 'no séquito').map((cp) => ({ nome: cp.nome, rotulo: cp.nome + ' (T' + cp.tier + ')', sugere: sugereRebate(cp.nome, cp.obra, op.id) })));
    if (sugereRebatePessoa(pessoasDaBuild()[0], op.id)) pessoas[0].sugere = true;
    h.push(
      '<fieldset class="campo rebates"><legend>' + esc(t('rebate.titulo', tm(rebate.condicao) || '')) + '</legend>' +
      (desligados ? faixaDeBloqueio(desligados, marcados.size > 0, 'intensity.bloqueiaRebate') : '') +
      pessoas.map((p) => '<label class="check"><input type="checkbox" data-a="rebate" data-i="' + idx + '" data-v="' + esc(p.nome) + '" data-foco="rebate:' + idx + ':' + esc(p.nome) + '"' +
        (marcados.has(normalizarNome(p.nome)) ? ' checked' : desligados ? ' disabled' : '') + '> ' + esc(p.rotulo) + (p.sugere && !desligados ? ' <span class="ficha bom" title="' + esc(t('banco.sugestaoDica')) + '">★ ' + esc(t('banco.sugestao')) + '</span>' : '') + '</label>').join('') +
      (desligados ? '' : companionsDaBuild().length ? '<span class="dica">' + esc(t('rebate.auto')) + '</span>' : '<span class="dica">' + esc(t('rebate.semCompanions')) + '</span>') +
      '</fieldset>'
    );
  }
  const decl = new Set(Array.isArray(c.declaracoes) ? c.declaracoes : []);
  for (const d of op.descontos || []) {
    if (d.tipo === 'condicao') {
      h.push(
        '<label class="check"><input type="checkbox" data-a="declarar" data-i="' + idx + '" data-v="' + esc(d.id) + '"' + (decl.has(d.id) ? ' checked' : '') + '> ' +
        esc(t('op.condicaoVale', d.percentual, tm(d.condicao) || d.id)) + '</label>'
      );
    }
  }
  // No DR X, Power Swap para X ou Y é o da companion do contrato e sai de graça: não pede custo à mão.
  const swapDaParceiraDrx = !!(E.drx && op.custo && op.custo.tipo === 'diferencaDeTier' && c.swap && ((D.economia.dangerRatingX || {}).tiersParceira || []).includes(String(normalizarTier(c.swap.para))));
  const swapCalculado = swapDaParceiraDrx || (op.custo && op.custo.tipo === 'diferencaDeTier' && c.swap && custoPowerSwap(D.economia, c.swap).ok);
  if (op.custo && op.custo.tipo === 'diferencaDeTier') {
    const sw = c.swap || {};
    const opcoesTier = (atual) => '<option value="">—</option>' + TIERS.map((x) => '<option value="' + x + '"' + (String(atual) === x ? ' selected' : '') + '>' + x + '</option>').join('');
    h.push(
      '<fieldset class="rebates"><legend>' + esc(t('swap.titulo')) + '</legend>' +
      '<label class="campo">' + esc(t('swap.de')) + '<select data-a="swap" data-campo="de" data-i="' + idx + '" data-foco="swap-de:' + idx + '">' + opcoesTier(sw.de) + '</select></label> ' +
      '<label class="campo">' + esc(t('swap.para')) + '<select data-a="swap" data-campo="para" data-i="' + idx + '" data-foco="swap-para:' + idx + '">' + opcoesTier(sw.para) + '</select></label> ' +
      '<label class="campo">' + esc(t('swap.situacao')) + '<select data-a="swap" data-campo="situacao" data-i="' + idx + '" data-foco="swap-sit:' + idx + '">' +
      SITUACOES_SWAP.map((s) => '<option value="' + s + '"' + ((sw.situacao || 'nova') === s ? ' selected' : '') + '>' + esc(t('swap.sit.' + s)) + '</option>').join('') + '</select></label>' +
      '<p class="dica">' + esc(t('swap.dica')) + '</p>' +
      (swapDaParceiraDrx ? '<p class="dica dica-drx">' + esc(t('swap.drxParceira')) + '</p>' : '') + '</fieldset>'
    );
  }
  if (custoEhManual(op) && !swapCalculado) {
    h.push('<label class="campo">' + esc(t('op.custoManual')) + '<input type="number" inputmode="numeric" data-a="custo-manual" data-i="' + idx + '" data-foco="custo-manual:' + idx + '" value="' + esc(c.custoManual || 0) + '"></label>');
  }
  if ((op.descontos || []).some((d) => d.tipo !== 'condicao') || (op.regraEspecial && !regraImpl(op.regraEspecial) && !custoEhManual(op))) {
    h.push('<label class="campo">' + esc(t('op.descontoManual')) + '<input type="number" min="0" inputmode="numeric" data-a="desconto-manual" data-i="' + idx + '" data-foco="desconto-manual:' + idx + '" value="' + esc(c.descontoManual || 0) + '"></label>');
  }
  h.push('<button class="btn mini perigo" data-a="remover" data-i="' + idx + '" data-foco="remover:' + idx + '">' + esc(t('op.remover')) + '</button>');
  return h.join('');
}

// Texto do documento: as linhas iniciais "Rótulo: valor" (Cost, Intensity, Requires...) viram fichas,
// o resto vira parágrafos e listas.
const ROTULOS_DE_FICHA = /^(Intensity|Cost|Base Cost|Requires|Compatibility|Condition|Type|Types|Tags?|Discount|Upgrade|Note|Capstone Cost|Cost per Purchase)\s*:/i;

function separarTexto(texto) {
  const linhas = String(texto || '').split('\n');
  const fichas = [];
  let k = 0;
  while (k < linhas.length && (ROTULOS_DE_FICHA.test(linhas[k].trim()) || !linhas[k].trim())) {
    if (linhas[k].trim()) fichas.push(linhas[k].trim());
    k++;
  }
  return { fichas, corpo: linhas.slice(k).join('\n').trim() };
}

function htmlDoTexto(corpo) {
  const out = [];
  let lista = null;
  for (const bruta of corpo.split('\n')) {
    const l = bruta.trim();
    if (!l) { if (lista) { out.push('<ul>' + lista.join('') + '</ul>'); lista = null; } continue; }
    const m = /^(\s*)\*\s+(.*)$/.exec(bruta);
    if (m) {
      (lista || (lista = [])).push('<li' + (m[1].length >= 2 ? ' class="sub"' : '') + '>' + esc(m[2]) + '</li>');
    } else {
      if (lista) { out.push('<ul>' + lista.join('') + '</ul>'); lista = null; }
      out.push('<p>' + esc(l) + '</p>');
    }
  }
  if (lista) out.push('<ul>' + lista.join('') + '</ul>');
  return out.join('');
}

// Texto do documento com corte: os longos mostram o começo e um botão para abrir o resto.
function textoRecortavel(chave, corpo, classe, formato = 'doc', lang = 'en') {
  const aberto = textosAbertos.has(chave);
  const longo = corpo.length > TAMANHO_DO_TRECHO + 200;
  let mostrado = corpo;
  if (longo && !aberto) {
    const corte = corpo.lastIndexOf('\n', TAMANHO_DO_TRECHO);
    mostrado = corte > TAMANHO_DO_TRECHO / 2 ? corpo.slice(0, corte).trim() : corpo.slice(0, TAMANHO_DO_TRECHO).trim() + '…';
  }
  let h = '<div class="' + classe + '" lang="' + lang + '">' + (formato === 'md' ? htmlDoMarkdown(mostrado) : htmlDoTexto(mostrado)) + '</div>';
  if (longo) {
    h += '<button class="btn mini link" data-a="ler-tudo" data-id="' + esc(chave) + '" data-foco="ler-tudo:' + esc(chave) + '">' +
      esc(aberto ? t('texto.lerMenos') : t('texto.lerTudo', Math.max(1, Math.round(corpo.length / 1000)))) + '</button>';
  }
  return h;
}

// Markdown simples da referência em português: parágrafos, listas (com níveis), **negrito**, subtítulos e tabelas.
function mdInline(s) {
  return esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<i>$2</i>');
}

function htmlDoMarkdown(md) {
  const out = [];
  const pilha = []; // níveis de recuo das listas abertas
  const fechar = (ate) => { while (pilha.length > ate) { pilha.pop(); out.push('</li></ul>'); } };
  let tabela = null;
  const fecharTabela = () => {
    if (!tabela) return;
    const linhas = tabela.filter((l) => !/^\|\s*:?-{2,}/.test(l));
    out.push('<div class="tabela-rolavel"><table class="tabela-doc">' + linhas.map((l, k) => {
      const cel = l.replace(/^\||\|$/g, '').split('|').map((c) => mdInline(c.trim()));
      const tag = k === 0 ? 'th' : 'td';
      return '<tr>' + cel.map((c) => '<' + tag + '>' + c + '</' + tag + '>').join('') + '</tr>';
    }).join('') + '</table></div>');
    tabela = null;
  };
  for (const bruta of String(md || '').split('\n')) {
    if (/^\s*\|/.test(bruta)) { fechar(0); (tabela || (tabela = [])).push(bruta.trim()); continue; }
    fecharTabela();
    if (!bruta.trim()) continue;
    const h = /^(#{1,6})\s+(.*)$/.exec(bruta);
    if (h) { fechar(0); out.push('<h4 class="sub-doc">' + mdInline(h[2]) + '</h4>'); continue; }
    const li = /^(\s*)[-*]\s+(.*)$/.exec(bruta);
    if (li) {
      const nivel = Math.floor(li[1].replace(/\t/g, '  ').length / 2);
      if (pilha.length && nivel < pilha.length - 1) fechar(nivel + 1);
      if (nivel + 1 > pilha.length) { pilha.push(nivel); out.push('<ul><li>'); }
      else out.push('</li><li>');
      out.push(mdInline(li[2]));
      continue;
    }
    fechar(0);
    out.push('<p>' + mdInline(bruta.trim()) + '</p>');
  }
  fecharTabela();
  fechar(0);
  return out.join('');
}

// Textos completos do idioma atual: em inglês, o original do documento (se a página tiver); se não, a referência em português.
function textosDoIdioma() {
  const d = D.documento || {};
  if (idiomaAtual() === 'en' && d.en && Object.keys(d.en.textos || {}).length) return { ...d.en, formato: 'doc', lang: 'en' };
  return { ...(d.pt || { textos: {}, intros: {} }), formato: 'md', lang: 'pt-BR' };
}

function temTextosCompletos() {
  return Object.keys(textosDoIdioma().textos || {}).length > 0;
}

function nomesDeIds(ids) {
  return (ids || []).map((id) => (IX.porId.get(id) || { nome: id }).nome);
}

// Bloco de descrição de um cartão: fichas, texto completo (se houver e o modo for "completo") ou o resumo curto.
function blocoDescricao(op, extrasFicha) {
  const tx = textosDoIdioma();
  const texto = prefs.texto === 'completo' ? (tx.textos || {})[op.id] : '';
  const fichas = [];
  let corpo = '';
  if (texto && tx.formato === 'doc') {
    const sep = separarTexto(texto);
    for (const f of sep.fichas) {
      const i = f.indexOf(':');
      fichas.push('<span class="ficha"><b>' + esc(f.slice(0, i)) + ':</b> ' + esc(f.slice(i + 1).trim()) + '</span>');
    }
    corpo = sep.corpo;
  } else if (texto) {
    corpo = texto;
  }
  for (const x of extrasFicha || []) fichas.push(x);
  let h = fichas.length ? '<div class="fichas">' + fichas.join('') + '</div>' : '';
  if (corpo) h += textoRecortavel(op.id, corpo, 'texto-doc', tx.formato, tx.lang);
  else if (resumoDaOpcao(op)) h += '<p class="resumo">' + esc(resumoDaOpcao(op)) + '</p>';
  return h;
}

// Resumo curto: em português, o resumo próprio; em inglês, o começo do texto do documento (até duas frases).
function resumoDaOpcao(op) {
  const en = idiomaAtual() === 'en' ? ((D.documento || {}).en || {}).textos || {} : null;
  if (!en || !en[op.id]) return op.resumo || '';
  const primeiro = separarTexto(en[op.id]).corpo.split('\n').map((l) => l.trim()).find(Boolean) || '';
  const frases = primeiro.match(/[^.!?]+[.!?]+(\s|$)/g) || [primeiro];
  let r = '';
  for (const f of frases) { if (r && (r + f).length > 280) break; r += f; if (r.length > 160) break; }
  r = r.trim() || primeiro;
  return r.length > 320 ? r.slice(0, 300).replace(/\s+\S*$/, '') + '…' : r;
}

function fichaExclusoes(op) {
  const ex = nomesDeIds(op.exclusoes);
  return ex.length ? ['<span class="ficha ruim"><b>' + esc(t('ficha.incompativel')) + '</b> ' + esc(ex.join(', ')) + '</span>'] : [];
}

// Grupos recolhidos (por exemplo Dragon, Lunarian e Machina em Heritage): ficam guardados nas preferências.
// Na busca, tudo aparece aberto.
function grupoRecolhido(grupo) {
  return !busca && Array.isArray(prefs.recolhidos) && prefs.recolhidos.includes(grupo);
}

function contagemDoGrupo(ops) {
  let compradas = 0;
  for (const op of ops) if (comprasDe(op.id).length || E.intensity.includes(op.id)) compradas++;
  return { total: ops.length, compradas };
}

// Abre o bloco do grupo (<section class="bloco-grupo">) com o topo (título, texto de abertura e `extra`, como a regra
// de escolha da Intensity) num cartão só; quem chama fecha com FIM_DE_GRUPO depois dos cartões das opções.
const FIM_DE_GRUPO = '</section>';
function cabecalhoDeGrupo(grupo, ops, extra = '') {
  const tx = textosDoIdioma();
  const intro = (tx.intros || {})[grupo] || '';
  const fechado = grupoRecolhido(grupo);
  const n = contagemDoGrupo(ops || []);
  return '<section class="bloco-grupo ' + (fechado ? 'fechado' : 'aberto') + '"><div class="grupo-topo"><h2 class="grupo"><button class="grupo-botao" data-a="grupo-alternar" data-id="' + esc(grupo) + '" data-foco="grupo:' + esc(grupo) + '" aria-expanded="' + (fechado ? 'false' : 'true') + '">' +
    '<span class="seta" aria-hidden="true">' + (fechado ? '▸' : '▾') + '</span>' + esc(tituloGrupo(grupo)) +
    '<span class="grupo-conta">' + esc(t('grupo.conta', n.total)) + (n.compradas ? ' · ' + esc(t('grupo.compradas', n.compradas)) : '') + '</span></button></h2>' +
    (!fechado && intro && prefs.texto === 'completo' ? textoRecortavel('grupo:' + grupo, intro, 'texto-doc intro-grupo', tx.formato, tx.lang) : '') +
    (fechado ? '' : extra) + '</div>';
}

function botoesDeGrupos(grupos) {
  if (busca || grupos.length < 2) return '';
  return '<div class="linha-botoes grupos-acoes"><button class="btn mini" data-a="grupos-recolher" data-id="' + esc(grupos.join('|')) + '">' + esc(t('grupo.recolherTodos')) + '</button>' +
    '<button class="btn mini" data-a="grupos-abrir" data-id="' + esc(grupos.join('|')) + '">' + esc(t('grupo.abrirTodos')) + '</button></div>';
}

// Pré-requisito com links: cada opção citada vira um link para o cartão dela, mesmo em outra aba.
// O que não é uma opção da lista (Intensity mínima, condição declarada, id que não existe) fica como texto.
function requisitoComLinks(r) {
  const abas = new Set(listaDeAbas().map((a) => a.id));
  return partesDoRequisito(r, IX).map((p) => {
    const destino = p.id && IX.porId.get(p.id);
    if (!destino || !abas.has(destino.categoria)) return esc(tm(p.texto));
    const titulo = t('requisito.irPara', tm(p.texto), IX.titulos.get(destino.categoria) || destino.categoria);
    return '<a class="link-requisito" href="#op-' + esc(p.id) + '" data-a="ir-requisito" data-id="' + esc(p.id) + '" title="' + esc(titulo) + '">' + esc(tm(p.texto)) + '</a>';
  }).join('');
}

// Põe um trecho de HTML no lugar do marcador \u0001 de uma frase traduzida (o resto da frase é escapado).
function textoComLinks(frase, html) {
  const k = frase.indexOf('\u0001');
  return k < 0 ? esc(frase) + ' ' + html : esc(frase.slice(0, k)) + html + esc(frase.slice(k + 1));
}

// Leva até o cartão de uma opção: troca de aba, limpa a busca, abre o grupo recolhido e, se o filtro
// esconde o cartão, volta o filtro para Todas. O cartão rola para o meio da tela, pisca e recebe o foco.
function irParaOpcao(id) {
  const op = IX.porId.get(id);
  if (!op) return false;
  aba = op.categoria;
  busca = '';
  $('#busca').value = '';
  companionEmEdicao = null; companionGanhaEmEdicao = null;
  if (op.grupo && Array.isArray(prefs.recolhidos) && prefs.recolhidos.includes(op.grupo)) {
    prefs.recolhidos = prefs.recolhidos.filter((g) => g !== op.grupo);
    gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
  }
  renderizarTudo();
  let el = doc.getElementById('op-' + id);
  if (!el && filtroAtual() !== 'todas') {
    prefs.filtro = 'todas';
    prefs.esconderBloqueadas = false;
    gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
    renderizarTudo();
    el = doc.getElementById('op-' + id);
    if (el) avisarNoTopo(t('requisito.filtroTodas', op.nome));
  }
  if (!el) return false;
  const suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  el.setAttribute('tabindex', '-1');
  el.classList.remove('alvo');
  void el.offsetWidth;
  el.classList.add('alvo');
  el.addEventListener('animationend', () => el.classList.remove('alvo'), { once: true });
  if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: suave ? 'smooth' : 'auto' });
  el.focus({ preventScroll: true });
  return true;
}

function renderOpcao(opDado, brindes, mostrarCategoria) {
  const op = (IXP && IXP.porId.get(opDado.id)) || opDado;
  const compras = comprasDe(op.id);
  const brinde = brindes.get(op.id);
  const falta = compras.length ? null : requisitoAtendido(op, R, D);
  const bloq = brinde ? null : bloqueioDeIntensity(op.id);
  const estado = estadoDaOpcao(op, compras, brinde, falta, bloq);
  const classe = 'opcao estado-' + estado + (compras.length ? ' sel' : brinde ? ' gratis' : '') + (falta && !falta.ok ? ' falta' : '') + (destaqueOpcao === op.id ? ' mudou' : '');
  const perkDeCompanion = Object.values(PERKS_DE_COMPRA).some((p) => p.id === op.id);
  const precoGratis = (op.custo || {}).tipo === 'gratis';
  // Brinde que já enche o que dá para ter: o cartão mostra que já é seu e não oferece compra. Se ainda cabe mais uma
  // cópia (o segundo nível de uma Defense), o preço é o da cópia seguinte.
  const nGratis = brinde ? copiasGratisPorId().get(op.id) || 0 : 0;
  const jaEhSeu = !!brinde && op.id !== ID_TALENT_SHARING && maxComprasPagas(op) === 0;
  let acao = '';
  let corpo = '';
  if (op.id === ID_TALENT_SHARING) {
    // Talent Sharing: os Talents do contractor, cada um com a sua caixa "Compartilhar", e as regras em cima.
    corpo = painelTalentSharing(op, compras);
  } else if (op.id === ID_TEMPLATE_I && compras.length) {
    // Template Stacking I: um template por linha (pessoa, template e tier 5), com as regras em cima.
    corpo = painelTemplates(op, compras);
  } else if (op.id === ID_POWER_SWAP && compras.length) {
    // Power Swap: uma troca por linha (quem recebe, o poder escolhido na lista e a conta), com as regras em cima.
    corpo = painelPowerSwap(op, compras);
  } else if (op.id === ID_TEMPLATE_II) {
    // Template Stacking II se marca em cada template, no cartão do Template Stacking I.
    corpo = painelTemplateII(compras);
  } else if (op.paraPessoa) {
    // Paper Trail e afins: uma caixa por pessoa da build; cada caixa marcada é uma cópia dela.
    corpo = painelParaPessoa(op, bloq);
  } else if (op.escolha && op.escolha.comprarPelaLista) {
    // Elemental Inkarnation: uma linha por elemento comprado e, embaixo, os elementos que ainda dá para comprar.
    const fraco = !compras.length && (estado === 'bloqueada' || estado === 'sem-saldo');
    corpo = (compras.length ? '<div class="painel-compra">' + compras.map(({ c, idx }) => '<div class="linha-compra">' + controlesDaCompra(op, c, idx) + '</div>').join('') + '</div>' : '') +
      listaDeCompra(op, compras, fraco);
  } else if (compras.length) {
    corpo = '<div class="painel-compra">' + compras.map(({ c, idx }) => '<div class="linha-compra">' + controlesDaCompra(op, c, idx) + '</div>').join('');
    if (!bloq && op.escolha && !op.escolha.multipla && (maxComprasPagas(op) === null || maxComprasPagas(op) > compras.length)) {
      corpo += '<div class="controles"><button class="btn mini" data-a="adicionar" data-id="' + esc(op.id) + '" data-foco="adicionar:' + esc(op.id) + '">' + svgIcone('mais') + esc(t('op.adicionarOutra')) + '</button></div>';
    }
    corpo += '</div>';
  } else if (jaEhSeu) {
    corpo = '<p class="faixa info">' + svgIcone('presente') + '<span>' + esc(t('op.jaEhSeu', tm(brinde))) + '</span></p>';
  } else if (perkDeCompanion) {
    corpo = '<div class="controles"><span class="dica">' + esc(t('op.perkNaCompanion')) + '</span> <button class="btn mini" data-a="aba" data-id="companions" data-topo="1">' + esc(t('aba.companions')) + ' →</button></div>';
  } else {
    const fraco = estado === 'bloqueada' || estado === 'sem-saldo';
    const rotulo = trocaDeBinding(op) ? t('bind.trocar') : t('op.adicionar');
    acao = '<button class="btn ' + (fraco ? '' : 'primario ') + 'adicionar" data-a="adicionar" data-id="' + esc(op.id) + '" data-foco="adicionar:' + esc(op.id) + '" aria-label="' + esc(rotulo + ': ' + op.nome) + '"' + (bloq ? ' disabled' : '') + '>' + svgIcone('mais') + '<span>' + esc(rotulo) + '</span></button>';
    if (op.id === ID_TEMPLATE_I) corpo = painelTemplates(op, compras);
    else if (brinde && op.id !== ID_TALENT_SHARING) corpo = '<p class="dica">' + esc(t('op.gratisEMais', tm(brinde), nGratis, maxCompras(op))) + '</p>';
  }
  if (op.id === ID_TEMPEST && R && R.resumo && R.resumo.tempest) corpo += painelTempest(R.resumo.tempest);
  // O que é cada alternativa da escolha, antes de comprar e enquanto a lista de escolha da compra só mostra nomes.
  // Na compra pela lista (Elemental Inkarnation) cada botão já traz a frase; na escolha múltipla, cada caixa também.
  if (escolhaComResumo(op) && !op.escolha.comprarPelaLista && !(op.escolha.multipla && compras.length)) {
    const esperando = compras.some(({ c }) => !(Array.isArray(c.escolha) ? c.escolha.length : c.escolha));
    corpo += guiaDaEscolha(op, op.id, esperando);
  }
  let faixa = '';
  if (bloq) {
    faixa = faixaDeBloqueio(bloq, compras.length > 0, 'intensity.bloqueia');
  } else if (falta && !falta.ok) {
    faixa = '<p class="faixa bloqueio">' + svgIcone('cadeado') + '<span>' + textoComLinks(t('aviso.paraLiberar', '\u0001'), requisitoComLinks(op.requisitos)) + '</span></p>';
  } else if (estado === 'sem-saldo') {
    const f = faltaParaComprar(op);
    if (f) faixa = '<p class="faixa saldo">' + svgIcone('moedas') + '<span>' + esc(f.img ? t('aviso.semImg') : t('aviso.semSaldo', fmt(f.creditos))) + '</span></p>';
  }
  if (falta && falta.declarado) faixa += '<p class="faixa info">' + svgIcone('info') + '<span>' + esc(t('marca.declarado', falta.declarado.map(tm).join('; '))) + '</span></p>';
  // Compra de algo que também vem de graça: diz para onde foi o valor (de graça, ou desconto em quem dá o brinde).
  if (compras.length && op.id !== ID_TALENT_SHARING) {
    const pagas = linhasPagasDe(op.id);
    const ja = pagas.find((l) => l.jaEraGratis);
    const vira = pagas.find((l) => l.brindeViraDesconto);
    if (ja) faixa += '<p class="faixa info">' + svgIcone('presente') + '<span>' + esc(t('op.compraJaGratis', tm(ja.jaEraGratis))) + '</span></p>';
    else if (vira) faixa += '<p class="faixa info">' + svgIcone('presente') + '<span>' + esc(t('op.brindeViraDesconto', vira.brindeViraDesconto.map(tm).join(', '))) + '</span></p>';
    else if (brinde && nGratis) faixa += '<p class="faixa info">' + svgIcone('presente') + '<span>' + esc(t('op.gratisEComprada', tm(brinde), nGratis, maxCompras(op))) + '</span></p>';
  }
  const nVezes = op.paraPessoa ? copiasPorPessoa(E.compras, op).total : compras.length;
  const vezes = nVezes > 1 ? '<span class="vezes">×' + nVezes + '</span>' : '';
  return (
    '<article class="' + classe + '" id="op-' + esc(op.id) + '">' +
    '<div class="opcao-cabeca">' +
    '<div class="opcao-titulo"><h3>' + destacarBusca(op.nome) + vezes + '</h3>' +
    (mostrarCategoria ? '<p class="opcao-local">' + svgIcone(op.categoria) + esc(IX.titulos.get(op.categoria) || op.categoria) + (op.grupo ? ' · ' + esc(tituloGrupo(op.grupo)) : '') + '</p>' : '') +
    '</div>' +
    '<div class="opcao-lado">' + (op.id === ID_TALENT_SHARING
      ? '<span class="preco">' + esc(t('tsh.preco', precoTexto(op))) + '</span>'
      : '<span class="preco' + (precoGratis || jaEhSeu ? ' preco-gratis' : '') + '">' + esc(jaEhSeu ? t('preco.gratis') : precoTexto(op)) + '</span>' + acao) + '</div>' +
    '</div>' +
    '<div class="marcas-linha">' + seloDeEstado(estado) + marcasDe(op, op.id === ID_TALENT_SHARING ? null : brinde, null) + '</div>' +
    faixa +
    corpo +
    blocoDescricao(op, fichasDaTrocaDeBinding(op).concat(fichaExclusoes(op))) +
    '</article>'
  );
}

// O que a troca de binding faz, no cartão da binding que ainda não está na build: quem sai, quanto volta depois do
// chargen (80% do que foi pago) e o que de outra categoria fica sem requisito.
function fichasDaTrocaDeBinding(op) {
  const tr = trocaDeBinding(op);
  if (!tr) return [];
  const f = ['<span class="ficha"><b>' + esc(t('ficha.troca')) + '</b> ' + esc(nomesDaTroca(tr.saem)) + '</span>'];
  if (tr.depoisDoChargen && tr.pago > 0) f.push('<span class="ficha ruim"><b>' + esc(t('ficha.devolucao')) + '</b> ' + esc(t('ficha.devolucaoValor', fmt(tr.volta), fmt(tr.pago), fmt(tr.perda))) + '</span>');
  else if (tr.pago > 0) f.push('<span class="ficha bom"><b>' + esc(t('ficha.devolucao')) + '</b> ' + esc(t('ficha.devolucaoCriacao', fmt(tr.pago))) + '</span>');
  if (tr.perdemRequisito.length) f.push('<span class="ficha ruim"><b>' + esc(t('ficha.perdeRequisito')) + '</b> ' + esc(tr.perdemRequisito.map(tm).join(', ')) + '</span>');
  return f;
}

// ---------------------------------------------------------------------------
// Tempest Jewelry: quantas joias novas chegam por dia e quantas sem uso cabem, com a conta à vista e quem usa joia.
// Os perks que contam são os do documento: Luxury Goods, Additional Stock e Shackles (+1 por dia e +5 no limite cada).

function painelTempest(tp) {
  const n = (id) => (tp.perks.find((p) => p.id === id) || { n: 0 }).n;
  const nPerks = tp.perks.reduce((a, p) => a + p.n, 0);
  const u = tp.usando;
  let h = '<div class="ts-regras tempest-contador" aria-live="polite"><p class="ts-regras-titulo">' + svgIcone('info') + '<b>' + esc(t('tj.titulo')) + '</b></p>' +
    '<div class="tempest-numeros">' +
    '<p class="tempest-num"><b class="tempest-valor">' + tp.porDia + '</b> <span>' + esc(t('tj.porDia')) + '</span></p>' +
    '<p class="tempest-num"><b class="tempest-valor">' + tp.limite + '</b> <span>' + esc(t('tj.limite')) + '</span></p>' +
    '</div>' +
    '<ul><li>' + esc(t('tj.contaDia', n('bindings/luxury-goods'), n('bindings/additional-stock'), n('bindings/shackles'), tp.porDia)) + '</li>' +
    '<li>' + esc(t('tj.contaLimite', 5 * nPerks, u.total, tp.limite)) + '</li>' +
    (u.temParceiro ? '<li>' + esc(t('tj.casal')) + '</li>' : '') + '</ul>' +
    '<fieldset class="grupo-campos tempest-usa"><legend>' + esc(t('tj.quemUsa')) + '</legend>' +
    '<label class="check"><input type="checkbox" data-a="tempest-usa" data-k="contractor" data-foco="tempest-usa:contractor"' + (u.contractor ? ' checked' : '') + '> ' + esc(u.contractorNome ? t('tj.contractorNome', u.contractorNome) : t('tj.contractor')) + '</label>';
  if (u.temParceiro) {
    h += '<label class="check"><input type="checkbox" data-a="tempest-usa" data-k="parceiro" data-foco="tempest-usa:parceiro"' + (u.parceiro ? ' checked' : '') + '> ' +
      esc(u.parceiroNome ? t('tj.parceiro', u.parceiroNome) : t('tj.parceiroSemNome')) + '</label>';
  }
  // Quem do séquito usa joia: uma caixa por pessoa, já marcada pela regra padrão e mudável à mão.
  h += '<fieldset class="grupo-campos tempest-pessoas"><legend>' + esc(t('tj.sequito')) + '</legend>';
  if (!u.pessoas.length) h += '<p class="dica">' + esc(t('tj.pessoasVazio')) + '</p>';
  for (const p of u.pessoas) {
    const tipo = p.papel === 'familiar' ? t('tj.familiar') : p.entrada === 'captura' ? t('tj.capturada') : p.entrada === 'andamento' ? t('tj.andamento') : p.entrada === 'compra' ? t('tj.comprada') : p.entrada === 'gratis' ? (p.origemPvp ? t('tj.pvp.' + p.origemPvp) : t('tj.missao')) : '';
    h += '<label class="check"><input type="checkbox" data-a="tempest-pessoa" data-k="' + esc(p.chave) + '" data-foco="tempest-pessoa:' + esc(p.chave) + '"' + (p.usa ? ' checked' : '') + '> ' +
      esc(p.nome) + (tipo ? ' <span class="tempest-tipo">(' + esc(tipo) + ')</span>' : '') + '</label>';
  }
  const formas = (tp.formas || []).map((id) => { const o = IX && IX.porId.get(id); return o ? o.nome : id; });
  h += '<p class="dica">' + esc(formas.length > 1 ? t('tj.pessoasDicaVarias', formas.join(', ')) : t('tj.pessoasDicaUma')) + '</p></fieldset>' +
    '</fieldset></div>';
  return h;
}

// ---------------------------------------------------------------------------
// Talent Sharing: um cartão com as regras do documento e a lista dos Talents do contractor. Cada Talent tem a sua
// caixa "Compartilhar com o séquito" (uma compra por Talent); o que uma Binding ou Heritage já compartilha aparece
// como grátis, e uma compra paga desse Talent aparece com o reembolso total.

function painelTalentSharing(op, compras) {
  const v = (op.custo && op.custo.valor) || 5;
  const info = R.talentSharing || { talents: [], gratis: [] };
  const chave = (nome) => chaveDoTalentCompartilhado(nome, IX);
  const gratis = new Map(info.gratis.map((g) => [g.chave, g]));
  const meus = new Set(info.talents.map((x) => x.id));
  const itens = [t('tsh.regra1', v), t('tsh.regra2'), t('tsh.regra3')];
  let h = '<div class="ts-regras"><p class="ts-regras-titulo">' + svgIcone('info') + '<b>' + esc(t('ts.comoFunciona')) + '</b></p>' +
    '<ul>' + itens.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
  // compras pagas de cada Talent (pela chave), na ordem da build
  const porTalent = new Map();
  const soltas = []; // sem Talent, ou de Talent que não está na build
  for (const { c, idx } of compras) {
    const nome = talentDaCompra(c);
    const tal = nome ? talentDoNome(nome, IX) : null;
    if (!nome || !tal || !meus.has(tal.id)) { soltas.push({ c, idx, nome, tal }); continue; }
    if (!porTalent.has(tal.id)) porTalent.set(tal.id, []);
    porTalent.get(tal.id).push({ c, idx });
  }
  h += '<div class="ts-lista"><p class="ts-lista-titulo"><b>' + esc(t('tsh.titulo')) + '</b></p>';
  if (!info.talents.length) {
    h += '<p class="dica">' + esc(t('tsh.vazio')) + '</p>' +
      '<div class="controles"><button class="btn mini" data-a="aba" data-id="talents" data-topo="1">' + esc(t('tsh.irTalents')) + ' →</button></div>';
  } else {
    h += '<ul class="tsh-lista">';
    for (const tal of info.talents) {
      const g = gratis.get(tal.id);
      const pagas = porTalent.get(tal.id) || [];
      const foco = 'tsh:' + normalizarNome(tal.nome);
      let estado;
      if (g) {
        estado = '<span class="ficha bom">' + svgIcone('presente') + esc(t('tsh.gratisDe', tm(g.de))) + '</span>';
        for (const { idx } of pagas) {
          estado += '<span class="tsh-reembolso"><span class="marca falta">' + esc(t('tsh.reembolso', tm(g.de))) + '</span> ' +
            '<button class="btn mini perigo" data-a="remover" data-i="' + idx + '" data-foco="remover:' + idx + '">' + esc(t('op.remover')) + '</button></span>';
        }
      } else {
        estado = '<label class="check"><input type="checkbox" data-a="tsh-compartilhar" data-v="' + esc(tal.nome) + '" data-foco="' + esc(foco) + '"' + (pagas.length ? ' checked' : '') + '> ' +
          esc(t('tsh.compartilhar', v)) + '</label>';
      }
      h += '<li class="tsh-item' + (g || pagas.length ? ' sel' : '') + '"><span class="tsh-nome">' + esc(tal.nome) + '</span><span class="tsh-estado">' + estado + '</span></li>';
    }
    h += '</ul>';
  }
  if (soltas.length) {
    const livres = info.talents.filter((x) => !gratis.has(x.id) && !porTalent.has(x.id));
    h += '<ul class="tsh-lista tsh-soltas">';
    for (const { idx, nome, tal } of soltas) {
      let corpo;
      if (!nome) {
        corpo = '<span class="tsh-nome">' + esc(t('tsh.semNome')) + '</span>' +
          (livres.length ? '<label class="campo">' + esc(t('tsh.qual')) + '<select data-a="escolha" data-i="' + idx + '" data-foco="escolha:' + idx + '"><option value="">' + esc(t('op.escolher')) + '</option>' +
            livres.map((x) => '<option value="' + esc(x.nome) + '">' + esc(x.nome) + '</option>').join('') + '</select></label>' : '');
      } else {
        corpo = '<span class="tsh-nome">' + esc(tal ? tal.nome : nome) + '</span><span class="marca falta">' + esc(t('tsh.foraDaBuild')) + '</span>';
      }
      h += '<li class="tsh-item falta">' + corpo + '<button class="btn mini perigo" data-a="remover" data-i="' + idx + '" data-foco="remover:' + idx + '">' + esc(t('op.remover')) + '</button></li>';
    }
    h += '</ul>';
  }
  const semTalent = info.gratis.filter((g) => !meus.has(g.chave)).map((g) => g.nome);
  if (semTalent.length) h += '<p class="dica">' + esc(t('tsh.gratisSemTalent', semTalent.join(', '))) + '</p>';
  const pagas = linhasDeTemplate(ID_TALENT_SHARING);
  const total = pagas.reduce((a, l) => a + (l.custo || 0), 0);
  const nGratis = info.gratis.filter((g) => meus.has(g.chave)).length;
  if (pagas.length || nGratis) {
    h += '<p class="dica numero">' + esc([pagas.length ? t('tsh.total', pagas.length, fmt(total)) : '', nGratis ? t('tsh.totalGratis', nGratis) : ''].filter(Boolean).join(' ')) + '</p>';
  }
  h += '</div>';
  return h;
}

// Liga ou desliga o Talent Sharing de um Talent: ligar põe uma compra com o nome do Talent, desligar tira todas.
function alternarTalentSharing(e, nome, ligar) {
  const k = chaveDoTalentCompartilhado(nome, IX);
  const doTalent = (c) => c.id === ID_TALENT_SHARING && talentDaCompra(c) && chaveDoTalentCompartilhado(talentDaCompra(c), IX) === k;
  if (ligar && !e.compras.some(doTalent)) e.compras.push({ id: ID_TALENT_SHARING, escolha: nome });
  else if (!ligar) e.compras = e.compras.filter((c) => !doTalent(c));
}

// ---------------------------------------------------------------------------
// Cópias por pessoa (Paper Trail): o documento cobra por pessoa ("1/subject") e, com N cópias, vale para todo o
// séquito. O cartão lista as pessoas da build com uma caixa cada; marcar compra uma cópia para ela (ou dá a ela uma
// cópia que estava sem dono), desmarcar devolve. Cópias sem dono vêm de saves de quando o perk era só um contador.

function painelParaPessoa(op, bloq) {
  const v = (op.custo && op.custo.valor) || 1;
  const r = copiasPorPessoa(E.compras, op);
  const pessoas = pessoasParaTemplate();
  const temCopia = (chave) => r.pessoas.find((p) => normalizarNome(p.chave) === normalizarNome(chave));
  // Texto próprio da opção ('pp.regraTodos.bifurcation'), quando ele existe; senão o geral.
  const slug = op.id.split('/')[1];
  const tOp = (chave, ...args) => (t(chave + '.' + slug, ...args) !== chave + '.' + slug ? t(chave + '.' + slug, ...args) : t(chave, ...args));
  const itens = [tOp('pp.regraCopia', fmt(v))];
  if (r.todosCom) itens.push(tOp('pp.regraTodos', r.todosCom));
  const nota = t('pp.nota.' + slug);
  if (nota !== 'pp.nota.' + slug) itens.push(nota);
  let h = '<div class="ts-regras"><p class="ts-regras-titulo">' + svgIcone('info') + '<b>' + esc(t('ts.comoFunciona')) + '</b></p>' +
    '<ul>' + itens.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
  h += '<div class="ts-lista"><p class="ts-lista-titulo"><b>' + esc(t('pp.titulo')) + '</b></p>';
  if (r.todos) h += '<p class="faixa info">' + svgIcone('info') + '<span>' + esc(tOp('pp.todos', r.total, op.nome)) + '</span></p>';
  const desligado = bloq && !r.total ? ' disabled' : '';
  const linha = (chave, rotulo, fora) => {
    const p = temCopia(chave);
    const foco = 'pp:' + op.id + ':' + normalizarNome(chave);
    let fichas = '';
    if (fora) fichas += '<span class="marca falta">' + esc(t('pp.foraDaBuild')) + '</span>';
    if (p && p.n > 1) fichas += op.paraPessoa.repete ? '<span class="ficha">' + esc(t('pp.copias', p.n)) + '</span>' : '<span class="marca falta">' + esc(t('pp.repetida', p.n)) + '</span>';
    if (p && op.paraPessoa.repete) fichas += '<button class="btn mini" data-a="pp-mais" data-id="' + esc(op.id) + '" data-k="' + esc(chave) + '" data-foco="pp-mais:' + esc(op.id) + ':' + esc(normalizarNome(chave)) + '">' + esc(t('pp.maisUma')) + '</button>';
    if (!p && r.todos) fichas += '<span class="ficha bom">' + esc(t('pp.coberta')) + '</span>';
    return '<li class="tsh-item' + (p ? ' sel' : '') + (fora ? ' falta' : '') + '"><label class="check"><input type="checkbox" data-a="pp-pessoa" data-id="' + esc(op.id) + '" data-k="' + esc(chave) + '" data-foco="' + esc(foco) + '"' + (p ? ' checked' : '') + (p ? '' : desligado) + '> ' + esc(rotulo) + '</label>' +
      (fichas ? '<span class="tsh-estado">' + fichas + '</span>' : '') + '</li>';
  };
  h += '<ul class="tsh-lista">';
  for (const p of pessoas) h += linha(p.chave, p.rotulo, false);
  for (const p of r.pessoas) if (!pessoas.some((x) => normalizarNome(x.chave) === normalizarNome(p.chave))) h += linha(p.chave, p.chave, true);
  h += '</ul>';
  if (r.semPessoa) {
    h += '<div class="controles pp-soltas"><span class="marca' + (r.todos ? '' : ' falta') + '">' + esc(t('pp.semPessoa', r.semPessoa)) + '</span> ' +
      '<button class="btn mini perigo" data-a="pp-solta-menos" data-id="' + esc(op.id) + '" data-foco="pp-solta-menos:' + esc(op.id) + '">' + esc(t('pp.tirarUma')) + '</button></div>' +
      '<p class="dica">' + esc(r.todos ? t('pp.semPessoaTodos') : t('pp.semPessoaDica')) + '</p>';
  }
  if (r.todosCom && r.total < r.todosCom && !bloq) {
    const faltam = r.todosCom - r.total;
    h += '<div class="controles"><button class="btn mini" data-a="pp-completar" data-id="' + esc(op.id) + '" data-foco="pp-completar:' + esc(op.id) + '">' + svgIcone('mais') + esc(t('pp.completar', r.todosCom, fmt(faltam * v))) + '</button></div>';
  }
  if (r.total) h += '<p class="dica numero">' + esc(t('pp.total', r.total, fmt(r.total * v))) + '</p>';
  h += '</div>';
  return h;
}

// Marca ou desmarca uma pessoa: marcar dá a ela uma cópia sem dono, se houver, senão compra uma; desmarcar tira as
// cópias dela.
function alternarParaPessoa(e, id, chave, ligar) {
  const dela = (c) => c.id === id && normalizarNome(pessoaDaCopia(c)) === normalizarNome(chave);
  if (!ligar) { e.compras = e.compras.filter((c) => !dela(c)); return; }
  if (e.compras.some(dela)) return;
  tirarCopiaSolta(e, id);
  e.compras.push({ id, pessoa: chave });
}

// Tira uma cópia sem dono.
function tirarCopiaSolta(e, id) {
  const k = e.compras.findIndex((c) => c.id === id && !pessoaDaCopia(c));
  if (k < 0) return;
  const c = e.compras[k];
  const q = Math.max(1, Math.trunc(Number(c.quantidade) || 1));
  if (q <= 1) e.compras.splice(k, 1);
  else if (q === 2) delete c.quantidade;
  else c.quantidade = q - 1;
}

// Completa as cópias até valer para todo o séquito, com cópias sem dono.
function completarCopias(e, id) {
  const op = IX.porId.get(id);
  const r = copiasPorPessoa(e.compras, op);
  if (!r.todosCom || r.total >= r.todosCom) return;
  const falta = r.todosCom - r.total;
  const solta = e.compras.find((c) => c.id === id && !pessoaDaCopia(c));
  if (solta) solta.quantidade = Math.max(1, Math.trunc(Number(solta.quantidade) || 1)) + falta;
  else e.compras.push(falta > 1 ? { id, quantidade: falta } : { id });
}

// ---------------------------------------------------------------------------
// Template Stacking: um cartão só, com as regras do documento e um template por linha.

// Quem pode receber um template: o contractor, o parceiro da Couple's Account e as companions da build.
function pessoasParaTemplate() {
  const nomeC = pessoasDaBuild()[0].nome;
  const semNome = normalizarNome(nomeC) === normalizarNome(t('ts.contractor')) || normalizarNome(nomeC) === 'contractor';
  const out = [{ chave: 'contractor', rotulo: semNome ? nomeC : nomeC + ' (' + t('ts.contractor') + ')' }];
  if (E.origemParceiro) {
    const par = E.origemParceiro;
    const personagem = String(par.escolha || '').replace(/,\s*tier\s+\S+\s*$/i, '').trim();
    out.push({ chave: 'parceiro', rotulo: (String(par.nome || '').trim() || personagem || t('ts.parceiro')) + ' (' + t('ts.parceiro') + ')' });
  }
  for (const cp of companionsDaBuild()) {
    const nome = cp && String(cp.nome || '').trim();
    if (!nome || out.some((p) => normalizarNome(p.chave) === normalizarNome(nome))) continue;
    out.push({ chave: nome, rotulo: nome + (cp.tier != null && cp.tier !== '' ? ' (T' + cp.tier + ')' : '') });
  }
  return out;
}

function nomeDaPessoaTemplate(chave) {
  const p = pessoasParaTemplate().find((x) => normalizarNome(x.chave) === normalizarNome(chave));
  if (!p) return chave;
  return chave === 'contractor' ? pessoasDaBuild()[0].nome : p.rotulo.replace(/\s*\([^)]*\)$/, '');
}

// Linhas do livro-caixa dos templates comprados, na mesma ordem das compras (a ordem do documento é estável).
function linhasDeTemplate(id) {
  const out = [];
  for (const b of R.blocos) for (const l of b.linhas) if (l.op && l.op.id === id && !l.gratisDe) out.push(l);
  return out;
}

function regrasDeTemplate() {
  const opI = (IXP && IXP.porId.get(ID_TEMPLATE_I)) || IX.porId.get(ID_TEMPLATE_I);
  const opII = (IXP && IXP.porId.get(ID_TEMPLATE_II)) || IX.porId.get(ID_TEMPLATE_II);
  const v = (opI.custo && opI.custo.valor) || 20;
  const v2 = (opII && opII.custo && opII.custo.valor) || 20;
  const itens = [t('ts.regra1'), t('ts.regra2', v, v * 2, v * 4), t('ts.regra3', v2), t('ts.naoVale')];
  const notas = [];
  const nomeI = (id) => (IX.porId.get(id) || {}).nome || id;
  if (E.intensity.includes('intensity/one-each')) notas.push(t('ts.oneEach', nomeI('intensity/one-each')));
  if (E.intensity.includes('intensity/no-templates')) notas.push(t('ts.noTemplates', nomeI('intensity/no-templates')));
  if (E.intensity.includes('intensity/no-skill-framework')) notas.push(t('ts.noSkill', nomeI('intensity/no-skill-framework')));
  return '<div class="ts-regras"><p class="ts-regras-titulo">' + svgIcone('info') + '<b>' + esc(t('ts.comoFunciona')) + '</b></p>' +
    '<ul>' + itens.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
    notas.map((x) => '<p class="faixa info">' + svgIcone('info') + '<span>' + esc(x) + '</span></p>').join('') + '</div>';
}

function painelTemplates(op, compras) {
  let h = regrasDeTemplate();
  if (!compras.length) return h;
  const pessoas = pessoasParaTemplate();
  const linhas = linhasDeTemplate(ID_TEMPLATE_I);
  const opII = (IXP && IXP.porId.get(ID_TEMPLATE_II)) || IX.porId.get(ID_TEMPLATE_II);
  const v2 = (opII && opII.custo && opII.custo.valor) || 20;
  let total = 0;
  h += '<div class="ts-lista"><p class="ts-lista-titulo"><b>' + esc(t('ts.titulo')) + '</b></p>';
  compras.forEach(({ c, idx }, k) => {
    const l = linhas[k];
    const quem = pessoaDaCompra(c);
    const tier5 = E.compras.some((x) => x.id === ID_TEMPLATE_II && mesmoTemplate(x, c));
    const base = l ? l.custo || 0 : 0;
    const custo = base + (tier5 ? v2 : 0);
    total += custo;
    const conhecida = pessoas.some((p) => normalizarNome(p.chave) === normalizarNome(quem));
    const opcoes = (conhecida ? pessoas : pessoas.concat([{ chave: quem, rotulo: t('ts.foraDaBuild', quem) }]))
      .map((p) => '<option value="' + esc(p.chave) + '"' + (normalizarNome(p.chave) === normalizarNome(quem) ? ' selected' : '') + '>' + esc(p.rotulo) + '</option>').join('');
    const ordem = l && l.ordemNaPessoa ? t('ts.ordem', l.ordemNaPessoa, nomeDaPessoaTemplate(quem)) : '';
    h += '<div class="ts-item">' +
      '<div class="ts-item-cabeca"><b>' + esc(t('ts.item', k + 1)) + '</b>' + (ordem ? '<span class="ficha">' + esc(ordem) + '</span>' : '') +
      '<span class="ts-item-preco numero">' + esc(tier5 ? fmt(base) + ' + ' + fmt(v2) + ' = ' + fmt(custo) : fmt(custo)) + '</span></div>' +
      '<div class="ts-item-campos">' +
      '<label class="campo">' + esc(t('ts.pessoa')) + '<select data-a="ts-pessoa" data-i="' + idx + '" data-foco="ts-pessoa:' + idx + '">' + opcoes + '</select></label>' +
      '<label class="campo largo">' + esc(t('ts.template')) + '<input type="text" data-a="ts-template" data-i="' + idx + '" data-foco="ts-template:' + idx + '" value="' + esc(templateDaCompra(c)) + '" placeholder="' + esc(t('ts.exemplo')) + '"></label>' +
      '</div>' +
      '<div class="ts-item-acoes">' +
      '<label class="check"><input type="checkbox" data-a="ts-tier5" data-i="' + idx + '" data-foco="ts-tier5:' + idx + '"' + (tier5 ? ' checked' : '') + '> ' + esc(t('ts.tier5', v2)) + '</label>' +
      '<button class="btn mini perigo" data-a="ts-remover" data-i="' + idx + '" data-foco="ts-remover:' + idx + '">' + esc(t('op.remover')) + '</button>' +
      '</div></div>';
  });
  h += '<div class="controles"><button class="btn mini" data-a="adicionar" data-id="' + esc(ID_TEMPLATE_I) + '" data-foco="adicionar:' + esc(ID_TEMPLATE_I) + '">' + svgIcone('mais') + esc(t('ts.adicionar')) + '</button>' +
    '<span class="dica numero">' + esc(t('ts.total', compras.length, fmt(total))) + '</span></div></div>';
  return h;
}

// ---------------------------------------------------------------------------
// Power Swap: um cartão só, uma troca por linha. Quem recebe sai da build; o poder novo sai da busca (banco oficial,
// Interactive, Meus personagens e a própria build). O tier da pessoa no passo 1a e a situação o Builder tira da build.

// O poder escolhido: o guardado na compra ou, num save de antes (nome digitado), o personagem do banco com esse nome.
function alvoDoSwap(c) {
  const sw = c && c.swap;
  if (sw && sw.alvo && sw.alvo.nome) return { ...sw.alvo, tags: Array.isArray(sw.alvo.tags) ? sw.alvo.tags : [] };
  const txt = String(Array.isArray(c && c.escolha) ? c.escolha[0] || '' : (c && c.escolha) || '').trim();
  if (!txt) return null;
  const m = /^(.*?)\s*\((?:T\s*)?([0-9]+|[XYZ])\)\s*$/i.exec(txt) || /^(.*?)\s*\(([^)]*)\)\s*$/.exec(txt);
  const nome = (m ? m[1] : txt).trim();
  const obra = m && !/^(?:T\s*)?([0-9]+|[XYZ])$/i.test(m[2]) ? m[2].trim() : '';
  const achado = acharNoBanco(nome, obra) || (obra ? acharNoBanco(nome, '') : null);
  if (achado) return { nome: achado.nome, obra: achado.obra, tier: achado.tier, tags: achado.tags, fonte: achado.meu ? 'meu' : achado.oficial ? 'oficial' : 'interactive', legado: true };
  return { nome: nome || txt, obra, texto: txt, tier: sw && sw.para != null ? sw.para : null, tags: [], fonte: 'texto', legado: true };
}

// Power Swap da pessoa (o último com poder escolhido): é o que vale para o cânone dela.
function swapDaPessoa(p) {
  if (!p || !E || !Array.isArray(E.compras)) return null;
  const chave = p.rebate === 'contractor' ? 'contractor' : normalizarNome(p.nome);
  let achado = null;
  for (const c of E.compras) if (c && c.id === ID_POWER_SWAP && chaveDaPessoaDoSwap(c) === chave && c.swap && c.swap.para != null) achado = c;
  return achado ? alvoDoSwap(achado) : null;
}

// Pessoas da build que têm um poder para copiar (a origem do contractor quando é personagem, o parceiro e as companions).
function pessoasDaBuildParaSwap() {
  const out = [];
  const p0 = pessoasDaBuild()[0];
  if (p0 && p0.personagem) out.push({ chave: 'contractor', nome: p0.personagem, obra: p0.obra || '', tier: normalizarTier(p0.tier) });
  for (const cp of companionsDaBuild()) {
    const nome = cp && String(cp.nome || '').trim();
    if (!nome || out.some((x) => normalizarNome(x.nome) === normalizarNome(nome))) continue;
    out.push({ chave: nome, nome, obra: cp.obra || '', tier: normalizarTier(cp.tier) });
  }
  return out.map((x, n) => {
    const achado = acharNoBanco(x.nome, x.obra);
    return { i: 'b:' + n, nome: x.nome, obra: x.obra || (achado ? achado.obra : ''), sub: achado ? achado.sub : '', tier: x.tier != null ? x.tier : achado ? achado.tier : '', tags: achado ? achado.tags.slice() : [], daBuild: true, chave: x.chave };
  });
}

function resultadosDaBuildParaSwap(q, idx) {
  const c = E.compras[idx];
  const quem = c ? chaveDaPessoaDoSwap(c) : '';
  const termos = semAcento(q || '').split(/\s+/).filter(Boolean);
  return pessoasDaBuildParaSwap().filter((p) => normalizarNome(p.chave) !== quem && (!termos.length || termos.every((tt) => semAcento(p.nome + ' ' + p.obra).includes(tt)))).slice(0, 6);
}

function rotuloDaFonte(f) {
  return f === 'meu' ? t('meus.ficha') : f === 'oficial' ? t('banco.oficial') : f === 'interactive' ? t('banco.interactive') : f === 'build' ? t('ps.daBuild') : t('ps.digitado');
}

// Preço de um lado da conta: "1000" ou "2 IMG".
function precoDoLado(p) {
  if (!p) return '?';
  return p.img ? fmt(p.img) + ' IMG' : fmt(p.creditos);
}

// Valor final de uma troca, no jeito do livro-caixa: −900 (paga), +48 (devolve), 2 IMG.
function valorDoSwap(l) {
  if (!l) return '';
  const partes = [];
  const cred = l.custo || 0;
  if (cred > 0) partes.push('−' + fmt(cred));
  else if (cred < 0) partes.push('+' + fmt(-cred));
  const img = l.custoImg || 0;
  if (img > 0) partes.push('−' + fmt(img) + ' IMG');
  else if (img < 0) partes.push('+' + fmt(-img) + ' IMG');
  return partes.join('  ') || '0';
}

// O total da conta dito por extenso: "você paga 900", "volta 48", "você paga 2 IMG, volta 20".
function totalDoSwapEmPalavras(l) {
  const paga = [];
  const volta = [];
  const cred = l.custo || 0;
  const img = l.custoImg || 0;
  if (img > 0) paga.push(fmt(img) + ' IMG'); else if (img < 0) volta.push(fmt(-img) + ' IMG');
  if (cred > 0) paga.push(fmt(cred)); else if (cred < 0) volta.push(fmt(-cred));
  const partes = [];
  if (paga.length) partes.push(t('ps.paga', paga.join(' + ')));
  if (volta.length) partes.push(t('ps.volta', volta.join(' + ')));
  return partes.join(', ') || t('ps.semCusto');
}

function regrasDoPowerSwap() {
  const itens = [t('ps.regra1'), t('ps.regra2'), t('ps.regra3'), t('ps.regra4'), t('ps.regra5'), t('ps.regra6')];
  return '<div class="ts-regras"><p class="ts-regras-titulo">' + svgIcone('info') + '<b>' + esc(t('ts.comoFunciona')) + '</b></p>' +
    '<ul>' + itens.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>';
}

function painelPowerSwap(op, compras) {
  let h = regrasDoPowerSwap();
  if (!compras.length) return h;
  const pessoas = pessoasParaTemplate();
  const linhas = linhasDeTemplate(ID_POWER_SWAP);
  const ctx = contextosDoPowerSwap(E, D);
  const tiersDrx = (D.economia.dangerRatingX || {}).tiersParceira || [];
  h += '<div class="ts-lista ps-lista">';
  compras.forEach(({ c, idx }, k) => {
    const l = linhas[k];
    const sw = c.swap || {};
    const cx = ctx.porCompra.get(c) || {};
    const quem = pessoaDaCompraPorPessoa(op, c) || 'contractor';
    const conhecida = pessoas.some((p) => normalizarNome(p.chave) === normalizarNome(quem));
    const opcoes = (conhecida ? pessoas : pessoas.concat([{ chave: quem, rotulo: t('ts.foraDaBuild', quem) }]))
      .map((p) => '<option value="' + esc(p.chave) + '"' + (normalizarNome(p.chave) === normalizarNome(quem) ? ' selected' : '') + '>' + esc(p.rotulo) + '</option>').join('');
    const nomeQuem = nomeDaPessoaTemplate(quem);
    const alvo = alvoDoSwap(c);
    const drx = !!(E.drx && sw.para != null && tiersDrx.includes(String(normalizarTier(sw.para))));
    const ps = l && l.swap ? { ok: true, de: l.swap.de, para: l.swap.para, situacao: l.swap.situacao, ...(l.swapConta || {}) } : custoPowerSwap(D.economia, sw, cx);
    // Cabeçalho: número da troca e o valor.
    h += '<div class="ts-item ps-item" id="ps-' + idx + '">' +
      '<div class="ts-item-cabeca"><b>' + esc(t('ps.item', k + 1)) + '</b>' +
      (l && (l.custo || l.custoImg) ? '<span class="ts-item-preco numero' + ((l.custo || 0) < 0 && !(l.custoImg > 0) ? ' devolve' : '') + '">' + esc(valorDoSwap(l)) + '</span>'
        : l && drx ? '<span class="ts-item-preco"><span class="ficha bom">' + esc(t('ps.gratisDrx')) + '</span></span>'
          : l && ps.ok ? '<span class="ts-item-preco numero">0</span>' : '') + '</div>';
    // Quem recebe.
    h += '<label class="campo ps-quem">' + esc(t('ps.quem')) + '<select data-a="compra-pessoa" data-i="' + idx + '" data-foco="compra-pessoa:' + idx + '">' + opcoes + '</select></label>';
    // O poder novo: escolhido (com botão para trocar) ou a busca.
    if (alvo && alvo.fonte !== 'texto') {
      const defs = [...new Set((alvo.tags || []).map((tg) => TAG_DEFENSE[tg]).filter(Boolean))].map((id) => (IX.porId.get(id) || { nome: id }).nome.replace(/ Defense$/, ''));
      h += '<div class="ps-alvo"><p class="ps-rotulo">' + esc(t('ps.poderDe')) + '</p><div class="ps-alvo-ficha">' +
        '<span class="selo-tier tier-' + esc(String(alvo.tier == null ? '' : alvo.tier).toLowerCase()) + '">T' + esc(alvo.tier == null ? '?' : alvo.tier) + '</span>' +
        '<span class="resultado-nome"><b>' + esc(alvo.nome) + '</b>' + (alvo.obra ? ' <span class="dica">' + esc(alvo.obra) + '</span>' : '') + '</span>' +
        '<span class="ficha' + (alvo.fonte === 'interactive' || alvo.fonte === 'texto' ? '' : ' bom') + '">' + esc(rotuloDaFonte(alvo.fonte)) + '</span>' +
        '<button class="btn mini" data-a="ps-alvo-limpar" data-i="' + idx + '" data-foco="ps-alvo-limpar:' + idx + '">' + esc(t('ps.trocarPoder')) + '</button></div>' +
        (alvo.legado ? '<p class="dica">' + esc(t('ps.legadoAchado')) + '</p>' : '') +
        (defs.length ? '<p class="dica ps-defesas">' + esc(t('ps.defesas', nomeQuem, defs.join(', '))) + '</p>' : '') + '</div>';
    } else {
      if (alvo && alvo.fonte === 'texto') h += '<p class="faixa info">' + svgIcone('info') + '<span>' + esc(t('ps.legadoTexto', alvo.texto || alvo.nome)) + '</span></p>';
      h += buscaDePersonagemHtml('ps-' + idx, 'ps-alvo', String(idx), t('ps.buscar'));
    }
    // A conta, linha a linha, como o documento manda.
    if (ps.ok && !drx) {
      const pDe = precoDoTier(D.economia, ps.de);
      const pPara = precoDoTier(D.economia, ps.para);
      const taxa = (ps.taxaCreditos || 0) || (ps.taxaImg || 0);
      const origemDe = !ps.deAuto ? t('ps.deMao') : cx.trocaAnterior ? t('ps.deTrocaAnterior') : t((cx.tipo === 'contractor' || cx.tipo === 'parceiro' ? 'ps.deOrigem' : 'ps.deCartao') + (cx.comPerks ? 'Perks' : ''));
      const linhasConta = [
        '<li><span>' + esc(t('ps.contaPara', alvo ? alvo.nome : t('ps.dono'), ps.para)) + '</span><span class="numero">' + esc(precoDoLado(pPara)) + '</span></li>',
        '<li><span>' + esc(t('ps.contaDe', nomeQuem, ps.de)) + ' <span class="dica">(' + esc(origemDe) + ')</span></span><span class="numero">− ' + esc(precoDoLado(pDe)) + '</span></li>',
      ];
      if (taxa) linhasConta.push('<li><span>' + esc(t('ps.contaTaxa', precoDoLado(pDe))) + '</span><span class="numero">+ ' + esc([ps.taxaImg ? fmt(ps.taxaImg) + ' IMG' : '', ps.taxaCreditos ? fmt(ps.taxaCreditos) : ''].filter(Boolean).join(' + ')) + '</span></li>');
      const bruto = { c: pPara.creditos - pDe.creditos + (ps.taxaCreditos || 0), i: pPara.img - pDe.img + (ps.taxaImg || 0) };
      if (ps.situacao === 'outra' && (bruto.c < 0 || bruto.i < 0)) linhasConta.push('<li class="dica"><span>' + esc(t('ps.contaSemDevolucao')) + '</span><span></span></li>');
      h += '<div class="ps-conta"><p class="ps-rotulo">' + esc(t('ps.conta', t('swap.sit.' + ps.situacao))) + (ps.situacaoAuto ? ' <span class="dica">(' + esc(t('ps.automatico')) + ')</span>' : '') + '</p><ul>' + linhasConta.join('') +
        '<li class="ps-total"><span>' + esc(t('ps.total')) + '</span><span class="numero">' + esc(l ? totalDoSwapEmPalavras(l) : '') + '</span></li></ul></div>';
    } else if (drx) {
      h += '<p class="dica dica-drx">' + esc(t('swap.drxParceira')) + '</p>';
    } else if (!ps.ok && alvo && ps.para != null) {
      h += '<p class="faixa info">' + svgIcone('info') + '<span>' + esc(t(cx.tipo === 'contractor' ? 'ps.semTierDe' : 'ps.semTierDeOutro', nomeQuem)) + '</span></p>';
    }
    // Ajuste à mão: tier antigo, tier novo e situação, com "automático" como padrão.
    const autoDe = cx.de != null ? t('ps.autoValor', 'T' + cx.de) : t('ps.autoSem');
    const autoSit = cx.situacao ? t('ps.autoValor', t('swap.sit.' + cx.situacao)) : t('ps.autoValor', t('swap.sit.nova'));
    const opTier = (atual, rotAuto) => '<option value="">' + esc(rotAuto) + '</option>' + TIERS.map((x) => '<option value="' + x + '"' + (atual !== undefined && atual !== null && atual !== '' && String(atual) === x ? ' selected' : '') + '>T' + x + '</option>').join('');
    const temAjuste = (sw.de != null && sw.de !== '') || !!sw.situacao || (sw.para != null && alvo && alvo.tier != null && String(sw.para) !== String(alvo.tier));
    h += '<details class="ps-ajuste"' + (temAjuste || (!ps.ok && alvo) ? ' open' : '') + '><summary>' + esc(t('ps.ajustar')) + '</summary><div class="ts-item-campos ps-campos">' +
      '<label class="campo">' + esc(t('swap.de')) + '<select data-a="swap" data-campo="de" data-i="' + idx + '" data-foco="swap-de:' + idx + '">' + opTier(sw.de, autoDe) + '</select></label>' +
      '<label class="campo">' + esc(t('swap.para')) + '<select data-a="swap" data-campo="para" data-i="' + idx + '" data-foco="swap-para:' + idx + '">' + opTier(sw.para, t('ps.paraVazio')) + '</select></label>' +
      '<label class="campo">' + esc(t('swap.situacao')) + '<select data-a="swap" data-campo="situacao" data-i="' + idx + '" data-foco="swap-sit:' + idx + '"><option value="">' + esc(autoSit) + '</option>' +
      SITUACOES_SWAP.map((s) => '<option value="' + s + '"' + (sw.situacao === s ? ' selected' : '') + '>' + esc(t('swap.sit.' + s)) + '</option>').join('') + '</select></label>' +
      '</div><p class="dica">' + esc(t('ps.ajusteDica')) + '</p></details>';
    if (!ps.ok && !alvo && custoEhManual(op) && c.custoManual) {
      h += '<label class="campo">' + esc(t('op.custoManual')) + '<input type="number" inputmode="numeric" data-a="custo-manual" data-i="' + idx + '" data-foco="custo-manual:' + idx + '" value="' + esc(c.custoManual || 0) + '"></label>';
    }
    h += '<div class="ts-item-acoes"><span class="dica">' + esc(ps.ok && ps.situacao !== 'nova' ? t('ps.semanaSemPoder') : '') + '</span>' +
      '<button class="btn mini perigo" data-a="remover" data-i="' + idx + '" data-foco="remover:' + idx + '">' + esc(t('op.remover')) + '</button></div></div>';
  });
  h += '<div class="controles"><button class="btn mini" data-a="adicionar" data-id="' + esc(ID_POWER_SWAP) + '" data-foco="adicionar:' + esc(ID_POWER_SWAP) + '">' + svgIcone('mais') + esc(t('ps.adicionar')) + '</button></div></div>';
  return h;
}

// Cartão do Template Stacking II: aponta para o cartão do Template Stacking I e lista os templates que sobem.
function painelTemplateII(compras) {
  const tsI = E.compras.filter((x) => x.id === ID_TEMPLATE_I);
  let h = '<div class="controles"><span class="dica">' + esc(t('ts.ii.dica')) + '</span> <a href="#op-' + esc(ID_TEMPLATE_I) + '" class="btn mini" data-a="ir-requisito" data-id="' + esc(ID_TEMPLATE_I) + '">' + esc(t('ts.ii.ir')) + ' →</a></div>';
  if (compras.length) {
    h += '<ul class="ts-ii-lista">' + compras.map(({ c, idx }) => {
      const par = tsI.some((x) => mesmoTemplate(x, c));
      return '<li><span>' + esc((templateDaCompra(c) || '?') + ' · ' + nomeDaPessoaTemplate(pessoaDaCompra(c))) + '</span>' +
        (par ? '' : ' <span class="marca falta">' + esc(t('ts.ii.semPar')) + '</span> <button class="btn mini perigo" data-a="remover" data-i="' + idx + '" data-foco="remover:' + idx + '">' + esc(t('op.remover')) + '</button>') + '</li>';
    }).join('') + '</ul>';
  }
  return h;
}

// Muda pessoa ou template de um Template Stacking I e leva junto o Template Stacking II que sobe esse template,
// quando nenhum outro Template Stacking I ficou com o par antigo.
function mudarTemplate(e, i, campo, valor) {
  const c = e.compras[i];
  if (!c || c.id !== ID_TEMPLATE_I) return;
  const antes = { pessoa: pessoaDaCompra(c), escolha: templateDaCompra(c) };
  if (campo === 'pessoa') c.pessoa = valor || 'contractor';
  else if (valor) c.escolha = valor;
  else delete c.escolha;
  const sobra = e.compras.some((x, k) => k !== i && x.id === ID_TEMPLATE_I && mesmoTemplate(x, antes));
  if (sobra) return;
  for (const x of e.compras) {
    if (x.id !== ID_TEMPLATE_II || !mesmoTemplate(x, antes)) continue;
    x.pessoa = pessoaDaCompra(c);
    if (templateDaCompra(c)) x.escolha = templateDaCompra(c);
    else delete x.escolha;
  }
}

function alternarTier5(e, i, ligar) {
  const c = e.compras[i];
  if (!c || c.id !== ID_TEMPLATE_I) return;
  const tem = e.compras.some((x) => x.id === ID_TEMPLATE_II && mesmoTemplate(x, c));
  if (ligar && !tem) {
    const novo = { id: ID_TEMPLATE_II, pessoa: pessoaDaCompra(c) };
    if (templateDaCompra(c)) novo.escolha = templateDaCompra(c);
    e.compras.push(novo);
  } else if (!ligar && tem) {
    e.compras = e.compras.filter((x) => !(x.id === ID_TEMPLATE_II && mesmoTemplate(x, c)));
  }
}

function removerTemplate(e, i) {
  const c = e.compras[i];
  if (!c || c.id !== ID_TEMPLATE_I) return;
  const outro = e.compras.some((x, k) => k !== i && x.id === ID_TEMPLATE_I && mesmoTemplate(x, c));
  e.compras = e.compras.filter((x, k) => k !== i && (outro || !(x.id === ID_TEMPLATE_II && mesmoTemplate(x, c))));
}

function valorIntensity(op) {
  return (op.efeitos || []).filter((e) => e.tipo === 'intensity').reduce((a, e) => a + e.valor, 0);
}

// Opções de Intensity que saem quando esta entra: as do mesmo grupo exclusivo e as das exclusões, nos dois sentidos.
function intensityQueSaem(op) {
  const ops = D.categorias.intensity ? D.categorias.intensity.opcoes : [];
  return E.intensity.filter((id) => {
    if (id === op.id) return false;
    const o = IX.porId.get(id);
    if (!o) return false;
    if (op.grupoExclusivo && o.grupoExclusivo === op.grupoExclusivo) return true;
    return (op.exclusoes || []).includes(id) || (o.exclusoes || []).includes(op.id);
  }).filter((id) => ops.some((o) => o.id === id));
}

function renderVerbasDrx() {
  if (!E.drx) return '';
  // Depois do chargen as verbas não valem mais (o documento dá as verbas "at chargen"): só uma linha, sem a contagem.
  if (E.chargenEncerrado) return '<div class="painel-bloco"><h2>' + esc(t('contrato.drxVerbas')) + '</h2><p class="dica">' + esc(t('contrato.drxVerbasEncerradas')) + '</p></div>';
  const d = R.resumo.drx;
  let lista = '';
  if (d) {
    lista = '<ul class="lista-verbas">' + Object.entries(d.verbas).map(([k, v]) => {
      const perdida = (d.perdidas || []).find((p) => p.chave === k);
      return '<li><b>' + esc(t('drx.verba.' + k)) + ':</b> ' + esc(t('drx.gasto', fmt(v.gasto), fmt(v.verba), fmt(v.sobra))) +
        (perdida ? ' <span class="dica">(' + esc(t('drx.perdida', perdida.por)) + ')</span>' : '') + '</li>';
    }).join('') + '</ul>' +
      '<p class="dica">' + esc(t('contrato.drxSobra', d.esperaHoras)) + '</p>';
  }
  return '<div class="painel-bloco"><h2>' + esc(t('contrato.drxVerbas')) + '</h2><p class="dica">' + esc(t('contrato.drxDica')) + '</p>' + lista + '</div>';
}

function previaBudget(op) {
  const sai = intensityQueSaem(op);
  let soma = R.intensity.soma + valorIntensity(op);
  for (const id of sai) soma -= valorIntensity(IX.porId.get(id));
  const cfgDrx = E.drx ? D.economia.dangerRatingX : null;
  const it = intensityDaConta(soma, cfgDrx ? { ...D.economia, intensity: { ...(D.economia.intensity || {}), base: cfgDrx.intensityBase } } : D.economia);
  let b;
  if (cfgDrx) {
    const ids = E.intensity.filter((x) => !sai.includes(x)).concat(E.intensity.includes(op.id) ? [] : [op.id]);
    b = verbasDoDrx(cfgDrx, ids).total + (R.conferencia.budgetInicial - verbasDoDrx(cfgDrx, E.intensity).total);
  } else b = budgetInicial(D.economia, it.efetiva, R.resumo.dr);
  return { intensity: it.conta, budget: b, sai };
}

// Danger Rating X: Cash Still Rules e With A Little Help From My Friends não valem nesse modo.
function proibidaNoDrx(id) {
  return !!(E.drx && D.economia.dangerRatingX && (D.economia.dangerRatingX.proibidas || []).includes(id));
}

function cartaoIntensity(op, mostrarCategoria) {
  const marcados = new Set(E.intensity);
  const sel = marcados.has(op.id);
  const v = valorIntensity(op);
  const outros = (op.efeitos || []).filter((e) => e.tipo !== 'intensity');
  const fichas = [];
  // No DR X a opção proibida fica desativada; se um save antigo já a tem marcada, a caixa fica livre para desmarcar.
  const proibida = proibidaNoDrx(op.id);
  if (proibida) {
    return (
      '<article class="opcao alternavel estado-bloqueada' + (destaqueOpcao === op.id ? ' mudou' : '') + '" id="op-' + esc(op.id) + '">' +
      '<div class="opcao-cabeca"><label class="check grande"><input type="checkbox" data-a="intensity" data-id="' + esc(op.id) + '" data-foco="intensity:' + esc(op.id) + '"' + (sel ? ' checked' : ' disabled') + '> <h3>' + destacarBusca(op.nome) + '</h3></label>' +
      '<span class="preco valor-intensity ' + (v >= 0 ? 'mais' : 'menos') + '">' + esc(comSinal(v)) + '</span></div>' +
      (mostrarCategoria ? '<p class="opcao-local">' + svgIcone('intensity') + 'Intensity · ' + esc(tituloGrupo(op.grupo)) + '</p>' : '') +
      '<p class="dica dica-drx">' + esc(t(sel ? 'intensity.proibidaDrxMarcada' : 'intensity.proibidaDrx')) + '</p>' +
      blocoDescricao(op, []) +
      '</article>'
    );
  }
  if (!sel) {
    const p = previaBudget(op);
    const atual = R.conferencia.budgetInicial;
    if (p.budget != null && p.budget !== atual) {
      fichas.push('<span class="ficha ' + (p.budget > atual ? 'bom' : 'ruim') + '"><b>' + esc(t('ficha.budget')) + '</b> ' + esc(fmt(atual)) + ' → ' + esc(fmt(p.budget)) + '</span>');
    }
    if (p.sai.length) fichas.push('<span class="ficha"><b>' + esc(t('ficha.troca')) + '</b> ' + esc(nomesDeIds(p.sai).join(', ')) + '</span>');
  }
  return (
    '<article class="opcao alternavel' + (sel ? ' sel estado-comprada' : ' estado-disponivel') + (destaqueOpcao === op.id ? ' mudou' : '') + '" id="op-' + esc(op.id) + '">' +
    '<div class="opcao-cabeca"><label class="check grande"><input type="checkbox" data-a="intensity" data-id="' + esc(op.id) + '" data-foco="intensity:' + esc(op.id) + '"' + (sel ? ' checked' : '') + '> <h3>' + destacarBusca(op.nome) + '</h3></label>' +
    '<span class="preco valor-intensity ' + (v >= 0 ? 'mais' : 'menos') + '">' + esc(comSinal(v)) + '</span></div>' +
    (mostrarCategoria ? '<p class="opcao-local">' + svgIcone('intensity') + 'Intensity · ' + esc(tituloGrupo(op.grupo)) + '</p>' : '') +
    (outros.length ? '<div class="marcas"><span class="marca ni">' + esc(t('marca.efeitoExtra')) + '</span></div>' : '') +
    blocoDescricao(op, fichas.concat(fichaExclusoes(op))) +
    '</article>'
  );
}

function renderIntensity() {
  const ops = D.categorias.intensity ? D.categorias.intensity.opcoes : [];
  const it = R.intensity;
  let lista = '';
  let grupoAtual = null;
  const filtradas = ops.filter((o) => filtraBusca(o));
  const gruposIt = [...new Set(filtradas.map((o) => o.grupo || '').filter(Boolean))];
  lista += botoesDeGrupos(gruposIt);
  for (const op of filtradas) {
    if ((op.grupo || '') !== grupoAtual) {
      if (grupoAtual !== null) lista += '</div>' + FIM_DE_GRUPO;
      grupoAtual = op.grupo || '';
      const exclusivo = ops.some((o) => o.grupo === grupoAtual && o.grupoExclusivo);
      lista += cabecalhoDeGrupo(grupoAtual, filtradas.filter((o) => (o.grupo || '') === grupoAtual), exclusivo ? '<p class="dica regra-grupo">' + esc(t('intensity.escolhaUma')) + '</p>' : '') + '<div class="opcoes">';
    }
    if (grupoRecolhido(grupoAtual)) continue;
    lista += cartaoIntensity(op, false);
  }
  if (grupoAtual !== null) lista += '</div>' + FIM_DE_GRUPO;
  return (
    '<div class="painel-bloco painel-resumo"><p class="dica">' + esc(t('intensity.dica')) + '</p>' +
    '<p class="conta-intensity numero">' + esc(t('intensity.conta', it.base, it.soma >= 0 ? '+' : '−', Math.abs(it.soma), it.conta)) +
    (E.drx ? ' <span class="dica">' + esc(t('intensity.baseDrx', it.base)) + '</span>' : '') +
    (it.conta > 10 ? ' <span class="dica">' + esc(t('intensity.vale10')) + '</span>' : '') +
    (!it.valida ? ' <span class="marca ni">' + esc(t('intensity.abaixoDeZero')) + '</span>' : '') + '</p>' +
    '<p class="numero">' + esc(t('intensity.budgetAgora', fmt(R.conferencia.budgetInicial), E.drx ? 'X' : R.resumo.dr)) + '</p></div>' +
    lista
  );
}

// Arquétipos que as tags do personagem da origem sugerem (Dragon vem do banco; os outros, de Meus personagens ou de Pessoas e tags).
function arquetiposDaOrigem() {
  const p = pessoasDaBuild()[0];
  if (!p || !p.personagem) return [];
  return tagsDaPessoa(p).efetivas.map((s) => TAG_ARQUETIPO[s]).filter(Boolean);
}

function dicaArquetipoDoBanco() {
  const sug = arquetiposDaOrigem();
  if (!sug.length) return '';
  const faltam = sug.filter((a) => !(E.arquetipos || []).includes(a));
  return '<p class="dica">★ ' + esc(t('arq.sugerido', pessoasDaBuild()[0].nome, sug.join(', '))) +
    (faltam.length ? ' <button class="btn mini" data-a="arq-sugeridos">' + esc(t('arq.marcarSugeridos')) + '</button>' : '') + '</p>';
}

function painelArquetipo() {
  const da = R.resumo.descontoArquetipo || { total: 0, sobra: 0 };
  const marcados = new Set(E.arquetipos || []);
  return '<div class="painel-bloco"><h3>' + esc(t('arq.titulo')) + '</h3><p class="dica">' + esc(t('arq.dica')) + '</p>' +
    '<div class="controles">' +
    ARQUETIPOS.map((a) => '<label class="check"><input type="checkbox" data-a="arquetipo" data-id="' + a + '" data-foco="arquetipo:' + a + '"' + (marcados.has(a) ? ' checked' : '') + '> ' + esc(a) + '</label>').join('') +
    '<label class="campo">' + esc(t('arq.tier')) + '<select data-a="tier-contractor" data-foco="tier-contractor"><option value="">' + esc(t('arq.tierDaOrigem')) + '</option>' +
    TIERS.map((x) => '<option value="' + x + '"' + (String(E.tierContractor || '') === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label></div>' +
    dicaArquetipoDoBanco() +
    (da.total > 0 ? '<p class="numero">' + esc(t('arq.valor', fmt(da.total), fmt(da.total - da.sobra), fmt(da.sobra))) + '</p>' : '') +
    '</div>';
}

// No Danger Rating X, a origem tem verba própria e vai até um tier máximo (Basic Rules > Danger Rating X).
function dicaOrigemDrx() {
  const cfg = E.drx && D.economia && D.economia.dangerRatingX;
  if (!cfg) return '';
  return '<p class="dica dica-drx">' + esc(t('origem.drxLimite', cfg.tierMaximoOrigem || 8, (cfg.verbas || {}).origem || 0)) + '</p>';
}

function renderOrigem() {
  const ops = D.categorias.origens ? D.categorias.origens.opcoes : [];
  const atual = E.origem && E.origem.id;
  const brindes = brindesPorId();
  return (
    '<div class="painel-bloco painel-resumo"><p class="dica">' + esc(t('origem.dica')) + '</p>' + dicaOrigemDrx() + conviteEquipe() + '</div>' +
    painelContractors() +
    (ordemDosContractors(E).length > 1 ? '<h2 class="titulo-secao">' + esc(t('contratos.origemDe', numeroDoContractor('contractor'), E.contractor || t('contratos.voce'))) + '</h2>' : '') +
    painelArquetipo() +
    '<div class="opcoes">' +
    ops
      .filter((op) => filtraBusca(op))
      .map((op) => {
        const sel = atual === op.id;
        let extra = '';
        if (sel && op.custo && op.custo.tipo === 'precoDoTier') {
          extra = camposDePersonagem('origem', null, E.origem) + perksDaOrigem('origem');
        } else if (sel && op.personagem === 'semPreco') {
          extra = camposDePersonagem('origem', null, E.origem, true) + perksDaOrigem('origem');
        } else if (sel && op.custo && op.custo.tipo === 'porEscolha' && op.escolha && op.escolha.tipo === 'lista') {
          const valorAtual = (E.origem && E.origem.escolha) || '';
          extra =
            '<div class="controles"><label class="campo largo">' + esc(tm(op.escolha.rotulo) || t('op.escolher')) +
            '<select data-a="origem-escolha"><option value="">' + esc(t('op.escolher')) + '</option>' +
            (op.escolha.opcoes || [])
              .map((a) => '<option value="' + esc(a.valor) + '"' + (valorAtual === a.valor ? ' selected' : '') + '>' + esc(tm(a.valor)) + ' (' + esc(String(a.custo)) + ')</option>')
              .join('') +
            '</select></label>' + resumoDaEscolhida(op, valorAtual) + '</div>' +
            guiaDaEscolha(op, 'origem:' + op.id, !valorAtual) +
            camposLivresHtml(op, E.origem && E.origem.campos, 'data-a="origem-campo-livre"', 'origem');
        } else if (sel && op.custo && ['formula', 'diferencaDeTier'].includes(op.custo.tipo)) {
          extra = '<div class="controles"><label class="campo">' + esc(t('op.custoManual')) + '<input type="number" inputmode="numeric" data-a="origem-custo" value="' + esc((E.origem && E.origem.custoManual) || 0) + '"></label></div>';
        }
        // Origem que a Intensity tira da loja (Twilight Zone): desativada; se já está escolhida, a nota pede outra.
        const bloq = bloqueioDeIntensity(op.id);
        const classe = sel ? ' sel estado-comprada' : bloq ? ' estado-bloqueada' : ' estado-disponivel';
        return (
          '<article class="opcao alternavel' + classe + (destaqueOpcao === op.id ? ' mudou' : '') + '" id="op-' + esc(op.id) + '">' +
          '<div class="opcao-cabeca"><label class="check grande"><input type="radio" name="origem" data-a="origem" data-id="' + esc(op.id) + '" data-foco="origem:' + esc(op.id) + '"' + (sel ? ' checked' : bloq ? ' disabled' : '') + '> <h3>' + destacarBusca(op.nome) + '</h3></label><span class="preco' + ((op.custo || {}).tipo === 'gratis' ? ' preco-gratis' : '') + '">' + esc(precoTexto(op)) + '</span></div>' +
          (bloq ? faixaDeBloqueio(bloq, sel, 'intensity.bloqueiaOrigem') : '') +
          marcasDe(op, brindes.get(op.id), null) + (extra ? '<div class="painel-compra">' + extra + '</div>' : '') + blocoDescricao(op) + '</article>'
        );
      })
      .join('') +
    '</div>' +
    painelParDrx() +
    painelParceiro() +
    painelEquipe()
  );
}

// Campos do personagem de uma origem que custa o preço do tier (Possess, Substitute): busca, nome, obra e tier.
// alvo null é a origem do contractor; 'par' é a do parceiro; 'eq:N' é a do membro N da equipe.
function camposDePersonagem(chave, alvo, o, semPreco) {
  const m = /^(.*?),\s*tier\s+([0-9]+|[XYZxyz])\s*$/.exec((o && o.escolha) || '');
  const nome = m ? m[1] : (o && o.escolha) || '';
  const tier = m ? m[2].toUpperCase() : '';
  const da = alvo ? ' data-alvo="' + esc(alvo) + '"' : '';
  const ac = (x) => (alvo ? 'ox-' + x : 'origem-' + (x === 'pnome' ? 'nome' : x));
  const preco = tier ? precoDoTier(D.economia, tier) : null;
  const custa = preco ? (preco.img > 0 ? t('origem.custaImg', fmt(preco.img)) : t('origem.custaCreditos', fmt(preco.creditos))) : '';
  return buscaDePersonagemHtml(chave, alvo ? 'ox-personagem' : 'origem-personagem', alvo, t('origem.buscar')) +
    '<div class="controles"><label class="campo largo">' + esc(t('origem.nome')) + '<input type="text" data-a="' + ac('pnome') + '"' + da + ' value="' + esc(nome) + '"></label>' +
    '<label class="campo largo">' + esc(t('cp.obra')) + '<input type="text" data-a="' + ac('obra') + '"' + da + ' value="' + esc((o && o.obra) || '') + '"></label>' +
    '<label class="campo">' + esc(t('origem.tier')) + '<select data-a="' + ac('tier') + '"' + da + '><option value="">' + esc(t('op.escolher')) + '</option>' +
    TIERS.map((x) => '<option value="' + x + '"' + (tier === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label>' +
    (custa && !semPreco ? '<span class="preco-tier">' + esc(custa) + '</span>' : '') + '</div>' +
    (semPreco ? '<p class="dica">' + esc(t('origem.walkInDica')) + '</p>' : '');
}

// Busca de personagens: a mesma em todo lugar (origem, parceiro, equipe, companions, missões).
function buscaDePersonagemHtml(chave, acao, alvo, rotulo) {
  return '<div class="busca-banco"><label class="campo largo">' + esc(rotulo) +
    '<span class="campo-busca">' + svgIcone('busca') + '<input type="search" id="' + esc(chave) + '-busca" class="busca-personagem" data-acao="' + esc(acao) + '"' + (alvo ? ' data-alvo="' + esc(alvo) + '"' : '') +
    ' autocomplete="off" placeholder="' + esc(t('banco.placeholder')) + '" aria-describedby="' + esc(chave) + '-busca-dica"></span></label>' +
    '<p class="dica" id="' + esc(chave) + '-busca-dica">' + esc(t('banco.teclas')) + '</p>' +
    '<div id="' + esc(chave) + '-resultados" class="resultados-personagem" aria-live="polite"></div></div>';
}

// Origem de quem não é o contractor (parceiro, membros da equipe): nome, origem e, se for o caso, o personagem.
function editorDeOrigemExtra(alvo, o, rotuloNome) {
  const ops = D.categorias.origens ? D.categorias.origens.opcoes : [];
  const op = o && o.id ? IX.porId.get(o.id) : null;
  const chave = alvo === 'par' ? 'par' : 'eq-' + alvo.split(':')[1];
  const da = ' data-alvo="' + esc(alvo) + '"';
  let html = '<div class="controles"><label class="campo largo">' + esc(rotuloNome) + '<input type="text" data-a="ox-nome"' + da + ' value="' + esc((o && o.nome) || '') + '"></label>' +
    '<label class="campo largo">' + esc(t('equipe.origem')) + '<select data-a="ox-origem"' + da + ' data-foco="ox-origem:' + esc(alvo) + '"><option value="">' + esc(t('op.escolher')) + '</option>' +
    ops.map((x) => '<option value="' + esc(x.id) + '"' + (op && op.id === x.id ? ' selected' : '') + '>' + esc(x.nome) + ' (' + esc(precoTexto(x)) + ')</option>').join('') + '</select></label></div>';
  if (op && op.custo && op.custo.tipo === 'precoDoTier') html += camposDePersonagem(chave, alvo, o) + (alvo === 'par' ? perksDaOrigem('par') : '');
  else if (op && op.personagem === 'semPreco') html += camposDePersonagem(chave, alvo, o, true) + (alvo === 'par' ? perksDaOrigem('par') : '');
  else if (op && op.custo && op.custo.tipo === 'porEscolha' && op.escolha && op.escolha.tipo === 'lista') {
    html += '<div class="controles"><label class="campo largo">' + esc(tm(op.escolha.rotulo) || t('op.escolher')) +
      '<select data-a="ox-escolha"' + da + '><option value="">' + esc(t('op.escolher')) + '</option>' +
      (op.escolha.opcoes || []).map((a) => '<option value="' + esc(a.valor) + '"' + ((o && o.escolha) === a.valor ? ' selected' : '') + '>' + esc(tm(a.valor)) + ' (' + esc(String(a.custo)) + ')</option>').join('') +
      '</select></label>' + resumoDaEscolhida(op, o && o.escolha) + '</div>' +
      guiaDaEscolha(op, 'origem:' + alvo + ':' + op.id, !(o && o.escolha));
  }
  if (op && op.campos) html += camposLivresHtml(op, o && o.campos, 'data-a="ox-campo-livre"' + da, 'origem-' + alvo);
  return html;
}

const temIntensity = (id) => (E.intensity || []).includes(id) && !proibidaNoDrx(id);

// Número do contractor na ordem escolhida (Contractor 1, 2, 3...): 'contractor', 'parceiro' ou 'eq:N'.
function numeroDoContractor(chave) {
  const i = ordemDosContractors(E).indexOf(chave);
  return i < 0 ? null : i + 1;
}
const parDoDrx = () => (E.drx ? (E.companions || []).find((c) => c && c.entrada === 'drx') || null : null);

// O papel que o cartão e as listas mostram. O par do DR X é contractor, igual a você, e leva o número dele.
function rotuloDoPapel(c) {
  if (c && (c.entrada === 'drx' || c.papel === 'contractor')) return t('cp.papel.contractorN', numeroDoContractor('parceiro') || 2);
  return t('cp.papel.' + ((c && c.papel) || 'companion'));
}

// "Possess · Kaname Madoka · T6", "Drop-In": a origem de um contractor em poucas palavras.
function resumoDaOrigem(o) {
  if (!o || !o.id) return t('contratos.semOrigem');
  const op = IX.porId.get(o.id);
  const m = /^(.*?),\s*tier\s+([0-9]+|[xyzXYZ])\s*$/.exec(String(o.escolha || ''));
  const partes = [op ? op.nome : o.id];
  if (m && m[1].trim()) partes.push(m[1].trim(), 'T' + m[2].toUpperCase());
  else if (o.escolha) partes.push(String(o.escolha));
  return partes.join(' · ');
}

// Os contractors da conta, de igual para igual, na ordem escolhida: você, o parceiro da Couple's Account (no DR X, o
// par que entra como Walk-in) e a equipe. As setas trocam quem é o Contractor 1, 2, 3...
function painelContractors() {
  const ordem = ordemDosContractors(E);
  if (ordem.length < 2) return '';
  const par = parDoDrx();
  const linha = (chave, k) => {
    let nome = '';
    let origem = '';
    let papel = '';
    if (chave === 'contractor') {
      nome = E.contractor || t('contratos.voce');
      origem = resumoDaOrigem(E.origem);
      papel = E.contractor ? t('contratos.voce') : '';
    } else if (chave === 'parceiro' && E.drx) {
      nome = (par && par.nome) || t('contratos.parSemNome');
      origem = par ? 'Walk-In · ' + (par.obra ? par.obra + ' · ' : '') + 'T' + par.tier : t('contratos.semOrigem');
      papel = t('contratos.parDrx');
    } else if (chave === 'parceiro') {
      const o = E.origemParceiro;
      nome = (o && String(o.nome || '').trim()) || t('pessoas.parceiroNome');
      origem = resumoDaOrigem(o);
      papel = t('pessoas.parceiro');
    } else {
      const m = (E.equipe || [])[Number(chave.slice(3))] || {};
      nome = String(m.nome || '').trim() || t('equipe.membro', k + 1);
      origem = resumoDaOrigem(m);
      papel = t('contratos.amigo');
    }
    const n = k + 1;
    return '<li class="linha-contractor"><span class="marca">' + esc(t('contratos.numero', n)) + '</span> <b>' + esc(nome) + '</b> <span class="dica">' + esc([papel, origem].filter(Boolean).join(' · ')) + '</span>' +
      '<span class="ordem-missao">' +
      '<button class="btn seta" data-a="ord-mover" data-id="' + esc(chave) + '" data-v="-1" data-foco="ord-subir:' + esc(chave) + '"' + (k === 0 ? ' disabled' : '') + ' title="' + esc(t('contratos.subir')) + '" aria-label="' + esc(t('contratos.subir') + ': ' + nome) + '">↑</button>' +
      '<button class="btn seta" data-a="ord-mover" data-id="' + esc(chave) + '" data-v="1" data-foco="ord-descer:' + esc(chave) + '"' + (k === ordem.length - 1 ? ' disabled' : '') + ' title="' + esc(t('contratos.descer')) + '" aria-label="' + esc(t('contratos.descer') + ': ' + nome) + '">↓</button></span></li>';
  };
  return '<section class="painel-bloco painel-contractors" id="painel-contractors"><h2>' + esc(t('contratos.titulo')) + '</h2><p class="dica">' + esc(t(E.drx ? 'contratos.dicaDrx' : 'contratos.dica')) + '</p>' +
    '<ol class="lista-contractors">' + ordem.map(linha).join('') + '</ol></section>';
}

// DR X: o par que fez o contrato entra como Walk-in, de graça, e é o outro contractor da conta. Ele é editado aqui,
// ao lado da origem do contractor; os Waifu Perks e o Power Swap dele continuam nas abas de sempre.
let rascunhoParDrx = { obra: '', tier: 'X' };
function painelParDrx() {
  if (!E.drx) return '';
  const par = parDoDrx();
  const v = par || { nome: '', obra: rascunhoParDrx.obra, tier: rascunhoParDrx.tier };
  const tiers = ['X', 'Y'].concat(par && !['X', 'Y'].includes(String(par.tier)) ? [String(par.tier)] : []);
  const n = numeroDoContractor('parceiro') || 2;
  return '<section class="painel-bloco painel-equipe" id="painel-par-drx"><h2>' + esc(t('contratos.parDrxTitulo', n)) + '</h2><p class="dica">' + esc(t('contratos.parDrxDica')) + '</p>' +
    '<div class="controles"><label class="campo largo">' + esc(t('cp.nome')) + '<input type="text" data-a="par-drx" data-k="nome" value="' + esc(v.nome || '') + '"></label>' +
    '<label class="campo largo">' + esc(t('cp.obra')) + '<input type="text" data-a="par-drx" data-k="obra" value="' + esc(v.obra || '') + '"></label>' +
    '<label class="campo">' + esc(t('cp.tier')) + '<select data-a="par-drx" data-k="tier" data-foco="par-drx:tier">' + tiers.map((x) => '<option value="' + x + '"' + (String(v.tier) === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label></div>' +
    '<p class="dica">' + esc(t('contratos.parDrxOrigem')) + '</p></section>';
}

function conviteEquipe() {
  if (temIntensity(ID_COUPLES_ACCOUNT) || temIntensity(ID_MY_FRIENDS)) return '';
  return '<p class="dica convite-equipe">' + esc(t('equipe.convite')) + ' <button class="btn mini link" data-a="aba" data-id="intensity" data-topo>' + esc(t('equipe.irIntensity')) + '</button></p>';
}

// Couple's Account: o 2º membro é o parceiro, que escolhe uma origem; só a mais cara das duas é paga.
function painelParceiro() {
  if (E.drx || !temIntensity(ID_COUPLES_ACCOUNT)) return '';
  const o = E.origemParceiro || { nome: '', id: '', escolha: '' };
  const linhas = R.blocos.filter((b) => b.categoria === 'origens' || b.categoria === 'origens-parceiro').flatMap((b) => b.linhas).filter((l) => l.tipo !== 'waifuPerk');
  const paga = linhas.length === 2 ? linhas.find((l) => !l.naoPaga) : null;
  const rotulo = (l) => l.nome + (l.escolha && l.escolha.length ? ' (' + l.escolha.join(', ') + ')' : '');
  return '<section class="painel-bloco painel-equipe" id="painel-parceiro"><h2>' + esc(t('equipe.parceiroTitulo', numeroDoContractor('parceiro') || 2)) + '</h2><p class="dica">' + esc(t('equipe.parceiroDica')) + '</p>' +
    editorDeOrigemExtra('par', o, t('equipe.nomeParceiro')) +
    (paga ? '<p class="mensagem">' + esc(t('equipe.paga', rotulo(paga))) + '</p>' : '') + '</section>';
}

// With A Little Help From My Friends: os outros contractors da equipe, numerados depois do contractor e do parceiro.
function painelEquipe() {
  if (!temIntensity(ID_MY_FRIENDS)) return '';
  const eq = E.equipe || [];
  return '<section class="painel-bloco painel-equipe" id="painel-equipe"><h2>' + esc(t('equipe.titulo')) + '</h2><p class="dica">' + esc(t('equipe.dica')) + '</p>' +
    (eq.length ? '' : '<p class="dica">' + esc(t('equipe.vazia')) + '</p>') +
    eq.map((m, k) => {
      const rot = t('equipe.membro', numeroDoContractor('eq:' + k) || k + 2);
      return '<fieldset class="grupo-campos membro-equipe"><legend>' + esc(rot + (m.nome ? ': ' + m.nome : '')) + '</legend>' +
        editorDeOrigemExtra('eq:' + k, m, t('equipe.nome')) +
        '<button class="btn mini" data-a="eq-rem" data-i="' + k + '">' + esc(t('equipe.remover', m.nome || rot)) + '</button></fieldset>';
    }).join('') +
    '<button class="btn" data-a="eq-add" data-foco="eq-add">' + svgIcone('mais') + '<span>' + esc(t('equipe.adicionar')) + '</span></button></section>';
}

function filtraBusca(op) {
  if (!busca) return true;
  const q = semAcento(busca);
  return textoDeBusca(op).includes(q);
}

function textoDeBusca(op) {
  const completo = (textosDoIdioma().textos || {})[op.id] || '';
  return semAcento(op.nome + ' ' + (op.resumo || '') + ' ' + completo);
}

function renderCategoria(cat) {
  const ops = D.categorias[cat] ? D.categorias[cat].opcoes : [];
  const brindes = brindesPorId();
  const doFiltro = ops.filter(filtraBusca);
  const filtro = filtroAtual();
  const compradas = doFiltro.filter((op) => comprasDe(op.id).length || brindes.has(op.id));
  const disponiveis = doFiltro.filter((op) => comprasDe(op.id).length || brindes.has(op.id) || (!bloqueioDeIntensity(op.id) && requisitoAtendido(op, R, D).ok && cabeNoSaldo(op)));
  const visiveis = filtro === 'compradas' ? compradas : filtro === 'disponiveis' ? disponiveis : doFiltro;
  let html = barraDeFiltros({ todas: doFiltro.length, disponiveis: disponiveis.length, compradas: compradas.length });
  if (cat === 'bindings') html += '<p class="faixa info dica-uma-binding">' + svgIcone('info') + '<span>' + esc(t(E.chargenEncerrado ? 'bind.umaPorVezDepois' : 'bind.umaPorVez')) + '</span></p>';
  if (!visiveis.length) {
    if (busca && !doFiltro.length) return html + vazioDaBusca();
    const txt = filtro === 'compradas' ? t('filtro.vazioCompradas') : filtro === 'disponiveis' ? t('filtro.vazioDisponiveis') : t('lista.vazia');
    return html + '<div class="vazio"><p>' + esc(txt) + '</p>' + (filtro !== 'todas' ? '<button class="btn" data-a="filtro" data-id="todas">' + esc(t('filtro.verTodas')) + '</button>' : '') + '</div>';
  }
  let grupoAtual = null;
  let blocoAberto = false;
  html += botoesDeGrupos([...new Set(visiveis.map((o) => o.grupo || '').filter(Boolean))]);
  html += '<div class="opcoes">';
  for (const op of visiveis) {
    if ((op.grupo || '') !== grupoAtual) {
      grupoAtual = op.grupo || '';
      if (grupoAtual) {
        html += '</div>' + (blocoAberto ? FIM_DE_GRUPO : '') + cabecalhoDeGrupo(grupoAtual, visiveis.filter((o) => (o.grupo || '') === grupoAtual)) + '<div class="opcoes">';
        blocoAberto = true;
      }
    }
    if (grupoAtual && grupoRecolhido(grupoAtual)) continue;
    html += renderOpcao(op, brindes, false);
  }
  html += '</div>' + (blocoAberto ? FIM_DE_GRUPO : '');
  return html;
}

// Filtro das listas. Quem tinha "esconder bloqueadas" ligado numa versão anterior entra em "Disponíveis agora".
function filtroAtual() {
  if (['todas', 'disponiveis', 'compradas'].includes(prefs.filtro)) return prefs.filtro;
  return prefs.esconderBloqueadas ? 'disponiveis' : 'todas';
}

function barraDeFiltros(contas) {
  const atual = filtroAtual();
  const chip = (id, rotulo) => '<button class="chip-filtro" data-a="filtro" data-id="' + id + '" data-foco="filtro:' + id + '" aria-pressed="' + (atual === id ? 'true' : 'false') + '">' +
    esc(rotulo) + '<span class="conta">' + contas[id] + '</span></button>';
  return '<div class="filtros" role="group" aria-label="' + esc(t('filtro.rotulo')) + '">' +
    '<span class="filtros-rotulo">' + esc(t('filtro.rotulo')) + '</span>' +
    chip('todas', t('filtro.todas')) + chip('disponiveis', t('filtro.disponiveis')) + chip('compradas', t('filtro.compradas')) +
    '<span class="dica filtros-dica">' + esc(t('filtro.dica')) + '</span></div>';
}

function vazioDaBusca() {
  return '<div class="vazio vazio-busca">' + svgIcone('busca', 'ico-grande') + '<p><b>' + esc(t('busca.nada', busca)) + '</b></p><p class="dica">' + esc(t('busca.nadaDica')) + '</p>' +
    '<button class="btn" data-a="limpar-busca" data-foco="limpar-busca-vazio">' + esc(t('busca.limpar')) + '</button></div>';
}

// Dá para pagar a primeira compra com o saldo atual? Opção com desconto possível (arquétipo, Defense Rebate)
// ou com preço que depende da escolha fica visível: o preço de lista não diz quanto ela vai custar.
function cabeNoSaldo(op) {
  if ((op.descontos || []).length) return true;
  let p;
  try { p = precoDaCompra(op, 1, []); } catch (e) { return true; }
  if (!p || !p.ok) return true;
  const c = R.conferencia || {};
  // Troca de binding: o que volta da binding antiga (e das expansões dela) ajuda a pagar a nova.
  const troca = trocaDeBinding(op);
  if (troca && (p.creditos || 0) - troca.volta <= (c.saldoFinal || 0)) return true;
  if ((p.creditos || 0) > 0 && (p.creditos || 0) > (c.saldoFinal || 0)) return false;
  if ((p.img || 0) > 0 && (p.img || 0) > ((c.img || {}).saldo || 0)) return false;
  return true;
}

function renderBusca() {
  const brindes = brindesPorId();
  const achados = achadosDaBusca();
  if (!achados.length) return vazioDaBusca();
  return (
    '<div class="opcoes">' +
    achados.slice(0, 80).map((op) => (op.categoria === 'intensity' ? renderOpcaoIntensityBusca(op) : renderOpcao(op, brindes, true))).join('') + '</div>' +
    (achados.length > 80 ? '<p class="dica">' + esc(t('busca.refine')) + '</p>' : '')
  );
}

// Opções de todas as etapas que batem com a busca; as que têm o termo no nome vêm primeiro.
let memoBusca = { chave: null, achados: [] };
function achadosDaBusca() {
  const q = semAcento(busca);
  const chave = idiomaAtual() + '|' + prefs.texto + '|' + q;
  if (memoBusca.chave === chave) return memoBusca.achados;
  const achados = [];
  for (const info of Object.values(D.categorias)) {
    for (const op of info.opcoes) if (textoDeBusca(op).includes(q)) achados.push(op);
  }
  achados.sort((a, b) => (semAcento(a.nome).includes(q) ? 0 : 1) - (semAcento(b.nome).includes(q) ? 0 : 1));
  memoBusca = { chave, achados };
  return achados;
}
function renderOpcaoIntensityBusca(op) {
  return cartaoIntensity(op, true);
}

function renderContrato() {
  const emprestimoMax = R.resumo.limiteEmprestimo;
  return (
    '<div class="painel-bloco"><h2>' + esc(t('contrato.titulo')) + '</h2><p class="dica">' + esc(t('contrato.dica')) + '</p>' +
    '<fieldset class="modo-build"><legend>' + esc(t('contrato.modo')) + '</legend>' +
    '<label class="check grande"><input type="radio" name="modo-build" data-a="modo-build" value="normal" data-foco="modo-build:normal"' + (E.drx ? '' : ' checked') + '> ' + esc(t('contrato.modoNormal')) + '</label>' +
    '<p class="dica">' + esc(t('contrato.modoNormalDica')) + '</p>' +
    '<label class="check grande"><input type="radio" name="modo-build" data-a="modo-build" value="drx" data-foco="modo-build:drx"' + (E.drx ? ' checked' : '') + '> ' + esc(t('contrato.modoDrx')) + '</label>' +
    '<p class="dica">' + esc(t('contrato.modoDrxDica')) + '</p></fieldset>' +
    '<div class="formulario">' +
    '<label class="campo">' + esc(t('contrato.contractor')) + '<input type="text" data-a="campo" data-k="contractor" value="' + esc(E.contractor) + '"></label>' +
    '<label class="campo">' + esc(t('contrato.mundo')) + '<input type="text" data-a="campo" data-k="mundo" value="' + esc(E.mundo) + '"></label>' +
    '<label class="campo">' + esc(t('contrato.condicao')) + '<input type="text" data-a="campo" data-k="condicao" value="' + esc(E.condicao) + '"></label>' +
    '<label class="campo">' + esc(t(E.drx ? 'contrato.drMundo' : 'contrato.dr')) + '<select data-a="campo-num" data-k="dr">' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<option value="' + n + '"' + (E.dr === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    // Empréstimo na criação: o livro só tem empréstimo depois do chargen (Loans). O campo só aparece em save antigo
    // ou build importada que já tem um, para poder zerar.
    (E.emprestimo > 0
      ? '<label class="campo">' + esc(t('contrato.emprestimo')) + '<input type="number" min="0" inputmode="numeric" data-a="campo-num" data-k="emprestimo" value="' + esc(E.emprestimo) + '"></label>' +
        '<label class="campo">' + esc(t('contrato.emprestimoNome')) + '<input type="text" maxlength="200" data-a="campo" data-k="emprestimoNome" value="' + esc(E.emprestimoNome || '') + '" placeholder="' + esc(t('caderno.emprestimoCriacao')) + '"></label>'
      : '') +
    '</div>' +
    (E.emprestimo > 0 ? '<p class="faixa bloqueio">' + svgIcone('cadeado') + '<span>' + esc(t('contrato.emprestimoForaDaRegra')) + '</span></p>' : '') +
    '<p class="dica">' + esc(t('contrato.limite', emprestimoMax == null ? '?' : emprestimoMax)) + ' ' + esc(t('contrato.ondePagar')) + ' <button class="btn mini link" data-a="aba" data-id="caderno" data-topo="1">' + esc(t('aba.caderno')) + ' →</button></p></div>' +
    renderVerbasDrx() +
    renderMundos() +
    '<div class="painel-bloco"><h2>' + esc(t('contrato.proximos')) + '</h2><p class="dica">' + esc(t('contrato.proximosDica')) + '</p></div>'
  );
}

// ---------------------------------------------------------------------------
// Mundos da planilha oficial (World Ratings)

let filtroMundos = { q: '', drMin: 1, drMax: 10 };

function listaDeMundos() {
  return D && D.mundos && Array.isArray(D.mundos.mundos) ? D.mundos.mundos : [];
}

function buscarMundos(f, limite = 80) {
  const termos = semAcento(f.q || '').split(/\s+/).filter(Boolean);
  const out = [];
  listaDeMundos().forEach((m, i) => {
    if (m[2] < f.drMin || m[2] > f.drMax) return;
    const alvo = semAcento(m[0] + ' ' + m[1]);
    if (termos.every((x) => alvo.includes(x))) out.push(i);
  });
  return { total: out.length, itens: out.slice(0, limite) };
}

function resultadosDeMundos() {
  const r = buscarMundos(filtroMundos);
  if (!r.total) return '<p class="dica">' + esc(t('mundos.nada')) + '</p>';
  const atual = semAcento(E.mundo || '') + '|' + semAcento(E.condicao || '');
  return '<p class="dica">' + esc(t('mundos.achados', fmt(r.total), r.itens.length)) + '</p><ul class="resultados-banco">' + r.itens.map((i) => {
    const m = listaDeMundos()[i];
    const escolhido = semAcento(m[0]) + '|' + semAcento(m[1]) === atual;
    return '<li><button class="btn resultado' + (escolhido ? ' escolhido' : '') + '" data-a="mundo-escolher" data-id="' + i + '">' +
      '<span class="ficha dr">DR ' + m[2] + '</span> <b>' + esc(m[0]) + '</b>' + (m[1] ? ' <span class="dica">' + esc(m[1]) + '</span>' : '') +
      (escolhido ? ' <span class="ficha bom">' + esc(t('mundos.atual')) + '</span>' : '') + '</button></li>';
  }).join('') + '</ul>';
}

function renderMundos() {
  if (!listaDeMundos().length) return '';
  const opDr = (sel) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<option value="' + n + '"' + (n === sel ? ' selected' : '') + '>' + n + '</option>').join('');
  return '<div class="painel-bloco"><h2>' + esc(t('mundos.titulo')) + '</h2><p class="dica">' + esc(t('mundos.dica', fmt(listaDeMundos().length))) + '</p>' +
    '<div class="formulario">' +
    '<label class="campo largo">' + esc(t('mundos.buscar')) + '<input type="search" id="mundo-busca" autocomplete="off" value="' + esc(filtroMundos.q) + '" placeholder="' + esc(t('mundos.placeholder')) + '"></label>' +
    '<label class="campo">' + esc(t('mundos.drMin')) + '<select data-a="mundo-dr" data-k="drMin">' + opDr(filtroMundos.drMin) + '</select></label>' +
    '<label class="campo">' + esc(t('mundos.drMax')) + '<select data-a="mundo-dr" data-k="drMax">' + opDr(filtroMundos.drMax) + '</select></label>' +
    '</div><div id="mundo-resultados">' + resultadosDeMundos() + '</div></div>';
}

const ENTRADA_PADRAO_COMPANION = 'captura';
// A última entrada escolhida ao adicionar uma companion fica nas preferências; sem ela (ou se não vale mais nesta build), Captura.
function entradaInicialDeCompanion() {
  const u = prefs.entradaCompanion;
  const validas = ['compra', 'captura', 'andamento', 'gratis', 'origem', 'yeet'].concat(E.drx ? ['drx'] : []);
  return validas.includes(u) ? u : ENTRADA_PADRAO_COMPANION;
}

function renderCompanions() {
  const gEd = companionGanhaEmEdicao ? companionsGanhas().find((g) => g.de === companionGanhaEmEdicao.de && g.i === companionGanhaEmEdicao.i && g.k === companionGanhaEmEdicao.k) : null;
  if (companionGanhaEmEdicao && !gEd) companionGanhaEmEdicao = null;
  const ed = gEd ? gEd.c : companionEmEdicao != null ? E.companions[companionEmEdicao] : null;
  // Companion nova começa na última entrada usada ao adicionar neste aparelho, ou em Captura, o jeito mais comum; editar mantém a salva.
  const v = ed ? { de: '', estado: 'no séquito', perk: '', ...ed } : { nome: '', obra: '', tier: '1', entrada: entradaInicialDeCompanion(), papel: 'companion', de: '', estado: 'no séquito', perk: '' };
  const soYeet = intensitySoYeet();
  const precoTier = (x) => {
    const p = precoDoTier(D.economia, x);
    return p ? (p.img ? p.img + ' IMG' : t('cp.creditos', p.creditos)) : '';
  };
  const sel = (valor, atual) => (String(valor) === String(atual) ? ' selected' : '');
  const linhas = R.blocos.find((b) => b.categoria === 'companions');
  const sequito = ordemDoSequito();
  const ganhas = sequito.ganhas;
  const total = sequito.ordem.length;
  const iniciais = (nome) => String(nome || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || '?';
  return (
    (companionsLote && !ed ? renderLoteDeCompanions() : '<section class="painel-bloco painel-companion' + (ed ? ' editando' : '') + '"><h2>' + esc(ed ? t('cp.editar') + ': ' + ed.nome : t('cp.adicionar')) + '</h2><p class="dica">' + esc(gEd ? t('cp.ganhoEditarDica') : t('cp.dica')) + '</p>' +
    (gEd ? '<div class="marcas"><span class="marca grat">' + esc(rotuloDeCompanionGanha(gEd)) + '</span></div>' : '') +
    (banco() && !gEd ? '<div class="busca-banco"><label class="campo largo">' + esc(t('banco.rotulo', fmt(banco().personagens.length))) +
      '<span class="campo-busca">' + svgIcone('busca') + '<input type="search" id="cp-busca" class="busca-personagem" data-acao="cp-escolher" autocomplete="off" placeholder="' + esc(t('banco.placeholder')) + '" aria-describedby="cp-busca-dica"></span></label>' +
      '<p class="dica" id="cp-busca-dica">' + esc(t('cp.buscaEnter')) + ' ' + esc(t('banco.aviso')) + '</p>' +
      '<div id="cp-resultados" class="resultados-personagem" aria-live="polite"></div></div>' : '') +
    '<div class="formulario" id="form-cp">' +
    '<fieldset class="grupo-campos"><legend>' + esc(t('cp.secaoQuem')) + '</legend>' +
    '<label class="campo">' + esc(t('cp.nome')) + '<input type="text" id="cp-nome" value="' + esc(v.nome) + '"></label>' +
    '<label class="campo">' + esc(t('cp.obra')) + '<input type="text" id="cp-obra" value="' + esc(v.obra) + '"></label>' +
    '<label class="campo">' + esc(t('cp.tier')) + '<select id="cp-tier">' + TIERS.map((x) => '<option value="' + x + '"' + sel(x, v.tier) + '>' + x + ' · ' + esc(precoTier(x)) + '</option>').join('') + '</select></label>' +
    '</fieldset>' +
    '<fieldset class="grupo-campos"><legend>' + esc(t('cp.secaoComo')) + '</legend>' +
    (gEd ? '' : '<label class="campo">' + esc(t('cp.entrada')) + '<select id="cp-entrada">' +
    ['compra', 'captura', 'andamento', 'gratis', 'origem', 'yeet'].concat(E.drx || v.entrada === 'drx' ? ['drx'] : []).map((x) => '<option value="' + x + '"' + sel(x, v.entrada) + '>' + esc(t('cp.entrada.' + x)) + '</option>').join('') + '</select></label>') +
    camposDePapel(v, sel) +
    (gEd ? '' : '<label class="campo">' + esc(t('cp.perk')) + '<select id="cp-perk">' +
    [''].concat(Object.keys(PERKS_DE_COMPRA)).map((x) => '<option value="' + x + '"' + sel(x, v.perk || '') + (x && soYeet && !perkValeComSoYeet(x) && x !== (v.perk || '') ? ' disabled' : '') + '>' + esc(t('cp.perk.' + (x || 'nenhum'))) + '</option>').join('') + '</select></label>') +
    '<label class="campo">' + esc(t('cp.estado')) + '<select id="cp-estado">' +
    ESTADOS_COMPANION.map((x) => '<option value="' + x + '"' + sel(x, v.estado) + '>' + esc(t('cp.estado.' + x)) + '</option>').join('') + '</select></label>' +
    '</fieldset>' +
    '</div><div class="linha-botoes"><button class="btn primario" data-a="cp-salvar" data-foco="cp-salvar">' + svgIcone(ed ? 'ok' : 'mais') + esc(ed ? t('cp.salvar') : t('cp.adicionarBtn')) + '</button>' +
    (ed ? '<button class="btn" data-a="cp-cancelar">' + esc(t('cp.cancelar')) + '</button>' : '<button class="btn" data-a="cp-lote" data-foco="cp-lote">' + esc(t('lcp.abrir')) + '</button>') + '</div>' +
    (gEd ? '' : '<p class="dica">' + esc(t('cp.perkDica')) + '</p>') +
    (soYeet && !gEd ? faixaDeBloqueio(soYeet, false, 'intensity.soYeet') : '') +
    (mensagemCompanion ? '<p class="mensagem erro" role="alert">' + esc(mensagemCompanion) + '</p>' : '') +
    guiaDeTier() + '</section>') +
    '<h2 class="titulo-secao">' + svgIcone('companions') + esc(t('cp.sequitoTitulo')) + (total ? '<span class="conta">' + total + '</span>' : '') + '</h2>' +
    (total
      ? '<div class="sequito-grade">' +
        sequito.ordem
          .map((x, j) => {
            const l = linhas ? linhas.linhas[j] : null;
            if (x.g != null) return cartaoDeCompanionGanha(ganhas[x.g], l, iniciais, setasDoSequito(j, total, ganhas[x.g].c.nome));
            const i = x.p;
            const c = E.companions[i];
            const valores = l ? valorDaLinhaCompanion(l) : '';
            const fora = c.estado && c.estado !== 'no séquito';
            const setas = setasDoSequito(j, total, c.nome);
            return (
              '<article class="cartao-cp' + (fora ? ' fora' : '') + (c.entrada === 'andamento' ? ' andamento' : '') + (companionEmEdicao === i ? ' editando' : '') + '">' +
              '<div class="cp-cabeca"><span class="cp-avatar tier-' + esc(String(c.tier).toLowerCase()) + '" aria-hidden="true">' + esc(iniciais(c.nome)) + '</span>' +
              '<div class="cp-nome"><h3>' + esc(c.nome) + '</h3><p class="dica">' + esc(c.obra || '-') + '</p></div>' +
              (l && l.tierFinal != null
                ? '<span class="selo-tier tier-' + esc(String(l.tierFinal).toLowerCase()) + '" title="' + esc(t('wp.tierFinal', c.tier, l.tierFinal)) + '">T' + esc(c.tier) + ' → T' + esc(l.tierFinal) + '</span>'
                : '<span class="selo-tier tier-' + esc(String(c.tier).toLowerCase()) + '" title="' + esc(t('tier.rotulo', c.tier)) + '">T' + esc(c.tier) + '</span>') + setas + '</div>' +
              '<div class="marcas"><span class="marca' + (c.entrada === 'andamento' ? ' andamento' : '') + '">' + esc(t('cp.entrada.' + c.entrada)) + '</span><span class="marca">' + esc(rotuloDoPapel(c)) + '</span>' +
              (tierAtualValido(c, c.tier) != null ? '<span class="marca">' + esc(t('cp.tierAtual', tierAtualValido(c, c.tier))) + '</span>' : '') +
              (fora ? '<span class="marca nc">' + esc(t('cp.estado.' + c.estado)) + '</span>' : '') +
              (c.perk ? '<span class="marca grat">' + esc(t('cp.perk.' + c.perk)) + '</span>' : '') + '</div>' +
              '<p class="resumo">' + esc(t('cp.resumo', c.obra || '-', c.tier, t('cp.entrada.' + c.entrada), rotuloDoPapel(c))) + (c.de ? ' ' + esc(t('cp.deMestre', c.de)) : '') + (c.perk ? ' ' + esc(t('cp.comPerk', t('cp.perk.' + c.perk))) : '') + (c.estado === 'vendida' ? ' ' + esc(t('cp.vendidaTxt')) : '') + '</p>' +
              perksNoCartao(c, i) +
              situacaoDaCaptura(c, i) +
              (c.entrada === 'drx' && E.drx ? '<p class="dica">' + esc(t('contratos.parNoCartao')) + ' <button class="btn mini" data-a="ord-trocar-par" data-foco="ord-trocar-par">' + esc(t('contratos.trocar')) + '</button></p>' : '') +
              '<div class="cp-rodape"><span class="preco numero">' + esc(valores) + '</span><div class="controles">' +
              '<button class="btn mini" data-a="cp-editar" data-i="' + i + '" data-foco="cp-editar:' + i + '">' + svgIcone('editar') + esc(t('cp.editar')) + '</button>' +
              '<button class="btn mini perigo" data-a="cp-remover" data-i="' + i + '" data-foco="cp-remover:' + i + '" aria-label="' + esc(t('op.remover') + ': ' + c.nome) + '">' + svgIcone('lixeira') + esc(t('op.remover')) + '</button></div></div></article>'
            );
          })
          .join('') + '</div>'
      : '<div class="vazio">' + svgIcone('companions', 'ico-grande') + '<p>' + esc(t('cp.vazio')) + '</p></div>') +
    '<p class="dica">' + esc(t('meus.atalho', meus.length)) + ' <button class="btn mini link" data-a="aba" data-id="meus" data-topo="1">' + esc(t('aba.meus')) + ' →</button></p>'
  );
}
let mensagemCompanion = '';

// Setas ↑ ↓ do cartão na posição j do séquito (companions próprias e ganhas na mesma ordem).
function setasDoSequito(j, total, nome) {
  if (total < 2) return '';
  return '<span class="ordem-missao">' +
    '<button class="btn seta" data-a="cp-subir" data-i="' + j + '" data-foco="cp-subir:' + j + '"' + (j === 0 ? ' disabled' : '') + ' title="' + esc(t('cp.subir')) + '" aria-label="' + esc(t('cp.subir') + ': ' + nome) + '">↑</button>' +
    '<button class="btn seta" data-a="cp-descer" data-i="' + j + '" data-foco="cp-descer:' + j + '"' + (j === total - 1 ? ' disabled' : '') + ' title="' + esc(t('cp.descer')) + '" aria-label="' + esc(t('cp.descer') + ': ' + nome) + '">↓</button></span>';
}

// Papel e mestre no formulário. O par do DR X é contractor: o papel fica travado e o mestre some (ele não é
// companion, follower nem familiar de ninguém).
function camposDePapel(v, sel) {
  const par = v.entrada === 'drx';
  const opcoes = par ? '<option value="contractor" selected>' + esc(rotuloDoPapel({ entrada: 'drx' })) + '</option>'
    : ['companion', 'follower', 'familiar', 'figurante'].map((x) => '<option value="' + x + '"' + sel(x, v.papel) + '>' + esc(t('cp.papel.' + x)) + '</option>').join('');
  // O mestre aparece para follower e familiar (quem tem mestre), e para quem já tinha um mestre gravado; o par do DR X
  // não tem.
  const temMestre = !par && (['follower', 'familiar'].includes(v.papel) || !!String(v.de || '').trim());
  return '<label class="campo" id="cp-papel-campo">' + esc(t('cp.papel')) + '<select id="cp-papel"' + (par ? ' disabled' : '') + '>' + opcoes + '</select></label>' +
    campoDoMestre(par ? '' : v.de || '', v.nome, !temMestre);
}

// Quem pode ser mestre na lista: as companions do séquito (próprias e ganhas em missão ou PvP, na ordem do séquito), menos ela mesma e o par
// do DR X (que é contractor). O documento dá o desconto de 50% de minion e summon quando o mestre é seu ("If you own a
// master"); um mestre de fora do séquito continua podendo ser digitado.
function mestresDoSequito(nomeProprio) {
  const vistos = new Set([normalizarNome(nomeProprio || '')]);
  const out = [];
  const { ordem, ganhas } = ordemDoSequito();
  for (const c of ordem.map((x) => (x.g != null ? ganhas[x.g].c : E.companions[x.p]))) {
    const nome = c && String(c.nome || '').trim();
    if (!nome || c.entrada === 'drx' || vistos.has(normalizarNome(nome))) continue;
    vistos.add(normalizarNome(nome));
    out.push(nome);
  }
  return out;
}

// Opções do seletor de mestre: a primeira (Nenhum, ou Não mudar no "aplicar a todas"), quem está no séquito e
// "Digitar outro nome…". Sempre de escolher, mesmo com o séquito vazio: o nome digitado fica na caixa ao lado.
function opcoesDoMestre(nomes, atual, rotuloVazio) {
  const a = String(atual || '').trim();
  const contractors = mestresContractors().filter((n) => !nomes.some((x) => normalizarNome(x) === normalizarNome(n)));
  const daLista = contractors.concat(nomes).find((n) => normalizarNome(n) === normalizarNome(a));
  const valor = !a ? '' : daLista || '__outro';
  const op = (x, rot) => '<option value="' + esc(x) + '"' + (x === valor ? ' selected' : '') + '>' + esc(rot) + '</option>';
  const grupo = (rot, lista) => (lista.length ? '<optgroup label="' + esc(rot) + '">' + lista.map((n) => op(n, n)).join('') + '</optgroup>' : '');
  return {
    valor,
    html: op('', rotuloVazio) + grupo(t('cp.deContractors'), contractors) + grupo(t('cp.deSequito'), nomes) + op('__outro', t('cp.deOutro')),
  };
}

// Contractors que podem ser mestre de um follower ou familiar: você (pelo nome da origem, se tiver), o parceiro da
// Couple's Account ou o par do DR X, e a equipe do With A Little Help From My Friends.
function mestresContractors() {
  const out = [];
  const lista = (R && R.resumo ? contractorsDaBuild().map((c) => c.nome) : [E.contractor || 'Contractor'])
    .concat(E.drx ? E.companions.filter((c) => c && c.entrada === 'drx').map((c) => c.nome) : []);
  for (const n of lista) {
    const nome = String(n || '').trim();
    if (nome && !out.some((x) => normalizarNome(x) === normalizarNome(nome))) out.push(nome);
  }
  return out;
}

// Mestre (follower ou familiar): escolher alguém do séquito ou digitar o nome.
function campoDoMestre(de, nomeProprio, escondido) {
  const nomes = mestresDoSequito(nomeProprio);
  const atual = String(de || '').trim();
  const rotulo = t('cp.de');
  const { html, valor } = opcoesDoMestre(nomes, atual, t('cp.deNenhum'));
  return '<div class="campo campo-mestre" id="cp-de-campo" role="group" aria-labelledby="cp-de-rotulo"' + (escondido ? ' hidden' : '') + '><span id="cp-de-rotulo">' + esc(rotulo) + '</span>' +
    '<select id="cp-de-sel" aria-labelledby="cp-de-rotulo">' + html + '</select>' +
    '<input type="text" id="cp-de" value="' + esc(valor === '__outro' ? atual : '') + '" placeholder="' + esc(t('cp.deNome')) + '" aria-label="' + esc(t('cp.deNome')) + '"' + (valor === '__outro' ? '' : ' hidden') + '></div>';
}

// O mestre escolhido no formulário: o nome da lista, ou o digitado em "Digitar outro nome".
function mestreDoForm() {
  const sel = $('#cp-de-sel');
  const txt = $('#cp-de');
  if (sel && sel.value !== '__outro') return sel.value.trim();
  return txt ? txt.value.trim() : '';
}

// A entrada mudou no formulário: com "Contrato do DR X" o papel vira Contractor e trava; fora dela, volta a lista.
function aoMudarEntradaDoForm(el) {
  const campo = $('#cp-papel-campo');
  if (!campo) return;
  const papelAtual = $('#cp-papel') ? $('#cp-papel').value : 'companion';
  const de = $('#cp-de-campo') && !$('#cp-de-campo').hidden ? mestreDoForm() : '';
  const nome = $('#cp-nome') ? $('#cp-nome').value : '';
  const tmp = document.createElement('div');
  tmp.innerHTML = camposDePapel({ entrada: el.value, papel: papelAtual === 'contractor' ? 'companion' : papelAtual, de, nome }, (a, b) => (String(a) === String(b) ? ' selected' : ''));
  const [novoPapel, novoDe] = [...tmp.children];
  const deCampo = $('#cp-de-campo');
  campo.replaceWith(novoPapel);
  if (deCampo) deCampo.replaceWith(novoDe);
}

// "Digitar outro nome" mostra a caixa de texto do mestre (e põe o foco nela); escolher alguém da lista a esconde.
function aoMudarMestreDoForm(el) {
  const txt = $('#cp-de');
  if (!txt) return;
  const outro = el.value === '__outro';
  txt.hidden = !outro;
  if (outro) txt.focus();
}

// Situação da captura direto no cartão, sem abrir o Editar: Capturada (os créditos entram no saldo) ou Em andamento
// (só o valor previsto aparece). Só para quem entrou por Captura ou Captura em andamento.
function situacaoDaCaptura(c, i) {
  if (c.entrada !== 'captura' && c.entrada !== 'andamento') return '';
  const chip = (x) => '<button class="chip-filtro" data-a="cp-captura" data-i="' + i + '" data-v="' + x + '" data-foco="cp-captura:' + i + ':' + x + '" aria-pressed="' + (c.entrada === x ? 'true' : 'false') + '">' + esc(t('cp.capt.' + x)) + '</button>';
  return '<div class="cp-captura filtros" role="group" aria-label="' + esc(t('cp.capturaSituacao') + ': ' + c.nome) + '" title="' + esc(t('cp.capturaSituacaoDica')) + '">' +
    '<span class="filtros-rotulo">' + esc(t('cp.capturaSituacao')) + '</span>' + chip('captura') + chip('andamento') + '</div>';
}

// Selo de tier da companion ganha: do tier com que ela veio até o tier de hoje (com os Waifu Perks), como "T9 → T10".
function seloDeTierGanho(c, l) {
  const veio = c.tierOriginal != null ? c.tierOriginal : c.tier;
  const hoje = l && l.tierFinal != null ? l.tierFinal : c.tier;
  const partes = [];
  if (c.tierOriginal != null && String(c.tierOriginal) !== String(c.tier)) partes.push(t('cp.veioComo', c.tierOriginal), t('cp.tierHoje', c.tier));
  if (l && l.tierFinal != null) partes.push(t('wp.tierFinal', c.tier, l.tierFinal));
  const titulo = partes.length ? partes.join(' · ') : t('tier.rotulo', c.tier);
  return '<span class="selo-tier tier-' + esc(String(hoje).toLowerCase()) + '" title="' + esc(titulo) + '">' +
    (String(veio) !== String(hoje) ? 'T' + esc(veio) + ' → T' + esc(hoje) : 'T' + esc(hoje)) + '</span>';
}

// Cartão de uma companion ganha em missão ou PvP: aparece no séquito, com a situação (para vender) e o atalho para a
// missão ou a luta, onde ela é editada ou tirada da build.
function cartaoDeCompanionGanha(g, l, iniciais, setas = '') {
  const c = g.c;
  const fora = c.estado && c.estado !== 'no séquito';
  const papel = c.papel || 'companion';
  const editando = companionGanhaEmEdicao && companionGanhaEmEdicao.de === g.de && companionGanhaEmEdicao.i === g.i && companionGanhaEmEdicao.k === g.k;
  const chave = 'ganho:' + g.de + ':' + g.i + ':' + g.k;
  return '<article class="cartao-cp ganha' + (fora ? ' fora' : '') + (editando ? ' editando' : '') + '">' +
    '<div class="cp-cabeca"><span class="cp-avatar tier-' + esc(String(c.tier).toLowerCase()) + '" aria-hidden="true">' + esc(iniciais(c.nome)) + '</span>' +
    '<div class="cp-nome"><h3>' + esc(c.nome) + '</h3><p class="dica">' + esc(c.obra || '-') + '</p></div>' +
    seloDeTierGanho(c, l) + setas + '</div>' +
    '<div class="marcas"><span class="marca grat">' + esc(rotuloDeCompanionGanha(g)) + '</span>' +
    (c.tierOriginal != null && String(c.tierOriginal) !== String(c.tier) ? '<span class="marca">' + esc(t('cp.veioComo', c.tierOriginal)) + '</span>' : '') +
    (tierAtualValido(c, c.tier) != null ? '<span class="marca">' + esc(t('cp.tierAtual', tierAtualValido(c, c.tier))) + '</span>' : '') + '<span class="marca">' + esc(t('cp.papel.' + papel)) + '</span>' +
    (fora ? '<span class="marca nc">' + esc(t('cp.estado.' + c.estado)) + '</span>' : '') + '</div>' +
    '<p class="resumo">' + esc(t(g.de === 'pvp' ? 'cp.ganhoDicaPvp' : 'cp.ganhoDica')) + (c.de ? ' ' + esc(t('cp.deMestre', c.de)) : '') + '</p>' +
    perksNoCartao(c, null, chave) +
    '<div class="cp-rodape"><span class="preco numero">' + esc(l ? valorDaLinhaCompanion(l) : '') + '</span><div class="controles">' +
    seletorDeSituacaoGanha(g) +
    '<button class="btn mini" data-a="ganho-editar" data-de="' + g.de + '" data-i="' + g.i + '" data-k="' + g.k + '">' + svgIcone('editar') + esc(t('cp.editar')) + '</button>' +
    '<button class="btn mini" data-a="ganho-abrir" data-de="' + g.de + '" data-i="' + g.i + '">' + esc(t(g.de === 'missao' ? 'cp.abrirMissao' : 'cp.abrirLuta')) + '</button></div></div></article>';
}

// ---------------------------------------------------------------------------
// Caderno: missões, chargen, mundos, empréstimos, ajustes e séquito

let confirmarLimpar = false;
let menuIdioma = false;

// Seletor de idioma, como no BuildFix: bandeira e sigla no topo; o menu abre embaixo, alinhado à direita.
function seletorDeIdioma() {
  const atual = IDIOMAS_INFO.find((x) => x.codigo === idiomaAtual()) || IDIOMAS_INFO[0];
  const bandeira = (x) => '<span class="bandeira" aria-hidden="true">' + BANDEIRAS[x.bandeira] + '</span>';
  return '<div class="idioma">' +
    '<button class="btn idioma-botao" data-a="idioma-menu" data-foco="idioma-menu" aria-haspopup="true" aria-expanded="' + (menuIdioma ? 'true' : 'false') + '" aria-label="' + esc(t('topo.idiomaRotulo') + ': ' + atual.curto) + '" title="' + esc(t('topo.idiomaRotulo')) + '">' +
    bandeira(atual) + '<span class="idioma-curto">' + esc(atual.curto) + '</span></button>' +
    (menuIdioma
      ? '<div class="idioma-menu" role="menu">' + IDIOMAS_INFO.map((x) =>
        '<button type="button" role="menuitemradio" data-a="idioma" data-id="' + x.codigo + '" data-foco="idioma-' + x.codigo + '" lang="' + x.lang + '" aria-checked="' + (x.codigo === atual.codigo ? 'true' : 'false') + '">' + bandeira(x) + esc(x.nome) + '</button>').join('') + '</div>'
      : '') +
    '</div>';
}
let missaoEmEdicao = null; // índice, -1 para nova, ou null
let missaoRascunho = null; // cópia da missão em edição (com os itens), para não perder o que foi digitado

function abrirEditorDeMissao(i) {
  missaoEmEdicao = i;
  const base = i === -1 ? { situacao: 'concluida', escopo: 'quick', creditos: 0 } : E.missoes[i] || {};
  missaoRascunho = JSON.parse(JSON.stringify(base));
  if (!Array.isArray(missaoRascunho.itens)) missaoRascunho.itens = [];
}

// Passa para o rascunho o que está digitado no formulário da missão.
function lerFormularioDeMissao() {
  if (!missaoRascunho) return;
  const v = (id) => { const el = $('#' + id); return el ? el.value.trim() : null; };
  const campos = { nome: 'mi-nome', local: 'mi-local', escopo: 'mi-escopo', categoria: 'mi-categoria', situacao: 'mi-situacao', outras: 'mi-outras' };
  for (const [k, id] of Object.entries(campos)) { const x = v(id); if (x !== null) missaoRascunho[k] = x; }
  const cr = v('mi-creditos'); if (cr !== null) missaoRascunho.creditos = Math.max(0, parseInt(cr, 10) || 0);
  const im = v('mi-img'); if (im !== null) missaoRascunho.img = Math.max(0, parseInt(im, 10) || 0);
  // Objetivos, extras e condições: um por linha. Extra com bônus termina em "(+N)"; o "feito" fica pelo texto.
  const linhas = (id) => { const x = v(id); return x === null ? null : x.split(/\n/).map((l) => l.trim()).filter(Boolean); };
  const ob = linhas('mi-obj');
  const ex = linhas('mi-extras');
  if (ob !== null || ex !== null) {
    const antes = Array.isArray(missaoRascunho.objetivos) ? missaoRascunho.objetivos : [];
    const principais = ob !== null ? ob.map((texto) => ({ texto })) : antes.filter((x) => x.extra == null);
    const extras = ex !== null ? ex.map((l) => {
      const m = /^(.*?)\s*\(\+\s*(\d+)\)$/.exec(l);
      const texto = (m ? m[1] : l).trim();
      const velho = antes.find((x) => x.extra != null && x.texto === texto);
      const o = { texto, extra: m ? Number(m[2]) : 0 };
      if (velho && velho.feito) o.feito = true;
      return o;
    }).filter((x) => x.texto) : antes.filter((x) => x.extra != null);
    missaoRascunho.objetivos = principais.concat(extras);
  }
  const co = linhas('mi-cond'); if (co !== null) missaoRascunho.condicoes = co;
  for (const [i, it] of missaoRascunho.itens.entries()) {
    const rec = $('#mi-it-rec-' + i); if (rec) it.recusado = rec.checked;
    const est = $('#mi-it-est-' + i); if (est) it.estado = est.value;
  }
}

// Acha uma opção do catálogo pelo nome (exato, sem diferença de maiúscula e acento).
function opcaoPeloNome(nome) {
  const n = normalizarNome(nome);
  for (const cat of Object.values(D.categorias)) for (const op of cat.opcoes) if (normalizarNome(op.nome) === n) return op;
  return null;
}

function editorDeItensDaMissao() {
  const itens = missaoRascunho.itens;
  const nomes = [];
  for (const b of BLOCOS) if (D.categorias[b.categoria]) for (const op of D.categorias[b.categoria].opcoes) nomes.push(op.nome);
  const lista = itens.length
    ? '<ul class="itens-missao">' + itens.map((it, i) => {
      const op = it.tipo === 'perk' ? IX.porId.get(it.id) : null;
      const nome = it.tipo === 'perk' ? (op ? op.nome : it.id) + (it.escolha ? ' [' + it.escolha + ']' : '') : it.nome + ' (' + rotuloTierGanho(it) + (it.obra ? ', ' + it.obra : '') + ')';
      const tipo = it.tipo === 'perk' ? (op ? IX.titulos.get(op.categoria) || op.categoria : 'Perk') : t('cp.papel.' + (it.papel || 'companion'));
      return '<li><span class="ficha">' + esc(tipo) + '</span> <b>' + esc(nome) + '</b>' +
        ' <label class="check"><input type="checkbox" id="mi-it-rec-' + i + '"' + (it.recusado ? ' checked' : '') + '> ' + esc(t('missoes.recusar')) + '</label>' +
        (it.tipo === 'companion' ? ' <select id="mi-it-est-' + i + '" aria-label="' + esc(t('cp.estado')) + '">' + ESTADOS_COMPANION.map((x) => '<option value="' + esc(x) + '"' + ((it.estado || 'no séquito') === x ? ' selected' : '') + '>' + esc(t('cp.estado.' + x)) + '</option>').join('') + '</select>' : '') +
        ' <button class="btn mini perigo" data-a="mi-item-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button></li>';
    }).join('') + '</ul>'
    : '<p class="dica">' + esc(t('missoes.semItens')) + '</p>';
  return '<fieldset class="painel-itens"><legend>' + esc(t('missoes.itensTitulo')) + '</legend>' +
    '<p class="dica">' + esc(t('missoes.itensDica')) + '</p>' + lista +
    '<div class="formulario">' +
    '<label class="campo largo">' + esc(t('missoes.perkNome')) + '<input type="text" id="mi-perk" list="mi-perks-lista" autocomplete="off" placeholder="' + esc(t('missoes.perkPlaceholder')) + '"></label>' +
    '<datalist id="mi-perks-lista">' + nomes.map((n) => '<option value="' + esc(n) + '">').join('') + '</datalist>' +
    campoTexto('mi-perk-escolha', t('missoes.perkEscolha'), '') +
    '</div><div class="linha-botoes"><button class="btn" data-a="mi-item-perk">' + esc(t('missoes.addPerk')) + '</button></div>' +
    (mensagemItemMissao ? '<p class="mensagem erro" role="status">' + esc(mensagemItemMissao) + '</p>' : '') +
    '<div class="formulario">' +
    (banco() ? '<label class="campo largo busca-banco">' + esc(t('missoes.cpBuscar')) + '<input type="search" id="mi-cp-busca" class="busca-personagem" data-acao="mi-cp-escolher" autocomplete="off" placeholder="' + esc(t('banco.placeholder')) + '"></label><div id="mi-cp-resultados" class="largo resultados-personagem"></div>' : '') +
    campoTexto('mi-cp-nome', t('cp.nome'), '') + campoTexto('mi-cp-obra', t('cp.obra'), '') +
    campoLista('mi-cp-tier', t('cp.tier'), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'X', 'Y', 'Z'].map((x) => [x, x]), '5') +
    campoLista('mi-cp-papel', t('cp.papel'), ['companion', 'follower', 'familiar'].map((x) => [x, t('cp.papel.' + x)]), 'companion') +
    '</div><div class="linha-botoes"><button class="btn" data-a="mi-item-cp">' + esc(t('missoes.addCompanion')) + '</button></div>' +
    '</fieldset>';
}
let mensagemItemMissao = '';
let filtroVisita = { q: '', drMin: 1, drMax: 10 };

function avisoChargenAberto() {
  return E.chargenEncerrado ? '' :
    '<div class="mensagem alerta"><p>' + esc(t('caderno.chargenAberto', t('aba.caderno'))) + '</p><button class="btn mini primario" data-a="aba" data-id="caderno" data-topo="1">' + esc(t('aba.caderno')) + ' →</button></div>';
}

function campoTexto(id, rotulo, valor, extra) {
  return '<label class="campo' + (extra || '') + '">' + esc(rotulo) + '<input type="text" id="' + id + '" maxlength="200" value="' + esc(valor == null ? '' : valor) + '"></label>';
}
function campoNumero(id, rotulo, valor) {
  return '<label class="campo">' + esc(rotulo) + '<input type="number" inputmode="numeric" id="' + id + '" value="' + esc(valor == null ? '' : valor) + '"></label>';
}
function campoLista(id, rotulo, opcoes, atual) {
  return '<label class="campo">' + esc(rotulo) + '<select id="' + id + '">' + opcoes.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
}

function renderMissoes() {
  const linhas = (R.blocos.find((b) => b.categoria === 'missoes') || { linhas: [] }).linhas;
  if (missaoEmEdicao != null && !missaoRascunho) abrirEditorDeMissao(missaoEmEdicao);
  const ed = missaoEmEdicao != null ? missaoRascunho : null;
  const concl = E.missoes.filter((m) => (m.situacao || 'concluida') === 'concluida').length;
  const abertas = E.missoes.filter((m) => m.situacao === 'andamento').length;
  const ganhos = linhas.reduce((a, l) => a + l.ganho, 0);
  let h = '<div class="painel-bloco"><h2>' + esc(t('missoes.titulo')) + '</h2><p class="dica">' + esc(t('missoes.dica')) + '</p>' +
    avisoChargenAberto() +
    '<div class="numeros"><span><b>' + concl + '</b> ' + esc(t('missoes.concluidas')) + '</span><span><b>' + abertas + '</b> ' + esc(t('missoes.andamento')) + (abertas > 3 ? ' <span class="ficha ruim">' + esc(t('missoes.maisDeTres')) + '</span>' : '') + '</span><span><b>+' + fmt(ganhos) + '</b> ' + esc(t('missoes.creditos')) + '</span></div>' +
    (ed || missoesLote ? '' : '<div class="linha-botoes"><button class="btn primario" data-a="missao-nova" data-foco="missao-nova">' + esc(t('missoes.nova')) + '</button>' +
      '<button class="btn" data-a="missao-lote" data-foco="missao-lote">' + esc(t('lote.abrir')) + '</button></div>');
  if (ed) {
    h += '<div class="editor-meu"><h3>' + esc(missaoEmEdicao === -1 ? t('missoes.nova') : t('missoes.editar', ed.nome)) + '</h3><div class="formulario">' +
      campoTexto('mi-nome', t('missoes.nome'), ed.nome, ' largo') +
      campoTexto('mi-local', t('missoes.local'), ed.local == null ? localPadraoDeMissao() : ed.local) +
      campoLista('mi-escopo', t('missoes.escopo'), ESCOPOS_MISSAO.map((x) => [x, t('missoes.escopo.' + x)]), ed.escopo || 'quick') +
      campoLista('mi-categoria', t('missoes.categoria'), [['', '—']].concat(CATEGORIAS_MISSAO.map((x) => [x, x])), ed.categoria || '') +
      '<p class="dica largo" id="mi-categoria-dica">' + esc(ed.categoria ? t('missoes.cat.' + chaveCategoria(ed.categoria)) : t('missoes.categoriaDica')) + '</p>' +
      campoLista('mi-situacao', t('missoes.situacao'), SITUACOES_MISSAO.map((x) => [x, t('missoes.sit.' + x)]), ed.situacao || 'concluida') +
      campoNumero('mi-creditos', t('missoes.recompensa'), ed.creditos || 0) +
      campoNumero('mi-img', t('missoes.img'), ed.img || 0) +
      campoTexto('mi-outras', t('missoes.outras'), ed.outras, ' largo') +
      '</div><p class="dica">' + esc(t('missoes.recompensaDica')) + '</p>' +
      tetoDaMissaoEmEdicao(ed) +
      editorDeObjetivosDaMissao(ed) +
      editorDeItensDaMissao() +
      '<div class="linha-botoes"><button class="btn primario" data-a="missao-salvar">' + esc(t('missoes.salvar')) + '</button><button class="btn" data-a="missao-cancelar">' + esc(t('cp.cancelar')) + '</button></div></div>';
  }
  else if (missoesLote) h += renderLoteDeMissoes();
  h += '</div>';
  if (!ed && !missoesLote) h += renderQuadroDeMissoes();
  if (E.missoes.length) {
    h += '<div class="opcoes">' + E.missoes.map((m, i) => {
      const l = linhas[i];
      const sit = m.situacao || 'concluida';
      const setas = E.missoes.length > 1 ? '<span class="ordem-missao">' +
        '<button class="btn seta" data-a="missao-subir" data-i="' + i + '" data-foco="missao-subir:' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="' + esc(t('missoes.subir')) + '" aria-label="' + esc(t('missoes.subir') + ': ' + m.nome) + '">↑</button>' +
        '<button class="btn seta" data-a="missao-descer" data-i="' + i + '" data-foco="missao-descer:' + i + '"' + (i === E.missoes.length - 1 ? ' disabled' : '') + ' title="' + esc(t('missoes.descer')) + '" aria-label="' + esc(t('missoes.descer') + ': ' + m.nome) + '">↓</button></span>' : '';
      return '<article class="opcao cartao-missao ' + sit + '" id="missao-' + i + '"><div class="opcao-cabeca"><h3>' + esc(m.nome) + '</h3>' + setas + '<span class="preco">' +
        esc(sit === 'concluida' ? '+' + (l ? l.ganho : m.creditos) + (m.img ? ' + ' + m.img + ' IMG' : '') : t('missoes.vale', m.creditos || 0)) + '</span></div>' +
        '<p class="resumo">' + esc([m.local, m.escopo ? t('missoes.escopo.' + m.escopo) : '', m.categoria, m.outras].filter(Boolean).join(' · ')) + '</p>' +
        (m.obrigatoria ? '<p><span class="ficha ruim">' + esc(t('mg.obrigatoria')) + '</span></p>' : '') +
        objetivosDaMissaoAceita(m, i) +
        (l && l.itens && l.itens.length ? '<p class="itens-recompensa">' + l.itens.map((it) => '<span class="ficha' + (it.recusado ? '' : ' bom') + '">' + esc(it.tipo === 'companion' ? it.nome + ' (' + rotuloTierGanho(it) + ')' : it.nome + (it.escolha ? ' [' + it.escolha + ']' : '')) + (it.recusado ? ' · ' + esc(t('missoes.recusadoPor', it.valor + (it.valorImg ? ' + ' + it.valorImg + ' IMG' : ''))) : '') + '</span>').join(' ') + '</p>' : '') +
        '<div class="controles"><select data-a="missao-situacao" data-i="' + i + '" aria-label="' + esc(t('missoes.situacao')) + '">' +
        SITUACOES_MISSAO.map((x) => '<option value="' + x + '"' + (x === sit ? ' selected' : '') + '>' + esc(t('missoes.sit.' + x)) + '</option>').join('') + '</select>' +
        '<button class="btn mini" data-a="missao-editar" data-i="' + i + '">' + esc(t('cp.editar')) + '</button>' +
        '<button class="btn mini perigo" data-a="missao-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button></div></article>';
    }).join('') + '</div>';
  } else h += '<p class="vazio">' + esc(t('missoes.vazio')) + '</p>';
  return h + regrasDasMissoes();
}

// ---------------------------------------------------------------------------
// Gerador de missões: a lista do app da Company (até 9), feita a partir do mundo e da build.

function contextoMissoesAgora() {
  return contextoDasMissoes(E, R, D);
}

function quadroAtual() {
  const q = E.quadroMissoes;
  return q && typeof q === 'object' && Array.isArray(q.ofertas) ? q : null;
}

function novaSemente() {
  return (Math.floor(Math.random() * 2147483646) + 1) >>> 0;
}

// Monta uma lista nova (sem gastar troca). Quem chama decide se conta como troca.
function quadroNovo(e, trocas) {
  const ctx = contextoDasMissoes(e, calcular(e, D), D);
  const semente = novaSemente();
  return { semente, trocas: Math.max(0, trocas || 0), ofertas: gerarOfertas(ctx, { semente, idioma: idiomaAtual() }) };
}

function precoRecusaDoItem(it) {
  if (it.tipo === 'companion') {
    const p = precoDoTier(D.economia, it.tier);
    return p ? { c: Math.floor(p.creditos * 0.8 + 1e-9), i: Math.floor(p.img * 0.8 + 1e-9) } : null;
  }
  const op = IX.porId.get(it.id);
  if (!op) return null;
  const p = precoDaCompra(op, ((R.posse || {})[op.id] || 0) + 1, it.escolha ? [it.escolha] : []);
  return p && p.ok ? { c: Math.floor(p.creditos * 0.8 + 1e-9), i: Math.floor(p.img * 0.8 + 1e-9) } : null;
}

function nomeDoItemDeOferta(it) {
  if (it.tipo === 'companion') return it.nome + (it.obra ? ' (' + it.obra + ')' : '') + ' · T' + it.tier;
  const op = IX.porId.get(it.id);
  return (op ? op.nome : it.id) + (it.escolha ? ' [' + it.escolha + ']' : '');
}

function renderQuadroDeMissoes() {
  const ctx = contextoMissoesAgora();
  const q = quadroAtual();
  const sit = situacaoDasMissoes(ctx, q);
  // A lista pode ser recolhida (fica nas preferências), para não empurrar as suas missões para baixo.
  const recolhido = !!prefs.quadroMissoesRecolhido;
  let h = '<div class="painel-bloco gerador-missoes' + (recolhido ? ' recolhido' : '') + '" id="quadro-missoes"><h2 class="mg-titulo">' +
    '<button class="mg-alternar" data-a="mg-alternar" data-foco="mg-alternar" aria-expanded="' + (recolhido ? 'false' : 'true') + '">' +
    '<span class="seta" aria-hidden="true">' + (recolhido ? '▸' : '▾') + '</span><span class="mg-titulo-texto">' + esc(t('mg.titulo')) + '</span>' +
    '<span class="mg-alternar-rot">' + esc(recolhido ? t('mg.mostrar') : t('mg.recolher')) + '</span></button></h2>';
  if (recolhido) {
    const resumo = sit.motivo ? '' : q ? t('mg.resumoRecolhido', q.ofertas.length, ctx.aceitas, LIMITES_MISSAO.aceitas) : '';
    return h + (resumo ? '<p class="dica mg-resumo">' + esc(resumo) + '</p>' : '') + '</div>';
  }
  h += '<p class="dica">' + esc(t('mg.dica')) + '</p>';
  if (sit.motivo === 'chargen') return h + '<p class="dica">' + esc(t('mg.semChargen')) + '</p></div>';
  if (sit.motivo === 'invasao') return h + '<div class="mensagem alerta"><p>' + esc(t('mg.invasao')) + '</p></div></div>';
  if (ctx.divida) h += '<div class="mensagem alerta"><p>' + esc(t('mg.divida')) + '</p></div>';
  if (!q) return h + '<div class="linha-botoes"><button class="btn primario" data-a="mg-gerar" data-foco="mg-gerar">' + esc(t('mg.gerar')) + '</button></div></div>';
  const motivoTroca = sit.vagas === 0 ? t('mg.trocaSemVaga') : sit.trocasRestantes === 0 ? t('mg.trocaSemTroca') : '';
  h += '<div class="numeros"><span><b>' + ctx.aceitas + '/' + LIMITES_MISSAO.aceitas + '</b> ' + esc(t('mg.aceitas')) + '</span>' +
    '<span><b>' + sit.trocas + '/' + LIMITES_MISSAO.trocasPorDia + '</b> ' + esc(t('mg.trocasHoje')) + '</span>' +
    '<span><b>' + q.ofertas.length + '</b> ' + esc(t('mg.disponiveis')) + '</span></div>' +
    '<div class="linha-botoes"><button class="btn" data-a="mg-trocar" data-foco="mg-trocar"' + (sit.podeTrocar ? '' : ' disabled') + '>' + esc(t('mg.trocar')) + '</button>' +
    '<button class="btn" data-a="mg-novo-dia" data-foco="mg-novo-dia"' + (sit.trocas ? '' : ' disabled') + '>' + esc(t('mg.novoDia')) + '</button></div>' +
    (motivoTroca ? '<p class="dica">' + esc(motivoTroca) + '</p>' : '');
  if (!q.ofertas.length) return h + '<p class="vazio">' + esc(t('mg.vazio')) + '</p></div>';
  h += '<div class="opcoes ofertas-missao">' + q.ofertas.map((o, i) => cartaoDeOferta(ctx, o, i)).join('') + '</div>';
  return h + '</div>';
}

function cartaoDeOferta(ctx, o, i) {
  const pode = podeAceitarOferta(ctx, o);
  const fichas = [
    '<span class="ficha">' + esc(t('missoes.escopo.' + o.escopo)) + '</span>',
    '<span class="ficha">' + esc(o.categoria) + '</span>',
    '<span class="ficha dr">DR ' + esc(o.dr) + '</span>',
    o.obrigatoria ? '<span class="ficha ruim">' + esc(t('mg.obrigatoria')) + '</span>' : '',
    o.mundoNovo ? '<span class="ficha bom">' + esc(t('mg.mundoNovo')) + '</span>' : '',
    o.paralelo ? '<span class="ficha">' + esc(t('mg.paralelo')) + '</span>' : '',
    '<span class="ficha dificuldade ' + esc(o.dificuldade) + '">' + esc(t('mg.dif.' + o.dificuldade)) + '</span>',
  ].filter(Boolean).join(' ');
  const principais = o.objetivos.filter((x) => x.extra == null);
  const extras = o.objetivos.filter((x) => x.extra != null);
  const lista = (titulo, itens, cls) => itens.length ? '<p class="mg-rotulo">' + esc(titulo) + '</p><ul class="mg-lista ' + cls + '">' + itens.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '';
  const it = o.itens && o.itens[0];
  let recompensa;
  if (it) {
    const rec = precoRecusaDoItem(it);
    recompensa = t('mg.recItem', nomeDoItemDeOferta(it)) + (rec ? ' ' + t('mg.recRecusa', rec.c + (rec.i ? ' + ' + rec.i + ' IMG' : '')) : '');
  } else recompensa = t('mg.recCreditos', fmt(o.creditos));
  const notas = [
    o.img ? t('mg.recImg', o.img) : '',
    o.bonusMaximo ? t('mg.recExtras', fmt(o.bonusMaximo)) : '',
    o.abreMundo ? t('mg.abreMundo') : '',
    o.mundoNovo ? t('mg.coordenadas') : '',
    o.saidaDoInicial ? t('mg.saidaDelayed') : '',
  ].filter(Boolean);
  const motivo = pode.ok ? '' : t('mg.naoAceita.' + pode.motivo);
  return '<article class="opcao cartao-missao oferta' + (o.obrigatoria ? ' obrigatoria' : '') + '"><div class="opcao-cabeca"><h3>' + esc(o.nome) + '</h3><span class="preco">' +
    esc(it ? t('mg.item') : '+' + fmt(o.creditos)) + '</span></div>' +
    '<p class="resumo">' + esc(o.local) + '</p><p class="itens-recompensa">' + fichas + '</p>' +
    lista(principais.length > 1 ? t('mg.objetivos') : t('mg.objetivo'), principais.map((x) => x.texto), 'principais') +
    lista(t('mg.extras'), extras.map((x) => x.texto), 'extras') +
    lista(t('mg.condicoes'), o.condicoes, 'condicoes') +
    '<p class="mg-rotulo">' + esc(t('mg.recompensa')) + '</p><p class="mg-recompensa">' + esc(recompensa) + '</p>' +
    (notas.length ? '<ul class="mg-lista notas">' + notas.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') +
    (o.recomendada ? '<p class="dica">' + esc(t('mg.recomendada', o.recomendada.nome, fmt(o.recomendada.custo))) + '</p>' : '') +
    '<div class="controles"><button class="btn mini primario" data-a="mg-aceitar" data-i="' + i + '" data-foco="mg-aceitar:' + i + '"' + (pode.ok ? '' : ' disabled') + '>' + esc(t('mg.aceitar')) + '</button>' +
    '<button class="btn mini" data-a="mg-aceitar-editar" data-i="' + i + '" data-foco="mg-aceitar-editar:' + i + '"' + (pode.ok ? '' : ' disabled') + '>' + esc(t('mg.aceitarEditar')) + '</button>' +
    (motivo ? '<span class="dica">' + esc(motivo) + '</span>' : '') + '</div></article>';
}

// Objetivos e condições de uma missão aceita (do gerador). Os extras têm caixa para marcar o que você fez.
function objetivosDaMissaoAceita(m, i) {
  const obj = Array.isArray(m.objetivos) ? m.objetivos : [];
  const cond = Array.isArray(m.condicoes) ? m.condicoes : [];
  if (!obj.length && !cond.length) return '';
  const principais = obj.map((x, k) => ({ x, k })).filter(({ x }) => x.extra == null);
  const extras = obj.map((x, k) => ({ x, k })).filter(({ x }) => x.extra != null);
  let h = '<details class="mg-detalhes"><summary>' + esc(t('mg.verObjetivos', principais.length, extras.length, cond.length)) + '</summary>';
  if (principais.length) h += '<p class="mg-rotulo">' + esc(principais.length > 1 ? t('mg.objetivos') : t('mg.objetivo')) + '</p><ul class="mg-lista principais">' + principais.map(({ x }) => '<li>' + esc(x.texto) + '</li>').join('') + '</ul>';
  if (extras.length) {
    h += '<p class="mg-rotulo">' + esc(t('mg.extras')) + '</p><p class="dica">' + esc(t('mg.extrasDica')) + '</p><ul class="mg-lista extras">' + extras.map(({ x, k }) =>
      '<li><label class="check"><input type="checkbox" data-a="mg-extra-feito" data-i="' + i + '" data-k="' + k + '"' + (x.feito ? ' checked' : '') + '> ' + esc(x.texto) +
      (x.feito && x.extra > 0 ? ' <span class="ficha bom">+' + fmt(x.extra) + '</span>' : '') + '</label></li>').join('') + '</ul>';
  }
  if (cond.length) h += '<p class="mg-rotulo">' + esc(t('mg.condicoes')) + '</p><ul class="mg-lista condicoes">' + cond.map((c) => '<li>' + esc(c) + '</li>').join('') + '</ul>';
  return h + '</details>';
}

// Teto do escopo (Quick 100, Standard 500), contando o bônus dos extras. O documento chama de guia, não regra fixa.
function tetoDaMissaoEmEdicao(ed) {
  const teto = LIMITES_MISSAO.teto[ed.escopo || 'quick'];
  if (teto == null) return '';
  const bonus = (Array.isArray(ed.objetivos) ? ed.objetivos : []).reduce((a, x) => a + (x && x.extra > 0 ? x.extra : 0), 0);
  const total = (Number(ed.creditos) || 0) + bonus;
  return total > teto ? '<div class="mensagem alerta"><p>' + esc(t('mg.passaTeto', fmt(total), t('missoes.escopo.' + (ed.escopo || 'quick')), fmt(teto))) + '</p></div>' : '';
}

function editorDeObjetivosDaMissao(ed) {
  const obj = Array.isArray(ed.objetivos) ? ed.objetivos : [];
  const principais = obj.filter((x) => x.extra == null).map((x) => x.texto).join('\n');
  const extras = obj.filter((x) => x.extra != null).map((x) => x.texto + (x.extra > 0 ? ' (+' + x.extra + ')' : '')).join('\n');
  const cond = (Array.isArray(ed.condicoes) ? ed.condicoes : []).join('\n');
  const area = (id, rotulo, valor, linhas) => '<label class="campo largo">' + esc(rotulo) + '<textarea id="' + id + '" rows="' + linhas + '">' + esc(valor) + '</textarea></label>';
  return '<fieldset class="painel-itens"><legend>' + esc(t('mg.editorTitulo')) + '</legend><p class="dica">' + esc(t('mg.editorDica')) + '</p><div class="formulario">' +
    area('mi-obj', t('mg.objetivos'), principais, 3) + area('mi-extras', t('mg.extras'), extras, 3) + area('mi-cond', t('mg.condicoes'), cond, 2) +
    '</div></fieldset>';
}

function aceitarOferta(i, editar) {
  const q = quadroAtual();
  const o = q && q.ofertas[i];
  if (!o) return;
  if (!podeAceitarOferta(contextoMissoesAgora(), o).ok) return;
  aplicar((e) => {
    e.missoes.push(missaoDaOferta(o));
    const resto = e.quadroMissoes.ofertas.filter((_, k) => k !== i);
    const aceitas = e.missoes.filter((m) => m && m.situacao === 'andamento').length;
    // Ao aceitar a 3ª, as que você deixou de lado não ficam necessariamente na lista: vem uma lista nova.
    if (aceitas >= LIMITES_MISSAO.aceitas) e.quadroMissoes = quadroNovo(e, e.quadroMissoes.trocas);
    else e.quadroMissoes = { ...e.quadroMissoes, ofertas: resto };
  });
  if (editar) {
    // Aceitar e editar: abre a missão no editor, com os objetivos, extras e condições para mudar.
    const k = E.missoes.length - 1;
    abrirEditorDeMissao(k);
    mensagemItemMissao = '';
    renderizarTudo();
    const f = $('#mi-nome');
    if (f) { f.focus(); if (f.scrollIntoView) f.scrollIntoView({ block: 'center' }); }
    avisarNoTopo(t('mg.aceitouEditar', o.nome));
    return;
  }
  avisarNoTopo(t('mg.aceitou', o.nome));
}

function chaveCategoria(c) {
  return String(c || '').toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
}

function regrasDasMissoes() {
  return '<details class="painel-bloco regras"><summary>' + esc(t('missoes.categoriasTitulo')) + '</summary><dl class="categorias-missao">' +
    CATEGORIAS_MISSAO.map((c) => '<dt>' + esc(c) + '</dt><dd>' + esc(t('missoes.cat.' + chaveCategoria(c))) + '</dd>').join('') + '</dl></details>' +
    '<details class="painel-bloco regras"><summary>' + esc(t('missoes.regrasTitulo')) + '</summary><ul>' +
    ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7'].map((k) => '<li>' + esc(t('missoes.' + k)) + '</li>').join('') + '</ul></details>';
}

function salvarMissao() {
  lerFormularioDeMissao();
  const r = missaoRascunho || {};
  const nome = String(r.nome || '').trim();
  if (!nome) return;
  const m = { nome, local: r.local || '', escopo: r.escopo || 'quick', situacao: r.situacao || 'concluida', creditos: Math.max(0, Number(r.creditos) || 0) };
  if (r.categoria) m.categoria = r.categoria;
  if (r.img) m.img = r.img;
  if (r.itens && r.itens.length) m.itens = r.itens.map((it) => {
    const x = { ...it };
    if (!x.recusado) delete x.recusado;
    if (x.tipo === 'companion' && (!x.estado || x.estado === 'no séquito')) delete x.estado;
    return x;
  });
  if (r.outras) m.outras = r.outras;
  // Campos do gerador de missões ficam como estavam (o editor não mexe neles).
  if (Array.isArray(r.objetivos) && r.objetivos.length) m.objetivos = r.objetivos;
  if (Array.isArray(r.condicoes) && r.condicoes.length) m.condicoes = r.condicoes;
  if (r.obrigatoria) m.obrigatoria = true;
  if (r.gerada) m.gerada = true;
  const idx = missaoEmEdicao;
  missaoEmEdicao = null;
  missaoRascunho = null;
  mensagemItemMissao = '';
  aplicar((e) => { if (idx === -1 || idx == null) e.missoes.push(m); else e.missoes[idx] = m; });
  renderizarTudo();
  // Depois de salvar, a tela vai até a missão salva (e não fica perdida acima da lista de missões geradas).
  irParaMissao(idx === -1 || idx == null ? E.missoes.length - 1 : idx);
}

// ---------------------------------------------------------------------------
// Várias missões de uma vez: uma linha por missão, com os mesmos campos do editor de uma missão.
// O que é digitado vai direto para missoesLote (evento input), então redesenhar a tela não apaga nada.

let missoesLote = null; // { linhas: [...], colar: '', todas: {...} } ou null

// O mundo onde o contractor está (botão "Estou aqui" do Caderno).
function nomeDoMundoAtual() {
  const k = indiceDoMundoAtual(E);
  return (k > 0 ? E.mundosVisitados[k - 1].mundo : E.mundo) || '';
}

function localPadraoDeMissao() {
  return nomeDoMundoAtual();
}

function abrirLoteDeMissoes() {
  const base = { escopo: 'quick', situacao: 'concluida', local: localPadraoDeMissao() };
  missoesLote = { linhas: [linhaDeLoteVazia(base), linhaDeLoteVazia(base), linhaDeLoteVazia(base)], colar: '', todas: { escopo: '', categoria: '', situacao: '', local: '' } };
}

function focarNoLote(i, k) {
  const el = $('[data-foco="lote:' + i + ':' + (k || 'nome') + '"]');
  if (el) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
}

function adicionarLinhaNoLote(depois) {
  const l = missoesLote.linhas;
  const k = depois == null ? l.length - 1 : depois;
  l.splice(k + 1, 0, linhaDeLoteVazia(l[k] || { local: localPadraoDeMissao() }));
  return k + 1;
}

function campoDoLote(i, k, rotulo, controle) {
  return '<label class="campo lote-' + k + '"><span class="lote-rotulo">' + esc(rotulo) + '</span>' + controle + '</label>';
}

function linhaDoLoteHtml(l, i) {
  const at = (k) => ' data-lote="' + k + '" data-i="' + i + '" data-foco="lote:' + i + ':' + k + '" class="lote-campo"';
  const opcoes = (lista, atual) => lista.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  const teto = passaDoTetoNoLote(l);
  return '<div class="lote-linha" id="lote-linha-' + i + '"><div class="lote-numero"><b>' + (i + 1) + '</b>' +
    '<button class="btn mini" data-a="lote-duplicar" data-i="' + i + '" data-foco="lote-duplicar:' + i + '" title="' + esc(t('lote.duplicar')) + '" aria-label="' + esc(t('lote.duplicar') + ' ' + (i + 1)) + '">⧉</button>' +
    '<button class="btn mini perigo" data-a="lote-remover" data-i="' + i + '" data-foco="lote-remover:' + i + '" title="' + esc(t('lote.removerLinha')) + '" aria-label="' + esc(t('lote.removerLinha') + ' ' + (i + 1)) + '"' + (missoesLote.linhas.length > 1 ? '' : ' disabled') + '>×</button></div>' +
    '<div class="lote-campos">' +
    campoDoLote(i, 'nome', t('missoes.nome'), '<input type="text" maxlength="200" enterkeyhint="next" value="' + esc(l.nome) + '"' + at('nome') + ' placeholder="' + esc(t('lote.nomePlaceholder', i + 1)) + '">') +
    campoDoLote(i, 'creditos', t('lote.creditos'), '<input type="number" inputmode="numeric" min="0" value="' + esc(l.creditos) + '"' + at('creditos') + '>') +
    campoDoLote(i, 'escopo', t('missoes.escopo'), '<select' + at('escopo') + '>' + opcoes(ESCOPOS_MISSAO.map((x) => [x, t('missoes.escopo.' + x)]), l.escopo) + '</select>') +
    campoDoLote(i, 'situacao', t('missoes.situacao'), '<select' + at('situacao') + '>' + opcoes(SITUACOES_MISSAO.map((x) => [x, t('missoes.sit.' + x)]), l.situacao) + '</select>') +
    campoDoLote(i, 'categoria', t('missoes.categoria'), '<select' + at('categoria') + '>' + opcoes([['', '—']].concat(CATEGORIAS_MISSAO.map((x) => [x, x])), l.categoria) + '</select>') +
    campoDoLote(i, 'img', t('lote.img'), '<input type="number" inputmode="numeric" min="0" value="' + esc(l.img) + '"' + at('img') + '>') +
    campoDoLote(i, 'local', t('missoes.local'), '<input type="text" maxlength="200" value="' + esc(l.local) + '"' + at('local') + '>') +
    campoDoLote(i, 'outras', t('lote.notas'), '<input type="text" maxlength="200" value="' + esc(l.outras) + '"' + at('outras') + '>') +
    '</div><p class="lote-aviso dica" id="lote-aviso-' + i + '"' + (teto ? '' : ' hidden') + '>' + (teto ? esc(t('lote.passaTeto', teto)) : '') + '</p></div>';
}

function rotuloSalvarLote(n) {
  return n === 0 ? t('lote.salvarNenhuma') : n === 1 ? t('lote.salvarUma') : t('lote.salvar', n);
}

function resumoDoLoteTexto() {
  const r = resumoDoLote(missoesLote.linhas);
  let s = t('lote.resumo', r.missoes, fmt(r.creditos)) + (r.img ? ' ' + t('lote.resumoImg', fmt(r.img)) : '');
  if (r.semNome) s += ' ' + t('lote.semNome', r.semNome);
  return s;
}

function renderLoteDeMissoes() {
  const L = missoesLote;
  const n = resumoDoLote(L.linhas).missoes;
  const opcoes = (lista, atual) => lista.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  const manter = [['', t('lote.naoMudar')]];
  return '<div class="editor-meu lote-missoes" id="lote-missoes"><h3>' + esc(t('lote.titulo')) + '</h3>' +
    '<p class="dica">' + esc(t('lote.dica')) + '</p>' +
    '<div class="lote-lista">' + L.linhas.map(linhaDoLoteHtml).join('') + '</div>' +
    '<div class="linha-botoes"><button class="btn" data-a="lote-linha" data-foco="lote-linha">' + esc(t('lote.maisLinha')) + '</button>' +
    '<button class="btn" data-a="lote-mais5" data-foco="lote-mais5">' + esc(t('lote.mais5')) + '</button></div>' +
    '<details class="lote-todas"' + (L.todasAberto ? ' open' : '') + '><summary>' + esc(t('lote.todasTitulo')) + '</summary><p class="dica">' + esc(t('lote.todasDica')) + '</p><div class="formulario">' +
    '<label class="campo">' + esc(t('missoes.escopo')) + '<select id="lote-todas-escopo">' + opcoes(manter.concat(ESCOPOS_MISSAO.map((x) => [x, t('missoes.escopo.' + x)])), L.todas.escopo) + '</select></label>' +
    '<label class="campo">' + esc(t('missoes.situacao')) + '<select id="lote-todas-situacao">' + opcoes(manter.concat(SITUACOES_MISSAO.map((x) => [x, t('missoes.sit.' + x)])), L.todas.situacao) + '</select></label>' +
    '<label class="campo">' + esc(t('missoes.categoria')) + '<select id="lote-todas-categoria">' + opcoes(manter.concat([['—', '—']], CATEGORIAS_MISSAO.map((x) => [x, x])), L.todas.categoria) + '</select></label>' +
    '<label class="campo">' + esc(t('missoes.local')) + '<input type="text" id="lote-todas-local" maxlength="200" value="' + esc(L.todas.local) + '" placeholder="' + esc(t('lote.naoMudar')) + '"></label>' +
    '</div><div class="linha-botoes"><button class="btn" data-a="lote-todas" data-foco="lote-todas">' + esc(t('lote.aplicarTodas')) + '</button></div></details>' +
    '<details class="lote-colar"' + (L.colarAberto ? ' open' : '') + '><summary>' + esc(t('lote.colarTitulo')) + '</summary><p class="dica">' + esc(t('lote.colarDica')) + '</p>' +
    '<label class="campo largo">' + esc(t('lote.colarRotulo')) + '<textarea id="lote-colar" rows="5" placeholder="' + esc(t('lote.colarExemplo')) + '">' + esc(L.colar) + '</textarea></label>' +
    '<div class="linha-botoes"><button class="btn" data-a="lote-colar" data-foco="lote-colar-botao">' + esc(t('lote.colarBotao')) + '</button></div>' +
    (L.mensagem ? '<p class="mensagem" role="status">' + esc(L.mensagem) + '</p>' : '') + '</details>' +
    '<p class="lote-resumo" id="lote-resumo" role="status">' + esc(resumoDoLoteTexto()) + '</p>' +
    '<p class="dica">' + esc(t('lote.depois')) + '</p>' +
    '<div class="linha-botoes"><button class="btn primario" data-a="lote-salvar" data-foco="lote-salvar"' + (n ? '' : ' disabled') + '>' + esc(rotuloSalvarLote(n)) + '</button>' +
    '<button class="btn" data-a="lote-cancelar">' + esc(t('cp.cancelar')) + '</button></div></div>';
}

// Atualiza o resumo, o botão e o aviso de teto sem redesenhar (para não tirar o foco de quem está digitando).
function atualizarLoteNaTela(i) {
  if (!missoesLote) return;
  const r = $('#lote-resumo');
  if (r) r.textContent = resumoDoLoteTexto();
  const n = resumoDoLote(missoesLote.linhas).missoes;
  const b = $('[data-a="lote-salvar"]');
  if (b) { b.disabled = !n; b.textContent = rotuloSalvarLote(n); }
  if (i != null && missoesLote.linhas[i]) {
    const a = $('#lote-aviso-' + i);
    const teto = passaDoTetoNoLote(missoesLote.linhas[i]);
    if (a) { a.hidden = !teto; a.textContent = teto ? t('lote.passaTeto', teto) : ''; }
  }
}

function aoDigitarNoLote(el) {
  if (!missoesLote) return false;
  const k = el.getAttribute('data-lote');
  if (k) {
    const i = parseInt(el.getAttribute('data-i'), 10);
    const l = missoesLote.linhas[i];
    if (!l || !CAMPOS_DO_LOTE.includes(k)) return true;
    l[k] = el.value;
    atualizarLoteNaTela(i);
    return true;
  }
  if (el.id === 'lote-colar') { missoesLote.colar = el.value; return true; }
  const m = /^lote-todas-(escopo|situacao|categoria|local)$/.exec(el.id || '');
  if (m) { missoesLote.todas[m[1]] = el.value; return true; }
  return false;
}

function salvarLoteDeMissoes() {
  if (!missoesLote) return;
  const ms = missoesDoLote(missoesLote.linhas);
  if (!ms.length) return;
  const primeira = E.missoes.length;
  missoesLote = null;
  aplicar((e) => { e.missoes.push(...ms); });
  renderizarTudo();
  irParaMissao(primeira);
  avisarNoTopo(ms.length === 1 ? t('lote.adicionouUma') : t('lote.adicionou', ms.length));
}

function acaoDoLote(a, i) {
  const L = missoesLote;
  if (!L) return;
  switch (a) {
    case 'lote-linha': { const k = adicionarLinhaNoLote(); renderizarTudo(); focarNoLote(k); break; }
    case 'lote-mais5': { const k = L.linhas.length; for (let x = 0; x < 5; x++) adicionarLinhaNoLote(); renderizarTudo(); focarNoLote(k); break; }
    case 'lote-duplicar': {
      const copia = { ...L.linhas[i] };
      L.linhas.splice(i + 1, 0, copia);
      renderizarTudo();
      focarNoLote(i + 1);
      break;
    }
    case 'lote-remover': {
      if (L.linhas.length <= 1) break;
      L.linhas.splice(i, 1);
      renderizarTudo();
      focarNoLote(Math.min(i, L.linhas.length - 1));
      break;
    }
    case 'lote-todas': {
      const T = L.todas;
      for (const l of L.linhas) {
        if (T.escopo) l.escopo = T.escopo;
        if (T.situacao) l.situacao = T.situacao;
        if (T.categoria) l.categoria = T.categoria === '—' ? '' : T.categoria;
        if (String(T.local || '').trim()) l.local = T.local.trim();
      }
      L.todasAberto = true;
      renderizarTudo();
      avisarNoTopo(t('lote.aplicou', L.linhas.length));
      break;
    }
    case 'lote-colar': {
      const vazias = L.linhas.filter((l) => !String(l.nome || '').trim() && !String(l.creditos || '').trim() && !String(l.outras || '').trim());
      const cheias = L.linhas.filter((l) => !vazias.includes(l));
      const base = cheias.length ? cheias[cheias.length - 1] : L.linhas[0];
      const novas = linhasColadasParaLote(L.colar, base);
      L.colarAberto = true;
      if (!novas.length) { L.mensagem = t('lote.colarNada'); renderizarTudo(); break; }
      L.linhas = cheias.concat(novas);
      L.colar = '';
      L.mensagem = t('lote.colou', novas.length);
      renderizarTudo();
      focarNoLote(cheias.length);
      break;
    }
    case 'lote-salvar': salvarLoteDeMissoes(); break;
    case 'lote-cancelar': missoesLote = null; renderizarTudo(); { const b = $('[data-a="missao-lote"]'); if (b) b.focus(); } break;
  }
}

// ---------------------------------------------------------------------------
// Várias companions de uma vez: uma linha por companion, com os mesmos campos do formulário de uma companion.
// O que é digitado vai direto para companionsLote (eventos input e change), então redesenhar a tela não apaga nada.

let companionsLote = null; // { linhas: [...], colar: '', todas: {...}, mensagem, erro } ou null

function regrasDoLoteCp() {
  return { soYeet: !!intensitySoYeet(), perkVale: perkValeComSoYeet };
}

// Quem está no banco de personagens (ou nos seus) dá a obra e o tier que a linha colada não disse.
function completarCompanionPeloBanco(nome, obra) {
  const p = acharNoBanco(nome, obra);
  return p ? { obra: p.obra, tier: p.tier } : null;
}

function abrirLoteDeCompanions() {
  const base = { entrada: entradaInicialDeCompanion(), papel: 'companion', estado: 'no séquito' };
  companionsLote = { linhas: [linhaDeCompanionVazia(base), linhaDeCompanionVazia(base), linhaDeCompanionVazia(base)], colar: '', todas: { entrada: '', papel: '', estado: '', de: '' } };
  companionEmEdicao = null;
  companionGanhaEmEdicao = null;
  mensagemCompanion = '';
}

function focarNoLoteCp(i, k) {
  const el = $('[data-foco="lcp:' + i + ':' + (k || 'nome') + '"]');
  if (el) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
}

function adicionarLinhaNoLoteCp(depois) {
  const l = companionsLote.linhas;
  const k = depois == null ? l.length - 1 : depois;
  l.splice(k + 1, 0, linhaDeCompanionVazia(l[k] || { entrada: entradaInicialDeCompanion() }));
  return k + 1;
}

function rotuloDoPrecoDoTier(x) {
  const p = precoDoTier(D.economia, x);
  return p ? (p.img ? p.img + ' IMG' : t('cp.creditos', p.creditos)) : '';
}

// Aviso de uma linha: o que impede de entrar (como no formulário de uma) e o que só merece conferir.
function avisoDaLinhaCp(i) {
  const L = companionsLote;
  const l = L.linhas[i];
  const nome = String((l && l.nome) || '').trim();
  if (!nome) return { texto: '', erro: false };
  const p = problemaDaLinhaDeCompanion(l, regrasDoLoteCp());
  if (p === 'soYeet') { const s = intensitySoYeet(); return { texto: t('cp.soYeetErro', s ? s.nome : ''), erro: true }; }
  const n = normalizarNome(nome);
  if (L.linhas.some((x, j) => j !== i && normalizarNome(String(x.nome || '').trim()) === n)) return { texto: t('lcp.repetida'), erro: false };
  if (mestresDoSequito('').some((x) => normalizarNome(x) === n)) return { texto: t('lcp.jaNoSequito'), erro: false };
  return { texto: '', erro: false };
}

// Quem pode ser mestre de uma linha do "Adicionar várias": o séquito e os nomes das outras linhas.
function mestresDoLoteCp(i) {
  const proprio = normalizarNome(String((companionsLote.linhas[i] || {}).nome || '').trim());
  const vistos = new Set([proprio]);
  const out = [];
  for (const n of mestresDoSequito('').concat(companionsLote.linhas.map((l, j) => (j === i ? '' : String(l.nome || '').trim())))) {
    if (!n || vistos.has(normalizarNome(n))) continue;
    vistos.add(normalizarNome(n));
    out.push(n);
  }
  return out;
}

// Mestre de uma linha do lote: a mesma escolha do formulário de uma (lista ou "Digitar outro nome…").
function campoDeMestreDoLote(l, i, comMestre, at) {
  const { html, valor } = opcoesDoMestre(mestresDoLoteCp(i), l.de, t('cp.deNenhum'));
  return '<div class="campo lote-de campo-mestre" id="lcp-de-campo-' + i + '" role="group" aria-labelledby="lcp-de-rot-' + i + '"' + (comMestre ? '' : ' hidden') + '><span class="lote-rotulo" id="lcp-de-rot-' + i + '">' + esc(t('cp.de')) + '</span>' +
    '<select data-lcp-mestre="' + i + '" id="lcp-de-sel-' + i + '" aria-labelledby="lcp-de-rot-' + i + '">' + html + '</select>' +
    '<input type="text" maxlength="200" value="' + esc(valor === '__outro' ? l.de : '') + '"' + at('de') + ' placeholder="' + esc(t('cp.deNome')) + '" aria-label="' + esc(t('cp.deNome') + ' ' + (i + 1)) + '"' + (valor === '__outro' ? '' : ' hidden') + '></div>';
}

function linhaDoLoteCpHtml(l, i) {
  const at = (k) => ' data-lcp="' + k + '" data-i="' + i + '" data-foco="lcp:' + i + ':' + k + '" class="lcp-campo"';
  const opcoes = (lista, atual) => lista.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  const comMestre = PAPEIS_COM_MESTRE.includes(l.papel);
  const soYeet = intensitySoYeet();
  const aviso = avisoDaLinhaCp(i);
  return '<div class="lote-linha" id="lcp-linha-' + i + '"><div class="lote-numero"><b>' + (i + 1) + '</b>' +
    '<button class="btn mini" data-a="lcp-duplicar" data-i="' + i + '" data-foco="lcp-duplicar:' + i + '" title="' + esc(t('lote.duplicar')) + '" aria-label="' + esc(t('lote.duplicar') + ' ' + (i + 1)) + '">⧉</button>' +
    '<button class="btn mini perigo" data-a="lcp-remover" data-i="' + i + '" data-foco="lcp-remover:' + i + '" title="' + esc(t('lote.removerLinha')) + '" aria-label="' + esc(t('lote.removerLinha') + ' ' + (i + 1)) + '"' + (companionsLote.linhas.length > 1 ? '' : ' disabled') + '>×</button></div>' +
    '<div class="lote-campos">' +
    campoDoLote(i, 'nome', t('cp.nome'), '<input type="text" maxlength="200" enterkeyhint="next" value="' + esc(l.nome) + '"' + at('nome') + ' placeholder="' + esc(t('lcp.nomePlaceholder', i + 1)) + '">') +
    campoDoLote(i, 'obra', t('cp.obra'), '<input type="text" maxlength="200" value="' + esc(l.obra) + '"' + at('obra') + '>') +
    campoDoLote(i, 'tier', t('cp.tier'), '<select' + at('tier') + '>' + opcoes(TIERS_DO_LOTE_CP.map((x) => [x, x + ' · ' + rotuloDoPrecoDoTier(x)]), l.tier) + '</select>') +
    campoDoLote(i, 'entrada', t('cp.entrada'), '<select' + at('entrada') + '>' + opcoes(ENTRADAS_DO_LOTE_CP.map((x) => [x, t('cp.entrada.' + x)]), l.entrada) + '</select>') +
    campoDoLote(i, 'papel', t('cp.papel'), '<select' + at('papel') + '>' + opcoes(PAPEIS_DO_LOTE_CP.map((x) => [x, t('cp.papel.' + x)]), l.papel) + '</select>') +
    campoDeMestreDoLote(l, i, comMestre, at) +
    campoDoLote(i, 'perk', t('cp.perk'), '<select' + at('perk') + (l.entrada === 'compra' ? '' : ' disabled title="' + esc(t('lcp.perkSoCompra')) + '"') + '>' +
      [''].concat(Object.keys(PERKS_DE_COMPRA)).map((x) => '<option value="' + x + '"' + (x === (l.perk || '') ? ' selected' : '') + (x && soYeet && !perkValeComSoYeet(x) && x !== (l.perk || '') ? ' disabled' : '') + '>' + esc(t('cp.perk.' + (x || 'nenhum'))) + '</option>').join('') + '</select>') +
    campoDoLote(i, 'estado', t('cp.estado'), '<select' + at('estado') + '>' + opcoes(ESTADOS_COMPANION.map((x) => [x, t('cp.estado.' + x)]), l.estado) + '</select>') +
    '</div><p class="lote-aviso dica' + (aviso.erro ? ' erro' : '') + '" id="lcp-aviso-' + i + '"' + (aviso.texto ? '' : ' hidden') + '>' + esc(aviso.texto) + '</p></div>';
}

function rotuloSalvarLoteCp(n) {
  return n === 0 ? t('lcp.salvarNenhuma') : n === 1 ? t('lcp.salvarUma') : t('lcp.salvar', n);
}

function resumoDoLoteCpTexto() {
  const r = resumoDoLoteDeCompanions(companionsLote.linhas);
  const partes = ENTRADAS_DO_LOTE_CP.filter((x) => r.porEntrada[x]).map((x) => r.porEntrada[x] + ' ' + t('cp.entrada.' + x));
  return t('lcp.resumo', r.companions) + (partes.length ? ' ' + partes.join(' · ') + '.' : '');
}

function renderLoteDeCompanions() {
  const L = companionsLote;
  const n = resumoDoLoteDeCompanions(L.linhas).companions;
  const opcoes = (lista, atual) => lista.map(([v, r]) => '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
  const manter = [['', t('lote.naoMudar')]];
  const mestres = [...new Set(mestresDoSequito('').concat(L.linhas.map((l) => String(l.nome || '').trim()).filter(Boolean)))];
  const mestreTodas = opcoesDoMestre(mestres, L.todas.de, t('lote.naoMudar'));
  const soYeet = intensitySoYeet();
  return '<section class="painel-bloco painel-companion lote-companions" id="lote-companions"><h2>' + esc(t('lcp.titulo')) + '</h2>' +
    '<p class="dica">' + esc(t('lcp.dica')) + '</p>' +
    (banco() ? '<div class="busca-banco"><label class="campo largo">' + esc(t('lcp.buscar')) +
      '<span class="campo-busca">' + svgIcone('busca') + '<input type="search" id="lcp-busca" class="busca-personagem" data-acao="lcp-escolher" data-foco="lcp-busca" autocomplete="off" placeholder="' + esc(t('banco.placeholder')) + '" aria-describedby="lcp-busca-dica"></span></label>' +
      '<p class="dica" id="lcp-busca-dica">' + esc(t('lcp.buscaDica')) + '</p>' +
      '<div id="lcp-resultados" class="resultados-personagem" aria-live="polite">' + (L.escolhido ? '<p class="mensagem">' + esc(L.escolhido) + '</p>' : '') + '</div></div>' : '') +
    '<div class="lote-lista">' + L.linhas.map(linhaDoLoteCpHtml).join('') + '</div>' +
    '<div class="linha-botoes"><button class="btn" data-a="lcp-linha" data-foco="lcp-linha">' + esc(t('lote.maisLinha')) + '</button>' +
    '<button class="btn" data-a="lcp-mais5" data-foco="lcp-mais5">' + esc(t('lote.mais5')) + '</button></div>' +
    '<details class="lote-todas"' + (L.todasAberto ? ' open' : '') + '><summary>' + esc(t('lote.todasTitulo')) + '</summary><p class="dica">' + esc(t('lote.todasDica')) + '</p><div class="formulario">' +
    '<label class="campo">' + esc(t('cp.entrada')) + '<select id="lcp-todas-entrada">' + opcoes(manter.concat(ENTRADAS_DO_LOTE_CP.map((x) => [x, t('cp.entrada.' + x)])), L.todas.entrada) + '</select></label>' +
    '<label class="campo">' + esc(t('cp.papel')) + '<select id="lcp-todas-papel">' + opcoes(manter.concat(PAPEIS_DO_LOTE_CP.map((x) => [x, t('cp.papel.' + x)])), L.todas.papel) + '</select></label>' +
    '<div class="campo campo-mestre" role="group" aria-labelledby="lcp-todas-de-rot"><span id="lcp-todas-de-rot">' + esc(t('cp.de')) + '</span><select id="lcp-todas-de-sel" aria-labelledby="lcp-todas-de-rot">' + mestreTodas.html + '</select>' +
    '<input type="text" id="lcp-todas-de" maxlength="200" value="' + esc(mestreTodas.valor === '__outro' ? L.todas.de : '') + '" placeholder="' + esc(t('cp.deNome')) + '" aria-label="' + esc(t('cp.deNome')) + '"' + (mestreTodas.valor === '__outro' ? '' : ' hidden') + '></div>' +
    '<label class="campo">' + esc(t('cp.estado')) + '<select id="lcp-todas-estado">' + opcoes(manter.concat(ESTADOS_COMPANION.map((x) => [x, t('cp.estado.' + x)])), L.todas.estado) + '</select></label>' +
    '</div><div class="linha-botoes"><button class="btn" data-a="lcp-todas" data-foco="lcp-todas">' + esc(t('lote.aplicarTodas')) + '</button></div></details>' +
    '<details class="lote-colar"' + (L.colarAberto ? ' open' : '') + '><summary>' + esc(t('lote.colarTitulo')) + '</summary><p class="dica">' + esc(t('lcp.colarDica')) + '</p>' +
    '<label class="campo largo">' + esc(t('lcp.colarRotulo')) + '<textarea id="lcp-colar" rows="5" placeholder="' + esc(t('lcp.colarExemplo')) + '">' + esc(L.colar) + '</textarea></label>' +
    '<div class="linha-botoes"><button class="btn" data-a="lcp-colar" data-foco="lcp-colar-botao">' + esc(t('lote.colarBotao')) + '</button></div>' +
    (L.mensagem ? '<p class="mensagem" role="status">' + esc(L.mensagem) + '</p>' : '') + '</details>' +
    '<p class="lote-resumo" id="lcp-resumo" role="status">' + esc(resumoDoLoteCpTexto()) + '</p>' +
    '<p class="dica">' + esc(t('lcp.depois')) + '</p>' +
    (soYeet ? faixaDeBloqueio(soYeet, false, 'intensity.soYeet') : '') +
    (L.erro ? '<p class="mensagem erro" role="alert">' + esc(L.erro) + '</p>' : '') +
    '<div class="linha-botoes"><button class="btn primario" data-a="lcp-salvar" data-foco="lcp-salvar"' + (n ? '' : ' disabled') + '>' + svgIcone('mais') + esc(rotuloSalvarLoteCp(n)) + '</button>' +
    '<button class="btn" data-a="lcp-cancelar">' + esc(t('cp.cancelar')) + '</button></div></section>';
}

// Atualiza o resumo, o botão, o aviso e os campos que dependem da entrada e do papel sem redesenhar (para não tirar o
// foco de quem está digitando).
function atualizarLoteCpNaTela(i) {
  if (!companionsLote) return;
  const r = $('#lcp-resumo');
  if (r) r.textContent = resumoDoLoteCpTexto();
  const n = resumoDoLoteDeCompanions(companionsLote.linhas).companions;
  const b = $('[data-a="lcp-salvar"]');
  if (b) { b.disabled = !n; b.innerHTML = svgIcone('mais') + esc(rotuloSalvarLoteCp(n)); }
  // O nome de uma linha pode mexer no aviso de nome repetido das outras.
  companionsLote.linhas.forEach((l, j) => {
    const a = $('#lcp-aviso-' + j);
    if (a) { const av = avisoDaLinhaCp(j); a.hidden = !av.texto; a.textContent = av.texto; a.classList.toggle('erro', av.erro); }
  });
  // A lista de mestres de cada linha acompanha os nomes digitados nas outras (a Lala da linha 1 já aparece na 2).
  companionsLote.linhas.forEach((x, j) => {
    const sel = $('#lcp-de-sel-' + j);
    if (!sel || sel === document.activeElement) return;
    const outro = sel.value === '__outro';
    sel.innerHTML = opcoesDoMestre(mestresDoLoteCp(j), x.de, t('cp.deNenhum')).html;
    if (outro) sel.value = '__outro';
  });
  const l = i != null ? companionsLote.linhas[i] : null;
  if (!l) return;
  const de = $('#lcp-de-campo-' + i);
  if (de) de.hidden = !PAPEIS_COM_MESTRE.includes(l.papel);
  const perk = $('[data-foco="lcp:' + i + ':perk"]');
  if (perk) {
    perk.disabled = l.entrada !== 'compra';
    if (perk.disabled) perk.setAttribute('title', t('lcp.perkSoCompra')); else perk.removeAttribute('title');
  }
}

function aoDigitarNoLoteCp(el) {
  if (!companionsLote) return false;
  const k = el.getAttribute && el.getAttribute('data-lcp');
  if (k) {
    const i = parseInt(el.getAttribute('data-i'), 10);
    const l = companionsLote.linhas[i];
    if (!l || !CAMPOS_DO_LOTE_CP.includes(k)) return true;
    l[k] = el.value;
    companionsLote.erro = '';
    atualizarLoteCpNaTela(i);
    return true;
  }
  // Seletor de mestre (de uma linha ou do "aplicar a todas"): um nome da lista vale direto; "Digitar outro nome…" mostra
  // a caixa ao lado, e o que for digitado nela é o mestre.
  const mestreLinha = el.getAttribute && el.getAttribute('data-lcp-mestre');
  if (mestreLinha != null || el.id === 'lcp-todas-de-sel') {
    const i = mestreLinha != null ? parseInt(mestreLinha, 10) : null;
    const txt = i != null ? $('[data-foco="lcp:' + i + ':de"]') : $('#lcp-todas-de');
    const outro = el.value === '__outro';
    const valor = outro ? (txt ? txt.value.trim() : '') : el.value;
    if (i != null) { const l = companionsLote.linhas[i]; if (l) l.de = valor; atualizarLoteCpNaTela(i); } else companionsLote.todas.de = valor;
    if (txt) { txt.hidden = !outro; if (outro) txt.focus(); }
    return true;
  }
  if (el.id === 'lcp-colar') { companionsLote.colar = el.value; return true; }
  const m = /^lcp-todas-(entrada|papel|estado|de)$/.exec(el.id || '');
  if (m) { companionsLote.todas[m[1]] = el.value; return true; }
  return false;
}

// Escolher alguém na busca põe a pessoa na primeira linha sem nome (ou numa nova no fim) e deixa a busca pronta para
// a próxima.
function escolherNoLoteCp(p) {
  const L = companionsLote;
  if (!L || !p) return;
  lembrarPersonagem(p);
  let i = L.linhas.findIndex((l) => !String(l.nome || '').trim());
  if (i < 0) i = adicionarLinhaNoLoteCp();
  const l = L.linhas[i];
  l.nome = p.nome;
  l.obra = p.obra || '';
  if (tierDoLoteCp(p.tier)) l.tier = tierDoLoteCp(p.tier);
  L.escolhido = t('lcp.entrou', p.nome, i + 1);
  L.erro = '';
  renderizarTudo();
  const b = $('#lcp-busca');
  if (b) b.focus();
}

function salvarLoteDeCompanions() {
  const L = companionsLote;
  if (!L) return;
  const regras = regrasDoLoteCp();
  const ruins = L.linhas.map((l, i) => (problemaDaLinhaDeCompanion(l, regras) ? i : -1)).filter((i) => i >= 0);
  if (ruins.length) {
    L.erro = t('lcp.corrigir', ruins.length, ruins.map((i) => i + 1).join(', '));
    renderizarTudo();
    focarNoLoteCp(ruins[0], 'perk');
    return;
  }
  const cs = companionsDoLote(L.linhas);
  if (!cs.length) return;
  // Como no formulário de uma: a última entrada usada fica para a próxima vez neste aparelho.
  const ultima = cs[cs.length - 1].entrada;
  if (ultima && ultima !== prefs.entradaCompanion) {
    prefs.entradaCompanion = ultima;
    gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
  }
  companionsLote = null;
  aplicar((e) => { e.companions.push(...cs); });
  renderizarTudo();
  avisarNoTopo(cs.length === 1 ? t('lcp.adicionouUma') : t('lcp.adicionou', cs.length));
  const b = $('[data-a="cp-lote"]');
  if (b) b.focus();
}

function acaoDoLoteCp(a, i) {
  const L = companionsLote;
  if (!L) return;
  switch (a) {
    case 'lcp-linha': { const k = adicionarLinhaNoLoteCp(); renderizarTudo(); focarNoLoteCp(k); break; }
    case 'lcp-mais5': { const k = L.linhas.length; for (let x = 0; x < 5; x++) adicionarLinhaNoLoteCp(); renderizarTudo(); focarNoLoteCp(k); break; }
    case 'lcp-duplicar': {
      L.linhas.splice(i + 1, 0, { ...L.linhas[i] });
      renderizarTudo();
      focarNoLoteCp(i + 1);
      break;
    }
    case 'lcp-remover': {
      if (L.linhas.length <= 1) break;
      L.linhas.splice(i, 1);
      renderizarTudo();
      focarNoLoteCp(Math.min(i, L.linhas.length - 1));
      break;
    }
    case 'lcp-todas': {
      const T = L.todas;
      for (const l of L.linhas) {
        if (T.entrada) l.entrada = T.entrada;
        if (T.papel) l.papel = T.papel;
        if (T.estado) l.estado = T.estado;
        if (String(T.de || '').trim()) l.de = T.de.trim();
        if (!PAPEIS_COM_MESTRE.includes(l.papel)) l.de = '';
        if (l.entrada !== 'compra') l.perk = '';
      }
      L.todasAberto = true;
      renderizarTudo();
      avisarNoTopo(t('lote.aplicou', L.linhas.length));
      break;
    }
    case 'lcp-colar': {
      const vazias = L.linhas.filter((l) => !String(l.nome || '').trim() && !String(l.obra || '').trim());
      const cheias = L.linhas.filter((l) => !vazias.includes(l));
      const base = cheias.length ? cheias[cheias.length - 1] : L.linhas[0];
      const novas = linhasColadasParaCompanions(L.colar, base, completarCompanionPeloBanco);
      L.colarAberto = true;
      if (!novas.length) { L.mensagem = t('lcp.colarNada'); renderizarTudo(); break; }
      L.linhas = cheias.concat(novas);
      L.colar = '';
      L.mensagem = t('lcp.colou', novas.length);
      renderizarTudo();
      focarNoLoteCp(cheias.length);
      break;
    }
    case 'lcp-salvar': salvarLoteDeCompanions(); break;
    case 'lcp-cancelar': companionsLote = null; renderizarTudo(); { const b = $('[data-a="cp-lote"]'); if (b) b.focus(); } break;
  }
}

// Rola até o cartão de uma das suas missões, pisca e dá o foco nele.
function irParaMissao(i) {
  const el = doc.getElementById('missao-' + i);
  if (!el) return;
  const suave = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  el.setAttribute('tabindex', '-1');
  el.classList.remove('alvo');
  void el.offsetWidth;
  el.classList.add('alvo');
  el.addEventListener('animationend', () => el.classList.remove('alvo'), { once: true });
  if (el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: suave ? 'smooth' : 'auto' });
  el.focus({ preventScroll: true });
}

// Foto do chargen: o estado da build no fim da criação, sem a própria foto.
function fotoDoEstado(e) {
  const f = JSON.parse(JSON.stringify(e));
  delete f.foto;
  delete f.quadroMissoes;
  delete f.desconhecidas;
  return f;
}

function nomeDaCompra(c) {
  const op = IX.porId.get(c.id);
  return (op ? op.nome : c.id) + (c.quantidade > 1 ? ' ×' + c.quantidade : '');
}

// O que mudou desde a foto do chargen.
function mudancasDesdeAFoto() {
  const f = E.foto;
  if (!f) return null;
  const conta = (lista) => {
    const m = new Map();
    for (const c of lista || []) m.set(c.id, (m.get(c.id) || 0) + (c.quantidade || 1));
    return m;
  };
  const antes = conta(f.compras);
  const agora = conta(E.compras);
  const compradas = [];
  const devolvidas = [];
  for (const [id, n] of agora) if (n > (antes.get(id) || 0)) compradas.push(nomeDaCompra({ id, quantidade: n - (antes.get(id) || 0) }));
  for (const [id, n] of antes) if (n > (agora.get(id) || 0)) devolvidas.push(nomeDaCompra({ id, quantidade: n - (agora.get(id) || 0) }));
  const chave = (c) => normalizarNome(c.nome) + '|' + normalizarNome(c.obra || '');
  const cpAntes = new Map((f.companions || []).map((c) => [chave(c), c]));
  const cpAgora = new Map(E.companions.map((c) => [chave(c), c]));
  const novas = [];
  const saiu = [];
  const situacao = [];
  for (const [k, c] of cpAgora) {
    const a = cpAntes.get(k);
    if (!a) novas.push(c.nome + ' (T' + c.tier + ', ' + t('cp.entrada.' + (c.entrada || 'compra')) + ')');
    else if ((a.estado || 'no séquito') !== (c.estado || 'no séquito')) situacao.push(c.nome + ': ' + t('cp.estado.' + (c.estado || 'no séquito')));
  }
  for (const [k, c] of cpAntes) if (!cpAgora.has(k)) saiu.push(c.nome);
  let saldoFoto = null;
  try { saldoFoto = calcular(f, D).conferencia.saldoFinal; } catch (e) { saldoFoto = null; }
  return { compradas, devolvidas, novas, saiu, situacao, saldoFoto };
}

function renderCaderno() {
  const rs = R.resumo;
  let h = '<div class="painel-bloco"><h2>' + esc(t('caderno.titulo')) + '</h2><p class="dica">' + esc(t('caderno.dica')) + '</p>' +
    '<label class="check grande"><input type="checkbox" data-a="chargen" data-foco="chargen"' + (E.chargenEncerrado ? ' checked' : '') + '> <b>' + esc(t('caderno.chargen')) + '</b></label>' +
    '<p class="dica">' + esc(t(E.chargenEncerrado ? 'caderno.chargenDicaFechado' : 'caderno.chargenDicaAberto')) + '</p>';
  // Danger Rating X: a sobra da criação só pode ser usada depois de 7 dias (168 horas).
  if (E.drx && rs.drx) {
    const marcado = E.chargenEncerrado && E.drxSeteDias;
    h += '<label class="check grande"><input type="checkbox" data-a="drx-sete-dias" data-foco="drx-sete-dias"' + (marcado ? ' checked' : '') + (E.chargenEncerrado ? '' : ' disabled') + '> <b>' + esc(t('caderno.drxSeteDias')) + '</b></label>' +
      '<p class="dica">' + esc(!E.chargenEncerrado ? t('caderno.drxSeteDiasAntes')
        : marcado ? t('caderno.drxSeteDiasFeito', fmt(rs.drx.sobraDaCriacao || 0))
        : t('caderno.drxSeteDiasDica', fmt(rs.drx.reservado || 0), fmt(Math.max(0, rs.drx.livreAgora)))) + '</p>';
  }
  // Intensity Buybacks: os 180 dias como contractor. Aparece depois do chargen; marcada, desbloqueia o Intensity
  // Buybacks lá embaixo.
  if (E.chargenEncerrado) {
    // Com 6 meses fechados no Tempo de contrato, a caixinha fica marcada sozinha (e travada enquanto a contagem der).
    const peloContrato = passaram180PeloContrato(E);
    h += '<label class="check grande"><input type="checkbox" data-a="recompras-180-dias" data-foco="recompras-180-dias"' + (jaPassaram180Dias(E) ? ' checked' : '') + (peloContrato ? ' disabled' : '') + '> <b>' + esc(t('caderno.recompras180')) + '</b></label>' +
      '<p class="dica">' + esc(peloContrato ? t('caderno.recompras180Contrato', Math.trunc(Number(E.mesesDeContrato) || 0)) : t(E.passaram180Dias ? 'caderno.recompras180Feito' : 'caderno.recompras180Dica')) + '</p>';
  }
  // Tempo de contrato: o mês da história desde o chargen. Fechar o mês cobra os juros do empréstimo pelas regras
  // (Loans, Interest Enforced, Cash Still Rules) e passa para o mês seguinte; no mês 7 (180 dias) libera os buybacks.
  if (E.chargenEncerrado) {
    const fechados = Math.max(0, Math.trunc(Number(E.mesesDeContrato) || 0));
    const prev = previaDoMesDoEmprestimo();
    h += '<div class="tempo-contrato" id="tempo-contrato"><h3>' + esc(t('caderno.tempoContrato')) + '</h3>' +
      '<p class="mes-contrato"><b>' + esc(t('caderno.mesContrato', fechados + 1)) + '</b></p>' +
      '<p class="dica">' + esc(t('caderno.fecharMesDica')) + '</p>' +
      (prev ? '<p>' + esc(t('caderno.previaEmprestimo')) + ' <b>' + esc(prev.texto) + '</b>' + (prev.semIe ? ' ' + esc(t('caderno.previaSemIe')) : '') + '</p>' : '') +
      previaDoSalario() +
      (fechados < 6 && !E.passaram180Dias ? '<p class="dica">' + esc(t('caderno.mes7', 6 - fechados)) + '</p>' : '') +
      '<div class="linha-botoes"><button class="btn primario" data-a="contrato-fechar-mes">' + esc(t('caderno.fecharMes')) + '</button></div>' +
      '<div class="formulario"><label class="campo">' + esc(t('caderno.mesesFechados')) + '<input type="number" min="0" inputmode="numeric" data-a="campo-num" data-k="mesesDeContrato" value="' + esc(fechados) + '"></label></div>' +
      '<p class="dica">' + esc(t('caderno.avisoSeteDias')) + '</p></div>';
  }
  if (E.chargenEncerrado) {
    const mud = mudancasDesdeAFoto();
    if (mud) {
      const item = (rot, lista) => (lista.length ? '<li><b>' + esc(rot) + ':</b> ' + esc(lista.join(', ')) + '</li>' : '');
      const corpo = item(t('caderno.compradas'), mud.compradas) + item(t('caderno.devolvidas'), mud.devolvidas) + item(t('caderno.novas'), mud.novas) + item(t('caderno.sairam'), mud.saiu) + item(t('caderno.situacao'), mud.situacao);
      h += '<h3>' + esc(t('caderno.desde')) + '</h3>' +
        (mud.saldoFoto != null ? '<p>' + esc(t('caderno.saldos', fmt(mud.saldoFoto), fmt(R.conferencia.saldoFinal))) + '</p>' : '') +
        (corpo ? '<ul class="mudancas">' + corpo + '</ul>' : '<p class="dica">' + esc(t('caderno.nadaMudou')) + '</p>') +
        '<div class="linha-botoes"><button class="btn mini" data-a="refazer-foto">' + esc(t('caderno.refazerFoto')) + '</button></div>';
    }
  }
  h += '</div>';

  // Mundos
  // Mundo atual: o que o contractor marcou com "Estou aqui" (sem marca, em saves antigos, o último aberto). Embaixo,
  // os mundos disponíveis, na ordem em que foram abertos, cada um com o botão para dizer que ele está ali.
  const atual = rs.mundoAtual || { mundo: E.mundo, condicao: E.condicao, dr: E.dr, inicial: true, indice: 0 };
  const kAtual = indiceDoMundoAtual(E);
  const itemDeMundo = (m, k, extra) => {
    const aqui = k === kAtual;
    return '<li' + (aqui ? ' class="atual"' : '') + '>' + esc(m.mundo || t('caderno.semMundo')) + (m.condicao ? ' <span class="dica">' + esc(m.condicao) + '</span>' : '') + (m.dr ? ' <span class="ficha dr">DR ' + m.dr + '</span>' : '') + extra +
      (aqui ? ' <span class="ficha bom">' + esc(t('caderno.voceEstaAqui')) + '</span>' : ' <button class="btn mini" data-a="visita-aqui" data-i="' + k + '" aria-label="' + esc(t('caderno.estouAquiEm', m.mundo || t('caderno.semMundo'))) + '">' + esc(t('caderno.estouAqui')) + '</button>');
  };
  h += '<div class="painel-bloco"><h2>' + esc(t('caderno.mundos')) + '</h2>' +
    '<p>' + esc(t('caderno.mundoAtual')) + ' <b>' + esc(atual.mundo || t('caderno.semMundo')) + '</b>' + (atual.condicao ? ' <span class="dica">' + esc(atual.condicao) + '</span>' : '') + (atual.dr ? ' <span class="ficha dr">DR ' + atual.dr + '</span>' : '') + '</p>' +
    '<h3>' + esc(t('caderno.mundosDisponiveis')) + '</h3>' +
    '<ol class="lista-meus">' + itemDeMundo({ mundo: E.mundo, condicao: E.condicao, dr: E.dr }, 0, ' <span class="dica">' + esc(t('caderno.inicial')) + '</span>') + '</li>' +
    E.mundosVisitados.map((m, i) => itemDeMundo(m, i + 1, '') +
      ' <button class="btn mini perigo" data-a="visita-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button></li>').join('') + '</ol>' +
    '<p class="dica">' + esc(t('caderno.mundosDica')) + '</p>' +
    '<div class="formulario">' +
    '<label class="campo largo">' + esc(t('caderno.proximo')) + '<input type="search" id="visita-busca" autocomplete="off" value="' + esc(filtroVisita.q) + '" placeholder="' + esc(t('mundos.placeholder')) + '"></label>' +
    '<label class="campo">' + esc(t('mundos.drMin')) + '<select data-a="visita-dr" data-k="drMin">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<option' + (n === filtroVisita.drMin ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '<label class="campo">' + esc(t('mundos.drMax')) + '<select data-a="visita-dr" data-k="drMax">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => '<option' + (n === filtroVisita.drMax ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
    '</div><div id="visita-resultados">' + resultadosDeVisita() + '</div>' +
    '<div class="formulario">' + campoTexto('vm-mundo', t('caderno.mundoManual'), '') + campoTexto('vm-cond', t('contrato.condicao'), '') +
    campoLista('vm-dr', t('contrato.dr'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => [n, n]), 1) + '</div>' +
    '<div class="linha-botoes"><button class="btn" data-a="visita-manual">' + esc(t('caderno.adicionarMundo')) + '</button></div></div>';

  // Empréstimos: um saldo só (Loans). O empréstimo na criação (save antigo) e o signing bonus gasto com Cash Still
  // Rules entram nele e aparecem na lista, sem botão de remover (mudam na aba Contrato ou nas compras). Depois do
  // chargen: pegar até o limite e pagar o quanto quiser (ou tudo). O mês fecha no Tempo de contrato, no topo.
  const regraJ = rs.regraDeJuros || {};
  const taxa = rs.jurosPor30Dias || 12.5;
  const taxaTxt = idiomaAtual() === 'pt' ? String(taxa).replace('.', ',') : String(taxa);
  const devedor = Math.max(0, rs.saldoDevedor || 0);
  const saldoCreditos = R.conferencia.saldoFinal || 0;
  const creditos = Math.max(0, saldoCreditos);
  const limiteAt = rs.limiteEmprestimoAtual;
  const cabe = limiteAt == null ? null : Math.max(0, limiteAt - devedor);
  const overcap = limiteAt != null && devedor > limiteAt;
  const pagarTudo = Math.min(devedor, creditos);
  const pagoNoMes = rs.pagoNoMes || 0;
  const abertos = rs.emprestimosAbertos || [];
  const temFixas = abertos.some((l) => l.chave === 'criacao' || l.chave === 'bonus');
  const nomeDaLinha = (l) => (l.chave === 'criacao' ? l.nome || t('caderno.emprestimoCriacao') : l.chave === 'bonus' ? t('caderno.bonusEmprestado') : l.mes ? t('caderno.jurosDoMes', l.contrato || l.mes) : l.nome || t('caderno.pegar'));
  const linhaAberta = (l) => {
    const nome = nomeDaLinha(l);
    const quanto = Math.min(l.resta, creditos);
    let pagar = '';
    if (E.chargenEncerrado && l.resta > 0) {
      if (quanto > 0) pagar = ' <button class="btn mini" data-a="emprestimo-pagar-linha" data-id="' + quanto + '" data-k="' + esc(l.ref) + '" data-nome="' + esc(nome) + '" aria-label="' + esc(t('caderno.pagarEste', nome)) + '">' + esc(quanto >= l.resta ? t('caderno.pagarLinha', fmt(quanto)) : t('caderno.pagarParte', fmt(quanto))) + '</button>';
      else {
        pagar = ' <button class="btn mini" disabled title="' + esc(t('caderno.semCreditoParaPagar')) + '">' + esc(t('caderno.pagarLinha', fmt(l.resta))) + '</button>';
      }
    }
    const resta = l.resta <= 0 ? ' <span class="selo-estado gratis">' + esc(t('caderno.quitado')) + '</span>' : l.resta < l.valor ? ' <span class="dica">' + esc(t('caderno.falta', fmt(l.resta))) + '</span>' : '';
    const extra = l.chave === 'criacao' ? ' <button class="btn mini link" data-a="aba" data-id="contrato" data-topo="1">' + esc(t('caderno.mudarNaCriacao')) + '</button>'
      : typeof l.chave === 'number' && !l.mes ? ' <button class="btn mini perigo" data-a="emprestimo-remover" data-i="' + l.chave + '">' + esc(t('op.remover')) + '</button>' : '';
    return '<li><b>' + esc(nome) + '</b> ' + esc(comSinal(l.valor)) + resta + pagar + extra + '</li>';
  };
  // Pagamentos e meses fechados, na ordem em que aconteceram, cada um com Remover.
  const blocoEm = R.blocos.find((b) => b.categoria === 'emprestimos');
  const linhasEm = blocoEm ? blocoEm.linhas : [];
  let k = 0;
  const historico = [];
  E.emprestimos.forEach((a, i) => {
    if (!a || (!a.mes && !Math.trunc(Number(a.valor) || 0))) return;
    const l = linhasEm[k++];
    if (!l || (!l.mes && l.valor > 0)) return;
    const rem = ' <button class="btn mini perigo" data-a="emprestimo-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button>';
    if (l.mes) historico.push('<li><b>' + esc(a.descricao || (l.contrato ? t('caderno.mesContratoCurto', l.contrato) : t('caderno.mesDesc', l.mes))) + ':</b> ' + esc(textoDoMes(l)) + rem + '</li>');
    else historico.push('<li>' + esc(a.descricao || t('caderno.pagamento')) + ' <b>' + esc(comSinal(l.valor)) + '</b>' + rem + '</li>');
  });
  const itens = abertos.map(linhaAberta);
  h += '<div class="painel-bloco"><h2>' + esc(t('caderno.emprestimos')) + '</h2>' +
    '<div class="numeros"><span>' + esc(t('caderno.devedor')) + ' <b>' + fmt(rs.saldoDevedor) + '</b></span><span>' + esc(t('caderno.limite')) + ' <b>' + (limiteAt == null ? '?' : fmt(limiteAt)) + '</b></span>' +
    (E.chargenEncerrado ? '<span>' + esc(t('caderno.cabe')) + ' <b>' + (cabe == null ? '?' : fmt(cabe)) + '</b></span><span>' + esc(t('caderno.pagoNoMes')) + ' <b>' + fmt(pagoNoMes) + '</b></span>' : '') + '</div>' +
    '<p class="dica">' + esc(t(rs.jurosTodoMes ? 'caderno.regraTodoMes' : 'caderno.regraIsencao', taxaTxt)) + (temFixas ? ' ' + esc(t('caderno.umSaldoSo')) : '') + '</p>' +
    (regraJ.cashStillRules ? '<p class="dica">' + esc(t('caderno.regraCsr', taxaTxt)) + '</p>' : regraJ.cashStillRulesRecomprada ? '<p class="dica">' + esc(t('caderno.csrRecomprada', taxaTxt)) + '</p>' : '') +
    (regraJ.interestEnforcedRecomprada ? '<p class="dica">' + esc(t('caderno.ieRecomprada')) + '</p>' : '') +
    (overcap ? '<p class="faixa saldo">' + svgIcone('moedas') + '<span>' + esc(t('caderno.overcap', fmt(devedor - limiteAt))) + '</span></p>' : '') +
    (itens.length ? '<ul class="lista-meus">' + itens.join('') + '</ul>' : '') +
    (historico.length ? '<h3>' + esc(t('caderno.historico')) + '</h3><ul class="lista-meus">' + historico.join('') + '</ul>' : '');
  if (!E.chargenEncerrado) {
    h += '<p class="dica">' + esc(t('caderno.soDepoisDoChargen')) + '</p>';
  } else {
    // Pegar: até o que cabe no limite.
    h += '<h3>' + esc(t('caderno.pegar')) + '</h3>' +
      (cabe === 0 ? '<p class="dica">' + esc(t(overcap ? 'caderno.semPegarOvercap' : 'caderno.semPegarLimite')) + '</p>'
        : '<div class="formulario">' + campoTexto('em-desc', t('caderno.nomeOpcional'), '') + campoNumero('em-valor', cabe == null ? t('caderno.quantoPegar') : t('caderno.quantoPegarAte', fmt(cabe)), '') + '</div>' +
          '<div class="linha-botoes"><button class="btn" data-a="emprestimo-pegar">' + esc(t('caderno.pegar')) + '</button></div>');
    if (devedor > 0) {
      // Pagar: o valor que quiser (até o que tem e o que falta) ou tudo.
      h += '<h3>' + esc(t('caderno.pagar')) + '</h3>' +
        (creditos > 0
          ? '<div class="formulario">' + campoNumero('em-pagar', t('caderno.quantoPagar', fmt(pagarTudo)), '') + '</div>' +
            '<div class="linha-botoes"><button class="btn" data-a="emprestimo-pagar">' + esc(t('caderno.pagar')) + '</button>' +
            '<button class="btn" data-a="emprestimo-quitar" data-id="' + pagarTudo + '">' + esc(t(pagarTudo >= devedor ? 'caderno.quitar' : 'caderno.pagarQuanto', fmt(pagarTudo))) + '</button></div>'
          : '<p class="dica">' + esc(t('caderno.semCreditoParaPagar')) + '</p>');
      // O mês fecha no Tempo de contrato (topo do Caderno); aqui só o que vai acontecer com o empréstimo.
      const prev = previaDoMesDoEmprestimo();
      if (prev) h += '<h3>' + esc(t('caderno.noFimDoMes')) + '</h3><p><b>' + esc(prev.texto) + '</b>' + (prev.semIe ? ' ' + esc(t('caderno.previaSemIe')) : '') + '</p>' +
        '<div class="linha-botoes"><button class="btn mini link" data-a="ir-fechar-mes">' + esc(t('caderno.irFecharMes')) + '</button></div>';
    }
  }
  h += '</div>';

  // Ajustes (créditos e IMG)
  h += '<div class="painel-bloco"><h2>' + esc(t('caderno.ajustes')) + '</h2><p class="dica">' + esc(t('caderno.ajustesDica')) + '</p>' +
    (E.ajustes.length ? '<ul class="lista-meus">' + E.ajustes.map((a, i) => '<li>' + esc(a.descricao) + ' <b>' + esc([a.valor || !a.img ? comSinal(a.valor || 0) : '', a.img ? comSinal(a.img) + ' IMG' : ''].filter(Boolean).join(' ')) + '</b> <button class="btn mini perigo" data-a="ajuste-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button></li>').join('') + '</ul>' : '') +
    '<div class="formulario">' + campoTexto('aj-desc', t('caderno.descricao'), '') + campoNumero('aj-valor', t('caderno.valorSinal'), '') + campoNumero('aj-img', t('caderno.imgSinal'), '') + '</div>' +
    '<div class="linha-botoes"><button class="btn" data-a="ajuste-adicionar">' + esc(t('caderno.adicionarAjuste')) + '</button></div></div>';

  h += blocoDoSalario();

  // Intensity Buybacks: depois de 180 dias, pagar os pontos de Intensity que somam (500, 1000, 1500... por ponto).
  {
    const positivas = R.intensity.linhas.filter((l) => l.valor > 0);
    const blocoR = R.blocos.find((b) => b.categoria === 'recompras');
    const pagos = E.recompras.reduce((a, r) => a + Math.max(0, parseInt(r.pontos, 10) || 0), 0);
    const porPonto = (D.economia.recompraIntensity && D.economia.recompraIntensity.precoPorPonto) || 500;
    // Bloqueado até marcar os 180 dias no topo do Caderno (só depois disso dá para pagar pontos).
    const liberado = jaPassaram180Dias(E);
    h += '<div class="painel-bloco"><h2>' + esc(t('caderno.recompras')) + '</h2>' +
      (!E.chargenEncerrado ? '' : liberado
        ? '<p class="faixa info">' + svgIcone('ok') + '<span>' + esc(t('caderno.recomprasLiberado')) + '</span></p>'
        : '<p class="faixa bloqueio">' + svgIcone('cadeado') + '<span>' + esc(t('caderno.recomprasBloqueado')) + '</span></p>' +
          '<div class="linha-botoes"><button class="btn mini" data-a="ir-180-dias">' + esc(t('caderno.recompras180Ir')) + '</button></div>') +
      (liberado || !E.chargenEncerrado ? '<p class="dica">' + esc(t('caderno.recomprasDica', fmt(porPonto * (pagos + 1)))) + '</p>' : '') +
      (E.recompras.length ? '<ul class="lista-meus">' + E.recompras.map((r, i) => {
        const l = blocoR && blocoR.linhas[i];
        return '<li>' + esc(l ? l.nome : (IX.porId.get(r.id) || { nome: r.id }).nome) + ' <b>' + esc(t('caderno.recompraPontos', r.pontos)) + '</b>' + (l ? ' −' + esc(fmt(l.custo)) : '') +
          ' <button class="btn mini perigo" data-a="recompra-remover" data-i="' + i + '">' + esc(t('op.remover')) + '</button></li>';
      }).join('') + '</ul>' : '') +
      (!E.chargenEncerrado ? '<p class="dica">' + esc(t('caderno.recomprasChargen')) + '</p>' : !liberado ? '' : positivas.length
        ? '<div class="formulario">' + campoLista('rc-id', t('caderno.recompraOpcao'), positivas.map((l) => [l.id, l.nome + ' (' + comSinal(l.valor) + ')']), '') + campoNumero('rc-pontos', t('caderno.recompraQuantos'), 1) + '</div>' +
          '<div class="linha-botoes"><button class="btn" data-a="recompra-adicionar">' + esc(t('caderno.recompraPagar')) + '</button></div>'
        : '<p class="dica">' + esc(t('caderno.recomprasNada')) + '</p>') +
      '</div>';
  }

  // Troca de IMG por créditos (regras-basicas.md#tiers-imaginários): só depois da build inicial, sem volta.
  const imgSaldo = R.conferencia.img.saldo;
  const cambio = (D.economia.tiersImaginarios && D.economia.tiersImaginarios.creditosPorImg) || 1000;
  h += '<div class="painel-bloco"><h2>' + esc(t('caderno.trocaImg')) + '</h2>' +
    '<div class="numeros"><span>' + esc(t('livro.imgSaldo')) + ' <b>' + esc(fmt(imgSaldo)) + ' IMG</b></span></div>' +
    '<p class="dica">' + esc(t('caderno.trocaImgDica', fmt(cambio))) + '</p>' +
    (!E.chargenEncerrado ? '<p class="dica">' + esc(t('caderno.trocaImgChargen')) + '</p>' : imgSaldo > 0
      ? '<div class="formulario">' + campoNumero('troca-img', t('caderno.trocaImgQuantos'), '1') + '</div><div class="linha-botoes"><button class="btn" data-a="trocar-img">' + esc(t('caderno.trocaImgBotao')) + '</button></div>'
      : '<p class="dica">' + esc(t('caderno.trocaImgSem')) + '</p>') + '</div>';

  // Séquito
  h += '<div class="painel-bloco"><h2>' + esc(t('caderno.sequito')) + '</h2><p class="dica">' + esc(t('caderno.sequitoDica')) + '</p>';
  const ganhasC = companionsGanhas();
  if (E.companions.length || ganhasC.length) {
    const cont = {};
    for (const c of E.companions.concat(ganhasC.map((g) => g.c))) cont[c.estado || 'no séquito'] = (cont[c.estado || 'no séquito'] || 0) + 1;
    h += '<div class="numeros">' + ESTADOS_COMPANION.filter((s) => cont[s]).map((s) => '<span><b>' + cont[s] + '</b> ' + esc(t('cp.estado.' + s)) + '</span>').join('') + '</div>' +
      '<table class="sequito"><thead><tr><th>' + esc(t('cp.nome')) + '</th><th>Tier</th><th>' + esc(t('cp.entrada')) + '</th><th>' + esc(t('cp.estado')) + '</th></tr></thead><tbody>' +
      ordemDoSequito().ordem.map((x) => (x.g != null ? linhaGanhaNoCaderno(ganhasC[x.g]) : linhaPropriaNoCaderno(E.companions[x.p], x.p))).join('') + '</tbody></table>';
  } else h += '<p class="vazio">' + esc(t('cp.vazio')) + '</p>';
  h += '<div class="linha-botoes"><button class="btn" data-a="aba" data-id="companions" data-topo="1">' + esc(t('caderno.irCompanions')) + '</button></div></div>';
  return h;
}

// Linhas da tabela do séquito no Caderno: companion própria (situação muda em E.companions) e ganha (no item).
function linhaPropriaNoCaderno(c, i) {
  return '<tr><td><b>' + esc(c.nome) + '</b><br><span class="dica">' + esc(c.obra || '') + (c.papel && c.papel !== 'companion' ? ' · ' + rotuloDoPapel(c) : '') + '</span></td><td>T' + esc(c.tier) + '</td><td>' + esc(t('cp.entrada.' + (c.entrada || 'compra'))) + '</td><td><select data-a="cp-situacao" data-i="' + i + '" aria-label="' + esc(t('cp.estado')) + '">' +
        ESTADOS_COMPANION.map((s) => '<option value="' + s + '"' + ((c.estado || 'no séquito') === s ? ' selected' : '') + '>' + esc(t('cp.estado.' + s)) + '</option>').join('') + '</select></td></tr>';
}

function linhaGanhaNoCaderno(g) {
  return '<tr><td><b>' + esc(g.c.nome) + '</b><br><span class="dica">' + esc(g.c.obra || '') + ((g.c.papel || 'companion') !== 'companion' ? ' · ' + t('cp.papel.' + g.c.papel) : '') + '</span></td><td>' + esc(rotuloTierGanho(g.c)) + '</td><td>' + esc(rotuloDeCompanionGanha(g)) + '</td><td>' + seletorDeSituacaoGanha(g) + '</td></tr>';
}

// O que o empréstimo faz ao fechar o mês agora (null sem saldo devedor): juros, isenção e para onde vão.
// Contractor Salary: tempo de contrato em anos e meses (12 meses de 30 dias = 1 ano).
function textoDoTempo(meses) {
  const n = Math.max(0, Math.trunc(Number(meses) || 0));
  if (!n) return t('tempo.zero');
  const anos = Math.floor(n / 12);
  const resto = n % 12;
  const a = anos ? t(anos === 1 ? 'tempo.ano' : 'tempo.anos', fmt(anos)) : '';
  const m = resto ? t(resto === 1 ? 'tempo.mes' : 'tempo.meses', fmt(resto)) : '';
  return a && m ? t('tempo.e', a, m) : a || m;
}

// Nomes de uma lista, cortada em 5 ("A, B, C, D, E e mais 3").
function nomesCurtos(nomes) {
  const lista = nomes.slice(0, 5).join(', ');
  return nomes.length > 5 ? t('caderno.eMais', lista, nomes.length - 5) : lista;
}

// Prévia do salário no Tempo de contrato: o que o próximo Fechar o mês soma.
function previaDoSalario() {
  const sal = R.resumo.salario;
  if (!sal) return '';
  const ab = sal.aberto;
  const caps = ab.capturas.length ? t('caderno.previaCapturas', ab.capturas.length, nomesCurtos(ab.capturas.map((c) => c.nome))) : t('caderno.previaSemCaptura');
  return '<p>' + esc(t('caderno.previaSalario')) + ' <b>' + esc(t('caderno.previaSalarioTexto', fmt(sal.usdPorMes), fmt(ab.usd))) + '</b> <span class="dica">(' + esc(caps) + ')</span></p>';
}

// Bloco do salário no Caderno: só o resultado dos meses fechados (o botão fica no Tempo de contrato, lá em cima).
function blocoDoSalario() {
  const sal = R.resumo.salario;
  let h = '<div class="painel-bloco" id="salario"><h2>' + esc(t('sal.titulo')) + '</h2>';
  if (!sal || !E.chargenEncerrado) return h + '<p class="dica">' + esc(t('sal.chargen')) + '</p></div>';
  const usd = (n) => t('sal.usd', fmt(n));
  h += '<div class="numeros"><span>' + esc(t('sal.tempo')) + ' <b>' + esc(textoDoTempo(sal.mesesFechados)) + '</b></span>' +
    '<span>' + esc(t('sal.salario')) + ' <b>' + esc(t('sal.salarioConta', fmt(sal.mesesFechados), fmt(sal.usdPorMes), fmt(sal.salarioUsd))) + '</b></span>' +
    '<span>' + esc(t('sal.bonus')) + ' <b>' + esc(usd(sal.bonusUsd)) + '</b></span>' +
    '<span>' + esc(t('sal.total')) + ' <b>' + esc(usd(sal.totalUsd)) + '</b></span></div>' +
    '<p class="dica">' + esc(t('sal.dica', fmt(sal.usdPorMes), fmt(sal.usdPorCredito))) + '</p>';
  if (sal.meses.length) {
    // Mês mais novo primeiro; com muitos meses, a lista fica fechada num "ver" para não ocupar a página.
    const itens = sal.meses.slice().reverse().map((g) => '<li><b>' + esc(t('sal.mes', fmt(g.mes))) + ':</b> ' + esc(usd(g.usd)) + ' <span class="dica">' + esc(nomesCurtos(g.nomes)) + '</span></li>').join('');
    const lista = '<ul class="lista-meus">' + itens + '</ul>';
    h += sal.meses.length > 6
      ? '<details><summary>' + esc(t('sal.meses')) + ' (' + fmt(sal.meses.length) + ')</summary>' + lista + '</details>'
      : '<h3>' + esc(t('sal.meses')) + '</h3>' + lista;
  } else if (sal.mesesFechados > 0) h += '<p class="dica">' + esc(t('sal.nenhumMes')) + '</p>';
  if (sal.aberto.capturas.length) h += '<p>' + esc(t('sal.aberto', fmt(sal.aberto.usd), nomesCurtos(sal.aberto.capturas.map((c) => c.nome)))) + '</p>';
  if (sal.aberto.semPreco.length) h += '<p class="dica">' + esc(t('sal.semPreco', sal.aberto.semPreco.join(', '))) + '</p>';
  h += '<div class="linha-botoes"><button class="btn mini" data-a="ir-fechar-mes">' + esc(t('sal.irFechar')) + '</button></div>';
  return h + '</div>';
}

function previaDoMesDoEmprestimo() {
  const rs = R.resumo;
  const fim = mesDoEmprestimoAgora(R);
  if (!fim) return null;
  const semIe = rs.jurosTodoMes && jurosDoMes(rs.saldoDevedor, rs.pagoNoMes || 0, rs.jurosPor30Dias || 12.5, false).isento;
  return { registro: fim, texto: textoDoMes({ ...fim, noEmprestimo: fim.emprestimo }), semIe };
}

// O que aconteceu (ou vai acontecer) num mês do empréstimo, em uma frase: sem juros, juros e para onde foram.
function textoDoMes(l) {
  if (l.isento) return t('caderno.mesIsento', fmt(l.juros), fmt(l.pago));
  if (!l.juros) return t('caderno.mesSemDivida');
  const partes = [];
  if (l.credito) partes.push(t('caderno.mesDoSaldo', fmt(l.credito)));
  if (l.noEmprestimo) partes.push(t('caderno.mesNoEmprestimo', fmt(l.noEmprestimo)));
  if (l.divida) partes.push(t('caderno.mesDivida', fmt(l.divida)));
  return t(l.todoMes ? 'caderno.mesJurosIe' : 'caderno.mesJuros', fmt(l.juros)) + (partes.length ? ' (' + partes.join(', ') + ')' : '');
}

function resultadosDeVisita() {
  const r = buscarMundos(filtroVisita, 30);
  if (!filtroVisita.q.trim() && filtroVisita.drMin === 1 && filtroVisita.drMax === 10) return '';
  if (!r.total) return '<p class="dica">' + esc(t('mundos.nada')) + '</p>';
  return '<p class="dica">' + esc(t('mundos.achados', fmt(r.total), r.itens.length)) + '</p><ul class="resultados-banco">' + r.itens.map((i) => {
    const m = listaDeMundos()[i];
    return '<li><button class="btn resultado" data-a="visita-escolher" data-id="' + i + '"><span class="ficha dr">DR ' + m[2] + '</span> <b>' + esc(m[0]) + '</b>' + (m[1] ? ' <span class="dica">' + esc(m[1]) + '</span>' : '') + '</button></li>';
  }).join('') + '</ul>';
}

// ---------------------------------------------------------------------------
// Pessoas e tags: as tags de cada pessoa da build, vindas do banco ou de Meus personagens, com ajuste à mão.

function pessoasDaBuild() {
  const corigem = /^(.*?),\s*tier/.exec((E.origem && E.origem.escolha) || '');
  const opOrigem = E.origem && E.origem.id && IX ? IX.porId.get(E.origem.id) : null;
  const nomeC = corigem ? corigem[1].trim() : (opOrigem && opOrigem.personagem === 'semPreco' ? String(E.origem.escolha || '').trim() : '');
  const lista = [{ rebate: 'contractor', nome: nomeC || E.contractor || 'Contractor', obra: (nomeC && E.origem && E.origem.obra) || '', personagem: nomeC, papel: t('rebate.contractor'), ativo: true, tier: E.tierContractor || '' }];
  // Cada companion aponta para onde fica guardada (E.companions ou o item da missão ou da luta), para o tier atual.
  const ganhas = companionsGanhas();
  companionsDaBuild().forEach((cp, n) => {
    if (!cp || !String(cp.nome || '').trim()) return;
    const ativo = cp.papel !== 'figurante' && (cp.estado || 'no séquito') === 'no séquito';
    const g = n < E.companions.length ? null : ganhas[n - E.companions.length];
    const ref = g ? { de: g.de, i: g.i, k: g.k } : { de: 'compra', i: n };
    const guardada = g ? g.c : E.companions[n];
    lista.push({ rebate: cp.nome, nome: cp.nome, obra: cp.obra || '', personagem: cp.nome, papel: rotuloDoPapel(cp) + ((cp.estado || 'no séquito') !== 'no séquito' ? ' · ' + t('cp.estado.' + cp.estado) : ''), ativo, tier: cp.tier, ref,
      tierOriginal: guardada && guardada.tierOriginal != null ? guardada.tierOriginal : null, tierAtual: tierAtualValido(guardada, cp.tier) });
  });
  return lista;
}

// Onde a companion da linha de Pessoas e tags está guardada no estado e (cópia).
function companionDaPessoa(e, ref) {
  if (!ref) return null;
  if (ref.de === 'compra') return (e.companions || [])[ref.i] || null;
  return itemDaCompanionGanha(e, ref.de, ref.i, ref.k);
}

// Tier atual (Pessoas e tags): o tier efetivo no passo 3, mostrado na build e no texto ("T1 → T5"). A venda paga por
// ele (Sales); o tier da compra ou da captura não muda, então esses créditos e os Waifu Perks seguem como estavam.
// Vazio ou igual ao tier dela apaga.
function mudarTierAtual(idx, v) {
  const p = pessoasDaBuild()[idx];
  if (!p || !p.ref) return;
  aplicar((e) => {
    const cp = companionDaPessoa(e, p.ref);
    if (!cp) return;
    const n = normalizarTier(v);
    if (n == null || String(n) === String(normalizarTier(cp.tier))) delete cp.tierAtual;
    else cp.tierAtual = n;
  });
}

function tagsDaPessoa(p) {
  // Com Power Swap, a pessoa passa a ser "canônica" do poder novo: as tags (e os Defense Rebates) são as dele.
  const swap = swapDaPessoa(p);
  const achado = swap && swap.fonte !== 'texto' ? { ...swap, meu: swap.fonte === 'meu', oficial: swap.fonte === 'oficial' } : p.personagem ? acharNoBanco(p.personagem, p.obra) : null;
  const base = achado ? (achado.tags || []).slice() : [];
  const adj = (E.tagsPessoas || {})[normalizarNome(p.nome)] || null;
  const menos = adj ? adj.menos : [];
  const mais = adj ? adj.mais : [];
  const efetivas = base.filter((x) => !menos.includes(x)).concat(mais.filter((x) => !base.includes(x)));
  return { achado, base, adj, efetivas, mais, menos, swap };
}

function sugereRebatePessoa(p, idDefense) {
  return tagsDaPessoa(p).efetivas.some((tg) => TAG_DEFENSE[tg] === idDefense);
}

// Defenses compradas que dão desconto por pessoa: índice da compra, opção e quem está marcado.
function defensesComRebate() {
  const out = [];
  E.compras.forEach((c, i) => {
    const op = IX.porId.get(c.id);
    if (op && (op.descontos || []).some((d) => d.tipo === 'porMembro')) out.push({ i, op, marcados: new Set((c.rebates || []).map(normalizarNome)) });
  });
  return out;
}

function mexerTag(nome, sigla, por) {
  aplicar((e) => {
    if (!e.tagsPessoas || typeof e.tagsPessoas !== 'object') e.tagsPessoas = {};
    const k = normalizarNome(nome);
    const r = e.tagsPessoas[k] || { nome, mais: [], menos: [] };
    if (por) {
      if (r.menos.includes(sigla)) r.menos = r.menos.filter((x) => x !== sigla);
      else if (!r.mais.includes(sigla)) r.mais.push(sigla);
    } else if (r.mais.includes(sigla)) r.mais = r.mais.filter((x) => x !== sigla);
    else if (!r.menos.includes(sigla)) r.menos.push(sigla);
    if (r.mais.length || r.menos.length) e.tagsPessoas[k] = r;
    else delete e.tagsPessoas[k];
  });
}

function marcarDescontosPelasTags() {
  const pessoas = pessoasDaBuild().filter((p) => p.ativo);
  let n = 0;
  aplicar((e) => {
    for (const d of defensesComRebate()) {
      const c = e.compras[d.i];
      const l = Array.isArray(c.rebates) ? c.rebates.slice() : [];
      for (const p of pessoas) {
        if (!sugereRebatePessoa(p, d.op.id)) continue;
        if (l.some((x) => normalizarNome(x) === normalizarNome(p.rebate))) continue;
        l.push(p.rebate);
        n++;
      }
      if (l.length) c.rebates = l;
    }
  });
  mensagemPessoas = t('pessoas.marcados', n);
  renderizarTudo();
}

function gravarTagsNoMeu(idx) {
  const p = pessoasDaBuild()[idx];
  if (!p) return;
  const tg = tagsDaPessoa(p);
  const existente = acharNosMeus(meus, p.personagem || p.nome, p.obra) || (p.obra ? null : acharNosMeus(meus, p.personagem || p.nome, ''));
  const r = existente
    ? registroMeu({ ...existente, tags: tg.efetivas })
    : registroMeu({ nome: p.personagem || p.nome, obra: p.obra || (tg.achado ? tg.achado.obra : ''), sub: tg.achado ? tg.achado.sub : '', tier: p.tier || (tg.achado ? tg.achado.tier : ''), tags: tg.efetivas });
  if (!r) return;
  const i = meus.findIndex((x) => x.id === r.id);
  if (i >= 0) meus[i] = r; else meus.push(r);
  gravarMeus();
  mensagemPessoas = t('pessoas.gravado', r.nome);
  aplicar((e) => { if (e.tagsPessoas) delete e.tagsPessoas[normalizarNome(p.nome)]; });
  recalcular();
  renderizarTudo();
}

let mensagemPessoas = '';

// Quem fez o contrato: o contractor, o parceiro da Couple's Account e os membros de With A Little Help From My Friends.
// Cada um com a base (passo 1a, do personagem da origem ou do tier informado em Origin) e o tier atual guardado.
function contractorsDaBuild() {
  const tdc = R.resumo.tiersDosContractors || {};
  const out = [{ chave: 'contractor', nome: nomeDoContractorNaTela(), papel: t('rebate.contractor'), base: tdc.contractor ? tdc.contractor.base : null, atual: tdc.contractor ? tdc.contractor.atual : null }];
  if (temIntensity(ID_COUPLES_ACCOUNT) && !E.drx && E.origemParceiro && E.origemParceiro.id && tdc.parceiro) {
    out.push({ chave: 'parceiro', nome: String(E.origemParceiro.nome || '').trim() || t('pessoas.parceiroNome'), papel: t('pessoas.parceiro'), base: tdc.parceiro.base, atual: tdc.parceiro.atual });
  }
  if (temIntensity(ID_MY_FRIENDS)) {
    const base = temIntensity(ID_COUPLES_ACCOUNT) ? 3 : 2;
    for (const m of R.resumo.equipe || []) {
      out.push({ chave: 'eq:' + m.indice, nome: m.nome || t('equipe.membro', base + m.indice), papel: t('pessoas.membroEquipe'), base: m.companion ? m.companion.tier : null, atual: m.tierAtual != null ? m.tierAtual : null });
    }
  }
  return out;
}

function nomeDoContractorNaTela() {
  const p = pessoasDaBuild()[0];
  return (p && p.nome) || E.contractor || 'Contractor';
}

function painelTiersDosContractors() {
  const lista = contractorsDaBuild();
  return '<div class="painel-bloco"><h3>' + esc(t(lista.length > 1 ? 'pessoas.tiersContractors' : 'pessoas.tierContractor')) + '</h3><p class="dica">' + esc(t('pessoas.tierContractorDica')) + '</p>' +
    '<div class="controles">' + lista.map((c) => {
      const semBase = c.base == null;
      return '<label class="campo tier-atual">' + esc(c.nome + ' · ' + c.papel + (semBase ? '' : ' · T' + c.base)) +
        '<select data-a="contractor-tier" data-id="' + esc(c.chave) + '" data-foco="contractor-tier:' + esc(c.chave) + '">' +
        '<option value="">' + esc(semBase ? t('pessoas.tierSemAtual') : t('pessoas.tierIgual', c.base)) + '</option>' +
        TIERS_PVP.filter((x) => semBase || String(x) !== String(c.base)).map((x) => '<option value="' + x + '"' + (String(c.atual) === x ? ' selected' : '') + '>T' + x + '</option>').join('') +
        '</select></label>';
    }).join('') + '</div></div>';
}

// Tier atual de quem fez o contrato: só aparece na build e no texto ("T6 → T8"). Desconto por arquétipo, Defense
// Rebates e PvP seguem o tier do passo 1a e o Tier efetivo do PvP, como manda a regra. Vazio ou igual à base apaga.
function mudarTierDoContractor(chave, v) {
  const c = contractorsDaBuild().find((x) => x.chave === chave);
  const n = normalizarTier(v);
  const igual = n == null || (c && c.base != null && String(n) === String(c.base));
  aplicar((e) => {
    if (chave === 'contractor') { if (igual) delete e.tierAtualContractor; else e.tierAtualContractor = n; return; }
    const alvo = chave === 'parceiro' ? e.origemParceiro : /^eq:(\d+)$/.test(chave) && Array.isArray(e.equipe) ? e.equipe[parseInt(chave.slice(3), 10)] : null;
    if (!alvo || typeof alvo !== 'object') return;
    if (igual) delete alvo.tierAtual; else alvo.tierAtual = n;
  });
}

function renderPessoas() {
  const pessoas = pessoasDaBuild();
  const defs = defensesComRebate();
  const compradas = new Set(defs.map((d) => d.op.id));
  let h = '<div class="painel-bloco"><h2>' + esc(t('pessoas.titulo')) + '</h2><p class="dica">' + esc(t('pessoas.dica')) + '</p>';
  if (defs.length) {
    h += '<div class="tabela-rolavel"><table class="sequito"><thead><tr><th>Defense</th><th>' + esc(t('pessoas.temTag')) + '</th><th>' + esc(t('pessoas.marcadas')) + '</th></tr></thead><tbody>' +
      defs.map((d) => {
        const com = pessoas.filter((p) => p.ativo && sugereRebatePessoa(p, d.op.id));
        const marc = pessoas.filter((p) => d.marcados.has(normalizarNome(p.rebate)));
        const faltam = com.filter((p) => !d.marcados.has(normalizarNome(p.rebate)));
        return '<tr><td><b>' + esc(d.op.nome) + '</b></td><td>' + esc(com.map((p) => p.nome).join(', ') || '—') + '</td><td>' + esc(marc.map((p) => p.nome).join(', ') || '—') +
          (faltam.length ? ' <span class="ficha ruim">' + esc(t('pessoas.faltam', faltam.length)) + '</span>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="linha-botoes"><button class="btn primario" data-a="tags-aplicar" data-foco="tags-aplicar">' + esc(t('pessoas.aplicar')) + '</button></div>';
  } else h += '<p class="dica">' + esc(t('pessoas.semDefense')) + '</p>';
  if (mensagemPessoas) h += '<p class="mensagem" role="status">' + esc(mensagemPessoas) + '</p>';
  h += '<details class="regras"><summary>' + esc(t('pessoas.porque')) + '</summary><ul><li>' + esc(t('pessoas.porque1')) + '</li><li>' + esc(t('pessoas.porque2')) + '</li><li>' + esc(t('pessoas.porque3')) + '</li></ul></details></div>';

  h += painelTiersDosContractors();
  h += '<div class="opcoes">' + pessoas.map((p, idx) => {
    const tg = tagsDaPessoa(p);
    const fonte = tg.swap && tg.swap.fonte !== 'texto' ? t('ps.tagsDoPoder', tg.swap.nome) : tg.achado ? (tg.achado.meu ? t('meus.ficha') : tg.achado.oficial ? t('banco.oficial') : t('banco.interactive')) : '';
    const chips = tg.efetivas.map((s) => {
      const def = TAG_DEFENSE[s];
      const vale = def && compradas.has(def) && p.ativo;
      const mao = tg.mais.includes(s);
      return '<button class="tag-chip' + (vale ? ' vale' : '') + (mao ? ' mao' : '') + '" data-a="tag-tirar" data-i="' + idx + '" data-id="' + s + '" title="' + esc(t(vale ? 'pessoas.chipVale' : 'pessoas.chip', rotuloDaTag(s))) + '">' + esc(rotuloDaTag(s)) + ' <span aria-hidden="true">×</span></button>';
    }).join('');
    const tiradas = tg.menos.filter((s) => tg.base.includes(s)).map((s) => '<button class="tag-chip tirada" data-a="tag-voltar" data-i="' + idx + '" data-id="' + s + '" title="' + esc(t('pessoas.voltarTag')) + '">' + esc(rotuloDaTag(s)) + '</button>').join('');
    const outras = Object.keys(TAGS_PERSONAGEM).filter((s) => !tg.efetivas.includes(s));
    const tdc = p.rebate === 'contractor' ? (R.resumo.tiersDosContractors || {}).contractor : null;
    const rotTier = p.ref ? (p.tierOriginal != null ? rotuloDeTiers(p.tierOriginal, p.tier, p.tierAtual) : rotuloDeTiers(p.tier, p.tierAtual))
      : tdc && (tdc.base != null || tdc.atual != null) ? rotuloDeTiers(...[tdc.antesDoSwap, tdc.base].filter((x) => x != null), tdc.atual) : p.tier ? 'T' + p.tier : '';
    const seletorTier = p.ref
      ? '<label class="campo tier-atual">' + esc(t('pessoas.tierAtual')) + '<select data-a="pessoa-tier" data-i="' + idx + '" data-foco="pessoa-tier:' + idx + '">' +
        '<option value="">' + esc(t('pessoas.tierIgual', p.tier == null ? '?' : p.tier)) + '</option>' +
        TIERS_PVP.filter((x) => String(x) !== String(normalizarTier(p.tier))).map((x) => '<option value="' + x + '"' + (String(p.tierAtual) === x ? ' selected' : '') + '>T' + x + '</option>').join('') +
        '</select></label><p class="dica">' + esc(t('pessoas.tierDica')) + '</p>'
      : '';
    return '<article class="opcao' + (p.ativo ? '' : ' falta') + '"><div class="opcao-cabeca"><h3>' + esc(p.nome) + '</h3><span class="dica">' + esc(p.papel) + (rotTier ? ' · ' + esc(rotTier) : '') + '</span></div>' +
      '<p class="resumo">' + (tg.achado ? '<span class="ficha bom">' + esc(fonte) + '</span> ' + esc(t('pessoas.achado', tg.achado.nome + (tg.achado.obra ? ' (' + tg.achado.obra + ')' : ''))) : esc(p.personagem ? t('pessoas.naoAchado') : t('pessoas.semPersonagem'))) +
      (!p.ativo ? ' · ' + esc(t('pessoas.naoDa')) : '') + '</p>' +
      '<div class="tags-pessoa">' + (chips || '<span class="dica">' + esc(t('pessoas.semTags')) + '</span>') + tiradas +
      '<select class="mais-tag" data-a="tag-por" data-i="' + idx + '" aria-label="' + esc(t('pessoas.maisTag')) + '"><option value="">' + esc(t('pessoas.maisTag')) + '</option>' +
      outras.map((s) => '<option value="' + s + '">' + esc(rotuloDaTag(s)) + '</option>').join('') + '</select></div>' +
      seletorTier +
      (tg.adj ? '<div class="controles"><span class="ficha">' + esc(t('pessoas.mao')) + '</span><button class="btn mini" data-a="tag-gravar" data-i="' + idx + '">' + esc(t('pessoas.gravar')) + '</button><button class="btn mini" data-a="tag-limpar" data-i="' + idx + '">' + esc(t('pessoas.limpar')) + '</button></div>' : '') +
      '</article>';
  }).join('') + '</div>';
  return h;
}

// ---------------------------------------------------------------------------
// PvP: valores pelas regras de Other Contractors do Main Sourcebook.

let pvpCalc = { invDef: '', invAli: '', invN: 0, defInv: '', defAli: '', defN: 0, aliDef: '', aliInv: '', oponentes: [{ forca: 5, habilidade: 'average' }] };
const TIERS_PVP = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'X', 'Y', 'Z'];

function numeroPvp(k, rotulo) {
  return '<label class="campo">' + esc(rotulo) + '<input type="number" inputmode="numeric" min="0" data-a="pvp-calc" data-k="' + k + '" data-foco="pvp-calc:' + k + '" value="' + esc(pvpCalc[k]) + '"></label>';
}
function aliadosPvp(k) {
  return '<label class="campo">' + esc(t('pvp.nAliados')) + '<select data-a="pvp-calc" data-k="' + k + '">' + [0, 1, 2, 3].map((n) => '<option' + (n === pvpCalc[k] ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>';
}
const intOuNada = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) && n > 0 ? n : 0; };

function renderCalculadoraPvp() {
  const p = calcularValoresPvp(R, E, D);
  const numero = (rot, v, sub) => '<span><b>' + esc(fmt(v)) + '</b> ' + esc(rot) + (sub ? '<small class="dica" style="display:block">' + esc(sub) + '</small>' : '') + '</span>';
  let h = '<div class="painel-bloco"><h2>' + esc(t('pvp.titulo')) + '</h2><p class="dica">' + esc(t('pvp.dica')) + '</p>' +
    '<div class="numeros">' +
    numero('PvP Asset Value', p.ativoForca, p.ativoForca !== p.ativoTotal ? t('pvp.daForca', fmt(p.ativoTotal)) : t('pvp.todo')) +
    numero('PvP Credit Value', p.creditValue, '') +
    numero(t('pvp.saldo'), p.saldo, p.divida ? t('pvp.divida') : '') + '</div>' +
    '<div class="fichas">' + Object.entries(ORBS_PVP).map(([id, o]) => '<span class="ficha' + (p.orbs.includes(id) ? ' bom' : '') + '">' + esc(o.nome) + ': ' + esc(p.orbs.includes(id) ? t('pvp.tem') : t('pvp.naoTem')) + '</span>').join('') +
    (p.nahIdWin ? '<span class="ficha dr">' + esc(t('pvp.nah')) + '</span>' : '') + '</div>' +
    '<details class="regras"><summary>' + esc(t('pvp.glossario')) + '</summary><ul><li>' + esc(t('pvp.g1')) + '</li><li>' + esc(t('pvp.g2')) + '</li></ul></details></div>';

  // Quem vai para a luta
  h += '<div class="painel-bloco"><h2>' + esc(t('pvp.quem')) + '</h2><p class="dica">' + esc(t('pvp.quemDica')) + '</p>' +
    '<div class="tabela-rolavel"><table class="sequito"><thead><tr><th>' + esc(t('pvp.vai')) + '</th><th>' + esc(t('cp.nome')) + '</th><th>' + esc(t('pvp.passo1a')) + '</th><th>' + esc(t('pvp.tierEf')) + '</th><th class="n">' + esc(t('livro.valor')) + '</th></tr></thead><tbody>' +
    p.membros.map((m) => {
      const ativo = m.tipo === 'contractor' ? p.op.contractor : (m.estado || 'no séquito') === 'no séquito';
      const sel = '<select data-a="pvp-tier" data-id="' + esc(m.chave) + '"' + (ativo ? '' : ' disabled') + ' aria-label="' + esc(t('pvp.tierEf')) + '"><option value="">—</option>' +
        TIERS_PVP.map((x) => '<option value="' + x + '"' + (String(m.tier) === x ? ' selected' : '') + '>T' + x + ' (' + fmt(valorPvpDoTier(D.economia, x)) + ')</option>').join('') + '</select>';
      return '<tr' + (m.conta ? '' : ' class="fora"') + '><td><input type="checkbox" data-a="pvp-fora" data-id="' + esc(m.chave) + '"' + (m.naForca ? ' checked' : '') + (ativo ? '' : ' disabled') + ' aria-label="' + esc(t('pvp.vai')) + '"></td>' +
        '<td><b>' + esc(m.nome) + '</b>' + (m.tipo === 'contractor' ? ' <span class="dica">contractor</span>' : (m.estado && m.estado !== 'no séquito' ? ' <span class="dica">' + esc(t('cp.estado.' + m.estado)) + '</span>' : '')) + '</td>' +
        '<td>' + (m.tier1a != null ? 'T' + esc(m.tier1a) : '—') + '</td><td>' + sel + (m.mexido ? ' <span class="dica">' + esc(t('pvp.mexido')) + '</span>' : '') + '</td>' +
        '<td class="n">' + (m.conta ? esc(fmt(m.valor)) : '—') + '</td></tr>';
    }).join('') + '</tbody></table></div>' +
    (p.semTierContractor ? '<p class="dica">' + esc(t('pvp.semTierC')) + '</p>' : '') +
    '<label class="check"><input type="checkbox" data-a="pvp-contractor"' + (p.op.contractor ? ' checked' : '') + '> ' + esc(t('pvp.contaContractor')) + '</label>' +
    '<div class="formulario"><label class="campo">' + esc(t('pvp.rides')) + '<input type="number" min="0" inputmode="numeric" data-a="pvp-rides" data-foco="pvp-rides" value="' + (p.rides || '') + '"></label></div>' +
    '<p class="dica">' + esc(t('pvp.ridesDica')) + '</p></div>';

  // De onde vem o Credit Value
  const grupo = (titulo, g) => '<details class="regras"><summary>' + esc(titulo) + ': <b>' + esc(fmt(g.total)) + '</b></summary>' +
    (g.itens.length ? '<ul>' + g.itens.map((x) => '<li>' + esc(x.nome) + (x.quantidade > 1 ? ' ×' + x.quantidade : '') + ': ' + esc(fmt(x.valor)) + '</li>').join('') + '</ul>' : '<p class="dica">' + esc(t('pvp.nada')) + '</p>') + '</details>';
  h += '<div class="painel-bloco"><h2>' + esc(t('pvp.deOnde')) + '</h2>' +
    '<p>' + esc(t('pvp.ativoTodo')) + ': <b>' + esc(fmt(p.ativoTotal)) + '</b></p>' +
    grupo('Controls (Bindings, Lures, Other Controls)', p.controles) + grupo('Talents', p.talents) + grupo('Sanctuaries & Strongholds', p.santuarios) + grupo(t('pvp.defesas'), p.defesas) +
    '<p style="margin-top:10px">PvP Credit Value: <b>' + esc(fmt(p.creditValue)) + '</b></p><p class="dica">' + esc(t('pvp.listaDica')) + '</p></div>';

  // Invasão
  const faixa = faixaDeInvasao(p.ativoForca);
  const invDef = intOuNada(pvpCalc.invDef);
  const prInv = premioDeInvasao({ invasor: p.ativoForca, aliados: intOuNada(pvpCalc.invAli), defensor: invDef, nAliados: pvpCalc.invN });
  const defInv = intOuNada(pvpCalc.defInv);
  const prDef = premioDeInvasao({ invasor: defInv, aliados: intOuNada(pvpCalc.defAli), defensor: p.creditValue, nAliados: pvpCalc.defN });
  h += '<div class="painel-bloco"><h2>' + esc(t('pvp.invasao')) + '</h2><p class="dica">' + esc(t('pvp.invasaoDica')) + '</p>' +
    '<h3>' + esc(t('pvp.voceInvade')) + '</h3>' +
    (faixa ? '<p>' + esc(t('pvp.faixaAlvo', fmt(faixa.min), fmt(faixa.max))) + '</p>' : '<p class="dica">' + esc(t('pvp.semForca')) + '</p>') +
    '<div class="formulario">' + numeroPvp('invDef', t('pvp.cvDefensor')) + numeroPvp('invAli', t('pvp.ativoAliados')) + aliadosPvp('invN') + '</div>' +
    (invDef ? '<p>' + (dentroDe25(p.ativoForca, invDef) ? '<span class="ficha bom">' + esc(t('pvp.elegivel')) + '</span>' : '<span class="ficha ruim">' + esc(t('pvp.foraFaixa')) + '</span>') + ' ' + esc(t('pvp.premioInvasor', fmt(prInv.pote))) + '</p>' : '') +
    '<h3>' + esc(t('pvp.voceDefende')) + '</h3>' +
    '<div class="formulario">' + numeroPvp('defInv', t('pvp.ativoInvasor')) + numeroPvp('defAli', t('pvp.ativoAliados')) + aliadosPvp('defN') + '</div>' +
    (defInv ? '<p>' + (dentroDe25(p.creditValue, defInv) ? '' : '<span class="ficha ruim">' + esc(t('pvp.foraFaixa')) + '</span> ') + esc(t('pvp.premioDefensor', fmt(prDef.pote), fmt(prDef.cadaDefensor))) + '</p>' : '') +
    '<p class="dica">' + esc(t('pvp.semPerda')) + '</p></div>';

  // White Eye Orb
  const fa = faixaDeAliado(intOuNada(pvpCalc.aliDef), intOuNada(pvpCalc.aliInv));
  h += '<div class="painel-bloco"><h2>' + esc(t('pvp.aliado')) + '</h2><p class="dica">' + esc(t('pvp.aliadoDica')) + '</p>' +
    '<div class="formulario">' + numeroPvp('aliDef', t('pvp.valorDefensor')) + numeroPvp('aliInv', t('pvp.valorInvasor')) + '</div>' +
    (fa ? (fa.min > fa.max ? '<p><span class="ficha ruim">' + esc(t('pvp.semFaixaAliado')) + '</span></p>'
      : '<p>' + esc(t('pvp.faixaAliado', fmt(fa.min), fmt(fa.max))) + ' ' + (p.ativoForca >= fa.min && p.ativoForca <= fa.max ? '<span class="ficha bom">' + esc(t('pvp.suaForcaCabe', fmt(p.ativoForca))) + '</span>' : '<span class="ficha ruim">' + esc(t('pvp.suaForcaNao', fmt(p.ativoForca))) + '</span>') + '</p>') : '') + '</div>';

  // Arranged
  const ar = partidaArranjada(p.creditValue, pvpCalc.oponentes);
  h += '<div class="painel-bloco"><h2>' + esc(t('pvp.arranjado')) + '</h2><p class="dica">' + esc(t('pvp.arranjadoDica')) + '</p>' +
    (p.divida ? '<div class="mensagem alerta"><p>' + esc(t('pvp.dividaArranjado')) + '</p></div>' : '') +
    '<p>' + esc(t('pvp.suaAposta', fmt(ar.suaAposta))) + '</p>' +
    '<div class="tabela-rolavel"><table class="sequito"><thead><tr><th>#</th><th>' + esc(t('pvp.forca')) + '</th><th>' + esc(t('pvp.habilidade')) + '</th><th class="n">' + esc(t('pvp.orcamento')) + '</th><th class="n">' + esc(t('pvp.aposta')) + '</th><th><span class="visualmente-oculto">' + esc(t('op.remover')) + '</span></th></tr></thead><tbody>' +
    ar.oponentes.map((o, k) => '<tr><td>' + (k + 1) + '</td><td><select data-a="pvp-op" data-k="forca" data-i="' + k + '" data-foco="pvp-op:forca:' + k + '" aria-label="' + esc(t('pvp.forca') + ' · ' + (k + 1)) + '">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => '<option value="' + n + '"' + (n === o.forca ? ' selected' : '') + '>' + n + ' (' + FORCA_PVP_TXT[n] + ')</option>').join('') + '</select></td>' +
      '<td><select data-a="pvp-op" data-k="habilidade" data-i="' + k + '" data-foco="pvp-op:habilidade:' + k + '" aria-label="' + esc(t('pvp.habilidade') + ' · ' + (k + 1)) + '">' + Object.keys(APOSTA_PVP).map((x) => '<option value="' + x + '"' + (x === o.habilidade ? ' selected' : '') + '>' + esc(t('pvp.hab.' + x)) + '</option>').join('') + '</select></td>' +
      '<td class="n">' + esc(fmt(o.orcamento)) + '</td><td class="n">' + esc(fmt(o.aposta)) + '</td><td><button class="btn mini perigo" data-a="pvp-op-remover" data-i="' + k + '" aria-label="' + esc(t('op.remover') + ' · ' + (k + 1)) + '"' + (ar.oponentes.length < 2 ? ' disabled' : '') + '>' + esc(t('op.remover')) + '</button></td></tr>').join('') +
    '</tbody></table></div>' +
    '<div class="linha-botoes"><button class="btn" data-a="pvp-op-mais"' + (ar.oponentes.length >= 11 ? ' disabled' : '') + '>' + esc(t('pvp.maisOponente')) + '</button></div>' +
    '<div class="numeros"><span><b>' + esc(fmt(ar.pote)) + '</b> ' + esc(t('pvp.pote')) + '</span><span><b>' + esc(fmt(ar.premio)) + '</b> ' + esc(t('pvp.premio')) + '</span></div>' +
    '<p class="dica">' + esc(t('pvp.forcaNota')) + '</p></div>';
  return h;
}

// ---------------------------------------------------------------------------
// Diário de PvP: cada luta depois do chargen, no jeito da aba de Missões. Nem toda história tem PvP, então o diário
// só aparece quando o autor liga (ou já há lutas). A calculadora de valores fica na outra vista da aba.

let pvpVista = 'diario';
let batalhaEmEdicao = null; // índice, -1 para nova, ou null
let batalhaRascunho = null;
let mensagemItemPvp = '';
let pvpSug = { inv: '', ali: '', def: '', n: 0, pote: '', venc: 1 };

function mundoAtual() {
  return nomeDoMundoAtual();
}

// Valores sugeridos da calculadora para a luta em edição: a sua força entra sozinha no lado que é seu.
function prepararSugestaoPvp(b) {
  const p = calcularValoresPvp(R, E, D);
  pvpSug = { inv: '', ali: '', def: '', n: 0, pote: '', venc: 1 };
  if (b.tipo === 'invasao' || b.tipo === 'contra-invasao') pvpSug.inv = String(p.ativoForca || '');
  else if (b.tipo === 'invadido') pvpSug.def = String(p.creditValue || '');
  else if (b.tipo === 'aliado') { pvpSug.ali = String(p.ativoForca || ''); pvpSug.n = 1; }
}

function abrirEditorDeBatalha(i, base) {
  batalhaEmEdicao = i;
  const b = i === -1 ? base || { tipo: 'invadido', resultado: 'vitoria', local: mundoAtual() } : E.batalhasPvp[i] || {};
  batalhaRascunho = JSON.parse(JSON.stringify(b));
  if (!Array.isArray(batalhaRascunho.itens)) batalhaRascunho.itens = [];
  if (!Array.isArray(batalhaRascunho.perdas)) batalhaRascunho.perdas = [];
  mensagemItemPvp = '';
  prepararSugestaoPvp(batalhaRascunho);
}

function lerFormularioDeBatalha() {
  const r = batalhaRascunho;
  if (!r) return;
  const v = (id) => { const el = $('#' + id); return el ? el.value : null; };
  for (const [k, id] of Object.entries({ nome: 'pv-nome', tipo: 'pv-tipo', resultado: 'pv-resultado', local: 'pv-local', quando: 'pv-quando', oponente: 'pv-oponente', estilo: 'pv-estilo', outras: 'pv-outras', aliados: 'pv-aliados', lutaram: 'pv-lutaram', baixas: 'pv-baixas', conheceu: 'pv-conheceu' })) {
    const x = v(id); if (x !== null) r[k] = x.trim();
  }
  const notas = v('pv-notas'); if (notas !== null) r.notas = notas.replace(/\s+$/, '');
  const cr = v('pv-creditos'); if (cr !== null) r.creditos = Math.max(0, parseInt(cr, 10) || 0);
  const ap = v('pv-aposta'); if (ap !== null) r.aposta = Math.max(0, parseInt(ap, 10) || 0);
  for (const [i, it] of r.itens.entries()) { const est = $('#pv-it-est-' + i); if (est) it.estado = est.value; }
  const caixas = [...document.querySelectorAll('input[data-perda]')];
  if (caixas.length) r.perdas = caixas.filter((c) => c.checked).map((c) => c.getAttribute('data-perda'));
  for (const [k, id] of Object.entries({ inv: 'pv-sug-inv', ali: 'pv-sug-ali', def: 'pv-sug-def', pote: 'pv-sug-pote' })) { const x = v(id); if (x !== null) pvpSug[k] = x; }
  const n = v('pv-sug-n'); if (n !== null) pvpSug.n = parseInt(n, 10) || 0;
  const venc = v('pv-sug-venc'); if (venc !== null) pvpSug.venc = Math.max(1, parseInt(venc, 10) || 1);
}

const ROTULO_PVP = (k) => t('pvpd.tipo.' + k);

// Quem do seu séquito pode ser levado por um invasor: as pessoas no séquito agora, mais as já marcadas.
function candidatosAPerda(perdas) {
  const nomes = [];
  for (const cp of companionsDaBuild()) {
    const nome = String((cp && cp.nome) || '').trim();
    if (!nome || cp.papel === 'figurante') continue;
    const marcada = perdas.some((x) => normalizarNome(x) === normalizarNome(nome));
    if ((cp.estado || 'no séquito') === 'no séquito' || marcada) nomes.push(nome);
  }
  for (const x of perdas) if (!nomes.some((n) => normalizarNome(n) === normalizarNome(x))) nomes.push(x);
  return nomes;
}

function sugestaoDePremioPvp(r, p) {
  const tipo = r.tipo;
  const num = (k, rotulo, extra) => '<label class="campo">' + esc(rotulo) + '<input type="number" inputmode="numeric" min="0" id="pv-sug-' + k + '" data-a="pv-sug" data-foco="pv-sug-' + k + '" value="' + esc(pvpSug[k]) + '"' + (extra || '') + '></label>';
  const usar = (n) => n > 0 ? '<button class="btn mini" data-a="pv-usar-premio" data-v="' + n + '">' + esc(t('pvpd.usarPremio', fmt(n))) + '</button>' : '';
  if (tipo === 'outro') return '';
  let h = '<details class="painel-itens sugestao-pvp"' + (r.creditos ? '' : ' open') + '><summary>' + esc(t('pvpd.sugTitulo')) + '</summary>';
  if (TIPOS_PVP_COM_APOSTA.includes(tipo)) {
    const pr = premioDeArranjada(pvpSug.pote, pvpSug.venc);
    h += '<p class="dica">' + esc(t('pvpd.sugArranjada')) + '</p><div class="formulario">' + num('pote', t('pvpd.sugPote')) +
      '<label class="campo">' + esc(t('pvpd.sugVenc')) + '<select id="pv-sug-venc" data-a="pv-sug" data-foco="pv-sug-venc">' + [1, 2, 3, 4, 5, 6].map((n) => '<option' + (n === pvpSug.venc ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label></div>' +
      (pr.total ? '<p>' + esc(t('pvpd.sugArranjadaRes', fmt(pr.total), fmt(pr.cada))) + ' ' + usar(pr.cada) + '</p>' : '');
  } else {
    // Cada campo diz de quem é o valor, conforme o seu papel na luta.
    const contra = tipo === 'contra-invasao';
    const papel = tipo === 'invadido' ? 'defensor' : tipo === 'aliado' ? 'aliado' : contra ? 'contra' : 'invasor';
    const seuValor = { inv: papel === 'invasor' || papel === 'contra' ? p.ativoForca : 0, ali: papel === 'aliado' ? p.ativoForca : 0, def: papel === 'defensor' ? p.creditValue : 0 };
    const nAli = contra ? 0 : pvpSug.n;
    const v = { inv: intOuNada(pvpSug.inv) || 0, ali: nAli > 0 ? intOuNada(pvpSug.ali) || 0 : 0, def: intOuNada(pvpSug.def) || 0 };
    const campo = (k) => {
      const meu = seuValor[k] > 0 && String(seuValor[k]) !== String(pvpSug[k]).trim()
        ? ' <button class="btn mini" data-a="pv-sug-seu" data-k="' + k + '" data-v="' + seuValor[k] + '">' + esc(t('pvpd.sugUsarSeu', fmt(seuValor[k]))) + '</button>' : '';
      return '<label class="campo largo">' + esc(t('pvpd.sug.' + papel + '.' + k)) +
        '<input type="number" inputmode="numeric" min="0" id="pv-sug-' + k + '" data-a="pv-sug" data-foco="pv-sug-' + k + '" value="' + esc(pvpSug[k]) + '">' +
        '<span class="dica dica-campo">' + esc(t('pvpd.sug.' + papel + '.' + k + 'Dica')) + meu + '</span></label>';
    };
    const pr = premioDeInvasao({ invasor: v.inv, aliados: v.ali, defensor: v.def, nAliados: nAli });
    h += '<p class="dica">' + esc(t('pvpd.sugInvasao')) + '</p><div class="formulario">' + campo('inv') +
      (contra ? '' : '<label class="campo largo">' + esc(t('pvpd.sug.' + papel + '.n')) + '<select id="pv-sug-n" data-a="pv-sug" data-foco="pv-sug-n">' + [0, 1, 2, 3].map((n) => '<option' + (n === pvpSug.n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select>' +
        '<span class="dica dica-campo">' + esc(t('pvpd.sug.nDica')) + '</span></label>' + (nAli > 0 ? campo('ali') : '')) +
      campo('def') + '</div>' +
      (contra ? '<p class="dica">' + esc(t('pvpd.sugContra')) + '</p>' : '');
    if (pr.pote) {
      const partes = [v.inv, v.ali, v.def].filter((x) => x > 0);
      const soma = v.inv + v.ali + v.def;
      h += '<p class="conta-pvp">' + esc(t('pvpd.sugConta', partes.map(fmt).join(' + '), fmt(soma), fmt(pr.pote))) + '</p>';
      const seu = papel === 'invasor' || papel === 'contra' ? pr.pote : pr.cadaDefensor;
      h += '<p>' + esc(t('pvpd.sugRes.' + papel, fmt(pr.pote), fmt(pr.cadaDefensor), String(1 + nAli))) + ' ' + usar(seu) + '</p>';
      if (!v.inv || !v.def) h += '<p class="dica">' + esc(t('pvpd.sugFalta')) + '</p>';
      else if (!dentroDe25(v.inv, v.def)) {
        const f = faixaDeInvasao(v.inv);
        h += '<p class="dica aviso-suave">' + esc(t('pvpd.sugForaFaixa', fmt(f.min), fmt(f.max))) + '</p>';
      }
    }
  }
  return h + '</details>';
}

function editorDeItensDaBatalha(r) {
  const tipo = r.tipo;
  if (!TIPOS_PVP_COM_ITENS.includes(tipo)) return '';
  const arranjada = TIPOS_PVP_COM_APOSTA.includes(tipo);
  const itens = r.itens;
  const lista = itens.length
    ? '<ul class="itens-missao">' + itens.map((it, i) => {
      const op = it.tipo === 'perk' ? IX.porId.get(it.id) : null;
      const nome = it.tipo === 'perk' ? (op ? op.nome : it.id) : it.nome + ' (' + rotuloTierGanho(it) + (it.obra ? ', ' + it.obra : '') + ')';
      const rot = it.tipo === 'perk' ? 'Heritage' : arranjada ? t('pvpd.clone') : tipo === 'outro' ? t('cp.papel.' + (it.papel || 'companion')) : t('pvpd.captura');
      return '<li><span class="ficha">' + esc(rot) + '</span> <b>' + esc(nome) + '</b>' +
        (it.tipo === 'companion' ? ' <select id="pv-it-est-' + i + '" aria-label="' + esc(t('cp.estado') + ': ' + it.nome) + '">' + ESTADOS_COMPANION.map((x) => '<option value="' + esc(x) + '"' + ((it.estado || 'no séquito') === x ? ' selected' : '') + '>' + esc(t('cp.estado.' + x)) + '</option>').join('') + '</select>' : '') +
        ' <button class="btn mini perigo" data-a="pv-item-remover" data-i="' + i + '" aria-label="' + esc(t('op.remover') + ': ' + nome) + '">' + esc(t('op.remover')) + '</button></li>';
    }).join('') + '</ul>'
    : '<p class="dica">' + esc(t('pvpd.semItens')) + '</p>';
  const raizes = arranjada ? (IX.porCategoria.get('heritages') || []).filter((o) => o.grupoExclusivo === 'heritages-raiz') : [];
  return '<fieldset class="painel-itens"><legend>' + esc(t(arranjada ? 'pvpd.itensArranjada' : tipo === 'outro' ? 'pvpd.itensOutro' : 'pvpd.itensInvasao')) + '</legend>' +
    '<p class="dica">' + esc(t(arranjada ? 'pvpd.itensArranjadaDica' : tipo === 'outro' ? 'pvpd.itensOutroDica' : 'pvpd.itensInvasaoDica')) + '</p>' + lista +
    (mensagemItemPvp ? '<p class="mensagem erro" role="status">' + esc(mensagemItemPvp) + '</p>' : '') +
    '<div class="formulario">' +
    (banco() ? '<label class="campo largo busca-banco">' + esc(t('missoes.cpBuscar')) + '<input type="search" id="pv-cp-busca" class="busca-personagem" data-acao="pv-cp-escolher" autocomplete="off" placeholder="' + esc(t('banco.placeholder')) + '"></label><div id="pv-cp-resultados" class="largo resultados-personagem"></div>' : '') +
    campoTexto('pv-cp-nome', t('cp.nome'), '') + campoTexto('pv-cp-obra', t('cp.obra'), '') +
    campoLista('pv-cp-tier', t('cp.tier'), TIERS_PVP.map((x) => [x, x]), '5') +
    campoLista('pv-cp-papel', t('cp.papel'), ['companion', 'follower', 'familiar'].map((x) => [x, t('cp.papel.' + x)]), 'companion') +
    '</div><div class="linha-botoes"><button class="btn" data-a="pv-item-cp">' + esc(t(arranjada ? 'pvpd.addClone' : 'pvpd.addCaptura')) + '</button></div>' +
    (raizes.length ? '<div class="formulario">' + campoLista('pv-heritage', t('pvpd.heritage'), [['', '—']].concat(raizes.map((o) => [o.id, o.nome])), '') + '</div>' +
      '<p class="dica">' + esc(t('pvpd.heritageDica')) + '</p><div class="linha-botoes"><button class="btn" data-a="pv-item-heritage">' + esc(t('pvpd.addHeritage')) + '</button></div>' : '') +
    '</fieldset>';
}

function editorDeBatalha(r, p) {
  const tipo = TIPOS_BATALHA_PVP.includes(r.tipo) ? r.tipo : 'outro';
  const arranjada = TIPOS_PVP_COM_APOSTA.includes(tipo);
  const area = (id, rotulo, valor) => '<label class="campo largo">' + esc(rotulo) + '<textarea id="' + id + '" rows="3" maxlength="2000">' + esc(valor || '') + '</textarea></label>';
  let h = '<div class="editor-meu editor-pvp"><h3>' + esc(batalhaEmEdicao === -1 ? t('pvpd.nova') : t('pvpd.editar', r.nome || '')) + '</h3>' +
    '<p class="dica">' + esc(t('pvpd.tipoDica.' + tipo)) + '</p><div class="formulario">' +
    '<label class="campo">' + esc(t('pvpd.tipo')) + '<select id="pv-tipo" data-a="pv-redesenha" data-foco="pv-tipo">' + TIPOS_BATALHA_PVP.map((x) => '<option value="' + x + '"' + (x === tipo ? ' selected' : '') + '>' + esc(ROTULO_PVP(x)) + '</option>').join('') + '</select></label>' +
    '<label class="campo">' + esc(t('pvpd.resultado')) + '<select id="pv-resultado" data-a="pv-redesenha" data-foco="pv-resultado">' + RESULTADOS_PVP.map((x) => '<option value="' + x + '"' + (x === (r.resultado || 'andamento') ? ' selected' : '') + '>' + esc(t('pvpd.res.' + x)) + '</option>').join('') + '</select></label>' +
    campoTexto('pv-nome', t('pvpd.nome'), r.nome, ' largo') +
    campoTexto('pv-oponente', t(tipo === 'aliado' ? 'pvpd.oponenteAliado' : 'pvpd.oponente'), r.oponente) +
    campoTexto('pv-local', t('pvpd.local'), r.local) +
    campoTexto('pv-quando', t('pvpd.quando'), r.quando) +
    (arranjada ? campoLista('pv-estilo', t('pvpd.estilo'), [['', '—']].concat(ESTILOS_ARRANJADA.map((x) => [x, t('pvpd.estilo.' + x)])), r.estilo || '') : '') +
    '</div>';
  // Dinheiro: aposta (arranjada e duelo) e prêmio
  const sugAposta = apostaDoContractor(p.creditValue);
  h += '<div class="formulario">' +
    (arranjada ? campoNumero('pv-aposta', t('pvpd.aposta'), r.aposta || 0) : '') +
    campoNumero('pv-creditos', t('pvpd.premio'), r.creditos || 0) + '</div>' +
    (arranjada ? '<p class="dica">' + esc(t('pvpd.apostaDica', fmt(sugAposta))) + (sugAposta > 0 && sugAposta !== r.aposta ? ' <button class="btn mini" data-a="pv-usar-aposta" data-v="' + sugAposta + '">' + esc(t('pvpd.usarAposta', fmt(sugAposta))) + '</button>' : '') + '</p>' : '') +
    '<p class="dica">' + esc(t('pvpd.premioDica.' + (tipo === 'outro' ? 'outro' : arranjada ? 'arranjada' : 'invasao'))) + '</p>' +
    sugestaoDePremioPvp(r, p);
  h += editorDeItensDaBatalha(r);
  if (tipo === 'invadido') {
    const cands = candidatosAPerda(r.perdas || []);
    h += '<fieldset class="painel-itens"><legend>' + esc(t('pvpd.perdas')) + '</legend><p class="dica">' + esc(t('pvpd.perdasDica')) + '</p>' +
      (cands.length ? '<div class="caixas-perda">' + cands.map((n) => '<label class="check"><input type="checkbox" data-perda="' + esc(n) + '"' + ((r.perdas || []).some((x) => normalizarNome(x) === normalizarNome(n)) ? ' checked' : '') + '> ' + esc(n) + '</label>').join('') + '</div>' : '<p class="dica">' + esc(t('pvpd.semSequito')) + '</p>') +
      '</fieldset>';
  }
  h += '<div class="formulario">' + campoTexto('pv-outras', t('pvpd.outras'), r.outras, ' largo') + '</div>';
  h += '<fieldset class="painel-itens anotacoes-pvp"><legend>' + esc(t('pvpd.anotacoes')) + '</legend><p class="dica">' + esc(t('pvpd.anotacoesDica')) + '</p><div class="formulario">' +
    campoTexto('pv-aliados', t(tipo === 'aliado' ? 'pvpd.aliadosAliado' : 'pvpd.aliados'), r.aliados, ' largo') +
    campoTexto('pv-lutaram', t('pvpd.lutaram'), r.lutaram, ' largo') +
    campoTexto('pv-baixas', t('pvpd.baixas'), r.baixas, ' largo') +
    campoTexto('pv-conheceu', t('pvpd.conheceu'), r.conheceu, ' largo') +
    area('pv-notas', t('pvpd.notas'), r.notas) + '</div></fieldset>';
  return h + '<div class="linha-botoes"><button class="btn primario" data-a="pv-salvar">' + esc(t('pvpd.salvar')) + '</button><button class="btn" data-a="pv-cancelar">' + esc(t('cp.cancelar')) + '</button></div></div>';
}

// Chamados do White Eye Orb: com 20 ou mais e 90% de vitórias, os seus fantasmas ficam dourados (Gold Phantasms).
function placarDeAliado() {
  const ch = (E.batalhasPvp || []).filter((b) => b && b.tipo === 'aliado' && b.resultado !== 'andamento');
  const v = ch.filter((b) => b.resultado === 'vitoria').length;
  return { chamados: ch.length, vitorias: v, gold: ch.length >= 20 && v / ch.length >= 0.9 };
}

function cartaoDeBatalha(b, i, l, total) {
  const res = RESULTADOS_PVP.includes(b.resultado) ? b.resultado : 'andamento';
  const tipo = TIPOS_BATALHA_PVP.includes(b.tipo) ? b.tipo : 'outro';
  const setas = total > 1 ? '<span class="ordem-missao">' +
    '<button class="btn seta" data-a="pv-subir" data-i="' + i + '" data-foco="pv-subir:' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="' + esc(t('missoes.subir')) + '" aria-label="' + esc(t('missoes.subir') + ': ' + b.nome) + '">↑</button>' +
    '<button class="btn seta" data-a="pv-descer" data-i="' + i + '" data-foco="pv-descer:' + i + '"' + (i === total - 1 ? ' disabled' : '') + ' title="' + esc(t('missoes.descer')) + '" aria-label="' + esc(t('missoes.descer') + ': ' + b.nome) + '">↓</button></span>' : '';
  const ganho = l ? l.ganho : 0;
  const aposta = l ? l.aposta : 0;
  const preco = res === 'andamento' && !aposta ? t('pvpd.res.andamento') : [ganho ? '+' + fmt(ganho) : '', aposta ? '−' + fmt(aposta) : ''].filter(Boolean).join(' ') || '0';
  const arranjada = TIPOS_PVP_COM_APOSTA.includes(tipo);
  const fichas = [];
  for (const it of (l && l.itens) || []) {
    const rot = it.tipo === 'perk' ? it.nome + ' (Heritage)' : it.nome + ' (' + rotuloTierGanho(it) + ')' + ' · ' + t(arranjada ? 'pvpd.clone' : tipo === 'outro' ? 'cp.papel.' + (it.papel || 'companion') : 'pvpd.captura');
    const conta = res === 'vitoria' && TIPOS_PVP_COM_ITENS.includes(tipo);
    fichas.push('<span class="ficha' + (conta ? ' bom' : '') + '">' + esc(rot + (it.tipo === 'companion' && it.estado && it.estado !== 'no séquito' ? ' · ' + t('cp.estado.' + it.estado) : '')) + '</span>');
  }
  for (const n of (l && l.perdas) || []) fichas.push('<span class="ficha ruim">' + esc(t('pvpd.levada', n)) + '</span>');
  if (b.outras) fichas.push('<span class="ficha">' + esc(b.outras) + '</span>');
  let extra = '';
  if (tipo === 'invadido' && res === 'vitoria') {
    extra = '<p class="dica contra-invasao">' + esc(t('pvpd.podeContra')) + ' <button class="btn mini" data-a="pv-contra" data-i="' + i + '">' + esc(t('pvpd.registrarContra')) + '</button></p>';
  }
  const notas = [['aliados', tipo === 'aliado' ? 'pvpd.aliadosAliado' : 'pvpd.aliados'], ['lutaram', 'pvpd.lutaram'], ['baixas', 'pvpd.baixas'], ['conheceu', 'pvpd.conheceu'], ['notas', 'pvpd.notas']].filter(([k]) => b[k]);
  const resumo = [ROTULO_PVP(tipo), b.oponente ? t(tipo === 'aliado' ? 'pvpd.ajudou' : 'pvpd.contra', b.oponente) : '', b.local, b.quando, b.estilo ? t('pvpd.estilo.' + b.estilo) : ''].filter(Boolean).join(' · ');
  return '<article class="opcao cartao-missao cartao-pvp ' + res + '"><div class="opcao-cabeca"><h3>' + esc(b.nome) + '</h3>' + setas + '<span class="preco">' + esc(preco) + '</span></div>' +
    '<p class="resumo">' + esc(resumo) + '</p>' +
    (fichas.length ? '<p class="itens-recompensa">' + fichas.join(' ') + '</p>' : '') + extra +
    (notas.length ? '<details class="notas-pvp"><summary>' + esc(t('pvpd.anotacoes')) + '</summary><dl>' + notas.map(([k, rot]) => '<dt>' + esc(t(rot)) + '</dt><dd>' + esc(b[k]) + '</dd>').join('') + '</dl></details>' : '') +
    '<div class="controles"><select data-a="pv-resultado-cartao" data-i="' + i + '" aria-label="' + esc(t('pvpd.resultado') + ': ' + b.nome) + '">' +
    RESULTADOS_PVP.map((x) => '<option value="' + x + '"' + (x === res ? ' selected' : '') + '>' + esc(t('pvpd.res.' + x)) + '</option>').join('') + '</select>' +
    '<button class="btn mini" data-a="pv-editar" data-i="' + i + '">' + esc(t('cp.editar')) + '</button>' +
    '<button class="btn mini perigo" data-a="pv-remover" data-i="' + i + '" aria-label="' + esc(t('op.remover') + ': ' + b.nome) + '">' + esc(t('op.remover')) + '</button></div></article>';
}

function regrasDoPvp() {
  return '<details class="painel-bloco regras"><summary>' + esc(t('pvpd.regrasTitulo')) + '</summary><ul>' +
    ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'r9', 'r10', 'r11'].map((k) => '<li>' + esc(t('pvpd.' + k)) + '</li>').join('') + '</ul></details>';
}

function renderDiarioPvp() {
  const batalhas = E.batalhasPvp || [];
  const p = calcularValoresPvp(R, E, D);
  const linhas = (R.blocos.find((b) => b.categoria === 'batalhas-pvp') || { linhas: [] }).linhas;
  if (batalhaEmEdicao != null && !batalhaRascunho) abrirEditorDeBatalha(batalhaEmEdicao);
  const ed = batalhaEmEdicao != null ? batalhaRascunho : null;
  const vit = batalhas.filter((b) => b.resultado === 'vitoria').length;
  const der = batalhas.filter((b) => b.resultado === 'derrota').length;
  const bloco = R.blocos.find((b) => b.categoria === 'batalhas-pvp');
  const liquido = bloco ? bloco.subtotal.ganhos - bloco.subtotal.gastos : 0;
  const al = placarDeAliado();
  let h = avisoChargenAberto() + '<div class="painel-bloco"><h2>' + esc(t('pvpd.titulo')) + '</h2><p class="dica">' + esc(t('pvpd.dica')) + '</p>' +
    '<div class="numeros"><span><b>' + vit + '</b> ' + esc(t('pvpd.vitorias')) + '</span><span><b>' + der + '</b> ' + esc(t('pvpd.derrotas')) + '</span><span><b>' + (liquido > 0 ? '+' : '') + esc(fmt(liquido)) + '</b> ' + esc(t('pvpd.creditos')) + '</span></div>' +
    '<div class="fichas">' + Object.entries(ORBS_PVP).filter(([id]) => id !== 'servicos-e-missoes/green-eye-orb').map(([id, o]) => '<span class="ficha' + (p.orbs.includes(id) ? ' bom' : '') + '">' + esc(o.nome) + ': ' + esc(p.orbs.includes(id) ? t('pvp.tem') : t('pvp.naoTem')) + '</span>').join('') +
    (p.nahIdWin ? '<span class="ficha dr">' + esc(t('pvp.nah')) + '</span>' : '') +
    (al.chamados ? '<span class="ficha' + (al.gold ? ' bom' : '') + '">' + esc(al.gold ? t('pvpd.gold', al.chamados, al.vitorias) : t('pvpd.chamados', al.chamados, al.vitorias)) + '</span>' : '') + '</div>' +
    (ed ? '' : '<div class="linha-botoes"><button class="btn primario" data-a="pv-nova" data-foco="pv-nova">' + esc(t('pvpd.nova')) + '</button></div>');
  if (ed) h += editorDeBatalha(ed, p);
  h += '</div>';
  if (batalhas.length) h += '<div class="opcoes">' + batalhas.map((b, i) => cartaoDeBatalha(b, i, linhas[i], batalhas.length)).join('') + '</div>';
  else if (!ed) h += '<p class="vazio">' + esc(t('pvpd.vazio')) + '</p>';
  return h + regrasDoPvp();
}

function renderPvp() {
  const n = (E.batalhasPvp || []).length;
  const chip = (id, rotulo) => '<button class="chip-filtro" data-a="pv-vista" data-id="' + id + '" data-foco="pv-vista:' + id + '" aria-pressed="' + (pvpVista === id ? 'true' : 'false') + '">' + esc(rotulo) + '</button>';
  return '<div class="filtros vistas-pvp" role="group" aria-label="PvP">' + chip('diario', t('pvpd.vistaDiario') + (n ? ' (' + n + ')' : '')) + chip('calculadora', t('pvpd.vistaCalculadora')) + '</div>' +
    (pvpVista === 'calculadora' ? renderCalculadoraPvp() : renderDiarioPvp());
}

// Quem um invasor vencedor levou passa a "levada" (em E.companions, ou no item da missão ou da luta que a trouxe).
function marcarLevadas(e, nomes) {
  const alvo = new Set(nomes.map(normalizarNome));
  const marca = (x) => { if (x && alvo.has(normalizarNome(x.nome)) && (x.estado || 'no séquito') === 'no séquito') x.estado = 'levada'; };
  for (const c of e.companions || []) marca(c);
  for (const m of e.missoes || []) for (const it of m.itens || []) if (it && it.tipo === 'companion') marca(it);
  for (const b of e.batalhasPvp || []) for (const it of b.itens || []) if (it && it.tipo === 'companion') marca(it);
}

// Desfaz marcarLevadas quando a derrota deixa de valer (luta mudou de resultado ou saiu do diário).
function desmarcarLevadas(e, nomes) {
  const alvo = new Set((nomes || []).map(normalizarNome));
  const volta = (x) => { if (x && alvo.has(normalizarNome(x.nome)) && x.estado === 'levada') x.estado = 'no séquito'; };
  for (const c of e.companions || []) volta(c);
  for (const m of e.missoes || []) for (const it of m.itens || []) if (it && it.tipo === 'companion') volta(it);
  for (const b of e.batalhasPvp || []) for (const it of b.itens || []) if (it && it.tipo === 'companion') { volta(it); if (!it.estado || it.estado === 'no séquito') delete it.estado; }
}
const perdeuDefesa = (b) => !!b && b.tipo === 'invadido' && b.resultado === 'derrota' && Array.isArray(b.perdas) && b.perdas.length > 0;

function salvarBatalha() {
  lerFormularioDeBatalha();
  const r = batalhaRascunho || {};
  const tipo = TIPOS_BATALHA_PVP.includes(r.tipo) ? r.tipo : 'outro';
  const idx = batalhaEmEdicao;
  let nome = String(r.nome || '').trim();
  if (!nome) {
    const base = r.oponente ? t('pvpd.autoNomeCom.' + tipo, r.oponente) : t('pvpd.autoNome.' + tipo);
    const usados = new Set((E.batalhasPvp || []).filter((_, k) => k !== idx).map((b) => b.nome));
    nome = base;
    for (let k = 2; usados.has(nome); k++) nome = base + ' ' + k;
  }
  const b = { nome, tipo, resultado: RESULTADOS_PVP.includes(r.resultado) ? r.resultado : 'andamento' };
  for (const k of ['local', 'quando', 'oponente']) if (r[k]) b[k] = r[k];
  if (TIPOS_PVP_COM_APOSTA.includes(tipo) && r.estilo) b.estilo = r.estilo;
  if (r.creditos) b.creditos = r.creditos;
  if (TIPOS_PVP_COM_APOSTA.includes(tipo) && r.aposta) b.aposta = r.aposta;
  if (TIPOS_PVP_COM_ITENS.includes(tipo) && r.itens && r.itens.length) b.itens = r.itens.map((it) => {
    const x = { ...it };
    if (x.tipo === 'companion' && (!x.estado || x.estado === 'no séquito')) delete x.estado;
    return x;
  });
  if (tipo === 'invadido' && r.perdas && r.perdas.length) b.perdas = r.perdas.slice();
  for (const k of ['outras', 'aliados', 'lutaram', 'baixas', 'conheceu', 'notas']) if (r[k]) b[k] = r[k];
  batalhaEmEdicao = null;
  batalhaRascunho = null;
  mensagemItemPvp = '';
  aplicar((e) => {
    if (!Array.isArray(e.batalhasPvp)) e.batalhasPvp = [];
    const antes = idx === -1 || idx == null ? null : e.batalhasPvp[idx];
    if (idx === -1 || idx == null) e.batalhasPvp.push(b); else e.batalhasPvp[idx] = b;
    if (perdeuDefesa(antes)) desmarcarLevadas(e, antes.perdas.filter((n) => !(perdeuDefesa(b) && b.perdas.some((x) => normalizarNome(x) === normalizarNome(n)))));
    if (perdeuDefesa(b)) marcarLevadas(e, b.perdas);
  });
  renderizarTudo();
}

function moverBatalha(i, passo) {
  const j = i + passo;
  if (!(i >= 0 && j >= 0 && j < E.batalhasPvp.length)) return;
  if (batalhaEmEdicao === i) batalhaEmEdicao = j;
  else if (batalhaEmEdicao === j) batalhaEmEdicao = i;
  aplicar((e) => { const [m] = e.batalhasPvp.splice(i, 1); e.batalhasPvp.splice(j, 0, m); });
  const alvo = $('[data-foco="pv-' + (passo < 0 ? 'subir' : 'descer') + ':' + j + '"]');
  const outro = $('[data-foco="pv-' + (passo < 0 ? 'descer' : 'subir') + ':' + j + '"]');
  if (alvo && !alvo.disabled) alvo.focus(); else if (outro) outro.focus();
}

// ---------------------------------------------------------------------------
// Meus personagens

// Grava Meus personagens neste navegador e manda para a conta. Quem é novo ou mudou desde a última gravação
// ganha a data de edição (a sincronização usa para saber qual versão é a mais nova); quem sumiu fica marcado
// como apagado na conta, para sumir também dos outros aparelhos.
function gravarMeus() {
  const agora = new Date().toISOString();
  const ids = new Set();
  meus = meus.map((r) => {
    ids.add(r.id);
    return meusGravados.get(r.id) === conteudoMeu(r) ? r : { ...r, editadoEm: agora };
  });
  for (const id of meusGravados.keys()) if (!ids.has(id)) marcarMeuApagadoNaNuvem(id);
  lembrarMeusGravados();
  versaoMeus++;
  const ok = gravarLocal(CHAVE_MEUS, JSON.stringify(meus));
  nuvemMudou();
  return ok;
}

function lembrarMeusGravados() {
  meusGravados = new Map(meus.map((r) => [r.id, conteudoMeu(r)]));
}

// O formulário de personagem aberto: guarda o que já foi digitado antes de desenhar a página de novo
// (quando a sincronização traz mudanças), para nada do que a pessoa digitou se perder.
function lembrarFormularioDoMeu() {
  if (!meuEmEdicao || !$('#meu-nome')) return;
  const v = (sel, atual) => { const x = $(sel); return x ? x.value : atual; };
  meuEmEdicao = {
    ...meuEmEdicao,
    nome: v('#meu-nome', meuEmEdicao.nome), obra: v('#meu-obra', meuEmEdicao.obra), sub: v('#meu-sub', meuEmEdicao.sub),
    tier: v('#meu-tier', meuEmEdicao.tier), nota: v('#meu-nota', meuEmEdicao.nota),
    tags: [...doc.querySelectorAll('input[data-meu-tag]')].filter((x) => x.checked).map((x) => x.getAttribute('data-meu-tag')),
  };
}

function salvarMeu() {
  const m = meuEmEdicao;
  if (!m) return;
  const nome = (($('#meu-nome') || {}).value || '').trim();
  if (!nome) { mensagemMeus = { erro: true, texto: t('meus.precisaNome') }; renderizarTudo(); return; }
  const tags = [...doc.querySelectorAll('input[data-meu-tag]')].filter((x) => x.checked).map((x) => x.getAttribute('data-meu-tag'));
  const r = registroMeu({ id: m.id, uid: m.uid, nome, obra: ($('#meu-obra') || {}).value, sub: ($('#meu-sub') || {}).value, tier: ($('#meu-tier') || {}).value, tags, nota: ($('#meu-nota') || {}).value });
  const i = meus.findIndex((x) => x.id === r.id);
  if (i >= 0) meus[i] = r; else meus.push(r);
  gravarMeus();
  meuEmEdicao = null;
  mensagemMeus = { erro: false, texto: t('meus.salvo', r.nome) };
  recalcular();
  renderizarTudo();
}

async function importarMeus(conteudo) {
  const txt = String(conteudo || '');
  const falha = (chave) => {
    mensagemMeus = { erro: true, texto: t(chave) };
    renderizarTudo();
    const c = $('#meus-texto');
    if (c) c.value = txt; // quem colou não perde o texto
  };
  if (!txt.trim()) return falha('meus.vazio');
  if (pareceCodigoDaBuild(txt)) return falha('meus.erro.build');
  const lido = pareceCodigoDosMeus(txt) ? await lerCodigoDosMeus(txt) : lerImportacaoMeus(txt);
  if (lido.erro) return falha('meus.erro.' + lido.erro);
  const m = importarMeusSemConflito(meus, lido.registros, 'manter');
  meus = m.lista;
  gravarMeus();
  const novos = m.adicionados + m.copias;
  const partes = novos || !(m.substituidos || m.iguais || m.mantidos) ? [t('meus.importados', novos)] : [];
  if (m.substituidos) partes.push(t('meus.substituidos', m.substituidos));
  if (m.copias) partes.push(t('meus.copias', m.copias));
  if (m.iguais) partes.push(t('meus.iguais', m.iguais));
  if (lido.ignorados) partes.push(t('meus.ignorados', lido.ignorados));
  conflitosMeus = m.conflitos;
  mensagemMeus = { erro: false, texto: partes.join(' ') };
  const campo = $('#meus-texto');
  if (campo) campo.value = '';
  recalcular();
  renderizarTudo();
}

// A pessoa decide o que fazer com os importados que já existiam aqui com outros dados.
function resolverConflitosMeus(modo) {
  const pendentes = conflitosMeus.map((c) => c.importado);
  conflitosMeus = [];
  if (!MODOS_IMPORTAR_MEUS.includes(modo) || modo === 'manter' || !pendentes.length) {
    mensagemMeus = { erro: false, texto: t('meus.conflitoMantidos', pendentes.length) };
    renderizarTudo();
    return;
  }
  const m = importarMeusSemConflito(meus, pendentes, modo);
  meus = m.lista;
  gravarMeus();
  mensagemMeus = { erro: false, texto: t(modo === 'substituir' ? 'meus.substituidos' : 'meus.copiasFeitas', modo === 'substituir' ? m.substituidos : m.copias) };
  recalcular();
  renderizarTudo();
}

async function exportarMeus(todos) {
  const lista = todos ? meus.slice() : meusSelecionados(meus, meusMarcados);
  if (!lista.length) { mensagemMeus = { erro: true, texto: t('meus.nadaMarcado') }; renderizarTudo(); return; }
  try {
    codigoMeus = await codigoDosMeus(lista);
    codigoMeusQtd = lista.length;
  } catch (err) {
    codigoMeus = '';
    mensagemMeus = { erro: true, texto: t('codigo.falhou') };
    renderizarTudo();
    return;
  }
  mensagemMeus = null;
  renderizarTudo();
  copiarCodigoMeus();
}

function copiarCodigoMeus() {
  if (!codigoMeus) return;
  const ok = () => { mensagemMeus = { erro: false, texto: t('meus.codigoCopiado', codigoMeusQtd) }; renderizarTudo(); };
  const manual = () => {
    mensagemMeus = { erro: false, texto: t('codigo.copieManual') };
    renderizarTudo();
    const ta = $('#meus-codigo');
    if (ta) { ta.focus(); ta.select(); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(codigoMeus).then(ok, manual);
  else manual();
}

function rotuloDaTag(s) {
  if (TAG_ARQUETIPO[s]) return TAG_ARQUETIPO[s] + ' (' + t('arq.curto') + ')';
  const op = IX.porId.get(TAG_DEFENSE[s]);
  const oficial = op ? op.nome.replace(/ Defense$/, '') : '';
  return TAGS_PERSONAGEM[s] + (oficial && oficial !== TAGS_PERSONAGEM[s] ? ' (' + oficial + ')' : '');
}

function editorMeu() {
  const m = meuEmEdicao;
  const sel = (valor, atual) => (String(valor) === String(atual) ? ' selected' : '');
  return '<div class="editor-meu"><h3>' + esc(m.novo ? t('meus.novo') : t('meus.editar', m.nome)) + '</h3>' +
    '<div class="formulario">' +
    '<label class="campo">' + esc(t('cp.nome')) + '<input type="text" id="meu-nome" maxlength="120" value="' + esc(m.nome) + '"></label>' +
    '<label class="campo">' + esc(t('cp.obra')) + '<input type="text" id="meu-obra" maxlength="120" value="' + esc(m.obra) + '"></label>' +
    '<label class="campo">' + esc(t('meus.sub')) + '<input type="text" id="meu-sub" maxlength="120" value="' + esc(m.sub) + '"></label>' +
    '<label class="campo">' + esc(t('cp.tier')) + '<select id="meu-tier">' + TIERS.map((x) => '<option value="' + x + '"' + sel(x, m.tier) + '>' + x + '</option>').join('') + '</select></label>' +
    '</div><fieldset class="rebates"><legend>' + esc(t('meus.tags')) + '</legend>' +
    Object.keys(TAGS_PERSONAGEM).map((s) => '<label class="check"><input type="checkbox" data-meu-tag="' + s + '"' + (m.tags.includes(s) ? ' checked' : '') + '> ' + esc(rotuloDaTag(s)) + '</label>').join('') +
    '<p class="dica">' + esc(t('meus.tagsDica')) + '</p></fieldset>' +
    '<label class="campo largo">' + esc(t('meus.nota')) + '<input type="text" id="meu-nota" maxlength="500" value="' + esc(m.nota || '') + '"></label>' +
    '<div class="linha-botoes"><button class="btn primario" data-a="meu-salvar" data-foco="meu-salvar">' + esc(t('meus.salvar')) + '</button>' +
    '<button class="btn" data-a="meu-cancelar">' + esc(t('cp.cancelar')) + '</button>' +
    (m.novo ? '' : '<button class="btn perigo" data-a="meu-apagar" data-id="' + esc(m.id) + '">' + esc(t('meus.apagar')) + '</button>') + '</div></div>';
}

function renderMeus() {
  const lista = meus.slice().sort((a, z) => a.nome.localeCompare(z.nome));
  for (const id of [...meusMarcados]) if (!meus.some((x) => x.id === id)) meusMarcados.delete(id);
  const nMarcados = meusMarcados.size;
  const todosMarcados = meus.length > 0 && nMarcados === meus.length;
  const exportar = meus.length
    ? '<div class="exportar-meus"><h3>' + esc(t('meus.exportarTitulo')) + '</h3>' +
      '<p class="dica">' + esc(t('meus.exportarDica')) + '</p>' +
      '<div class="linha-botoes">' +
      '<button class="btn" data-a="meus-marcar-todos" data-foco="meus-marcar-todos">' + esc(t(todosMarcados ? 'meus.desmarcarTodos' : 'meus.marcarTodos')) + '</button>' +
      '<button class="btn primario" data-a="meus-exportar-marcados" data-foco="meus-exportar-marcados"' + (nMarcados ? '' : ' disabled') + '>' + esc(t('meus.exportarMarcados', nMarcados)) + '</button>' +
      '<button class="btn" data-a="meus-exportar-todos" data-foco="meus-exportar-todos">' + esc(t('meus.exportarTodos', meus.length)) + '</button>' +
      '<button class="btn" data-a="meus-baixar" data-foco="meus-baixar">' + esc(t('meus.baixar')) + '</button></div>' +
      (codigoMeus
        ? '<textarea class="texto-build codigo-build" readonly id="meus-codigo" aria-label="' + esc(t('meus.codigoRotulo')) + '">' + esc(codigoMeus) + '</textarea>' +
          '<p class="dica">' + esc(t('meus.codigoTamanho', codigoMeusQtd, codigoMeus.length)) + ' <button class="btn mini" data-a="meus-copiar-codigo" data-foco="meus-copiar-codigo">' + esc(t('meus.copiarCodigo')) + '</button></p>'
        : '') +
      '</div>'
    : '';
  conflitosMeus = conflitosMeus.filter((c) => c.importado && c.importado.nome);
  const conflitos = conflitosMeus.length
    ? '<div class="conflito-meus mensagem" role="group" aria-label="' + esc(t('meus.conflitoTitulo', conflitosMeus.length)) + '"><p><b>' + esc(t('meus.conflitoTitulo', conflitosMeus.length)) + '</b></p>' +
      '<ul>' + conflitosMeus.map((c) => '<li>' + esc(c.importado.nome + (c.importado.obra ? ' (' + c.importado.obra + ')' : '')) + ' <span class="dica">' +
        esc(t('meus.conflitoLinha', c.atual ? 'T' + c.atual.tier : '-', 'T' + c.importado.tier)) + '</span></li>').join('') + '</ul>' +
      '<p class="dica">' + esc(t('meus.conflitoDica')) + '</p><div class="linha-botoes">' +
      MODOS_IMPORTAR_MEUS.map((modo) => '<button class="btn' + (modo === 'manter' ? ' primario' : '') + '" data-a="meus-conflito" data-id="' + modo + '" data-foco="meus-conflito:' + modo + '">' + esc(t('meus.modo.' + modo)) + '</button>').join('') +
      '</div></div>'
    : '';
  return '<div class="painel-bloco meus" id="meus"><h2>' + esc(t('meus.titulo', meus.length)) + '</h2>' +
    '<p class="dica">' + esc(t('meus.dica')) + '</p>' +
    '<div class="linha-botoes"><button class="btn" data-a="meu-novo" data-foco="meu-novo">' + esc(t('meus.novo')) + '</button></div>' +
    (mensagemMeus ? '<p class="mensagem' + (mensagemMeus.erro ? ' erro' : '') + '" role="status">' + esc(mensagemMeus.texto) + '</p>' : '') +
    conflitos +
    (meuEmEdicao ? editorMeu() : '') +
    (lista.length ? '<ul class="lista-meus">' + lista.map((m) =>
      '<li><label class="check marca-meu"><input type="checkbox" data-a="meu-marcar" data-id="' + esc(m.id) + '" data-foco="meu-marcar:' + esc(m.id) + '"' + (meusMarcados.has(m.id) ? ' checked' : '') +
      ' aria-label="' + esc(t('meus.marcar', m.nome)) + '"><b>' + esc(m.nome) + '</b></label> <span class="dica">' + esc((m.obra || '-') + (m.sub ? ' · ' + m.sub : '')) + '</span> <span class="ficha">T' + esc(m.tier) + '</span>' +
      (m.tags.length ? ' <span class="dica">' + esc(m.tags.map(rotuloDaTag).join(', ')) + '</span>' : '') +
      ' <button class="btn mini" data-a="meu-usar" data-id="' + esc(m.id) + '">' + esc(t('meus.usar')) + '</button>' +
      '<button class="btn mini" data-a="meu-editar" data-id="' + esc(m.id) + '">' + esc(t('cp.editar')) + '</button></li>').join('') + '</ul>' : '') +
    exportar +
    '<details class="importar-meus"' + (meus.length ? '' : ' open') + '><summary>' + esc(t('meus.importarTitulo')) + '</summary>' +
    '<p class="dica">' + esc(t('meus.importarDica')) + '</p>' +
    '<textarea class="texto-build codigo-build" style="min-height:6rem" id="meus-texto" placeholder="WCP1.…" aria-label="' + esc(t('meus.importarTitulo')) + '"></textarea>' +
    '<div class="linha-botoes"><button class="btn primario" data-a="meus-importar" data-foco="meus-importar">' + esc(t('meus.importarBtn')) + '</button>' +
    '<button class="btn" data-a="meus-colar" data-foco="meus-colar">' + esc(t('codigo.colar')) + '</button>' +
    '<label class="btn" style="display:inline-flex;align-items:center">' + esc(t('importar.arquivo')) + '<input type="file" accept=".json,.txt,application/json,text/plain" data-a="meus-arquivo" class="visualmente-oculto"></label></div></details>' +
    '</div>';
}

// ---------------------------------------------------------------------------
// Banco de personagens do Interactive (dados/banco/personagens.json)

// Tags do Interactive que o Builder usa: Defense do Sourcebook com o mesmo traço, e o arquétipo Dragon.
const TAG_DEFENSE = {
  st: 'defenses/body-defense', hr: 'defenses/environmental-defense', hz: 'defenses/environmental-defense',
  mt: 'defenses/creature-defense', cl: 'defenses/stress-defense', ml: 'defenses/addiction-defense',
  ps: 'defenses/mind-defense', bj: 'defenses/possession-defense', dr: 'defenses/drain-defense',
  id: 'defenses/fatality-defense', pl: 'defenses/polymorph-defense', ur: 'defenses/polymorph-defense',
  cr: 'defenses/corruption-defense', sc: 'defenses/information-defense', di: 'defenses/trace-defense',
  fm: 'defenses/destiny-defense', tm: 'defenses/paradox-defense',
};
let indiceBanco = null;

function banco() {
  return D && D.banco && Array.isArray(D.banco.personagens) ? D.banco : null;
}

function personagemDoBanco(i) {
  const b = banco();
  const p = b.personagens[i];
  return { i, nome: p[0], obra: b.obras[p[1]] || '', sub: p[2] || '', tier: p[3], tags: p[4] ? p[4].split(' ') : [], oficial: p[5] === 'o', tierInteractive: p[6] };
}

// Lembra quem foi escolhido numa busca, para aparecer primeiro da próxima vez (só neste navegador).
function lembrarPersonagem(p) {
  if (!p || !p.nome) return;
  const k = { nome: String(p.nome), obra: String(p.obra || '') };
  const igual = (r) => normalizarNome(r.nome) === normalizarNome(k.nome) && semAcento(r.obra) === semAcento(k.obra);
  recentesPersonagem = [k].concat(recentesPersonagem.filter((r) => !igual(r))).slice(0, 8);
  gravarLocal(CHAVE_RECENTES, JSON.stringify(recentesPersonagem));
}

function lerRecentes() {
  try {
    const v = JSON.parse(lerLocal(CHAVE_RECENTES) || '[]');
    return Array.isArray(v) ? v.filter((r) => r && typeof r.nome === 'string').map((r) => ({ nome: r.nome, obra: typeof r.obra === 'string' ? r.obra : '' })).slice(0, 8) : [];
  } catch (e) {
    return [];
  }
}

function personagemDoId(id) {
  const m = String(id).startsWith('m:') ? meus.find((x) => x.id === id) : null;
  return m ? personagemMeu(m) : personagemDoBanco(parseInt(id, 10));
}

// De quem são os Waifu Perks de um controle: a origem do contractor, a do parceiro ou a companion i.
function donoDosPerks(e, el, i) {
  const w = el.getAttribute('data-wp');
  if (w === 'origem') return e.origem || null;
  if (w === 'par') return e.origemParceiro || null;
  if (w && w.startsWith('ganho:')) { const [, de, gi, k] = w.split(':'); return itemDaCompanionGanha(e, de, Number(gi), Number(k)); }
  return i == null ? null : e.companions[i] || null;
}

// A área de Waifu Perks da origem, quando ela é um personagem (Possess, Substitute, Walk-In).
function perksDaOrigem(alvo) {
  const o = alvo === 'par' ? E.origemParceiro : E.origem;
  const op = o && o.id ? IX.porId.get(o.id) : null;
  const pessoa = pessoaDaOrigem(o, op, alvo === 'par' ? null : E.tierContractor);
  if (!pessoa) return '';
  return perksNoCartao({ ...pessoa, waifuPerks: o.waifuPerks }, null, alvo);
}

// A origem que um campo edita: 'par' é a do parceiro, 'eq:N' a do membro N da equipe.
function origemDoAlvo(e, alvo) {
  if (alvo === 'par') {
    if (!e.origemParceiro) e.origemParceiro = { nome: '', id: '', escolha: '' };
    return e.origemParceiro;
  }
  const m = /^eq:(\d+)$/.exec(String(alvo || ''));
  return m && Array.isArray(e.equipe) ? e.equipe[parseInt(m[1], 10)] || null : null;
}

function atualizarResultados(input) {
  if (!input) return;
  const r = $('#' + input.id.replace(/-busca$/, '-resultados'));
  if (r) r.innerHTML = resultadosDoBanco(input.value, input.getAttribute('data-acao'), input.getAttribute('data-alvo'));
}

function buscaDosResultados(el) {
  const c = el && el.closest('.resultados-personagem');
  return c ? $('#' + c.id.replace(/-resultados$/, '-busca')) : null;
}

function buscarNoBanco(q, limite = 12) {
  const b = banco();
  if (!b) return [];
  if (!indiceBanco) indiceBanco = b.personagens.map((p) => semAcento(p[0] + ' ' + (b.obras[p[1]] || '') + ' ' + (p[2] || '')));
  const termos = semAcento(q).split(/\s+/).filter(Boolean);
  if (!termos.length) return [];
  const achados = [];
  for (let i = 0; i < indiceBanco.length && achados.length < 400; i++) if (termos.every((t) => indiceBanco[i].includes(t))) achados.push(i);
  const primeiro = termos[0];
  // Primeiro quem tem uma palavra do nome começando com o termo, depois quem está na planilha oficial.
  const peso = (k) => (semAcento(b.personagens[k][0]).split(/[^a-z0-9]+/).some((w) => w.startsWith(primeiro)) ? 0 : 2) + (b.personagens[k][5] === 'o' ? 0 : 1);
  achados.sort((a, z) => peso(a) - peso(z));
  return achados.slice(0, limite).map(personagemDoBanco);
}

// Acha no banco a pessoa da build: nome igual e, se a obra foi digitada, obra igual.
function acharNoBanco(nome, obra) {
  const m = acharNosMeus(meus, nome, obra) || (obra ? null : acharNosMeus(meus, nome, ''));
  if (m) return personagemMeu(m);
  const b = banco();
  if (!b || !nome) return null;
  const n = semAcento(nome);
  const o = semAcento(obra || '');
  let melhor = null;
  for (let i = 0; i < b.personagens.length; i++) {
    if (semAcento(b.personagens[i][0]) !== n) continue;
    const ob = semAcento(b.obras[b.personagens[i][1]] || '');
    if (!o || ob === o) return personagemDoBanco(i);
    if (!melhor) melhor = i;
  }
  return melhor == null || o ? null : personagemDoBanco(melhor);
}

function personagemMeu(m) {
  return { i: m.id, nome: m.nome, obra: m.obra, sub: m.sub, tier: m.tier, tags: m.tags.slice(), meu: true };
}

function sugereRebate(nome, obra, idDefense) {
  return sugereRebatePessoa({ nome, obra, personagem: nome }, idDefense);
}

// Busca nos Meus personagens e no banco, com os filtros de tier e de obra. Devolve a lista e as obras mais comuns.
function buscaDePersonagens(q) {
  const f = filtroPersonagem;
  const okTier = (p) => !f.tier || String(p.tier).toUpperCase() === f.tier;
  const okObra = (p) => !f.obra || semAcento(p.obra || '') === semAcento(f.obra);
  const dosMeus = buscarNosMeus(meus, q).map(personagemMeu);
  const doBanco = buscarNoBanco(q, 400);
  const contagem = new Map();
  for (const p of dosMeus.concat(doBanco)) if (p.obra && okTier(p)) contagem.set(p.obra, (contagem.get(p.obra) || 0) + 1);
  const obras = [...contagem].sort((a, z) => z[1] - a[1]).slice(0, 6);
  if (f.obra && !obras.some(([o]) => semAcento(o) === semAcento(f.obra))) obras.unshift([f.obra, contagem.get(f.obra) || 0]);
  const lista = dosMeus.filter(okTier).filter(okObra).slice(0, 6).concat(doBanco.filter(okTier).filter(okObra)).slice(0, 14);
  return { lista, obras };
}

function filtrosDePersonagem(obras) {
  const f = filtroPersonagem;
  const chip = (id, rotulo, n) => '<button class="chip-filtro" data-a="filtro-obra-personagem" data-id="' + esc(id) + '" aria-pressed="' + (semAcento(f.obra) === semAcento(id) ? 'true' : 'false') + '">' +
    esc(rotulo) + (n ? ' <span class="conta">' + fmt(n) + '</span>' : '') + '</button>';
  return '<div class="filtros-personagem"><label class="campo">' + esc(t('banco.filtroTier')) + '<select data-a="filtro-tier-personagem">' +
    '<option value="">' + esc(t('banco.qualquerTier')) + '</option>' + TIERS.map((x) => '<option value="' + x + '"' + (f.tier === x ? ' selected' : '') + '>T' + x + '</option>').join('') + '</select></label>' +
    (obras.length > 1 || f.obra ? '<div class="chips-obra" role="group" aria-label="' + esc(t('banco.obras')) + '"><span class="dica">' + esc(t('banco.obras')) + '</span>' +
      chip('', t('banco.todasObras'), 0) + obras.map(([o, n]) => chip(o, o, n)).join('') + '</div>' : '') + '</div>';
}

function resultadosDoBanco(q, acao, alvo) {
  const vazio = !String(q || '').trim();
  let lista;
  let topo = '';
  // Power Swap: as pessoas da própria build vêm primeiro, também com a busca vazia.
  const daBuild = acao === 'ps-alvo' ? resultadosDaBuildParaSwap(q, parseInt(alvo, 10)) : [];
  if (vazio) {
    lista = daBuild.concat(recentesPersonagem.map((r) => acharNoBanco(r.nome, r.obra)).filter(Boolean));
    if (!lista.length) return '';
    topo = '<p class="dica rotulo-recentes">' + esc(t(daBuild.length ? 'ps.sugestoes' : 'banco.recentes')) + '</p>';
  } else if (daBuild.length) {
    const achados = buscaDePersonagens(q);
    lista = daBuild.concat(achados.lista);
    topo = filtrosDePersonagem(achados.obras);
  } else {
    const achados = buscaDePersonagens(q);
    lista = achados.lista;
    topo = filtrosDePersonagem(achados.obras);
    if (!lista.length) return topo + '<p class="dica">' + esc(t('banco.nada')) + '</p>';
  }
  const da = alvo ? ' data-alvo="' + esc(alvo) + '"' : '';
  return topo + '<ul class="resultados-banco">' + lista.map((p) => {
    const defs = [...new Set(p.tags.map((tg) => TAG_DEFENSE[tg]).filter(Boolean))].map((id) => (IX.porId.get(id) || { nome: id }).nome.replace(/ Defense$/, ''));
    const arqs = p.tags.map((tg) => TAG_ARQUETIPO[tg]).filter(Boolean);
    return '<li><button class="btn resultado" data-a="' + (acao || 'cp-escolher') + '" data-id="' + esc(p.i) + '"' + da + '>' +
      '<span class="selo-tier tier-' + esc(String(p.tier).toLowerCase()) + '">T' + esc(p.tier) + '</span>' +
      '<span class="resultado-nome"><b>' + esc(p.nome) + '</b> <span class="dica">' + esc(p.obra + (p.sub ? ' · ' + p.sub : '')) + '</span></span>' +
      (p.daBuild ? ' <span class="ficha bom">' + esc(t('ps.daBuild')) + '</span>' : p.meu ? ' <span class="ficha bom" title="' + esc(t('meus.fichaDica')) + '">' + esc(t('meus.ficha')) + '</span>' : p.oficial ? ' <span class="ficha bom" title="' + esc(t('banco.oficialDica')) + '">' + esc(t('banco.oficial')) + '</span>'
        : ' <span class="ficha" title="' + esc(t('banco.interactiveDica')) + '">' + esc(t('banco.interactive')) + '</span>') +
      (p.tierInteractive !== undefined ? ' <span class="dica">' + esc(t('banco.tierDiferente', p.tierInteractive)) + '</span>' : '') +
      (defs.length ? ' <span class="dica">' + esc(t('banco.rebates', defs.join(', '))) + '</span>' : '') +
      arqs.map((a) => ' <span class="ficha dr">' + esc(a) + '</span>').join('') +
      '</button></li>';
  }).join('') + '</ul>';
}

// O que cabe em cada tier, para ajudar a escolher. A escala é a não oficial que a referência do autor usa.
function guiaDeTier() {
  const linhas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'X'].map((x) =>
    '<tr><th>' + x + '</th><td>' + esc(t('tier.' + x)) + '</td></tr>');
  const aberto = textosAbertos.has('guia-tier');
  return '<div class="guia-tier"><button class="btn mini link" data-a="ler-tudo" data-id="guia-tier" data-foco="ler-tudo:guia-tier">' +
    esc(aberto ? t('tier.fechar') : t('tier.abrir')) + '</button>' +
    (aberto ? '<p class="dica">' + esc(t('tier.dica')) + '</p><div class="tabela-rolavel"><table class="tabela-doc">' + linhas.join('') + '</table></div>' : '') + '</div>';
}

function valorDaLinhaWaifuPerk(l) {
  const p = [];
  if (l.custo > 0) p.push('−' + l.custo);
  if (l.custo < 0) p.push('+' + -l.custo);
  if (l.custoImg) p.push('−' + l.custoImg + ' IMG');
  return p.join('  ') || '0';
}

// Waifu Perks no cartão da companion: os comprados (com botão de tirar) e um seletor com os perks dela primeiro.
// Os Waifu Perks de uma pessoa: companion (i, o índice) ou a pessoa da origem (alvo 'origem' ou 'par'), cujos números
// vêm do motor, que sabe se a origem foi paga (a devolução só vale para quem foi comprado com créditos).
function perksNoCartao(c, i, alvo) {
  const todos = listaDeWaifuPerks(D);
  if (!todos.length) return '';
  const r = alvo && !alvo.startsWith('ganho:')
    ? { linhas: (R.blocos.find((b) => b.categoria === (alvo === 'par' ? 'origens-parceiro' : 'origens')) || { linhas: [] }).linhas.filter((l) => l.tipo === 'waifuPerk') }
    : aplicarWaifuPerks(c, D);
  const da = alvo ? ' data-wp="' + esc(alvo) + '"' : ' data-i="' + i + '"';
  const chaveLista = alvo || i;
  const temK = new Set((c.waifuPerks || []).map(chaveWaifuPerk));
  const dela = waifuPerksDaPessoa(D, c.nome).filter((p) => !temK.has(chaveWaifuPerk(p.titulo)));
  const aberta = wpListaToda === chaveLista;
  const outros = aberta ? todos.filter((p) => !temK.has(chaveWaifuPerk(p.titulo)) && !dela.includes(p)) : [];
  const custoTxt = (p) => {
    const pr = custoDoWaifuPerk(p, c.nome);
    const partes = [];
    if (pr.custo > 0) partes.push(t('wp.custo', pr.custo));
    if (pr.custo < 0) partes.push(t('wp.devolucao', -pr.custo));
    if (pr.img) partes.push(pr.img + ' IMG');
    return partes.join(', ') || t('wp.gratis');
  };
  const rotulo = (p) => p.titulo + ' · ' + (p.para != null ? (p.de != null ? 'T' + [].concat(p.de).join('/') + ' → ' : '→ ') + 'T' + p.para + ' · ' : '') + custoTxt(p) + (p.obra && !dela.includes(p) ? ' · ' + p.obra : '');
  const opcao = (p) => '<option value="' + esc(p.titulo) + '">' + esc(rotulo(p)) + '</option>';
  const fichas = r.linhas.map((l) =>
    '<li class="wp-ficha"><span><b>' + esc(l.nome) + '</b> <span class="dica">T' + esc(l.de == null ? '?' : l.de) + ' → T' + esc(l.para == null ? '?' : l.para) + ' · ' + esc(valorDaLinhaWaifuPerk(l)) + (l.semDevolucao ? ' · ' + esc(t('wp.semDevolucao')) : '') + '</span></span>' +
    '<button class="btn mini perigo" data-a="wp-remover"' + da + ' data-id="' + esc(l.nome) + '" aria-label="' + esc(t('op.remover') + ': ' + l.nome) + '">' + svgIcone('lixeira') + '</button></li>').join('');
  const req = (c.waifuPerks || []).map((x) => acharWaifuPerk(D, x)).filter((p) => p && p.especial).map((p) => '<p class="dica">' + esc(p.titulo + ': ' + p.especial) + '</p>').join('');
  return '<div class="cp-perks"><p class="cp-perks-titulo">' + esc(t('wp.titulo')) + (dela.length && !r.linhas.length ? ' <span class="marca grat">' + esc(t('wp.disponiveis', dela.length)) + '</span>' : '') + '</p>' +
    (fichas ? '<ul class="wp-lista">' + fichas + '</ul>' : '') + req +
    (dela.length || aberta
      ? '<label class="campo largo"><select data-a="wp-adicionar"' + da + ' aria-label="' + esc(t('wp.adicionar') + ': ' + c.nome) + '">' +
        '<option value="">' + esc(t('wp.adicionar')) + '</option>' +
        (dela.length ? '<optgroup label="' + esc(t('wp.dela')) + '">' + dela.map(opcao).join('') + '</optgroup>' : '') +
        (outros.length ? '<optgroup label="' + esc(t('wp.outros')) + '">' + outros.map(opcao).join('') + '</optgroup>' : '') + '</select></label>'
      : '') +
    (aberta ? '' : '<button class="btn mini" data-a="wp-todos"' + da + '>' + esc(t('wp.todos')) + '</button>') + '</div>';
}

function valorDaLinhaCompanion(l) {
  const p = [];
  if (l.custo) p.push('−' + l.custo);
  if (l.custoImg) p.push('−' + l.custoImg + ' IMG');
  if (l.ganho || l.ganhoImg) p.push('+' + (l.ganho || 0) + (l.ganhoImg ? ' + ' + l.ganhoImg + ' IMG' : ''));
  // Captura em andamento: o que ela vai render, entre parênteses porque ainda não está no saldo.
  if (l.entrada === 'andamento') p.push(t('cp.previsto', '+' + (l.ganhoPrevisto || 0) + (l.ganhoImgPrevisto ? ' + ' + l.ganhoImgPrevisto + ' IMG' : '')));
  if (l.venda || l.vendaImg) p.push('+' + (l.venda || 0) + (l.vendaImg ? ' + ' + l.vendaImg + ' IMG' : ''));
  return p.join('  ') || '0';
}

// ---------------------------------------------------------------------------
// Regras da casa (fora do livro): a aba própria, o sorteio do mundo, as regras prontas com o seletor de bônus e as
// regras do autor. As contas ficam em fonte/casa.js; aqui só a tela. Nada desta seção mexe numa opção do livro.

const GRUPOS_CASA = ['mundo', 'economia', 'sequito', 'inimigos', 'memoria'];

function catalogoCasa() {
  return (D && D.casa && D.casa.catalogo) || { regras: [], limites: {} };
}

function limitesCasa() {
  return catalogoCasa().limites || {};
}

const idiomaCasa = () => (idiomaAtual() === 'en' ? 'en' : 'pt');
const noIdiomaCasa = (par) => (par ? par[idiomaCasa()] || par.pt || '' : '');

function nomeDaRegraCasa(id) {
  const r = regraDoCatalogo(catalogoCasa(), id);
  return r ? noIdiomaCasa({ pt: r.pt && r.pt.nome, en: r.en && r.en.nome }) || id : id;
}

// Estado da casa para mexer dentro do aplicar (sempre um objeto completo) e a volta para a build, normalizado:
// sem nada ligado, nenhuma regra e nenhum sorteio, a chave some e a build fica como se a casa não existisse.
function casaDoEstado(e) {
  const cr = e.regrasDaCasa || {};
  return {
    ligado: cr.ligado === true,
    base: cr.base === 'build' ? 'build' : BASE_PADRAO,
    filtro: { ...(cr.filtro || { drMin: 1, drMax: 10 }) },
    regras: (cr.regras || []).map((r) => ({ ...r })),
    sorteios: (cr.sorteios || []).slice(),
    antes: cr.antes || 0,
  };
}

function gravarCasa(e, cr) {
  const n = normalizarRegrasDaCasa(cr, catalogoCasa());
  if (n) e.regrasDaCasa = n;
  else delete e.regrasDaCasa;
}

const casaLigada = () => !!(E.regrasDaCasa && E.regrasDaCasa.ligado);
const regrasDaCasaLigadas = () => (casaLigada() ? E.regrasDaCasa.regras : []);
// As escolhidas, mesmo com a chave desligada (aparecem marcadas e travadas até a chave voltar).
const regrasDaCasaEscolhidas = () => (E.regrasDaCasa ? E.regrasDaCasa.regras || [] : []);

// Aba fora do livro: fica à parte da criação e do Caderno, sem número de passo e fora do progresso.
function abasForaDoLivro() {
  return [{ id: 'casa', rotulo: t('aba.casa'), n: regrasDaCasaLigadas().length }];
}

// A base sobre a qual as regras da casa rendem: o budget do DR na Intensity 1 (padrão) ou o budget da build. Com a
// casa ligada vem do motor; sem ela (só para mostrar quanto cada regra daria), a mesma conta. No DR X não há base.
const baseEscolhidaCasa = () => (E.regrasDaCasa && E.regrasDaCasa.base === 'build' ? 'build' : BASE_PADRAO);
function baseDaCasaAgora(tipo = baseEscolhidaCasa()) {
  if (R.casa && tipo === R.casa.base) return R.casa.baseValor;
  if (E.drx) return null;
  return tipo === 'build' ? R.conferencia.budgetInicial : budgetInicial(D.economia, 1, R.resumo.dr);
}

function budgetDaCasaAgora() {
  if (R.casa) return R.casa.budget;
  return E.drx ? null : R.conferencia.budgetInicial;
}

// Bônus de um peso (porcentagem da base), só com inteiros, como no motor.
function ganhoDoPeso(pct) {
  const B = baseDaCasaAgora();
  return B == null ? 0 : Math.floor((Math.round(pct * 1000) * B) / 100000);
}

function rotuloDoPeso(pct) {
  return pct ? t('casa.peso', porcentagemDoPeso(pct, idiomaCasa() === 'en')) : t('casa.semBonus');
}

function padraoDoCatalogo(r) {
  const vs = (r && r.versoes) || [];
  const v = vs.length ? vs[vs.length - 1] : null;
  return !v ? 0 : v.pct != null ? v.pct : (v.oitavos || 0) * 12.5;
}

function versaoAtualDaRegra(r) {
  const vs = (r && r.versoes) || [];
  return vs.length ? vs[vs.length - 1].versao : 1;
}

// A ideia de origem (texto do catálogo, em português) no idioma da tela.
function origemDaRegraCasa(r) {
  const s = String((r && r.origem) || '');
  if (idiomaCasa() !== 'en') return s;
  return s.replace(/\(desafio do Waifu Catalog Interactive, de ([^)]*)\)$/, '(a Waifu Catalog Interactive challenge, by $1)');
}

function linkDaOpcaoCasa(id) {
  if (/^casa\//.test(id)) return esc(nomeDaRegraCasa(id));
  const op = IX.porId.get(id);
  if (!op) return esc(id);
  return '<a class="link-requisito" href="#op-' + esc(id) + '" data-a="ir-requisito" data-id="' + esc(id) + '">' + esc(op.nome) + '</a>';
}

// Requer / não combina, com link para o cartão oficial quando é opção do livro.
function condicoesDaRegraCasa(r) {
  const p = [];
  for (const g of r.requer || []) p.push(esc(t('casa.requer')) + ' ' + g.map(linkDaOpcaoCasa).join(' ' + esc(t('casa.ou')) + ' '));
  for (const id of r.requerCasa || []) p.push(esc(t('casa.requer')) + ' ' + linkDaOpcaoCasa(id));
  const nao = (r.naoCombina || []).concat(r.naoCompra || []);
  if (nao.length) p.push(esc(t('casa.naoCombina')) + ' ' + nao.map(linkDaOpcaoCasa).join(', '));
  if ((r.naoCompraCategoria || []).includes('lures')) p.push(esc(t('casa.semLures')));
  if (r.drMinimo) p.push(esc(t('casa.drMinimo', r.drMinimo)));
  return p.length ? '<p class="casa-condicoes">' + p.join(' · ') + '</p>' : '';
}

// O valor do cartão: o bônus nesta build (do motor, quando a regra está ligada; a conta de agora, quando não está).
function precoDaRegraCasa(r, linha, pct) {
  if (r.penalidade) {
    const B = budgetDaCasaAgora();
    const v = B == null ? 0 : Math.min(0, 20 - B);
    return '<span class="preco casa-preco menos">' + esc(linha ? comSinal(linha.ganho || 0) : comSinal(v)) + '</span>';
  }
  const ganho = linha ? linha.ganho || 0 : ganhoDoPeso(pct);
  const sem = !ganho;
  return '<span class="preco casa-preco' + (sem ? ' zero' : ' mais') + '">' + esc(sem ? t('casa.semBonus') : '+' + fmt(ganho)) + '</span>';
}

function marcasDaRegraCasa(r, linha) {
  const m = [];
  m.push('<span class="marca">' + esc(t('casa.confere.' + (r.confere || 'nao'))) + '</span>');
  m.push('<span class="marca">' + esc(t('casa.vale.' + (r.vale === 'criacao' ? 'criacao' : 'campanha'))) + '</span>');
  if (r.ligarDepois) m.push('<span class="marca">' + esc(t('casa.ligarDepois')) + '</span>');
  if (linha) {
    if (linha.editado) m.push('<span class="marca nc">' + esc(t('casa.editado', rotuloDoPeso(linha.pctPadrao))) + '</span>');
    if (linha.metade) m.push('<span class="marca nc">' + esc(t('casa.metade')) + '</span>');
    if (linha.suspenso || linha.semBonus || linha.depois || linha.desligada) m.push('<span class="marca ' + (linha.suspenso ? 'ni' : 'nc') + '">' + esc(noIdiomaCasa(linha.motivo) || t('casa.semBonus')) + '</span>');
  }
  return '<div class="marcas">' + m.join('') + '</div>';
}

function seletorDePesoCasa(r, linha, pct, travado) {
  if (r.penalidade) return '';
  const padrao = linha ? linha.pctPadrao : r.sorteio ? null : padraoDoCatalogo(r);
  const ops = (limitesCasa().pesosPermitidos || [0, 12.5, 25, 50, 100]).map((o) => {
    const g = ganhoDoPeso(r.sorteio && linha && linha.metade ? o / 2 : o);
    return '<option value="' + o + '"' + (o === pct ? ' selected' : '') + '>' + esc(rotuloDoPeso(o) + (o ? ' (+' + fmt(g) + ')' : '') + (o === padrao ? ' · ' + t('casa.padrao') : '')) + '</option>';
  }).join('');
  return '<label class="campo casa-peso">' + esc(t('casa.bonus')) + '<select data-a="casa-peso" data-id="' + esc(r.id) + '" data-foco="casa-peso:' + esc(r.id) + '"' + (travado ? ' disabled' : '') + '>' + ops + '</select></label>';
}

function cartaoDaRegraCasa(r) {
  const tx = r[idiomaCasa()] || r.pt || {};
  const entrada = regrasDaCasaEscolhidas().find((x) => x.id === r.id);
  const ligada = !!entrada;
  const linha = ligada && R.casa ? R.casa.linhas.find((l) => l.id === r.id && !l.desligada) : null;
  const filtro = (E.regrasDaCasa && E.regrasDaCasa.filtro) || { drMin: 1, drMax: 10 };
  const doCatalogo = r.sorteio ? pesoDoFiltro(listaDeMundos(), filtro, limitesCasa().sorteio ? limitesCasa() : undefined).pct : padraoDoCatalogo(r);
  const pct = linha ? linha.pct : entrada && entrada.pct != null ? entrada.pct : doCatalogo;
  const encerrado = !!E.chargenEncerrado;
  // Com a chave desligada tudo fica travado. Depois do chargen só se ligam as regras que não dão bônus na hora
  // (ligarDepois); desligar continua livre.
  const travada = !casaLigada() || (encerrado && !ligada && !r.ligarDepois);
  return (
    '<article class="opcao alternavel casa-regra' + (ligada ? ' sel estado-comprada' : ' estado-disponivel') + '" id="casa-' + esc(r.id.replace(/^casa\//, '')) + '">' +
    '<div class="opcao-cabeca"><label class="check grande"><input type="checkbox" data-a="casa-regra" data-id="' + esc(r.id) + '" data-foco="casa-regra:' + esc(r.id) + '"' + (ligada ? ' checked' : '') + (travada ? ' disabled' : '') + '> <h3>' + esc(tx.nome || r.id) + '</h3></label>' +
    precoDaRegraCasa(r, linha, pct) + '</div>' +
    '<p class="casa-resumo-regra">' + esc(tx.resumo || '') + '</p>' +
    marcasDaRegraCasa(r, linha) +
    condicoesDaRegraCasa(r) +
    (ligada ? seletorDePesoCasa(r, linha, pct, encerrado || !casaLigada()) : '') +
    (tx.texto ? '<details class="casa-texto"><summary>' + esc(t('casa.textoNarradora')) + '</summary><p>' + esc(linha ? noIdiomaCasa(linha.texto) : tx.texto) + '</p></details>' : '') +
    (r.origem ? '<p class="casa-origem">' + esc(t('casa.origem', origemDaRegraCasa(r))) + '</p>' : '') +
    '</article>'
  );
}

function cabecalhoDaCasa(g, regras) {
  const chave = 'casa:' + g;
  const fechado = grupoRecolhido(chave);
  const ligadas = regras.filter((r) => regrasDaCasaEscolhidas().some((x) => x.id === r.id)).length;
  return '<section class="bloco-grupo ' + (fechado ? 'fechado' : 'aberto') + '"><div class="grupo-topo"><h2 class="grupo"><button class="grupo-botao" data-a="grupo-alternar" data-id="' + esc(chave) + '" data-foco="grupo:' + esc(chave) + '" aria-expanded="' + (fechado ? 'false' : 'true') + '">' +
    '<span class="seta" aria-hidden="true">' + (fechado ? '▸' : '▾') + '</span>' + esc(t('casa.grupo.' + g)) +
    '<span class="grupo-conta">' + esc(t('casa.grupoConta', regras.length)) + (ligadas ? ' · ' + esc(t('casa.grupoLigadas', ligadas)) : '') + '</span></button></h2></div>';
}

// Sorteio do mundo inicial: filtro de DR, prévia do bônus, o botão e a lista dos sorteios (que o Desfazer não apaga).
function painelDoSorteioCasa() {
  const cr = E.regrasDaCasa || {};
  const filtro = cr.filtro || { drMin: 1, drMax: 10 };
  const lim = limitesCasa();
  const pf = pesoDoFiltro(listaDeMundos(), filtro, lim.sorteio ? lim : undefined);
  const contaNoBonus = regrasDaCasaLigadas().some((x) => x.id === ID_SORTEIO);
  const n = totalDeSorteios(E.regrasDaCasa);
  const sel = (k, v) => '<select data-a="casa-filtro" data-k="' + k + '" data-foco="casa-filtro:' + k + '"' + (casaLigada() && !E.chargenEncerrado ? '' : ' disabled') + '>' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((d) => '<option value="' + d + '"' + (d === v ? ' selected' : '') + '>' + d + '</option>').join('') + '</select>';
  let previa;
  if (!pf.mundos) previa = t('casa.sorteio.nenhum');
  else if (!contaNoBonus) previa = t('casa.sorteio.semRegra', pf.mundos);
  else if (!pf.pct) previa = t('casa.sorteio.semBonus', pf.mundos);
  else {
    const o = n >= 2 ? 0 : n === 1 ? pf.pct / 2 : pf.pct;
    previa = o ? t('casa.sorteio.comBonus', pf.mundos, rotuloDoPeso(o), fmt(ganhoDoPeso(o))) : t('casa.sorteio.terceiro', pf.mundos);
  }
  const lista = (cr.sorteios || []).map((s, k) => '<li' + (k === cr.sorteios.length - 1 ? ' class="ultimo"' : '') + '>' +
    esc(t('casa.sorteio.item', (cr.antes || 0) + k + 1, s.mundo + (s.condicao ? ' [' + s.condicao + ']' : ''), s.dr, s.drMin, s.drMax)) + '</li>').join('');
  const podeSortear = casaLigada() && !E.chargenEncerrado && pf.mundos > 0;
  return '<div class="painel-bloco casa-sorteio"><h3>' + svgIcone('casa') + esc(t('casa.sorteio.titulo')) + '</h3>' +
    '<p class="dica">' + esc(t('casa.sorteio.dica')) + '</p>' +
    '<div class="controles"><label class="campo">' + esc(t('casa.sorteio.drMin')) + sel('drMin', filtro.drMin) + '</label>' +
    '<label class="campo">' + esc(t('casa.sorteio.drMax')) + sel('drMax', filtro.drMax) + '</label></div>' +
    '<p class="casa-previa">' + esc(previa) + '</p>' +
    '<div class="linha-botoes"><button class="btn primario" data-a="casa-sortear" data-foco="casa-sortear"' + (podeSortear ? '' : ' disabled') + '>' + svgIcone('casa') + esc(t('casa.sorteio.botao')) + '</button></div>' +
    (E.chargenEncerrado ? '<p class="dica">' + esc(t('casa.sorteio.encerrado')) + '</p>' : '') +
    '<p class="casa-mundo-atual">' + esc(t('casa.sorteio.atual', (E.mundo || '—') + (E.condicao ? ' [' + E.condicao + ']' : ''), E.drx ? 'X' : E.dr || 1)) + '</p>' +
    (lista ? '<p class="casa-lista-titulo">' + esc(t('casa.sorteio.lista')) + '</p><ul class="casa-historico">' + lista + '</ul>' : '') +
    '</div>';
}

// Regras do autor: nome, texto para a narradora, quando vale e o bônus (nenhum, ⅛, ¼ ou ½).
function painelDasRegrasProprias() {
  const lim = limitesCasa();
  const proprias = regrasDaCasaEscolhidas().filter((r) => r.propria);
  const linhas = R.casa ? R.casa.linhas.filter((l) => l.propria && !l.desligada) : [];
  const travado = !casaLigada();
  const encerrado = !!E.chargenEncerrado;
  let h = '<div class="painel-bloco casa-proprias"><h3>' + esc(t('casa.proprias.titulo')) + '</h3>' +
    '<p class="dica">' + esc(t('casa.proprias.dica')) + '</p>' +
    '<details class="regras"><summary>' + esc(t('casa.proprias.comoPesar')) + '</summary><ul>' +
    [0, 1, 2, 4, 8].map((o) => '<li><b>' + esc(rotuloDoPeso(o * 12.5)) + ':</b> ' + esc(t('casa.proprias.guia.' + o)) + '</li>').join('') +
    '<li>' + esc(t('casa.proprias.guiaLivro')) + '</li></ul></details>';
  proprias.forEach((r, k) => {
    const l = linhas[k];
    const status = !l ? '' : l.suspenso || l.semBonus || l.depois ? noIdiomaCasa(l.motivo) : l.ganho ? t('casa.proprias.rende', fmt(l.ganho)) : t('casa.semBonus');
    const pesos = (lim.pesosRegraPropria || [0, 12.5, 25, 50, 100]).map((o) => '<option value="' + o + '"' + (o === (r.pct || 0) ? ' selected' : '') + '>' + esc(rotuloDoPeso(o) + (o ? ' (+' + fmt(ganhoDoPeso(o)) + ')' : '')) + '</option>').join('');
    h += '<article class="opcao casa-propria"><div class="formulario">' +
      '<label class="campo">' + esc(t('casa.proprias.nome')) + '<input type="text" maxlength="' + (lim.nomeMax || 80) + '" data-a="casa-propria" data-k="nome" data-i="' + k + '" data-foco="casa-propria:nome:' + k + '" value="' + esc(r.nome || '') + '"' + (travado ? ' disabled' : '') + '></label>' +
      '<label class="campo">' + esc(t('casa.proprias.texto')) + '<textarea maxlength="' + (lim.textoMax || 600) + '" data-a="casa-propria" data-k="texto" data-i="' + k + '" data-foco="casa-propria:texto:' + k + '"' + (travado ? ' disabled' : '') + '>' + esc(r.texto || '') + '</textarea></label>' +
      '<div class="controles"><label class="campo">' + esc(t('casa.proprias.vale')) + '<select data-a="casa-propria" data-k="vale" data-i="' + k + '" data-foco="casa-propria:vale:' + k + '"' + (travado || encerrado ? ' disabled' : '') + '>' +
      ['campanha', 'criacao'].map((v) => '<option value="' + v + '"' + (r.vale === v ? ' selected' : '') + '>' + esc(t('casa.proprias.vale.' + v)) + '</option>').join('') + '</select></label>' +
      '<label class="campo">' + esc(t('casa.bonus')) + '<select data-a="casa-propria" data-k="pct" data-i="' + k + '" data-foco="casa-propria:pct:' + k + '"' + (travado || encerrado || r.vale === 'criacao' ? ' disabled' : '') + '>' + pesos + '</select></label></div>' +
      (r.vale === 'criacao' ? '<p class="dica">' + esc(t('casa.proprias.criacaoSemBonus')) + '</p>' : '') +
      '<div class="marcas"><span class="marca">' + esc(t('casa.proprias.naoConfere')) + '</span>' + (status ? '<span class="marca' + (l && l.ganho ? '' : ' nc') + '">' + esc(status) + '</span>' : '') + '</div>' +
      '<div class="linha-botoes"><button class="btn perigo-suave mini" data-a="casa-propria-remover" data-i="' + k + '" data-foco="casa-propria-remover:' + k + '"' + (travado ? ' disabled' : '') + '>' + svgIcone('lixeira') + esc(t('casa.proprias.remover')) + '</button></div>' +
      '</div></article>';
  });
  const cheio = proprias.length >= (lim.regrasProprias || 10);
  h += '<div class="linha-botoes"><button class="btn" data-a="casa-propria-nova" data-foco="casa-propria-nova"' + (travado || cheio ? ' disabled' : '') + '>' + svgIcone('mais') + esc(t('casa.proprias.nova')) + '</button></div>' +
    (cheio ? '<p class="dica">' + esc(t('casa.proprias.limite', lim.regrasProprias || 10)) + '</p>' : '') + '</div>';
  return h;
}

function renderCasa() {
  const cs = R.casa;
  let h = '<div class="painel-bloco casa-topo"><h2>' + svgIcone('casa') + esc(t('casa.titulo')) + '</h2>' +
    '<p class="faixa bloqueio casa-faixa">' + svgIcone('info') + '<span><b>' + esc(t('casa.faixaTitulo')) + '</b> ' + esc(t('casa.faixa')) + '</span></p>' +
    '<label class="check grande"><input type="checkbox" data-a="casa-ligar" data-foco="casa-ligar"' + (casaLigada() ? ' checked' : '') + '> <b>' + esc(t('casa.chave')) + '</b></label>' +
    '<p class="dica">' + esc(t(casaLigada() ? 'casa.chaveLigada' : 'casa.chaveDesligada')) + '</p>';
  if (casaLigada()) {
    // A base do bônus (budget do DR na Intensity 1 ou o da build) e o total que as regras da casa somam nesta build.
    const bDr1 = baseDaCasaAgora('dr1');
    const bBuild = baseDaCasaAgora('build');
    h += '<label class="campo casa-base">' + esc(t('casa.base')) + '<select data-a="casa-base" data-foco="casa-base"' + (E.chargenEncerrado || E.drx ? ' disabled' : '') + '>' +
      '<option value="dr1"' + (baseEscolhidaCasa() === 'dr1' ? ' selected' : '') + '>' + esc(t('casa.base.dr1', R.resumo.dr, bDr1 == null ? '—' : fmt(bDr1))) + '</option>' +
      '<option value="build"' + (baseEscolhidaCasa() === 'build' ? ' selected' : '') + '>' + esc(t('casa.base.build', bBuild == null ? '—' : fmt(bBuild))) + '</option></select></label>' +
      '<p class="dica">' + esc(t('casa.baseDica')) + '</p>';
    h += '<p class="casa-numeros numero">' + esc(t('casa.total', comSinal(cs ? cs.total || 0 : 0))) + '</p>';
    if (cs && cs.suspensao) h += '<p class="dica">' + esc(noIdiomaCasa(cs.suspensao)) + '</p>';
    if (cs && cs.avisos.length) {
      const cls = { ERRO: 'ERRO', AVISO: '' };
      h += '<ul class="avisos avisos-casa">' + cs.avisos.map((a) => '<li class="' + (cls[a.etiqueta] || '') + '">' + svgIcone(a.etiqueta === 'ERRO' ? 'alerta' : 'info') + '<div><b>' + esc(t('etiqueta.' + a.etiqueta)) + '</b> ' + esc(noIdiomaCasa(a)) + '</div></li>').join('') + '</ul>';
    }
    if (E.chargenEncerrado) h += '<p class="dica">' + esc(t('casa.depoisDoChargen')) + '</p>';
  }
  h += '</div>';
  h += painelDoSorteioCasa();
  const regras = catalogoCasa().regras || [];
  for (const g of GRUPOS_CASA) {
    const doGrupo = regras.filter((r) => r.grupo === g);
    if (!doGrupo.length) continue;
    h += cabecalhoDaCasa(g, doGrupo);
    if (!grupoRecolhido('casa:' + g)) h += '<div class="opcoes">' + doGrupo.map(cartaoDaRegraCasa).join('') + '</div>';
    h += FIM_DE_GRUPO;
  }
  h += painelDasRegrasProprias();
  return h;
}

function sortearMundoDaCasa() {
  const cr = E.regrasDaCasa;
  if (!cr || !cr.ligado || E.chargenEncerrado) return;
  const filtro = cr.filtro || { drMin: 1, drMax: 10 };
  const s = sortearMundo(listaDeMundos(), filtro);
  if (!s) return;
  const conta = cr.regras.some((r) => r.id === ID_SORTEIO);
  const I = R.casa ? R.casa.intensity : Math.max(0, Math.min(10, Math.trunc(Number(R.resumo.intensity) || 0)));
  aplicar((e) => {
    e.mundo = s.mundo;
    e.condicao = s.condicao;
    e.dr = s.dr;
    if (conta) {
      const c = casaDoEstado(e);
      c.sorteios.push({ mundo: s.mundo, condicao: s.condicao, dr: s.dr, drMin: filtro.drMin, drMax: filtro.drMax, intensity: I });
      gravarCasa(e, c);
    }
  });
}

// Índice, na lista de regras da build, da k-ésima regra do autor.
function indiceDaPropria(cr, k) {
  let n = -1;
  for (let j = 0; j < cr.regras.length; j++) if (cr.regras[j].propria && ++n === k) return j;
  return -1;
}

function aoMudarCasa(a, el) {
  const v = el.value;
  if (a === 'casa-ligar') {
    aplicar((e) => { const c = casaDoEstado(e); c.ligado = !!el.checked; gravarCasa(e, c); });
  } else if (a === 'casa-regra') {
    const id = el.getAttribute('data-id');
    const r = regraDoCatalogo(catalogoCasa(), id);
    aplicar((e) => {
      const c = casaDoEstado(e);
      const k = c.regras.findIndex((x) => x.id === id);
      if (el.checked && k < 0 && r) c.regras.push({ id, versao: versaoAtualDaRegra(r) });
      else if (!el.checked && k >= 0) c.regras.splice(k, 1);
      gravarCasa(e, c);
    });
  } else if (a === 'casa-base') {
    aplicar((e) => { const c = casaDoEstado(e); c.base = v === 'build' ? 'build' : BASE_PADRAO; gravarCasa(e, c); });
  } else if (a === 'casa-peso') {
    const id = el.getAttribute('data-id');
    const n = parseFloat(v);
    const linha = R.casa ? R.casa.linhas.find((l) => l.id === id && !l.desligada) : null;
    const padrao = linha ? linha.pctPadrao : padraoDoCatalogo(regraDoCatalogo(catalogoCasa(), id));
    aplicar((e) => {
      const c = casaDoEstado(e);
      const x = c.regras.find((y) => y.id === id);
      if (!x) return;
      delete x.oitavos;
      if (n === padrao) delete x.pct;
      else x.pct = n;
      gravarCasa(e, c);
    });
  } else if (a === 'casa-filtro') {
    const k = el.getAttribute('data-k');
    const n = parseInt(v, 10);
    aplicar((e) => {
      const c = casaDoEstado(e);
      c.filtro = { ...c.filtro, [k]: n };
      // Mínimo acima do máximo: o outro lado acompanha, em vez de trocar os dois de lugar.
      if (c.filtro.drMin > c.filtro.drMax) { if (k === 'drMin') c.filtro.drMax = n; else c.filtro.drMin = n; }
      gravarCasa(e, c);
    });
  } else if (a === 'casa-propria') {
    const k = parseInt(el.getAttribute('data-i'), 10);
    const campo = el.getAttribute('data-k');
    aplicar((e) => {
      const c = casaDoEstado(e);
      const j = indiceDaPropria(c, k);
      if (j < 0) return;
      const r = c.regras[j];
      if (campo === 'pct') { delete r.oitavos; r.pct = parseFloat(v) || 0; }
      else if (campo === 'vale') { r.vale = v === 'criacao' ? 'criacao' : 'campanha'; if (r.vale === 'criacao') { delete r.oitavos; r.pct = 0; } }
      else if (campo === 'nome' || campo === 'texto') r[campo] = v;
      gravarCasa(e, c);
    });
  } else return false;
  return true;
}

function aoClicarCasa(a, el) {
  if (a === 'casa-sortear') sortearMundoDaCasa();
  else if (a === 'casa-propria-nova') {
    aplicar((e) => { const c = casaDoEstado(e); c.regras.push({ propria: true, nome: '', texto: '', vale: 'campanha', pct: 0 }); gravarCasa(e, c); });
  } else if (a === 'casa-propria-remover') {
    const k = parseInt(el.getAttribute('data-i'), 10);
    aplicar((e) => { const c = casaDoEstado(e); const j = indiceDaPropria(c, k); if (j >= 0) c.regras.splice(j, 1); gravarCasa(e, c); });
  } else return false;
  return true;
}

// Livro-caixa: a tabela da casa, à parte das do livro.
function tabelaDaCasa() {
  const cs = R.casa;
  let h = '<table class="tabela-casa"><caption>' + esc(t('livro.casa')) + '</caption><thead><tr><th>' + esc(t('livro.opcao')) + '</th><th class="n">' + esc(t('livro.valor')) + '</th><th class="n">' + esc(t('livro.saldo')) + '</th></tr></thead><tbody>';
  for (const l of cs.linhas) {
    const g = l.ganho || 0;
    const nota = l.motivo ? noIdiomaCasa(l.motivo) : l.editado ? t('casa.editado', rotuloDoPeso(l.pctPadrao)) : '';
    h += '<tr><td>' + esc(noIdiomaCasa(l.nome)) + (l.propria ? ' <span class="nota">(' + esc(t('casa.proprias.curto')) + ')</span>' : '') + (nota ? '<span class="nota">' + esc(nota) + '</span>' : '') + '</td>' +
      '<td class="n' + (g > 0 ? ' positivo' : '') + '">' + esc(g ? comSinal(g) : '0') + '</td><td class="n">' + esc(l.saldo != null ? fmt(l.saldo) : '') + '</td></tr>';
  }
  h += '<tr class="sub"><td>' + esc(t('livro.subtotal')) + '</td><td class="n">' + esc(comSinal(cs.total || 0)) + '</td><td></td></tr></tbody></table>';
  return h;
}

function avisosDaCasaNoPainel() {
  const lista = R.casa && R.casa.avisos ? R.casa.avisos : [];
  if (!lista.length) return '';
  return '<h3 class="avisos-casa-titulo">' + esc(t('avisos.casa')) + '</h3><ul class="avisos avisos-casa">' +
    lista.map((a) => '<li class="' + (a.etiqueta === 'ERRO' ? 'ERRO' : '') + '">' + svgIcone(a.etiqueta === 'ERRO' ? 'alerta' : 'info') + '<div><b>' + esc(t('etiqueta.' + a.etiqueta)) + '</b> ' + esc(noIdiomaCasa(a)) + '</div></li>').join('') + '</ul>';
}

// ---------------------------------------------------------------------------
// Cabeçalho da etapa, cartão de saldo e barra do celular

function numerosDoSaldo() {
  const c = R.conferencia;
  // O que dá para gastar é o budget, o empréstimo e os ganhos (capturas, vendas, Missões...). Antes os ganhos eram
  // descontados dos gastos, e uma build que ganhou mais do que gastou mostrava "0 de 1.390 usados".
  // O bônus (ou a penalidade) das regras da casa entra junto do budget.
  const total = c.budgetInicial + (c.regrasDaCasa || 0) + c.emprestimo + c.ganhos;
  const gastoLiquido = c.gastos;
  const pctReal = total > 0 ? Math.round((gastoLiquido / total) * 100) : gastoLiquido > 0 ? 100 : 0;
  return {
    c,
    total,
    comGanhos: c.ganhos > 0,
    gastoLiquido,
    pctReal,
    pct: Math.min(100, pctReal),
    negativo: c.saldoFinal < 0,
    erros: R.avisos.filter((a) => a.etiqueta === 'ERRO').length + (R.casa && R.casa.avisos ? R.casa.avisos.filter((a) => a.etiqueta === 'ERRO').length : 0),
    nc: R.avisos.filter((a) => a.etiqueta === 'NÃO CONFIRMADO').length,
  };
}

function botaoDeEtapa(alvo, icone, chave, classe) {
  if (!alvo) return '<button class="btn icone ' + (classe || '') + '" disabled aria-label="' + esc(t(chave)) + '">' + svgIcone(icone) + '</button>';
  return '<button class="btn icone ' + (classe || '') + '" data-a="aba" data-id="' + esc(alvo.id) + '" data-topo="1" title="' + esc(t(chave) + ': ' + alvo.rotulo) + '" aria-label="' + esc(t(chave) + ': ' + alvo.rotulo) + '">' + svgIcone(icone) + '</button>';
}

function renderCabeca() {
  if (busca) {
    return '<div class="cabeca-etapa busca-ativa"><span class="cabeca-icone">' + svgIcone('busca') + '</span>' +
      '<div class="cabeca-textos"><p class="cabeca-sobre">' + esc(t('cabeca.busca')) + '</p><h2>' + esc(t('cabeca.buscaPor', busca)) + '</h2>' +
      '<p class="cabeca-numeros"><span>' + esc(t('busca.resultados', achadosDaBusca().length)) + '</span></p></div>' +
      '<div class="cabeca-nav"><button class="btn" data-a="limpar-busca" data-foco="limpar-busca-cabeca">' + svgIcone('fechar') + '<span>' + esc(t('busca.limpar')) + '</span></button></div></div>';
  }
  const etapas = listaDeAbas();
  const k = etapas.findIndex((a) => a.id === aba);
  if (k < 0) return ''; // as abas do Caderno já trazem o próprio título
  const nums = [];
  if (aba === 'contrato') nums.push(t('cabeca.contrato'));
  else if (aba === 'intensity') nums.push(t('cabeca.intensity', R.resumo.intensity));
  else if (aba === 'origens') {
    const op = E.origem && E.origem.id ? IX.porId.get(E.origem.id) : null;
    let rotulo = op ? op.nome : '';
    if (op && ((op.custo && op.custo.tipo === 'precoDoTier') || op.personagem === 'semPreco')) {
      const mo = /^(.*?),\s*tier\b/i.exec(E.origem.escolha || '');
      const quem = (mo ? mo[1] : E.origem.escolha || '').trim();
      if (quem) rotulo += ': ' + quem + (E.origem.obra ? ' (' + E.origem.obra + ')' : '');
    }
    nums.push(op ? t('cabeca.escolhida', rotulo) : t('cabeca.semOrigem'));
  } else if (aba === 'companions') nums.push(t('cabeca.sequito', companionsDaBuild().length));
  else if (D.categorias[aba]) {
    nums.push(t('cabeca.opcoes', D.categorias[aba].opcoes.length));
    const n = contagemDaAba(aba);
    if (n) nums.push(t('cabeca.compradas', n));
  }
  const bloco = R.blocos.find((b) => b.categoria === aba);
  if (bloco && bloco.subtotal && bloco.subtotal.gastos) nums.push(t('cabeca.gasto', fmt(bloco.subtotal.gastos)));
  return '<div class="cabeca-etapa"><span class="cabeca-icone">' + svgIcone(aba) + '</span>' +
    '<div class="cabeca-textos"><p class="cabeca-sobre">' + esc(t('ui.etapa', k + 1, etapas.length)) + ' · ' + esc(t('trilha.criacao')) + '</p>' +
    '<h2>' + esc(etapas[k].rotulo) + '</h2>' +
    '<p class="cabeca-numeros">' + nums.map((x) => '<span>' + esc(x) + '</span>').join('') + '</p></div>' +
    '<div class="cabeca-nav">' + botaoDeEtapa(etapas[k - 1], 'esquerda', 'cabeca.anterior') + botaoDeEtapa(etapas[k + 1], 'direita', 'cabeca.proxima') + '</div></div>';
}

function cartaoDeSaldo() {
  const s = numerosDoSaldo();
  const c = s.c;
  const item = (rotulo, valor, classe) => '<div class="cs-item' + (classe ? ' ' + classe : '') + '"><dt>' + esc(rotulo) + '</dt><dd class="numero">' + esc(valor) + '</dd></div>';
  const devedor = R.resumo.saldoDevedor || 0;
  const alertas = [];
  if (s.erros) alertas.push('<button class="chip-alerta erro" data-a="sub-livro" data-id="avisos" data-foco="chip-erros">' + svgIcone('alerta') + esc(t('topo.erros', s.erros)) + '</button>');
  if (s.nc) alertas.push('<button class="chip-alerta nc" data-a="sub-livro" data-id="avisos" data-foco="chip-nc">' + svgIcone('info') + esc(t('topo.naoConfirmados', s.nc)) + '</button>');
  if (!alertas.length) alertas.push('<span class="chip-alerta ok">' + svgIcone('ok') + esc(t('saldo.semAvisos')) + '</span>');
  return '<section class="cartao-saldo' + (s.negativo ? ' negativo' : '') + '" aria-label="' + esc(t('topo.saldo')) + '">' +
    '<div class="cs-topo"><span class="saldo-rotulo">' + svgIcone('carteira') + esc(t('topo.saldo')) + '</span>' +
    (s.negativo ? '<span class="selo-divida">' + esc(t('topo.divida')) + '</span>' : '') + '</div>' +
    '<div class="cs-valor"><strong class="saldo-valor numero" id="saldo-valor" role="status" aria-live="polite" aria-atomic="true">' + esc(fmt(c.saldoFinal)) + '</strong>' +
    '<span class="cs-delta" id="saldo-delta" aria-hidden="true"></span></div>' +
    '<div class="medidor' + (s.negativo ? ' estourado' : '') + '" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.pct + '" aria-label="' + esc(t('saldo.barra')) + '"><span style="width:' + s.pct + '%"></span></div>' +
    '<p class="cs-legenda"><span>' + esc(s.negativo ? t('saldo.estourado', fmt(-c.saldoFinal)) : t(s.comGanhos ? 'saldo.legendaComGanhos' : 'saldo.legenda', fmt(s.gastoLiquido), fmt(s.total))) + '</span><span class="numero">' + s.pctReal + '%</span></p>' +
    '<dl class="cs-grade">' +
    item(t('topo.budget'), fmt(c.budgetInicial)) +
    item(t('topo.emprestimo'), fmt(c.emprestimo)) +
    (c.regrasDaCasa != null ? item(t('topo.casa'), comSinal(c.regrasDaCasa), c.regrasDaCasa > 0 ? 'bom' : c.regrasDaCasa < 0 ? 'ruim' : '') : '') +
    item(t('topo.gastos'), (c.gastos > 0 ? '−' : '') + fmt(c.gastos), c.gastos > 0 ? 'ruim' : '') +
    item(t('topo.ganhos'), (c.ganhos > 0 ? '+' : '') + fmt(c.ganhos), c.ganhos > 0 ? 'bom' : '') +
    item(t('topo.intensity'), R.resumo.intensity) +
    item(t('topo.dr'), R.resumo.drx ? 'X' : R.resumo.dr) +
    (c.img.gastos > 0 || c.img.ganhos > 0 ? item(t('topo.img'), comSinal(c.img.saldo)) : '') +
    (devedor > 0 ? item(t('saldo.divida'), fmt(devedor), 'ruim') : '') +
    (c.emAndamento && c.emAndamento.n > 0 ? item(t('saldo.emAndamento', c.emAndamento.n), t('cp.previsto', '+' + fmt(c.emAndamento.creditos) + (c.emAndamento.img ? ' + ' + c.emAndamento.img + ' IMG' : ''))) : '') +
    '</dl>' +
    '<div class="cs-alertas">' + alertas.join('') + '</div>' +
    '</section>';
}

// Danger Rating X: qual verba a etapa atual usa e quanto resta dela, para a barra do celular.
const VERBA_DA_ETAPA_DRX = { origens: 'origem', bindings: 'bindingsELures', lures: 'bindingsELures', heritages: 'heritages', 'sanctuaries-e-strongholds': 'sanctuaries' };
export function verbaDaEtapaDrx(resumoDrx, etapa) {
  if (!resumoDrx || !resumoDrx.verbas) return null;
  const chave = VERBA_DA_ETAPA_DRX[etapa] || 'livre';
  const v = resumoDrx.verbas[chave];
  if (!v) return null;
  const nome = t('barra.verba.' + chave);
  if (chave === 'livre') {
    const resta = resumoDrx.livreRestante;
    if (resta < 0) return { chave, classe: 'ruim', texto: t('barra.verbaFalta', nome, fmt(-resta)) };
    return { chave, classe: '', texto: t('barra.verbaResta', nome, fmt(resta), fmt(v.verba)) };
  }
  if (!v.verba) return { chave, classe: 'aviso', texto: t('barra.verbaSem', nome) };
  if (v.daLivre > 0) return { chave, classe: 'aviso', texto: t('barra.verbaAcabou', nome, fmt(v.daLivre)) };
  return { chave, classe: '', texto: t('barra.verbaResta', nome, fmt(v.sobra), fmt(v.verba)) };
}

function renderBarraMovel() {
  const s = numerosDoSaldo();
  const etapas = listaDeAbas();
  const k = busca ? -1 : etapas.findIndex((a) => a.id === aba);
  // As verbas do DR X só valem na criação: com o chargen encerrado, a barra não acompanha mais (pedido do Marcos).
  const verba = E.drx && !E.chargenEncerrado && !busca && k >= 0 ? verbaDaEtapaDrx(R.resumo.drx, aba) : null;
  // Ícone no lugar da palavra (pedido do Marcos, como no Interactive): moedas para o saldo, chama para a Intensity
  // e bilhete para os IMG (Imaginary Tickets), este só quando a build tem IMG ganho ou gasto.
  const img = s.c.img || { gastos: 0, ganhos: 0, saldo: 0 };
  const temImg = img.gastos > 0 || img.ganhos > 0;
  // O nome vai no title e no aria-label do botão.
  const num = (classe, icone, rotulo, valor, extra) => '<span class="bs-num ' + classe + '" title="' + esc(rotulo) + '">' + svgIcone(icone) +
    '<strong class="numero">' + esc(valor) + '</strong>' + (extra || '') + '</span>';
  // No celular a barra de baixo mostra o que se acompanha enquanto monta a build: saldo e Intensity
  // (o DR fica no livro-caixa, pedido do Marcos). No DR X, uma linha mostra a verba da etapa atual.
  return botaoDeEtapa(k > 0 ? etapas[k - 1] : null, 'esquerda', 'cabeca.anterior', 'barra-nav') +
    '<button class="barra-saldo' + (s.negativo ? ' negativo' : '') + '" data-a="abrir-livro" data-foco="abrir-livro" aria-label="' +
    esc(t('saldo.abrir') + '. ' + t('topo.saldo') + ': ' + fmt(s.c.saldoFinal) + '. ' + t('topo.intensity') + ': ' + R.resumo.intensity + '.' +
      (temImg ? ' ' + t('barra.img') + ': ' + fmt(img.saldo) + '.' : '') + (s.c.regrasDaCasa != null ? ' ' + t('topo.casa') + ': ' + comSinal(s.c.regrasDaCasa) + '.' : '') + (verba ? ' ' + verba.texto + '.' : '') + (s.erros ? ' ' + t('topo.erros', s.erros) + '.' : '')) + '">' +
    '<span class="bs-linha">' +
    num('bs-saldo', 'moedas', t('topo.saldo'), fmt(s.c.saldoFinal), '<span class="bs-delta" id="barra-delta"></span>') +
    (s.c.regrasDaCasa != null ? '<span class="bs-casa" title="' + esc(t('topo.casa')) + '">' + esc(t('barra.casa')) + '</span>' : '') +
    num('bs-intensity', 'intensity', t('topo.intensity'), R.resumo.intensity) +
    (temImg ? num('bs-img' + (img.saldo < 0 ? ' negativo' : ''), 'bilhete', t('barra.img'), fmt(img.saldo)) : '') +
    '<span class="bs-abrir" aria-hidden="true">' + svgIcone('caderno') + '</span></span>' +
    (verba ? '<span class="bs-verba' + (verba.classe ? ' ' + verba.classe : '') + '" aria-hidden="true">' + esc(verba.texto) + '</span>' : '') +
    '<span class="mini-medidor' + (s.negativo ? ' estourado' : '') + '" aria-hidden="true"><span style="width:' + s.pct + '%"></span></span>' +
    (s.erros ? '<span class="selo-erros" aria-hidden="true">' + s.erros + '</span>' : '') +
    '</button>' +
    botaoDeEtapa(k >= 0 ? etapas[k + 1] : null, 'direita', 'cabeca.proxima', 'barra-nav');
}

function navegacaoDePassos() {
  const abas = listaDeAbas();
  const k = abas.findIndex((a) => a.id === aba);
  const ant = abas[k - 1];
  const prox = abas[k + 1];
  return '<nav class="passos" aria-label="' + esc(t('passos.rotulo')) + '">' +
    (ant ? '<button class="btn" data-a="aba" data-id="' + esc(ant.id) + '" data-topo="1">← ' + esc(ant.rotulo) + '</button>' : '<span></span>') +
    (prox ? '<button class="btn primario" data-a="aba" data-id="' + esc(prox.id) + '" data-topo="1">' + esc(t('passos.proximo', prox.rotulo)) + ' →</button>'
      : '<button class="btn primario" data-a="sub-livro" data-id="prompt">' + esc(t('passos.exportar')) + ' →</button>') +
    '</nav>';
}

function renderPrincipal() {
  let corpo;
  if (busca) corpo = renderBusca();
  else if (aba === 'contrato') corpo = renderContrato();
  else if (aba === 'intensity') corpo = renderIntensity();
  else if (aba === 'origens') corpo = renderOrigem();
  else if (aba === 'companions') corpo = renderCompanions();
  else if (aba === 'missoes') return renderMissoes();
  else if (aba === 'caderno') return renderCaderno();
  else if (aba === 'meus') return renderMeus();
  else if (aba === 'pessoas') return renderPessoas();
  else if (aba === 'pvp') return renderPvp();
  else if (aba === 'casa') return renderCasa();
  else corpo = renderCategoria(aba);
  return corpo + (busca ? '' : navegacaoDePassos());
}

// ---------------------------------------------------------------------------
// Livro-caixa

function celulaLinha(l) {
  // Nomes que o motor dá às linhas de empréstimo sem descrição (botões Pagar e Passaram 30 dias), no idioma da tela.
  const nomeEm = l.tipo !== 'emprestimo' ? l.nome : l.contrato && l.nome === 'Contract month ' + l.contrato ? t('caderno.mesContratoCurto', l.contrato) : l.mes && l.nome === 'Loan month ' + l.mes ? t('caderno.mesDesc', l.mes) : l.nome === 'Loan payment' ? t('caderno.pagamento') : l.nome;
  let nome = esc(nomeEm);
  if (l.escolha && l.escolha.length) nome += ' <span class="nota">[' + esc(l.escolha.join(', ')) + ']' + ((l.categoria === 'origens' || l.categoria === 'origens-parceiro') && l.obra ? ' · ' + esc(l.obra) : '') + (l.parceiro ? ' · ' + esc(l.parceiro) : '') + '</span>';
  // Escolhas livres no livro: "Primal Element: Fire · Dragon form: …".
  if (l.campos && l.campos.length) nome += ' <span class="nota">' + esc(l.campos.map((c) => c.texto + ': ' + c.valor).join(' · ')) + '</span>';
  if (l.quantidade > 1) nome += ' ×' + l.quantidade;
  if (l.tipo === 'recompra') nome += ' <span class="nota">(' + esc(t('caderno.recompraPontos', l.pontos)) + ')</span>';
  if (l.gratisDe) nome += '<span class="nota">' + esc(t('marca.gratisDe', l.gratisDe)) + '</span>';
  if (l.tipo === 'waifuPerk') nome += '<span class="nota">' + esc(t('wp.nota', l.companion, l.de == null ? '?' : l.de, l.para == null ? '?' : l.para)) + (l.semDevolucao ? ' · ' + esc(t('wp.semDevolucao')) : '') + '</span>';
  for (const d of l.descontos || []) nome += '<span class="nota">' + esc(t('livro.desconto', d.valor, tm(d.motivo))) + '</span>';
  return nome;
}

function renderLivro() {
  const c = R.conferencia;
  let corpo = '';
  if (subLivro === 'livro') {
    corpo += '<table><caption>' + esc(t('livro.intensity')) + '</caption><tbody>';
    for (const l of R.intensity.linhas) corpo += '<tr><td>' + esc(l.nome) + '</td><td class="n">' + esc(comSinal(l.valor)) + '</td></tr>';
    corpo += '<tr class="sub"><td>' + esc(t('livro.conta')) + '</td><td class="n">' + R.intensity.base + ' ' + (R.intensity.soma >= 0 ? '+' : '−') + ' ' + Math.abs(R.intensity.soma) + ' = ' + R.intensity.conta + '</td></tr></tbody></table>';
    if (R.casa && R.casa.mostrar) corpo += tabelaDaCasa();
    for (const b of R.blocos) {
      // O par do DR X é contractor e não custa nada: fica fora da tabela de Companions (está nos Contractors da conta).
      const linhasB = E.drx && b.categoria === 'companions' ? b.linhas.filter((l) => l.entrada !== 'drx') : b.linhas;
      if (!linhasB.length && b.linhas.length) continue;
      corpo += '<table><caption>' + esc(b.titulo) + '</caption><thead><tr><th>' + esc(t('livro.opcao')) + '</th><th class="n">' + esc(t('livro.valor')) + '</th><th class="n">' + esc(t('livro.saldo')) + '</th></tr></thead><tbody>';
      for (const l of linhasB) {
        let valor = '';
        if (b.categoria === 'companions') valor = valorDaLinhaCompanion(l);
        else if (l.tipo === 'waifuPerk') valor = valorDaLinhaWaifuPerk(l);
        else if (l.tipo === 'batalhaPvp') valor = ([l.ganho ? '+' + l.ganho : '', l.aposta ? '−' + l.aposta : ''].filter(Boolean).join(' ') || '0') + (l.resultado !== 'vitoria' ? ' (' + t('pvpd.res.' + l.resultado) + ')' : '');
        else if (l.tipo === 'missao') valor = (l.ganho ? '+' + l.ganho : '0') + (l.ganhoImg ? ' +' + l.ganhoImg + ' IMG' : '') + (l.situacao !== 'concluida' ? ' (' + t('missoes.sit.' + l.situacao) + ')' : '');
        else if (l.tipo === 'emprestimo' && l.mes) valor = l.isento ? '0 (' + t('caderno.semJurosCurto') + ')' : (l.valor ? comSinal(l.valor) : '0') + (l.noEmprestimo ? ' (+' + l.noEmprestimo + ' ' + t('caderno.noEmprestimoCurto') + ')' : '');
        else if (l.tipo === 'emprestimo') valor = comSinal(l.valor);
        else if (l.tipo === 'ajuste') valor = comSinal(l.valor) + (l.img ? ' ' + comSinal(l.img) + ' IMG' : '');
        else valor = [l.custo > 0 ? '−' + l.custo : l.custo < 0 ? '+' + -l.custo : '', l.custoImg > 0 ? '−' + l.custoImg + ' IMG' : l.custoImg < 0 ? '+' + -l.custoImg + ' IMG' : ''].filter(Boolean).join(' ') || '0';
        corpo += '<tr><td>' + celulaLinha(l) + '</td><td class="n' + (l.ganho || l.venda || l.custo < 0 ? ' positivo' : '') + '">' + esc(valor) + '</td><td class="n">' + esc(fmt(l.saldo)) + '</td></tr>';
      }
      if (b.categoria === 'batalhas-pvp') {
        corpo += '<tr class="sub"><td>' + esc(t('livro.subtotal')) + '</td><td class="n">' + esc([b.subtotal.ganhos ? '+' + fmt(b.subtotal.ganhos) : '', b.subtotal.gastos ? '−' + fmt(b.subtotal.gastos) : ''].filter(Boolean).join(' ') || '0') + '</td><td></td></tr>';
      } else if (b.categoria === 'missoes') {
        corpo += '<tr class="sub"><td>' + esc(t('livro.subtotal')) + '</td><td class="n positivo">+' + esc(fmt(b.subtotal.ganhos)) + '</td><td></td></tr>';
      } else if (b.categoria !== 'origens' && b.categoria !== 'emprestimos' && b.categoria !== 'ajustes') {
        corpo += '<tr class="sub"><td>' + esc(t('livro.subtotal')) + '</td><td class="n">' + esc((b.categoria === 'companions' || b.categoria === 'waifu-perks') && b.subtotal.ganhos > 0 ? (b.subtotal.gastos ? '−' + b.subtotal.gastos + ' ' : '') + '+' + b.subtotal.ganhos : b.subtotal.gastos > 0 ? '−' + b.subtotal.gastos : b.subtotal.gastos < 0 ? '+' + -b.subtotal.gastos : '0') + '</td><td></td></tr>';
      }
      corpo += '</tbody></table>';
    }
    corpo +=
      '<dl class="conferencia"><dt>' + esc(t('topo.budget')) + '</dt><dd>' + fmt(c.budgetInicial) + '</dd>' +
      (c.regrasDaCasa != null ? '<dt>' + esc(t('livro.casaConf')) + '</dt><dd>' + esc(comSinal(c.regrasDaCasa)) + '</dd>' : '') +
      '<dt>' + esc(t('topo.emprestimo')) + '</dt><dd>' + fmt(c.emprestimo) + '</dd>' +
      '<dt>' + esc(t('topo.ganhos')) + '</dt><dd>' + (c.ganhos > 0 ? '+' : '') + fmt(c.ganhos) + '</dd>' +
      '<dt>' + esc(t('topo.gastos')) + '</dt><dd>' + (c.gastos > 0 ? '−' : '') + fmt(c.gastos) + '</dd>' +
      '<dt class="final">' + esc(t('livro.saldoFinal')) + '</dt><dd class="final"' + (c.divida ? ' style="color:var(--selo)"' : '') + '>' + fmt(c.saldoFinal) + '</dd>' +
      (c.img.gastos || c.img.ganhos ? '<dt>' + esc(t('livro.imgSaldo')) + '</dt><dd>' + esc(comSinal(c.img.saldo)) + ' IMG</dd>' : '') + '</dl>';
  } else if (subLivro === 'avisos') {
    corpo += renderAvisos();
  } else if (subLivro === 'saves') {
    corpo += renderSalvamentos();
  } else if (subLivro === 'prompt') {
    const texto = buildColarNoIdioma();
    corpo +=
      '<p class="dica">' + esc(t('prompt.dica')) + '</p>' +
      '<div class="linha-botoes"><button class="btn primario" data-a="copiar" data-foco="copiar">' + esc(t('prompt.copiar')) + '</button>' +
      '<button class="btn" data-a="baixar-prompt" data-foco="baixar-prompt">' + esc(t('prompt.baixar')) + '</button></div>' +
      '<p class="mensagem" id="msg-copia" role="status"></p>' +
      '<textarea class="texto-build" readonly id="texto-build" aria-label="' + esc(t('prompt.rotulo')) + '">' + esc(texto) + '</textarea>';
  } else {
    const texto = textoNoIdioma();
    corpo +=
      '<p class="dica">' + esc(t('texto.dica')) + '</p>' +
      '<div class="linha-botoes"><button class="btn primario" data-a="copiar" data-foco="copiar">' + esc(t('texto.copiar')) + '</button>' +
      '<button class="btn" data-a="baixar" data-foco="baixar">' + esc(t('texto.baixar')) + '</button></div>' +
      '<p class="mensagem" id="msg-copia" role="status"></p>' +
      '<textarea class="texto-build" readonly id="texto-build" aria-label="' + esc(t('texto.rotulo')) + '">' + esc(texto) + '</textarea>' +
      '<h2 style="font-size:1.05rem;margin-top:18px">' + esc(t('importar.titulo')) + '</h2><p class="dica">' + esc(t('importar.dica')) + '</p>' +
      '<textarea class="texto-build" style="min-height:8rem" id="texto-importar" aria-label="' + esc(t('importar.rotulo')) + '"></textarea>' +
      '<div class="linha-botoes"><button class="btn primario" data-a="importar" data-foco="importar">' + esc(t('importar.botao')) + '</button>' +
      '<label class="btn" style="display:inline-flex;align-items:center">' + esc(t('importar.arquivo')) + '<input type="file" accept=".txt,text/plain" data-a="arquivo" class="visualmente-oculto"></label></div>' +
      (mensagemImportacao ? '<div class="mensagem' + (mensagemImportacao.erro ? ' erro' : '') + '" role="status">' + mensagemImportacao.textos.map((x) => '<p style="margin:2px 0">' + esc(x) + '</p>').join('') + '</div>' : '');
  }
  const nAv = R.avisos.length;
  return (
    '<div class="livro-cabeca"><span class="puxador" aria-hidden="true"></span><h2>' + esc(t('topo.livro')) + '</h2><button class="btn mini" data-a="fechar-livro" data-foco="fechar-livro">' + svgIcone('fechar') + esc(t('livro.fechar')) + '</button></div>' +
    cartaoDeSaldo() +
    '<div class="livro-abas" role="tablist" aria-label="' + esc(t('topo.livro')) + '">' +
    [['livro', t('livro.aba.livro')], ['avisos', t('livro.aba.avisos') + (nAv ? ' (' + nAv + ')' : '')], ['prompt', t('livro.aba.prompt')], ['texto', t('livro.aba.texto')], ['saves', t('livro.aba.saves') + (salvamentos.length ? ' (' + salvamentos.length + ')' : '')]]
      .map(([id, rot]) => '<button class="aba" role="tab" data-a="sub-livro" data-id="' + id + '" data-foco="sub:' + id + '" aria-selected="' + (subLivro === id) + '">' + esc(rot) + '</button>')
      .join('') +
    '</div><div class="livro-corpo" tabindex="0" aria-label="' + esc(t('topo.livro')) + '">' + corpo + '</div>'
  );
}

function dataLegivel(isoData) {
  try {
    return new Date(isoData).toLocaleString(idiomaAtual(), { dateStyle: 'medium', timeStyle: 'short' });
  } catch (e) {
    return isoData;
  }
}

let codigoGerado = '';
let mensagemCodigo = null; // { erro, texto }

async function exportarCodigo() {
  try {
    codigoGerado = await codigoDaBuild(E);
  } catch (err) {
    mensagemCodigo = { erro: true, texto: t('codigo.falhou') };
    renderizarTudo();
    return;
  }
  mensagemCodigo = null;
  renderizarTudo();
  const ok = () => { mensagemCodigo = { erro: false, texto: t('codigo.copiado') }; renderizarTudo(); };
  const manual = () => {
    mensagemCodigo = { erro: false, texto: t('codigo.copieManual') };
    renderizarTudo();
    const ta = $('#codigo-gerado');
    if (ta) { ta.focus(); ta.select(); }
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(codigoGerado).then(ok, manual);
  else manual();
}

async function importarCodigo() {
  const campo = $('#codigo-importar');
  const txt = campo ? campo.value : '';
  if (!txt.trim()) { mensagemCodigo = { erro: true, texto: t('codigo.vazio') }; renderizarTudo(); return; }
  if (pareceCodigoDosMeus(txt)) { mensagemCodigo = { erro: true, texto: t('codigo.ehPersonagens') }; renderizarTudo(); const c = $('#codigo-importar'); if (c) c.value = txt; return; }
  if (!pareceCodigoDaBuild(txt)) {
    // Também aceita o texto wcb/1 ou o do Interactive.
    importar(txt);
    mensagemCodigo = mensagemImportacao ? { erro: mensagemImportacao.erro, texto: mensagemImportacao.textos.join(' ') } : null;
    renderizarTudo();
    return;
  }
  try {
    const novo = normalizarEstado(await lerCodigoDaBuild(txt));
    aplicar((e) => { for (const k of Object.keys(e)) delete e[k]; Object.assign(e, novo); });
    codigoGerado = '';
    mensagemCodigo = { erro: false, texto: t('codigo.importado') };
  } catch (err) {
    mensagemCodigo = { erro: true, texto: err instanceof ErroDeBackup ? err.message : t('codigo.falhou') };
  }
  renderizarTudo();
  const c = $('#codigo-importar');
  if (c && mensagemCodigo.erro) c.value = txt;
}

// Aba Salvamentos: conta Google (se houver), a build aberta, a lista de builds e, recolhidos, o código e o backup.
let buscaSaves = ''; // filtro da lista de builds
let extrasSavesAbertos = false; // seção "Sem conta: código e backup" aberta

function quandoESonde(s) {
  const quando = dataLegivel(revDoSave(s));
  return s.editadoPor ? t('saves.mudouEm', s.editadoPor, quando) : quando;
}

function filtrarSaves(lista) {
  const q = semAcento(buscaSaves.trim().toLowerCase());
  if (!q) return lista;
  return lista.filter((s) => {
    const r = s.resumo || {};
    return [s.nome, r.contractor, r.mundo].some((x) => x && semAcento(String(x).toLowerCase()).includes(q));
  });
}

function cartoesDeSaves() {
  const lista = filtrarSaves(salvamentos);
  if (!salvamentos.length) return '<p class="vazio">' + esc(t('saves.vazio')) + '</p>';
  if (!lista.length) return '<p class="vazio">' + esc(t('saves.nenhumaAchada')) + '</p>';
  return lista
    .map((s) => {
      const r = s.resumo || {};
      const fatos = [r.contractor, r.mundo, r.intensity != null ? t('topo.intensity') + ' ' + r.intensity : '', r.saldo != null ? t('topo.saldo') + ' ' + fmt(r.saldo) : ''].filter(Boolean).join(' · ');
      const apagando = confirmandoApagar === s.id;
      const usa = saveEmUso === s.id;
      const idA = esc(s.id);
      const botao = (acao, rotulo, classe) => '<button class="btn mini' + (classe ? ' ' + classe : '') + '" data-a="' + acao + '" data-id="' + idA + '" data-foco="' + acao + ':' + idA + '">' + esc(rotulo) + '</button>';
      let controles;
      if (renomeando === s.id) {
        controles = botao('save-renomear-ok', t('saves.renomearOk'), 'primario') + '<button class="btn mini" data-a="save-renomear" data-id="' + idA + '">' + esc(t('cp.cancelar')) + '</button>';
      } else if (apagando) {
        controles = botao('save-apagar-sim', t('saves.apagarSim'), 'perigo') + '<button class="btn mini" data-a="save-apagar-nao" data-foco="save-apagar-nao">' + esc(t('saves.apagarNao')) + '</button>';
      } else {
        controles =
          (usa ? '' : botao('save-carregar', t('saves.abrir'), 'primario')) +
          botao('save-renomear', t('saves.renomear')) +
          botao('save-duplicar', t('saves.duplicar')) +
          botao('save-baixar', t('saves.baixar')) +
          botao('save-apagar', t('saves.apagar'), 'perigo');
      }
      return (
        '<article class="opcao cartao-save' + (usa ? ' em-uso' : '') + '"><div class="opcao-cabeca">' +
        (renomeando === s.id
          ? '<label class="campo largo">' + esc(t('saves.novoNome')) + '<input type="text" id="save-renome" maxlength="80" value="' + esc(s.nome) + '"></label>'
          : '<h3>' + esc(s.nome) + '</h3>') +
        (usa ? '<span class="ficha bom">' + esc(t('saves.emUso')) + '</span>' : '') + '</div>' +
        (fatos ? '<p class="resumo">' + esc(fatos) + '</p>' : '') +
        '<p class="dica">' + esc(quandoESonde(s)) + '</p>' +
        '<div class="controles">' + controles + '</div></article>'
      );
    })
    .join('');
}

function renderBuildAberta() {
  const emUso = saveEmUso ? acharSalvamento(salvamentos, saveEmUso) : null;
  const mudou = temMudancaNaoSalva();
  const auto = nuvemDisponivel() && nuvem.ligado;
  const campoNome = '<div class="formulario"><label class="campo largo">' + esc(t('saves.nome')) + '<input type="text" id="save-nome" maxlength="80" placeholder="' + esc(t('saves.nomePlaceholder')) + '"></label></div>';
  if (!emUso) {
    return (
      '<section class="secao-saves secao-aberta' + (mudou ? ' pendente' : '') + '"><h2>' + esc(t('saves.abertaTitulo')) + '</h2>' +
      '<p class="dica">' + esc(t(auto ? 'saves.abertaSemNomeConta' : 'saves.abertaSemNome')) + '</p>' + campoNome +
      '<div class="linha-botoes"><button class="btn primario" data-a="save-criar" data-foco="save-criar">' + esc(t('saves.salvarComNome')) + '</button></div></section>'
    );
  }
  const estado = auto ? (mudou ? t('saves.autoSalvando') : t('saves.autoOk')) : mudou ? t('saves.naoSalvoLongo') : t('saves.tudoSalvo');
  return (
    '<section class="secao-saves secao-aberta' + (mudou && !auto ? ' pendente' : '') + '"><h2>' + esc(t('saves.abertaTitulo')) + '</h2>' +
    '<p class="nome-aberta">' + svgIcone('salvar') + ' <b>' + esc(emUso.nome) + '</b></p>' +
    '<p class="dica" id="estado-aberta">' + esc(estado) + ' ' + esc(t('saves.ultimaMudanca', quandoESonde(emUso))) + '</p>' +
    '<div class="linha-botoes">' +
    (auto ? '' : '<button class="btn primario" data-a="save-atualizar" data-id="' + esc(emUso.id) + '" data-foco="save-atualizar:' + esc(emUso.id) + '"' + (mudou ? '' : ' disabled') + '>' + esc(t('saves.salvarAgora')) + '</button>') +
    '<button class="btn" data-a="save-desvincular" data-foco="save-desvincular">' + esc(t('saves.desvincular')) + '</button></div>' +
    '<details class="salvar-como"><summary>' + esc(t('saves.salvarComoNova')) + '</summary>' + campoNome +
    '<div class="linha-botoes"><button class="btn" data-a="save-criar" data-foco="save-criar">' + esc(t('saves.salvar')) + '</button></div></details></section>'
  );
}

function renderSalvamentos() {
  const mensagem = mensagemSaves ? '<div class="mensagem' + (mensagemSaves.erro ? ' erro' : '') + '" role="status">' + mensagemSaves.textos.map((x) => '<p style="margin:2px 0">' + esc(x) + '</p>').join('') + '</div>' : '';
  const busca = salvamentos.length > 5
    ? '<label class="campo largo busca-saves">' + esc(t('saves.buscar')) + '<input type="search" id="save-busca" value="' + esc(buscaSaves) + '" autocomplete="off"></label>'
    : '';
  const extrasAbertos = extrasSavesAbertos || !!codigoGerado || !!mensagemCodigo;
  return (
    renderNuvem() +
    renderBuildAberta() + mensagem +
    '<section class="secao-saves"><h2>' + esc(t('saves.lista')) + (salvamentos.length ? ' <span class="contagem">' + salvamentos.length + '</span>' : '') + '</h2>' + busca +
    '<div class="opcoes" id="lista-saves">' + cartoesDeSaves() + '</div></section>' +
    '<section class="secao-saves secao-extras"><button class="btn sanfona" data-a="saves-extras" data-foco="saves-extras" aria-expanded="' + (extrasAbertos ? 'true' : 'false') + '">' + svgIcone(extrasAbertos ? 'esquerda' : 'direita') + ' ' + esc(t('saves.semConta')) + '</button>' +
    (extrasAbertos
      ? '<div class="extras-saves"><p class="dica">' + esc(t('saves.dica')) + '</p>' +
        '<h3>' + esc(t('codigo.titulo')) + '</h3><p class="dica">' + esc(t('codigo.dica')) + '</p>' +
        '<div class="linha-botoes"><button class="btn primario" data-a="codigo-exportar" data-foco="codigo-exportar">' + esc(t('codigo.exportar')) + '</button></div>' +
        (codigoGerado ? '<textarea class="texto-build codigo-build" readonly id="codigo-gerado" aria-label="' + esc(t('codigo.gerado')) + '">' + esc(codigoGerado) + '</textarea><p class="dica">' + esc(t('codigo.tamanho', codigoGerado.length)) + '</p>' : '') +
        '<label class="campo largo" style="display:flex;margin-top:10px">' + esc(t('codigo.colarRotulo')) + '<textarea class="texto-build codigo-build" id="codigo-importar" placeholder="WCB1.…"></textarea></label>' +
        '<div class="linha-botoes"><button class="btn primario" data-a="codigo-importar" data-foco="codigo-importar">' + esc(t('codigo.importar')) + '</button>' +
        '<button class="btn" data-a="codigo-colar" data-foco="codigo-colar">' + esc(t('codigo.colar')) + '</button></div>' +
        (mensagemCodigo ? '<div class="mensagem' + (mensagemCodigo.erro ? ' erro' : '') + '" role="status"><p style="margin:2px 0">' + esc(mensagemCodigo.texto) + '</p></div>' : '') +
        '<h3>' + esc(t('saves.backupTitulo')) + '</h3><p class="dica">' + esc(t('saves.backupDica')) + '</p>' +
        '<div class="linha-botoes"><button class="btn" data-a="backup-baixar" data-foco="backup-baixar">' + esc(t('saves.backupBaixar')) + '</button>' +
        '<label class="btn" style="display:inline-flex;align-items:center">' + esc(t('saves.backupCarregar')) + '<input type="file" accept=".json,application/json" data-a="backup-arquivo" class="visualmente-oculto"></label></div></div>'
      : '') +
    '</section>'
  );
}

function renderAvisos() {
  const casa = avisosDaCasaNoPainel();
  if (!R.avisos.length) return casa || '<div class="vazio">' + svgIcone('ok', 'ico-grande') + '<p>' + esc(t('avisos.nenhum')) + '</p></div>';
  const cls = { ERRO: 'ERRO', 'NÃO CONFIRMADO': 'NC', 'NÃO IMPLEMENTADA': 'NI', AVISO: '' };
  const ico = { ERRO: 'alerta', 'NÃO CONFIRMADO': 'info', 'NÃO IMPLEMENTADA': 'info', AVISO: 'info' };
  return '<ul class="avisos">' + R.avisos.map((a) => '<li class="' + cls[a.etiqueta] + '">' + svgIcone(ico[a.etiqueta] || 'info') + '<div><b>' + esc(t('etiqueta.' + a.etiqueta)) + '</b> ' + esc(tm(a.texto)) + '</div></li>').join('') + '</ul>' + casa;
}

// ---------------------------------------------------------------------------
// Renderização geral

// No celular a folha do livro-caixa rola inteira. Ao trocar de aba com a folha já rolada para baixo,
// a aba nova começa do topo do conteúdo, logo abaixo das abas presas.
function voltarAoComecoDaAba() {
  const folha = $('#livro');
  const corpo = $('.livro-corpo');
  if (!folha || !corpo || folha.scrollHeight <= folha.clientHeight) return;
  const presos = ($('.livro-cabeca') ? $('.livro-cabeca').offsetHeight : 0) + ($('.livro-abas') ? $('.livro-abas').offsetHeight : 0);
  const inicio = Math.max(0, corpo.offsetTop - presos);
  if (folha.scrollTop > inicio) folha.scrollTop = inicio;
}

function renderizarTudo() {
  const foco = doc.activeElement && doc.activeElement.getAttribute ? doc.activeElement.getAttribute('data-foco') : null;
  const topo = $('#topo');
  const principal = $('#conteudo');
  const livro = $('#livro');
  const y = window.scrollY;
  const rolagemLivro = $('.livro-corpo') ? $('.livro-corpo').scrollTop : 0;
  const rolagemFolha = livro ? livro.scrollTop : 0; // no celular quem rola é a folha inteira
  topo.innerHTML = renderTopo();
  desenharNavegacao();
  principal.innerHTML = renderPrincipal();
  livro.innerHTML = renderLivro();
  const corpoLivro = $('.livro-corpo');
  if (corpoLivro) corpoLivro.scrollTop = rolagemLivro;
  livro.scrollTop = rolagemFolha;
  if (subLivroDesenhado !== null && subLivroDesenhado !== subLivro) voltarAoComecoDaAba();
  subLivroDesenhado = subLivro;
  const modo = $('#modo-texto');
  if (modo) {
    modo.hidden = !temTextosCompletos();
    const rotuloModo = prefs.texto === 'completo' ? t('texto.soResumos') : t('texto.textoCompleto');
    modo.innerHTML = svgIcone('linhas') + '<span class="rot">' + esc(rotuloModo) + '</span>';
    modo.title = rotuloModo;
    modo.setAttribute('aria-label', rotuloModo);
    modo.setAttribute('aria-pressed', prefs.texto === 'completo' ? 'false' : 'true');
  }
  livro.classList.toggle('aberto', livroAberto);
  doc.body.classList.toggle('livro-aberto', livroAberto);
  const fundo = $('#fundo-livro');
  if (fundo) fundo.hidden = !livroAberto;
  // Transição curta ao trocar de etapa, diferença do saldo e destaque do cartão que mudou.
  const chaveAba = busca ? 'busca' : aba;
  if (abaDesenhada !== null && abaDesenhada !== chaveAba) {
    principal.classList.remove('entrando');
    void principal.offsetWidth;
    principal.classList.add('entrando');
  }
  abaDesenhada = chaveAba;
  const saldo = R.conferencia.saldoFinal;
  if (saldoMostrado !== null && saldo !== saldoMostrado) {
    const d = $('#saldo-delta');
    if (d) {
      d.textContent = comSinal(saldo - saldoMostrado);
      d.className = 'cs-delta mostrar ' + (saldo > saldoMostrado ? 'sobe' : 'desce');
    }
    const b = $('#barra-delta');
    if (b) {
      b.textContent = comSinal(saldo - saldoMostrado);
      b.className = 'bs-delta mostrar ' + (saldo > saldoMostrado ? 'sobe' : 'desce');
    }
  }
  saldoMostrado = saldo;
  // Intensity mudou: o número da barra do celular pisca para chamar o olho.
  const intensity = R.resumo.intensity;
  if (intensityMostrada !== null && intensity !== intensityMostrada) {
    const it = $('.barra-saldo .bs-intensity');
    if (it) it.classList.add('mudou');
  }
  intensityMostrada = intensity;
  destaqueOpcao = null;
  if (foco) {
    const el = doc.querySelector('[data-foco="' + foco.replace(/"/g, '\\"') + '"]');
    if (el && !el.disabled) el.focus({ preventScroll: true });
  }
  window.scrollTo(0, y);
  sincronizarEndereco(false);
  if (versaoSite.nova && versaoSite.idioma !== idiomaAtual()) desenharFaixaDeVersao(); // trocou o idioma
}

// Trilha de etapas, cabeçalho da etapa e barra do celular: mudam juntos com a aba e com a busca.
function desenharNavegacao() {
  $('#abas').innerHTML = renderAbas();
  $('#cabeca').innerHTML = renderCabeca();
  const barra = $('#barra-movel');
  if (barra) barra.innerHTML = renderBarraMovel();
  const limpar = $('#busca-limpar');
  if (limpar) limpar.hidden = !busca;
  // Quando a trilha vira faixa horizontal, a etapa atual fica à vista.
  const trilha = $('.trilha');
  const ativa = trilha && trilha.querySelector('[aria-selected="true"]');
  if (trilha && ativa && trilha.scrollWidth > trilha.clientWidth + 1) {
    trilha.scrollLeft = Math.max(0, ativa.offsetLeft - (trilha.clientWidth - ativa.offsetWidth) / 2);
  }
}

function rodapeHtml() {
  const link = (url, texto) => '<a href="' + url + '" target="_blank" rel="noopener">' + esc(texto) + '</a>';
  return '<footer class="rodape">' +
    '<p>' + esc(t('rodape.feito')) + ' <span class="coracao" role="img" aria-label="' + esc(t('rodape.amor')) + '">❤️</span> ' + esc(t('rodape.por')) + ' ' +
    link('https://github.com/MrMarkinBoladao', 'MrMarkinBoladao') + '</p>' +
    '<p class="nota">' + link('https://github.com/MrMarkinBoladao/WaifuCatalogBuilder', t('rodape.codigo')) + ' · ' +
    esc(t('rodape.regras')) + ' ' + link('https://docs.google.com/document/d/1ILzH_MYYTsS40Dx4YnnqbGiFaHiqVRZD-yJBEz4CnEg/edit', 'Main Sourcebook') + ' · ' +
    esc(t('rodape.personagens')) + ' · ' + esc(t('rodape.fa')) + '</p>' +
    '<p class="nota pequena">' + esc(t('rodape.aviso')) + '</p>' +
    '</footer>';
}

function montarEstrutura() {
  const app = $('#app');
  app.innerHTML =
    '<a class="pular" href="#conteudo">' + esc(t('ui.pular')) + '</a>' +
    '<header class="topo" id="topo"></header>' +
    '<div id="abas" class="coluna-trilha"></div>' +
    '<main class="principal" id="principal">' +
    '<div id="cabeca"></div>' +
    '<div class="busca" role="search">' +
    '<div class="busca-campo">' + svgIcone('busca') +
    '<input type="search" id="busca" placeholder="' + esc(t('busca.placeholder')) + '" aria-label="' + esc(t('busca.rotulo')) + '" autocomplete="off">' +
    '<button class="btn icone busca-limpar" id="busca-limpar" data-a="limpar-busca" data-foco="limpar-busca" hidden aria-label="' + esc(t('busca.limpar')) + '" title="' + esc(t('busca.limpar')) + ' (Esc)">' + svgIcone('fechar') + '</button></div>' +
    '<button class="btn" id="modo-texto" data-a="modo-texto"></button></div>' +
    '<div id="conteudo" tabindex="-1"></div>' +
    rodapeHtml() +
    '</main>' +
    '<div class="fundo-livro" id="fundo-livro" hidden data-a="fechar-livro"></div>' +
    '<aside class="livro" id="livro" aria-label="' + esc(t('topo.livro')) + '"></aside>' +
    '<nav class="barra-movel" id="barra-movel" aria-label="' + esc(t('passos.rotulo')) + '"></nav>';
}

// ---------------------------------------------------------------------------
// Ações

function adicionarCompra(id, valor) {
  const op = IX.porId.get(id);
  if (!op) return;
  if (bloqueioDeIntensity(id) && !brindesPorId().has(id)) return; // a Intensity marcada tira a opção da loja
  // Compra pela lista: o valor tem que ser um da lista da opção.
  const v = valor && op.escolha && (op.escolha.opcoes || []).find((o) => normalizarNome(o.valor) === normalizarNome(valor));
  destaqueOpcao = id;
  const troca = trocaDeBinding(op);
  aplicar((e) => {
    const c = { id };
    if (op.compraPorPessoa && (id === ID_TEMPLATE_I || id === ID_TEMPLATE_II)) c.pessoa = 'contractor';
    if (op.escolha && op.escolha.tipo === 'lista' && !op.escolha.multipla) c.escolha = v ? v.valor : '';
    if (troca) {
      // Uma binding por vez: a antiga e as expansões dela saem; depois do chargen, voltam por 80% do que foi pago.
      e.compras = troca.compras.filter((x) => x.id !== id);
      if (troca.perda > 0 || troca.perdaImg > 0) {
        const aj = { descricao: t('bind.ajuste', nomesDaTroca(troca.sai), op.nome, fmt(troca.pago), fmt(troca.volta)), valor: -troca.perda };
        if (troca.perdaImg > 0) aj.img = -troca.perdaImg;
        e.ajustes.push(aj);
      }
    }
    e.compras.push(c);
  });
  if (troca) {
    let msg = troca.depoisDoChargen && troca.pago > 0
      ? t('toast.bindingTrocadaDevolucao', op.nome, nomesDaTroca(troca.saem), fmt(troca.volta), fmt(troca.pago))
      : t('toast.bindingTrocada', op.nome, nomesDaTroca(troca.saem));
    if (troca.perdemRequisito.length) msg += ' ' + t('toast.bindingSemRequisito', troca.perdemRequisito.map(tm).join(', '));
    avisarNoTopo(msg);
    return;
  }
  avisarNoTopo(t('toast.adicionado', v ? op.nome + ' (' + tm(v.valor) + ')' : op.nome));
}

function nomesDaTroca(lista) {
  return (lista || []).map((x) => tm(x.nome)).join(', ');
}

function copiar() {
  const ta = $('#texto-build');
  const msg = $('#msg-copia');
  const texto = ta ? ta.value : '';
  const ok = () => {
    if (msg) msg.textContent = t('texto.copiado');
  };
  const falha = () => {
    if (ta) {
      ta.focus();
      ta.select();
    }
    if (msg) msg.textContent = t('texto.copiarFalhou');
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, falha);
  else falha();
}

// Copia a build no formato do Interactive direto do topo, sem abrir o livro.
function copiarBuildDoTopo() {
  const msg = () => $('#msg-topo');
  const aviso = (txt) => {
    const m = msg();
    if (m) m.textContent = txt;
    setTimeout(() => { const n = msg(); if (n) n.textContent = ''; }, 2500);
  };
  const texto = buildColarNoIdioma();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(() => aviso(t('texto.copiado')), () => { subLivro = 'prompt'; livroAberto = true; renderizarTudo(); });
  } else {
    subLivro = 'prompt';
    livroAberto = true;
    renderizarTudo();
  }
}

function baixar(nome, texto, tipo) {
  const blob = new Blob([texto], { type: (tipo || 'text/plain') + ';charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = nome;
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function nomeDeArquivo() {
  const base = (E.contractor || 'build').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'build';
  return 'waifu-catalog-' + base.toLowerCase() + '.txt';
}

function importarInteractive(texto) {
  const r = importarDoInteractive(texto, D);
  if (r.erro) {
    mensagemImportacao = { erro: true, textos: [t('interactive.vazio')] };
    renderizarTudo();
    return;
  }
  aplicar((e) => {
    const novo = normalizarEstado(r.estado);
    for (const k of Object.keys(e)) delete e[k];
    Object.assign(e, novo);
  });
  const textos = [t('interactive.ok', r.trazidas.length)];
  textos.push(t('interactive.dr'));
  if (r.avisos.includes('extra')) textos.push(t('interactive.extra'));
  if (r.fora.length) {
    textos.push(t('interactive.fora', r.fora.length));
    const daCasa = r.fora.filter((f) => f.motivo === 'casa');
    for (const f of r.fora) if (f.motivo !== 'casa') textos.push('• ' + f.secao + ': ' + f.texto);
    // A seção das regras da casa fica de fora inteira: uma linha só, e elas se ligam de novo na aba delas.
    if (daCasa.length) textos.push('• ' + t('interactive.foraCasa', daCasa.length));
  }
  mensagemImportacao = { erro: false, textos };
  renderizarTudo();
}

// A build para colar e o texto completo no idioma do site. Os salvamentos guardam sempre o texto em português.
function buildColarNoIdioma() {
  return gerarBuildColar(R, { idioma: idiomaAtual(), tm, tmExato });
}
function textoNoIdioma() {
  return renderizar(R, D, { idioma: idiomaAtual() });
}

function importar(texto) {
  if (pareceTextoDoInteractive(texto)) return importarInteractive(texto);
  try {
    const r = importarEConferir(texto, D);
    aplicar((e) => {
      const novo = normalizarEstado(r.estado);
      for (const k of Object.keys(e)) delete e[k];
      Object.assign(e, novo);
    });
    mensagemImportacao = { erro: false, textos: [t('importar.ok')].concat(r.avisos.map((a) => tm(a.texto))) };
  } catch (err) {
    mensagemImportacao = { erro: true, textos: [err instanceof ErroDeImportacao ? tm(err.message) : t('importar.falhou')] };
  }
  renderizarTudo();
}

// Toda mudança nos salvamentos feita aqui também vai para a conta Google, se a pessoa entrou.
function guardarSalvamentos(daNuvem) {
  const ok = gravarLocal(CHAVE_SALVAMENTOS, guardarLista(salvamentos));
  if (!daNuvem) nuvemMudou();
  return ok;
}

function resumoDoSave() {
  const mundoAtual = R.resumo.mundoAtual ? R.resumo.mundoAtual.mundo : E.mundo;
  return { contractor: E.contractor || '', mundo: mundoAtual || '', intensity: R.resumo.intensity, saldo: R.conferencia.saldoFinal };
}

function definirSaveEmUso(id) {
  saveEmUso = id || null;
  if (saveEmUso) gravarLocal(CHAVE_SAVE_EM_USO, saveEmUso);
  else { try { window.localStorage.removeItem(CHAVE_SAVE_EM_USO); } catch (e) { /* sem armazenamento */ } }
}

// A build mudou desde a última vez que foi salva (ou carregada)?
function temMudancaNaoSalva() {
  const s = saveEmUso ? acharSalvamento(salvamentos, saveEmUso) : null;
  if (s) return s.texto !== renderizar(R, D);
  return !!(E.compras.length || E.intensity.length || E.companions.length || E.origem || E.origemParceiro || (E.equipe || []).length || E.missoes.length);
}

function avisarNoTopo(txt) {
  const m = $('#msg-topo');
  if (m) m.textContent = txt;
  setTimeout(() => { const n = $('#msg-topo'); if (n && n.textContent === txt) n.textContent = ''; }, 3500);
}

function criarVersao(nomeDado) {
  const campo = $('#save-nome');
  const nome = nomeDado != null ? nomeDado : campo ? campo.value : '';
  try {
    salvamentos = criarSalvamento(salvamentos, { nome, texto: renderizar(R, D), resumo: resumoDoSave(), foto: E.foto || undefined, aparelho: nomeDoAparelho() });
    definirSaveEmUso(salvamentos[0].id);
    mensagemSaves = guardarSalvamentos() ? { erro: false, textos: [t('saves.salvoComo', salvamentos[0].nome)] } : { erro: true, textos: [t('saves.naoGuardou')] };
  } catch (err) {
    mensagemSaves = { erro: true, textos: [err instanceof ErroDeBackup ? err.message : t('saves.falhou')] };
  }
  renderizarTudo();
  return !mensagemSaves.erro;
}

// Grava a build atual no salvamento em uso.
function atualizarVersao(id) {
  try {
    guardarVersaoDeOutroAparelho(id);
    salvamentos = atualizarSalvamento(salvamentos, id, { texto: renderizar(R, D), resumo: resumoDoSave(), foto: E.foto || undefined, aparelho: nomeDoAparelho() });
    const s = acharSalvamento(salvamentos, id);
    mensagemSaves = guardarSalvamentos() ? { erro: false, textos: [t('saves.atualizado', s.nome)] } : { erro: true, textos: [t('saves.naoGuardou')] };
  } catch (err) {
    mensagemSaves = { erro: true, textos: [err instanceof ErroDeBackup ? err.message : t('saves.falhou')] };
  }
  renderizarTudo();
  return !mensagemSaves.erro;
}

// Botão Salvar do topo: grava por cima do salvamento em uso, ou cria um novo se não houver.
function salvarDoTopo() {
  const s = saveEmUso ? acharSalvamento(salvamentos, saveEmUso) : null;
  if (s) {
    if (!temMudancaNaoSalva()) { avisarNoTopo(t('saves.semMudanca', s.nome)); return; }
    if (atualizarVersao(s.id)) avisarNoTopo(t('saves.atualizado', s.nome));
    else { subLivro = 'saves'; livroAberto = true; renderizarTudo(); }
  } else if (criarVersao('')) avisarNoTopo(t('saves.salvoComo', salvamentos[0].nome));
  else { subLivro = 'saves'; livroAberto = true; renderizarTudo(); }
}

function carregarVersao(id) {
  const s = acharSalvamento(salvamentos, id);
  if (!s) return;
  try {
    const r = importarEConferir(s.texto, D);
    aplicar((e) => {
      const novo = normalizarEstado(r.estado);
      if (s.foto) novo.foto = s.foto;
      for (const k of Object.keys(e)) delete e[k];
      Object.assign(e, novo);
    });
    definirSaveEmUso(s.id);
    if (nuvem.emUsoMudouFora === s.id) nuvem.emUsoMudouFora = null;
    mensagemSaves = { erro: false, textos: [t('saves.carregado', s.nome)].concat(r.avisos.map((a) => tm(a.texto))) };
  } catch (err) {
    mensagemSaves = { erro: true, textos: [err instanceof ErroDeImportacao ? tm(err.message) : t('importar.falhou')] };
  }
  renderizarTudo();
}

function baixarBackup() {
  const json = montarBackup({ salvamentos, rascunho: renderizar(R, D), idioma: idiomaAtual(), meus }, VERSAO_BUILDER);
  baixar(nomeDeArquivoDoBackup(), json, 'application/json');
}

function carregarBackup(texto) {
  try {
    const b = lerBackup(texto);
    if (b.meus.length) {
      meus = mesclarMeus(meus, b.meus.map(registroMeu).filter(Boolean)).lista;
      gravarMeus();
    }
    let lista = salvamentos;
    let novos = 0;
    const m = mesclarSalvamentos(lista, b.salvamentos);
    lista = m.lista;
    novos += m.novos;
    if (b.rascunho && !lista.some((s) => s.texto === b.rascunho)) {
      const agora = new Date();
      const resumoRascunho = { contractor: '' };
      lista = criarSalvamento(lista, { nome: t('saves.rascunhoDoBackup', dataLegivel(agora.toISOString())), texto: b.rascunho, resumo: resumoRascunho }, agora);
      novos += 1;
    }
    salvamentos = lista;
    const textos = [t('saves.backupLido', novos)];
    if (b.descartados.length) textos.push(t('saves.descartados', b.descartados.join(', ')));
    if (!guardarSalvamentos()) textos.push(t('saves.naoGuardou'));
    mensagemSaves = { erro: false, textos };
  } catch (err) {
    mensagemSaves = { erro: true, textos: [err instanceof ErroDeBackup ? err.message : t('saves.falhou')] };
  }
  renderizarTudo();
}

function lerCompanionDoForm() {
  const g = (id) => ($('#' + id) ? $('#' + id).value.trim() : '');
  const papel = g('cp-entrada') === 'drx' ? 'contractor' : g('cp-papel') === 'contractor' ? 'companion' : g('cp-papel');
  return {
    nome: g('cp-nome'), obra: g('cp-obra'), tier: g('cp-tier'), entrada: g('cp-entrada'), papel,
    // Com o campo do mestre escondido (papel sem mestre, ou o par do DR X), o mestre não é gravado.
    de: g('cp-entrada') === 'drx' || !$('#cp-de-campo') || $('#cp-de-campo').hidden ? '' : mestreDoForm(), estado: g('cp-estado'), perk: g('cp-perk'),
  };
}

function aoClicar(ev) {
  if (menuIdioma && !ev.target.closest('.idioma')) { menuIdioma = false; renderizarTudo(); }
  const el = ev.target.closest('[data-a]');
  if (!el) return;
  const a = el.getAttribute('data-a');
  const id = el.getAttribute('data-id');
  const i = el.hasAttribute('data-i') ? parseInt(el.getAttribute('data-i'), 10) : null;
  if (/^casa-/.test(a) && aoClicarCasa(a, el)) return;
  switch (a) {
    case 'ir-requisito': ev.preventDefault(); irParaOpcao(id); break;
    case 'ganho-abrir': {
      const de = el.getAttribute('data-de');
      aba = de === 'missao' ? 'missoes' : 'pvp';
      busca = ''; $('#busca').value = ''; companionEmEdicao = null; companionGanhaEmEdicao = null;
      if (de === 'missao') { abrirEditorDeMissao(i); mensagemItemMissao = ''; } else { pvpVista = 'diario'; abrirEditorDeBatalha(i); }
      renderizarTudo();
      window.scrollTo(0, 0);
      break;
    }
    case 'aba': aba = id; busca = ''; $('#busca').value = ''; companionEmEdicao = null; companionGanhaEmEdicao = null; renderizarTudo(); if (el.hasAttribute('data-topo')) window.scrollTo(0, 0); break;
    case 'ler-tudo': if (textosAbertos.has(id)) textosAbertos.delete(id); else textosAbertos.add(id); renderizarTudo(); break;
    case 'grupo-alternar': {
      const l = Array.isArray(prefs.recolhidos) ? prefs.recolhidos.filter((g) => g !== id) : [];
      if (!grupoRecolhido(id)) l.push(id);
      prefs.recolhidos = l;
      gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
      renderizarTudo();
      break;
    }
    case 'grupos-recolher':
    case 'grupos-abrir': {
      const gs = String(id || '').split('|').filter(Boolean);
      const l = (Array.isArray(prefs.recolhidos) ? prefs.recolhidos : []).filter((g) => !gs.includes(g));
      prefs.recolhidos = a === 'grupos-recolher' ? l.concat(gs) : l;
      gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
      renderizarTudo();
      break;
    }
    case 'modo-texto': prefs.texto = prefs.texto === 'completo' ? 'resumo' : 'completo'; gravarLocal(CHAVE_PREFS, JSON.stringify(prefs)); renderizarTudo(); break;
    case 'sub-livro': subLivro = id; if (el.closest('.passos')) livroAberto = true; renderizarTudo(); break;
    case 'abrir-livro': livroAberto = true; renderizarTudo(); focarSeVisivel('.livro-cabeca [data-a="fechar-livro"]'); break;
    case 'fechar-livro': livroAberto = false; renderizarTudo(); focarSeVisivel('[data-a="abrir-livro"]'); break;
    case 'idioma-menu': menuIdioma = !menuIdioma; renderizarTudo(); if (menuIdioma) { const b = $('.idioma-menu [aria-checked="true"]'); if (b) b.focus(); } break;
    case 'idioma': menuIdioma = false; trocarIdioma(id); break;
    case 'save-criar': criarVersao(); break;
    case 'save-atualizar': atualizarVersao(id); break;
    case 'save-renomear': renomeando = renomeando === id ? null : id; renderizarTudo(); { const c = $('#save-renome'); if (c) { c.focus(); c.select(); } } break;
    case 'save-renomear-ok': {
      const c = $('#save-renome');
      if (c && c.value.trim()) { salvamentos = renomearSalvamento(salvamentos, id, c.value, new Date(), nomeDoAparelho()); guardarSalvamentos(); }
      renomeando = null;
      renderizarTudo();
      break;
    }
    case 'save-desvincular': definirSaveEmUso(null); renderizarTudo(); break;
    case 'codigo-exportar': exportarCodigo(); break;
    case 'codigo-importar': importarCodigo(); break;
    case 'codigo-colar':
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then((x) => { const c = $('#codigo-importar'); if (c) { c.value = x; c.focus(); } }, () => { mensagemCodigo = { erro: true, texto: t('codigo.colarFalhou') }; renderizarTudo(); });
      } else { mensagemCodigo = { erro: true, texto: t('codigo.colarFalhou') }; renderizarTudo(); }
      break;
    case 'save-carregar': carregarVersao(id); break;
    case 'save-baixar': { const s = acharSalvamento(salvamentos, id); if (s) baixar(nomeDeArquivoDoSalvamento(s), s.texto); break; }
    case 'save-apagar': confirmandoApagar = id; renderizarTudo(); break;
    case 'save-apagar-nao': confirmandoApagar = null; renderizarTudo(); break;
    case 'save-apagar-sim': marcarApagadaNaNuvem(id); salvamentos = apagarSalvamento(salvamentos, id); if (saveEmUso === id) definirSaveEmUso(null); confirmandoApagar = null; guardarSalvamentos(); mensagemSaves = { erro: false, textos: [t('saves.apagado')] }; renderizarTudo(); break;
    case 'backup-baixar': baixarBackup(); break;
    case 'nuvem-entrar': pedirAcessoGoogle(true); break;
    case 'nuvem-sincronizar': sincronizarComToque(); break;
    case 'nuvem-topo': if (nuvem.ligado) sincronizarComToque(); else { subLivro = 'saves'; livroAberto = true; renderizarTudo(); focarSeVisivel('[data-a="nuvem-entrar"]'); } break;
    case 'nuvem-sair': sairDaNuvem(); break;
    case 'saves-extras': extrasSavesAbertos = !(extrasSavesAbertos || !!codigoGerado || !!mensagemCodigo); if (!extrasSavesAbertos) { codigoGerado = ''; mensagemCodigo = null; } renderizarTudo(); break;
    case 'save-duplicar': {
      const s = acharSalvamento(salvamentos, id);
      if (!s) break;
      try {
        salvamentos = criarSalvamento(salvamentos, { nome: t('saves.copiaDe', s.nome), texto: s.texto, resumo: s.resumo, foto: s.foto, aparelho: nomeDoAparelho() });
        mensagemSaves = guardarSalvamentos() ? { erro: false, textos: [t('saves.duplicada', salvamentos[0].nome)] } : { erro: true, textos: [t('saves.naoGuardou')] };
      } catch (err) {
        mensagemSaves = { erro: true, textos: [err instanceof ErroDeBackup ? err.message : t('saves.falhou')] };
      }
      renderizarTudo();
      break;
    }
    case 'desfazer': desfazer(); break;
    case 'refazer': refazer(); break;
    case 'adicionar': adicionarCompra(id); break;
    case 'pp-mais': { const k = el.getAttribute('data-k'); destaqueOpcao = id; aplicar((e) => e.compras.push({ id, pessoa: k })); break; }
    case 'pp-solta-menos': destaqueOpcao = id; aplicar((e) => tirarCopiaSolta(e, id)); break;
    case 'pp-completar': destaqueOpcao = id; aplicar((e) => completarCopias(e, id)); break;
    case 'adicionar-escolha': {
      adicionarCompra(id, el.getAttribute('data-v'));
      // O botão some da lista; o foco vai para o primeiro tipo que ainda dá para comprar, ou para a linha nova.
      const b = $('[data-a="adicionar-escolha"][data-id="' + id.replace(/"/g, '\\"') + '"]') || $('[data-foco="escolha:' + (E.compras.length - 1) + '"]');
      if (b && (!doc.activeElement || doc.activeElement === doc.body)) b.focus({ preventScroll: true });
      break;
    }
    case 'ts-remover': {
      destaqueOpcao = ID_TEMPLATE_I;
      aplicar((e) => removerTemplate(e, i));
      avisarNoTopo(t('toast.removido', 'Template Stacking I'));
      if (!doc.activeElement || doc.activeElement === doc.body) {
        const outros = [...doc.querySelectorAll('[data-a="ts-remover"]')];
        const b = outros[Math.min(i, outros.length - 1)] || $('[data-foco="adicionar:' + ID_TEMPLATE_I + '"]');
        if (b) b.focus({ preventScroll: true });
      }
      break;
    }
    case 'remover': {
      const c = E.compras[i];
      const op = c && IX.porId.get(c.id);
      destaqueOpcao = op ? op.id : null;
      aplicar((e) => e.compras.splice(i, 1));
      if (op) {
        avisarNoTopo(t('toast.removido', op.nome));
        const b = $('[data-foco="adicionar:' + op.id.replace(/"/g, '\\"') + '"]') || $('[data-a="adicionar-escolha"][data-id="' + op.id.replace(/"/g, '\\"') + '"]');
        if (b && (!doc.activeElement || doc.activeElement === doc.body)) b.focus({ preventScroll: true });
      }
      break;
    }
    case 'filtro':
      prefs.filtro = ['todas', 'disponiveis', 'compradas'].includes(id) ? id : 'todas';
      prefs.esconderBloqueadas = prefs.filtro === 'disponiveis';
      gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
      renderizarTudo();
      break;
    case 'limpar-busca': {
      busca = '';
      const campo = $('#busca');
      if (campo) campo.value = '';
      renderizarTudo();
      if (campo) campo.focus();
      break;
    }
    case 'mais': aplicar((e) => { e.compras[i].quantidade = (e.compras[i].quantidade || 1) + 1; }); break;
    case 'menos': aplicar((e) => { const q = (e.compras[i].quantidade || 1) - 1; if (q <= 1) delete e.compras[i].quantidade; else e.compras[i].quantidade = q; }); break;
    case 'copiar': copiar(); break;
    case 'copiar-topo': copiarBuildDoTopo(); break;
    case 'limpar': confirmarLimpar = !confirmarLimpar; renderizarTudo(); { const b = $('[data-a="limpar-nao"]'); if (b) b.focus(); } break;
    case 'limpar-nao': confirmarLimpar = false; renderizarTudo(); break;
    case 'limpar-sim': {
      confirmarLimpar = false;
      missaoEmEdicao = null;
      missoesLote = null;
      companionsLote = null;
      mensagemPessoas = '';
      pvpCalc = { invDef: '', invAli: '', invN: 0, defInv: '', defAli: '', defN: 0, aliDef: '', aliInv: '', oponentes: [{ forca: 5, habilidade: 'average' }] };
      aba = 'contrato';
      busca = '';
      mensagemImportacao = null;
      filtroMundos = { q: '', drMin: 1, drMax: 10 };
      filtroVisita = { q: '', drMin: 1, drMax: 10 };
      aplicar((e) => { for (const k of Object.keys(e)) delete e[k]; Object.assign(e, estadoVazio()); });
      definirSaveEmUso(null);
      renderizarTudo();
      const m = $('#msg-topo');
      if (m) { m.textContent = t('topo.limpo'); setTimeout(() => { const n = $('#msg-topo'); if (n) n.textContent = ''; }, 4000); }
      break;
    }
    case 'salvar-topo': salvarDoTopo(); break;
    case 'baixar': baixar(nomeDeArquivo(), textoNoIdioma()); break;
    case 'baixar-prompt': baixar(nomeDeArquivo().replace(/\.txt$/, '') + '-build.txt', buildColarNoIdioma(), 'text/plain'); break;
    case 'importar': importar(($('#texto-importar') || { value: '' }).value); break;
    case 'cp-salvar': if (companionGanhaEmEdicao) salvarCompanionGanha(); else salvarCompanion(); break;
    case 'origem-personagem': {
      const m = String(id).startsWith('m:') ? meus.find((x) => x.id === id) : null;
      const p = m ? personagemMeu(m) : personagemDoBanco(parseInt(id, 10));
      if (!p) break;
      lembrarPersonagem(p);
      const arqs = p.tags.map((tg) => TAG_ARQUETIPO[tg]).filter(Boolean);
      aplicar((e) => {
        if (!e.origem) return;
        e.origem.escolha = p.nome + (p.tier ? ', tier ' + p.tier : '');
        if (p.obra) e.origem.obra = p.obra;
        else delete e.origem.obra;
        if (arqs.length) e.arquetipos = ARQUETIPOS.filter((a) => (e.arquetipos || []).includes(a) || arqs.includes(a));
      });
      break;
    }
    case 'ox-personagem': {
      const p = personagemDoId(id);
      if (!p) break;
      lembrarPersonagem(p);
      const alvo = el.getAttribute('data-alvo');
      aplicar((e) => {
        const o = origemDoAlvo(e, alvo);
        if (!o) return;
        o.escolha = p.nome + (p.tier ? ', tier ' + p.tier : '');
        if (p.obra) o.obra = p.obra;
        else delete o.obra;
      });
      break;
    }
    case 'eq-add': aplicar((e) => { e.equipe = (e.equipe || []).concat([{ nome: '', id: '', escolha: '' }]); }); break;
    case 'eq-rem': aplicar((e) => { if (Array.isArray(e.equipe) && i != null) { e.equipe.splice(i, 1); e.ordemContractors = ordemSemMembro(e.ordemContractors, i); } }); break;
    case 'ord-mover': { const d = parseInt(el.getAttribute('data-v'), 10) || 0; aplicar((e) => { e.ordemContractors = moverContractor(e, id, d); }); break; }
    case 'ord-trocar-par': aplicar((e) => {
      const o = ordemDosContractors(e);
      const a = o.indexOf('contractor');
      const b = o.indexOf('parceiro');
      if (a >= 0 && b >= 0) { o[a] = 'parceiro'; o[b] = 'contractor'; e.ordemContractors = o; }
    }); break;
    case 'filtro-obra-personagem': {
      const inp = buscaDosResultados(el);
      filtroPersonagem.obra = id || '';
      atualizarResultados(inp);
      const b = inp && $('#' + inp.id.replace(/-busca$/, '-resultados') + ' [data-a="filtro-obra-personagem"][aria-pressed="true"]');
      if (b) b.focus();
      break;
    }
    case 'arq-sugeridos': {
      const sug = arquetiposDaOrigem();
      aplicar((e) => { e.arquetipos = ARQUETIPOS.filter((a) => (e.arquetipos || []).includes(a) || sug.includes(a)); });
      break;
    }
    case 'ps-alvo': {
      // Poder escolhido na busca do Power Swap: o tier novo e o nome vêm do personagem.
      const k = parseInt(el.getAttribute('data-alvo'), 10);
      const p = String(id).startsWith('b:') ? pessoasDaBuildParaSwap()[parseInt(String(id).slice(2), 10)] : personagemDoId(id);
      if (!p || !Number.isInteger(k)) break;
      if (!p.daBuild) lembrarPersonagem(p);
      destaqueOpcao = ID_POWER_SWAP;
      aplicar((e) => {
        const c = e.compras[k];
        if (!c || c.id !== ID_POWER_SWAP) return;
        const sw = Object.assign({}, c.swap || {});
        const tier = normalizarTier(p.tier);
        if (tier != null) sw.para = tier; else delete sw.para;
        sw.alvo = { nome: p.nome, obra: p.obra || '', tier: tier, fonte: p.daBuild ? 'build' : p.meu ? 'meu' : p.oficial ? 'oficial' : 'interactive', tags: (p.tags || []).slice() };
        c.swap = sw;
        c.escolha = p.nome + (p.obra ? ' (' + p.obra + ')' : '');
        delete c.custoManual;
      });
      const f = $('#ps-' + k + ' [data-a="ps-alvo-limpar"]');
      if (f) f.focus();
      break;
    }
    case 'ps-alvo-limpar': aplicar((e) => {
      const c = e.compras[i];
      if (!c || c.id !== ID_POWER_SWAP) return;
      if (c.swap) { delete c.swap.alvo; delete c.swap.para; if (!Object.keys(c.swap).length) delete c.swap; }
      delete c.escolha;
    }); { const f = $('#ps-' + i + '-busca'); if (f) f.focus(); } break;
    case 'cp-escolher': {
      const p = personagemDoId(id);
      if (!p) break;
      lembrarPersonagem(p);
      const pos = (sel, v) => { const x = $(sel); if (x) x.value = v; };
      pos('#cp-nome', p.nome);
      pos('#cp-obra', p.obra);
      pos('#cp-tier', String(p.tier));
      pos('#cp-busca', '');
      const r = $('#cp-resultados');
      if (r) r.innerHTML = '<p class="mensagem">' + esc(t(p.meu ? 'meus.escolhido' : p.oficial ? 'banco.escolhido' : 'banco.escolhidoInteractive', p.nome, p.tier)) + '</p>' +
        (p.meu ? '' : '<button class="btn mini" data-a="meu-copiar" data-id="' + esc(p.i) + '">' + esc(t('meus.copiarDoBanco')) + '</button>');
      const nome = $('#cp-nome');
      if (nome) nome.focus();
      break;
    }
    case 'meu-novo': meuEmEdicao = registroMeu({ nome: ($('#cp-nome') || {}).value || t('meus.semNome'), obra: ($('#cp-obra') || {}).value || '', tier: ($('#cp-tier') || {}).value || 1 }); meuEmEdicao.novo = true; renderizarTudo(); break;
    case 'meu-copiar': {
      const p = personagemDoBanco(parseInt(id, 10));
      meuEmEdicao = registroMeu({ nome: p.nome, obra: p.obra, sub: p.sub, tier: p.tier, tags: p.tags });
      meuEmEdicao.novo = true;
      renderizarTudo();
      const f = $('#meu-nome');
      if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
      break;
    }
    case 'meu-editar': { const m = meus.find((x) => x.id === id); if (m) meuEmEdicao = { ...m, tags: m.tags.slice() }; renderizarTudo(); break; }
    case 'meu-salvar': salvarMeu(); break;
    case 'tags-aplicar': marcarDescontosPelasTags(); break;
    case 'tag-tirar': { const p = pessoasDaBuild()[i]; if (p) mexerTag(p.nome, id, false); break; }
    case 'tag-voltar': { const p = pessoasDaBuild()[i]; if (p) mexerTag(p.nome, id, true); break; }
    case 'tag-limpar': { const p = pessoasDaBuild()[i]; if (p) aplicar((e) => { if (e.tagsPessoas) delete e.tagsPessoas[normalizarNome(p.nome)]; }); break; }
    case 'tag-gravar': gravarTagsNoMeu(i); break;
    case 'pvp-op-mais': if (pvpCalc.oponentes.length < 11) pvpCalc.oponentes.push({ forca: 5, habilidade: 'average' }); renderizarTudo(); break;
    case 'pvp-op-remover': if (pvpCalc.oponentes.length > 1) pvpCalc.oponentes.splice(i, 1); renderizarTudo(); break;
    case 'pv-vista': pvpVista = id === 'calculadora' ? 'calculadora' : 'diario'; renderizarTudo(); break;
    case 'pv-nova': abrirEditorDeBatalha(-1); renderizarTudo(); { const f = $('#pv-tipo'); if (f) f.focus(); } break;
    case 'pv-editar': abrirEditorDeBatalha(i); renderizarTudo(); { const f = $('#pv-tipo'); if (f) f.focus(); } break;
    case 'pv-contra': {
      const b0 = E.batalhasPvp[i] || {};
      abrirEditorDeBatalha(-1, { tipo: 'contra-invasao', resultado: 'andamento', oponente: b0.oponente || '', local: '' });
      renderizarTudo();
      { const f = $('#pv-tipo'); if (f) f.focus(); }
      break;
    }
    case 'pv-cancelar': batalhaEmEdicao = null; batalhaRascunho = null; mensagemItemPvp = ''; renderizarTudo(); break;
    case 'pv-salvar': salvarBatalha(); break;
    case 'pv-remover': batalhaEmEdicao = null; batalhaRascunho = null; aplicar((e) => { const [b] = e.batalhasPvp.splice(i, 1); if (perdeuDefesa(b)) desmarcarLevadas(e, b.perdas); }); break;
    case 'pv-subir': case 'pv-descer': moverBatalha(i, a === 'pv-subir' ? -1 : 1); break;
    case 'pv-sug-seu': lerFormularioDeBatalha(); { const k = el.getAttribute('data-k'); if (['inv', 'ali', 'def'].includes(k)) pvpSug[k] = el.getAttribute('data-v') || ''; } renderizarTudo(); break;
    case 'pv-usar-premio': lerFormularioDeBatalha(); if (batalhaRascunho) batalhaRascunho.creditos = parseInt(el.getAttribute('data-v'), 10) || 0; renderizarTudo(); { const f = $('#pv-creditos'); if (f) f.focus(); } break;
    case 'pv-usar-aposta': lerFormularioDeBatalha(); if (batalhaRascunho) batalhaRascunho.aposta = parseInt(el.getAttribute('data-v'), 10) || 0; renderizarTudo(); { const f = $('#pv-aposta'); if (f) f.focus(); } break;
    case 'pv-item-remover': lerFormularioDeBatalha(); batalhaRascunho.itens.splice(i, 1); renderizarTudo(); break;
    case 'pv-item-cp': {
      lerFormularioDeBatalha();
      const v = (x) => (($('#' + x) || {}).value || '').trim();
      if (!v('pv-cp-nome')) { mensagemItemPvp = t('missoes.cpVazio'); renderizarTudo(); break; }
      batalhaRascunho.itens.push({ tipo: 'companion', nome: v('pv-cp-nome'), obra: v('pv-cp-obra'), tier: normalizarTier(v('pv-cp-tier')), papel: v('pv-cp-papel') || 'companion' });
      mensagemItemPvp = '';
      renderizarTudo();
      break;
    }
    case 'pv-item-heritage': {
      lerFormularioDeBatalha();
      const idH = (($('#pv-heritage') || {}).value || '').trim();
      if (!idH) { mensagemItemPvp = t('pvpd.heritageVazia'); renderizarTudo(); break; }
      batalhaRascunho.itens.push({ tipo: 'perk', id: idH });
      mensagemItemPvp = '';
      renderizarTudo();
      break;
    }
    case 'pv-cp-escolher': {
      const p = personagemDoId(id);
      if (!p) break;
      lembrarPersonagem(p);
      const pr = (x, val) => { const el2 = $('#' + x); if (el2) el2.value = val; };
      pr('pv-cp-nome', p.nome); pr('pv-cp-obra', p.obra || ''); if (p.tier) pr('pv-cp-tier', String(p.tier));
      const r = $('#pv-cp-resultados'); if (r) r.innerHTML = '';
      break;
    }
    case 'missao-lote': abrirLoteDeMissoes(); renderizarTudo(); focarNoLote(0); break;
    case 'cp-lote': abrirLoteDeCompanions(); renderizarTudo(); { const b = $('#lcp-busca'); if (b) b.focus(); else focarNoLoteCp(0); } break;
    case 'lcp-escolher': escolherNoLoteCp(personagemDoId(id)); break;
    case 'lcp-linha': case 'lcp-mais5': case 'lcp-duplicar': case 'lcp-remover': case 'lcp-todas': case 'lcp-colar': case 'lcp-salvar': case 'lcp-cancelar': acaoDoLoteCp(a, i); break;
    case 'lote-linha': case 'lote-mais5': case 'lote-duplicar': case 'lote-remover': case 'lote-todas': case 'lote-colar': case 'lote-salvar': case 'lote-cancelar': acaoDoLote(a, i); break;
    case 'missao-nova': abrirEditorDeMissao(-1); mensagemItemMissao = ''; renderizarTudo(); { const f = $('#mi-nome'); if (f) f.focus(); } break;
    case 'missao-editar': abrirEditorDeMissao(i); mensagemItemMissao = ''; renderizarTudo(); break;
    case 'missao-cancelar': {
      const k = missaoEmEdicao;
      missaoEmEdicao = null; missaoRascunho = null; mensagemItemMissao = ''; renderizarTudo();
      if (k != null && k >= 0) irParaMissao(k);
      break;
    }
    case 'mi-item-remover': lerFormularioDeMissao(); missaoRascunho.itens.splice(i, 1); renderizarTudo(); break;
    case 'mi-item-perk': {
      lerFormularioDeMissao();
      const nome = (($('#mi-perk') || {}).value || '').trim();
      const op = opcaoPeloNome(nome);
      if (!op) { mensagemItemMissao = nome ? t('missoes.perkNaoAchado', nome) : t('missoes.perkVazio'); renderizarTudo(); break; }
      const escolha = (($('#mi-perk-escolha') || {}).value || '').trim();
      missaoRascunho.itens.push(escolha ? { tipo: 'perk', id: op.id, escolha } : { tipo: 'perk', id: op.id });
      mensagemItemMissao = '';
      renderizarTudo();
      break;
    }
    case 'mi-item-cp': {
      lerFormularioDeMissao();
      const v = (x) => (($('#' + x) || {}).value || '').trim();
      if (!v('mi-cp-nome')) { mensagemItemMissao = t('missoes.cpVazio'); renderizarTudo(); break; }
      missaoRascunho.itens.push({ tipo: 'companion', nome: v('mi-cp-nome'), obra: v('mi-cp-obra'), tier: normalizarTier(v('mi-cp-tier')), papel: v('mi-cp-papel') || 'companion' });
      mensagemItemMissao = '';
      renderizarTudo();
      break;
    }
    case 'mi-cp-escolher': {
      const p = personagemDoId(id);
      if (!p) break;
      lembrarPersonagem(p);
      const pr = (x, val) => { const el = $('#' + x); if (el) el.value = val; };
      pr('mi-cp-nome', p.nome); pr('mi-cp-obra', p.obra || ''); if (p.tier) pr('mi-cp-tier', String(p.tier));
      const r = $('#mi-cp-resultados'); if (r) r.innerHTML = '';
      break;
    }
    case 'missao-salvar': salvarMissao(); break;
    case 'mg-gerar': aplicar((e) => { e.quadroMissoes = quadroNovo(e, 0); }); break;
    case 'mg-trocar': {
      const sit = situacaoDasMissoes(contextoMissoesAgora(), quadroAtual());
      if (!sit.podeTrocar) break;
      aplicar((e) => { e.quadroMissoes = quadroNovo(e, sit.trocas + 1); });
      break;
    }
    case 'mg-alternar':
      prefs.quadroMissoesRecolhido = !prefs.quadroMissoesRecolhido;
      gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
      renderizarTudo();
      break;
    case 'mg-novo-dia': aplicar((e) => { if (e.quadroMissoes) e.quadroMissoes = { ...e.quadroMissoes, trocas: 0 }; }); break;
    case 'mg-aceitar': aceitarOferta(i); break;
    case 'mg-aceitar-editar': aceitarOferta(i, true); break;
    case 'missao-remover': missaoEmEdicao = null; aplicar((e) => e.missoes.splice(i, 1)); break;
    case 'missao-subir': case 'missao-descer': moverMissao(i, a === 'missao-subir' ? -1 : 1); break;
    case 'refazer-foto': aplicar((e) => { e.foto = fotoDoEstado(e); }); break;
    case 'visita-escolher': {
      const m = listaDeMundos()[parseInt(id, 10)];
      if (m) { filtroVisita.q = ''; aplicar((e) => { fixarMundoAtual(e); e.mundosVisitados.push({ mundo: m[0], condicao: m[1], dr: m[2] }); }); }
      break;
    }
    case 'visita-manual': {
      const mundo = (($('#vm-mundo') || {}).value || '').trim();
      if (mundo) aplicar((e) => { fixarMundoAtual(e); e.mundosVisitados.push({ mundo, condicao: (($('#vm-cond') || {}).value || '').trim(), dr: parseInt(($('#vm-dr') || {}).value, 10) || 1 }); });
      break;
    }
    case 'visita-remover': aplicar((e) => removerMundoVisitado(e, i)); break;
    case 'visita-aqui': if (Number.isInteger(i) && i >= 0 && i <= E.mundosVisitados.length) aplicar((e) => { e.mundoAtual = i; }); break;
    case 'emprestimo-pegar': {
      // Só depois do chargen, e só o que cabe no limite de empréstimo (Loans).
      if (!E.chargenEncerrado) break;
      let v = Math.abs(parseInt(($('#em-valor') || {}).value, 10) || 0);
      const rsP = R.resumo;
      if (rsP.limiteEmprestimoAtual != null) v = Math.min(v, Math.max(0, rsP.limiteEmprestimoAtual - Math.max(0, rsP.saldoDevedor || 0)));
      if (!v) break;
      const desc = (($('#em-desc') || {}).value || '').trim() || t('caderno.pegar');
      aplicar((e) => e.emprestimos.push({ descricao: desc, valor: v }));
      break;
    }
    case 'emprestimo-pagar': {
      // O valor que a pessoa digitou, até o que ela tem de créditos e o que falta pagar.
      if (!E.chargenEncerrado) break;
      const pedido = Math.abs(parseInt(($('#em-pagar') || {}).value, 10) || 0);
      const v = Math.min(pedido, Math.max(0, R.conferencia.saldoFinal || 0), Math.max(0, R.resumo.saldoDevedor || 0));
      if (!v) break;
      aplicar((e) => e.emprestimos.push({ descricao: '', valor: -v }));
      break;
    }
    case 'contrato-fechar-mes': {
      // Fechar o mês do Tempo de contrato: tudo em fecharMesDoContrato (motor), que passa o mês, cobra os juros do
      // empréstimo pela regra e, no sexto mês fechado, marca os 180 dias.
      if (!E.chargenEncerrado) break;
      aplicar((e) => Object.assign(e, fecharMesDoContrato(e, D)));
      break;
    }
    case 'ir-fechar-mes': {
      const f = $('#tempo-contrato');
      if (f && f.scrollIntoView) f.scrollIntoView({ block: 'center' });
      break;
    }
    case 'emprestimo-remover': aplicar((e) => e.emprestimos.splice(i, 1)); break;
    case 'emprestimo-pagar-linha': {
      const v = Math.abs(parseInt(id, 10) || 0);
      const ref = el.getAttribute('data-k') || '';
      const nome = el.getAttribute('data-nome') || ref;
      if (v) aplicar((e) => e.emprestimos.push({ descricao: t('caderno.pagamentoDe', nome), valor: -v, paga: ref }));
      break;
    }
    case 'emprestimo-quitar': {
      const v = Math.abs(parseInt(id, 10) || 0);
      if (v) aplicar((e) => e.emprestimos.push({ descricao: '', valor: -v }));
      break;
    }
    case 'juros': {
      // "credito:emprestimo:divida" (dividirJuros); um número só, de saves de tela antiga, sai todo do crédito.
      const [c, em, d] = String(id || '').split(':').map((x) => Math.abs(parseInt(x, 10) || 0));
      aplicar((e) => {
        if (c) e.ajustes.push({ descricao: t('caderno.jurosDesc'), valor: -c });
        if (em) e.emprestimos.push({ descricao: t('caderno.jurosNoEmprestimo'), valor: em });
        if (d) e.ajustes.push({ descricao: t('caderno.jurosDivida'), valor: -d });
      });
      break;
    }
    case 'ajuste-adicionar': {
      const v = parseInt(($('#aj-valor') || {}).value, 10) || 0;
      const im = parseInt(($('#aj-img') || {}).value, 10) || 0;
      const desc = (($('#aj-desc') || {}).value || '').trim();
      if ((v || im) && desc) aplicar((e) => e.ajustes.push(im ? { descricao: desc, valor: v, img: im } : { descricao: desc, valor: v }));
      break;
    }
    case 'ir-180-dias': {
      const f = $('[data-a="recompras-180-dias"]');
      if (f) { if (f.scrollIntoView) f.scrollIntoView({ block: 'center' }); f.focus(); }
      break;
    }
    case 'recompra-adicionar': {
      if (!jaPassaram180Dias(E)) break; // bloqueado até os 180 dias
      const idR = (($('#rc-id') || {}).value || '').trim();
      const n = parseInt(($('#rc-pontos') || {}).value, 10) || 0;
      if (idR && n > 0) aplicar((e) => e.recompras.push({ id: idR, pontos: n }));
      break;
    }
    case 'recompra-remover': aplicar((e) => e.recompras.splice(i, 1)); break;
    case 'trocar-img': {
      const n = parseInt(($('#troca-img') || {}).value, 10) || 0;
      const tem = R.conferencia.img.saldo;
      if (n > 0 && n <= tem) aplicar((e) => e.ajustes.push(trocaDeImg(D, n, t('caderno.trocaImgDesc', n))));
      break;
    }
    case 'ajuste-remover': aplicar((e) => e.ajustes.splice(i, 1)); break;
    case 'mundo-escolher': {
      const m = listaDeMundos()[parseInt(id, 10)];
      if (m) aplicar((e) => { e.mundo = m[0]; e.condicao = m[1]; e.dr = m[2]; });
      break;
    }
    case 'meu-cancelar': meuEmEdicao = null; renderizarTudo(); break;
    case 'meu-apagar': meus = meus.filter((x) => x.id !== id); meusMarcados.delete(id); gravarMeus(); meuEmEdicao = null; renderizarTudo(); break;
    case 'meu-usar': {
      const m = meus.find((x) => x.id === id);
      if (!m) break;
      companionEmEdicao = null; companionGanhaEmEdicao = null;
      renderizarTudo();
      const pos = (sel, v) => { const x = $(sel); if (x) x.value = v; };
      pos('#cp-nome', m.nome); pos('#cp-obra', m.obra); pos('#cp-tier', String(m.tier));
      const f = $('#cp-nome');
      if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); }
      break;
    }
    case 'meus-importar': importarMeus(($('#meus-texto') || { value: '' }).value); break;
    case 'meus-baixar': baixar('meus-personagens-waifu-catalog.json', backupMeus(meus), 'application/json'); break;
    case 'meus-marcar-todos':
      if (meus.length && meusMarcados.size === meus.length) meusMarcados.clear();
      else meusMarcados = new Set(meus.map((x) => x.id));
      renderizarTudo();
      break;
    case 'meus-exportar-marcados': exportarMeus(false); break;
    case 'meus-exportar-todos': exportarMeus(true); break;
    case 'meus-copiar-codigo': copiarCodigoMeus(); break;
    case 'meus-conflito': resolverConflitosMeus(id); break;
    case 'meus-colar':
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then((x) => { const c = $('#meus-texto'); if (c) { c.value = x; c.focus(); } }, () => { mensagemMeus = { erro: true, texto: t('codigo.colarFalhou') }; renderizarTudo(); });
      } else { mensagemMeus = { erro: true, texto: t('codigo.colarFalhou') }; renderizarTudo(); }
      break;
    case 'cp-cancelar': companionEmEdicao = null; companionGanhaEmEdicao = null; mensagemCompanion = ''; renderizarTudo(); break;
    // Situação da captura direto no cartão: em andamento (só previsto) ou capturada (entra no saldo).
    case 'cp-captura': {
      const v = el.getAttribute('data-v');
      aplicar((e) => {
        const c = e.companions[i];
        if (c && ['captura', 'andamento'].includes(c.entrada) && ['captura', 'andamento'].includes(v)) e.companions[i] = { ...c, entrada: v };
      });
      break;
    }
    case 'cp-editar': companionEmEdicao = i; companionGanhaEmEdicao = null; renderizarTudo(); break;
    case 'ganho-editar': companionEmEdicao = null; mensagemCompanion = ''; companionGanhaEmEdicao = { de: el.getAttribute('data-de'), i, k: parseInt(el.getAttribute('data-k'), 10) }; renderizarTudo(); window.scrollTo(0, 0); break;
    case 'cp-remover': wpListaToda = -1; aplicar((e) => removerCompanion(e, i)); break;
    case 'cp-subir': case 'cp-descer': moverCompanion(i, a === 'cp-subir' ? -1 : 1); break;
    case 'wp-todos': wpListaToda = el.getAttribute('data-wp') || i; renderizarTudo(); break;
    case 'wp-remover': aplicar((e) => {
      const cp = donoDosPerks(e, el, i);
      if (!cp || !Array.isArray(cp.waifuPerks)) return;
      const k = cp.waifuPerks.findIndex((x) => chaveWaifuPerk(x) === chaveWaifuPerk(id));
      if (k >= 0) cp.waifuPerks.splice(k, 1);
      if (!cp.waifuPerks.length) delete cp.waifuPerks;
    }); break;
    default: break;
  }
}

function trocarIdioma(codigo) {
  const novo = codigo === 'en' ? 'en' : 'pt';
  if (novo === idiomaAtual()) { renderizarTudo(); return; }
  definirIdioma(novo);
  gravarLocal(CHAVE_IDIOMA, novo);
  doc.documentElement.lang = novo === 'en' ? 'en-US' : 'pt-BR';
  const valorBusca = busca;
  montarEstrutura();
  const campo = $('#busca');
  if (campo) campo.value = valorBusca;
  ligarBusca();
  renderizarTudo();
}

function ligarBusca() {
  $('#busca').addEventListener('input', (ev) => {
    busca = ev.target.value.trim();
    desenharNavegacao();
    $('#conteudo').innerHTML = renderPrincipal();
  });
}

function salvarCompanion() {
  const v = lerCompanionDoForm();
  if (!v.nome) {
    mensagemCompanion = t('cp.nomeObrigatorio');
    renderizarTudo();
    return;
  }
  // Submissive and Yeetable: companion comprada só entra por Yeet (Drop-In e Walk-In ainda podem usar Yoink).
  const soYeet = intensitySoYeet();
  if (soYeet && v.entrada === 'compra' && !perkValeComSoYeet(v.perk)) {
    mensagemCompanion = t('cp.soYeetErro', soYeet.nome);
    renderizarTudo();
    return;
  }
  mensagemCompanion = '';
  if (companionEmEdicao == null && v.entrada && v.entrada !== prefs.entradaCompanion) {
    prefs.entradaCompanion = v.entrada;
    gravarLocal(CHAVE_PREFS, JSON.stringify(prefs));
  }
  const tier = ['X', 'Y', 'Z'].includes(v.tier) ? v.tier : parseInt(v.tier, 10);
  const novo = { nome: v.nome, obra: v.obra, tier, entrada: v.entrada, papel: v.papel, estado: v.estado };
  if (v.de) novo.de = v.de;
  if (v.perk && v.entrada === 'compra') novo.perk = v.perk;
  const idx = companionEmEdicao;
  const antigo = idx != null ? E.companions[idx] : null;
  if (antigo && Array.isArray(antigo.waifuPerks) && antigo.waifuPerks.length) novo.waifuPerks = antigo.waifuPerks.slice();
  // O tier atual de Pessoas e tags fica, a não ser que o tier novo seja ele.
  if (antigo && tierAtualValido(antigo, tier) != null) novo.tierAtual = tierAtualValido(antigo, tier);
  companionEmEdicao = null; companionGanhaEmEdicao = null;
  aplicar((e) => {
    if (idx != null && e.companions[idx]) e.companions[idx] = novo;
    else e.companions.push(novo);
    // Nome trocado: as compras feitas para ela (Power Swap, Template Stacking, Added Potential...) vão junto.
    if (antigo && normalizarNome(antigo.nome) !== normalizarNome(novo.nome)) {
      for (const c of e.compras || []) if (c && typeof c.pessoa === 'string' && normalizarNome(c.pessoa) === normalizarNome(antigo.nome)) c.pessoa = novo.nome;
    }
  });
  renderizarTudo();
}

// Edita uma companion ganha em missão ou PvP: a mudança vai para o item da missão ou da luta, que é o registro dela.
// A entrada continua grátis (veio da missão ou da luta); os Waifu Perks ficam como estavam.
function salvarCompanionGanha() {
  const v = lerCompanionDoForm();
  const g = companionGanhaEmEdicao;
  if (!v.nome) { mensagemCompanion = t('cp.nomeObrigatorio'); renderizarTudo(); return; }
  mensagemCompanion = '';
  const tier = ['X', 'Y', 'Z'].includes(v.tier) ? v.tier : parseInt(v.tier, 10);
  companionGanhaEmEdicao = null;
  aplicar((e) => {
    const it = itemDaCompanionGanha(e, g.de, g.i, g.k);
    if (!it) return;
    // Guarda o tier com que ela veio na primeira vez que a história muda o tier; voltar a ele apaga a marca.
    if (String(normalizarTier(tier)) !== String(normalizarTier(it.tier)) && it.tierOriginal == null) it.tierOriginal = normalizarTier(it.tier);
    if (it.tierOriginal != null && String(normalizarTier(it.tierOriginal)) === String(normalizarTier(tier))) delete it.tierOriginal;
    it.nome = v.nome; it.obra = v.obra; it.tier = tier; it.papel = v.papel || 'companion';
    if (v.de) it.de = v.de; else delete it.de;
    if (!v.estado || v.estado === 'no séquito') delete it.estado; else it.estado = v.estado;
    if (it.tierAtual != null && tierAtualValido(it, it.tier) == null) delete it.tierAtual;
  });
  renderizarTudo();
}

function aoMudar(ev) {
  const el = ev.target;
  if (el && missoesLote && aoDigitarNoLote(el)) return;
  if (el && companionsLote && aoDigitarNoLoteCp(el)) return;
  if (el && el.id === 'cp-entrada') { aoMudarEntradaDoForm(el); return; }
  if (el && el.id === 'cp-de-sel') { aoMudarMestreDoForm(el); return; }
  if (el && el.id === 'cp-papel') { const campo = $('#cp-de-campo'); if (campo) campo.hidden = !['follower', 'familiar'].includes(el.value); return; }
  const a = el.getAttribute && el.getAttribute('data-a');
  if (!a) return;
  const id = el.getAttribute('data-id');
  const i = el.hasAttribute('data-i') ? parseInt(el.getAttribute('data-i'), 10) : null;
  const v = el.value;
  if (/^casa-/.test(a) && aoMudarCasa(a, el)) return;
  switch (a) {
    case 'aparelho-nome': definirNomeDoAparelho(v); renderizarTudo(); break;
    case 'campo': aplicar((e) => { e[el.getAttribute('data-k')] = v.trim(); }); break;
    case 'campo-num': {
      const k = el.getAttribute('data-k');
      aplicar((e) => {
        e[k] = Math.max(0, parseInt(v, 10) || 0) || (k === 'dr' ? 1 : 0);
      });
      break;
    }
    case 'modo-build': aplicar((e) => {
      e.drx = v === 'drx';
      if (e.drx) e.intensity = intensityAoEscolherDrx(e.intensity, D);
    }); break;
    case 'intensity': {
      const op = IX.porId.get(id);
      if (el.checked && proibidaNoDrx(id)) { el.checked = false; break; }
      const sai = el.checked && op ? intensityQueSaem(op) : [];
      destaqueOpcao = id;
      aplicar((e) => {
        if (sai.length) e.intensity = e.intensity.filter((x) => !sai.includes(x));
        const k = e.intensity.indexOf(id);
        if (el.checked && k < 0) e.intensity.push(id);
        else if (!el.checked && k >= 0) e.intensity.splice(k, 1);
      });
      break;
    }
    case 'tag-por': { const p = pessoasDaBuild()[i]; if (p && v) mexerTag(p.nome, v, true); break; }
    case 'pessoa-tier': mudarTierAtual(i, v); break;
    case 'contractor-tier': mudarTierDoContractor(id, v); break;
    case 'pvp-fora': aplicar((e) => { e.pvp = limparPvpEstado(e.pvp); if (el.checked) delete e.pvp.fora[id]; else e.pvp.fora[id] = true; }); break;
    case 'pvp-tier': aplicar((e) => {
      e.pvp = limparPvpEstado(e.pvp);
      const m = calcularValoresPvp(R, E, D).membros.find((x) => x.chave === id);
      if (!v || (m && String(m.tier1a) === v)) delete e.pvp.tiers[id]; else e.pvp.tiers[id] = v;
    }); break;
    case 'pvp-contractor': aplicar((e) => { e.pvp = limparPvpEstado(e.pvp); e.pvp.contractor = el.checked; }); break;
    case 'pvp-rides': aplicar((e) => { e.pvp = limparPvpEstado(e.pvp); e.pvp.rides = Math.max(0, parseInt(v, 10) || 0); }); break;
    case 'pv-redesenha': case 'pv-sug': lerFormularioDeBatalha(); if (el.id === 'pv-tipo') prepararSugestaoPvp(batalhaRascunho); renderizarTudo(); break;
    case 'pv-resultado-cartao': aplicar((e) => {
      const b = e.batalhasPvp[i];
      if (!b) return;
      const perdia = perdeuDefesa(b);
      b.resultado = v;
      if (perdeuDefesa(b)) marcarLevadas(e, b.perdas);
      else if (perdia) desmarcarLevadas(e, b.perdas);
    }); break;
    case 'pvp-calc': { const k = el.getAttribute('data-k'); pvpCalc[k] = /N$/.test(k) ? parseInt(v, 10) || 0 : v; renderizarTudo(); break; }
    case 'pvp-op': { const k = el.getAttribute('data-k'); const o = pvpCalc.oponentes[i]; if (o) o[k] = k === 'forca' ? parseInt(v, 10) || 5 : v; renderizarTudo(); break; }
    case 'rebate':
      if (el.checked && rebatesDesligados()) { el.checked = false; break; }
      aplicar((e) => {
        const c = e.compras[i];
        const val = el.getAttribute('data-v');
        const n = normalizarNome(val);
        const l = Array.isArray(c.rebates) ? c.rebates.filter((x) => normalizarNome(x) !== n) : [];
        const tirados = (c.rebatesTirados || []).filter((x) => normalizarNome(x) !== n);
        if (el.checked) l.push(val); else tirados.push(val);
        if (l.length) c.rebates = l; else delete c.rebates;
        if (tirados.length) c.rebatesTirados = tirados; else delete c.rebatesTirados;
      }); break;
    case 'arquetipo': aplicar((e) => { const l = (e.arquetipos || []).filter((x) => x !== id); if (el.checked) l.push(id); e.arquetipos = ARQUETIPOS.filter((a) => l.includes(a)); }); break;
    case 'tier-contractor': aplicar((e) => { e.tierContractor = v; }); break;
    case 'origem':
      if (bloqueioDeIntensity(id)) { el.checked = false; break; }
      destaqueOpcao = id; aplicar((e) => { e.origem = { id, escolha: '' }; }); break;
    case 'origem-nome': case 'origem-tier': {
      const nome = a === 'origem-nome' ? v.trim() : (($('[data-a="origem-nome"]') || {}).value || '').trim();
      const tier = a === 'origem-tier' ? v : (($('[data-a="origem-tier"]') || {}).value || '');
      aplicar((e) => { if (e.origem) e.origem.escolha = tier ? nome + ', tier ' + tier : nome; });
      break;
    }
    case 'origem-obra': aplicar((e) => {
      if (!e.origem) return;
      const o = v.trim();
      if (o) e.origem.obra = o;
      else delete e.origem.obra;
    }); break;
    case 'filtro-tier-personagem': {
      const inp = buscaDosResultados(el);
      filtroPersonagem.tier = v;
      atualizarResultados(inp);
      const s2 = inp && $('#' + inp.id.replace(/-busca$/, '-resultados') + ' [data-a="filtro-tier-personagem"]');
      if (s2) s2.focus();
      break;
    }
    case 'ox-nome': case 'ox-origem': case 'ox-pnome': case 'ox-tier': case 'ox-obra': case 'ox-escolha': {
      const alvo = el.getAttribute('data-alvo');
      const irmao = (x) => (($('[data-a="ox-' + x + '"][data-alvo="' + alvo + '"]') || {}).value || '').trim();
      aplicar((e) => {
        const o = origemDoAlvo(e, alvo);
        if (!o) return;
        if (a === 'ox-nome') o.nome = v.trim();
        else if (a === 'ox-origem') {
          o.id = v;
          o.escolha = '';
          delete o.campos;
          delete o.obra;
          delete o.waifuPerks;
          delete o.custoManual;
        } else if (a === 'ox-obra') {
          if (v.trim()) o.obra = v.trim();
          else delete o.obra;
        } else if (a === 'ox-escolha') o.escolha = v;
        else {
          const nome = a === 'ox-pnome' ? v.trim() : irmao('pnome');
          const tier = a === 'ox-tier' ? v : irmao('tier');
          o.escolha = tier ? nome + ', tier ' + tier : nome;
        }
      });
      break;
    }
    case 'campo-livre': aplicar((e) => mudarCampoLivre(e.compras[i], el.getAttribute('data-k'), v)); break;
    case 'origem-campo-livre': aplicar((e) => mudarCampoLivre(e.origem, el.getAttribute('data-k'), v)); break;
    case 'ox-campo-livre': aplicar((e) => mudarCampoLivre(origemDoAlvo(e, el.getAttribute('data-alvo')), el.getAttribute('data-k'), v)); break;
    case 'origem-escolha': aplicar((e) => { if (e.origem) e.origem.escolha = v; }); break;
    case 'origem-custo': aplicar((e) => { if (e.origem) e.origem.custoManual = parseInt(v, 10) || 0; }); break;
    case 'escolha': aplicar((e) => { e.compras[i].escolha = v; if (!v) delete e.compras[i].escolha; }); break;
    case 'ts-pessoa': destaqueOpcao = ID_TEMPLATE_I; aplicar((e) => mudarTemplate(e, i, 'pessoa', v)); break;
    case 'ts-template': destaqueOpcao = ID_TEMPLATE_I; aplicar((e) => mudarTemplate(e, i, 'escolha', v.trim())); break;
    case 'ts-tier5': destaqueOpcao = ID_TEMPLATE_I; aplicar((e) => alternarTier5(e, i, el.checked)); break;
    case 'compra-pessoa': aplicar((e) => { if (v) e.compras[i].pessoa = v; else delete e.compras[i].pessoa; }); break;
    case 'pp-pessoa': { const pid = el.getAttribute('data-id'); destaqueOpcao = pid; aplicar((e) => alternarParaPessoa(e, pid, el.getAttribute('data-k'), el.checked)); break; }
    case 'tsh-compartilhar': destaqueOpcao = ID_TALENT_SHARING; aplicar((e) => alternarTalentSharing(e, el.getAttribute('data-v'), el.checked)); break;
    case 'escolha-multi': aplicar((e) => {
      const c = e.compras[i];
      let l = Array.isArray(c.escolha) ? c.escolha.slice() : c.escolha ? [c.escolha] : [];
      const val = el.getAttribute('data-v');
      l = l.filter((x) => normalizarNome(x) !== normalizarNome(val));
      if (el.checked) l.push(val);
      if (l.length) c.escolha = l; else delete c.escolha;
    }); break;
    case 'declarar': aplicar((e) => {
      const c = e.compras[i];
      const val = el.getAttribute('data-v');
      let l = Array.isArray(c.declaracoes) ? c.declaracoes.filter((x) => x !== val) : [];
      if (el.checked) l.push(val);
      if (l.length) c.declaracoes = l; else delete c.declaracoes;
    }); break;
    case 'swap': aplicar((e) => {
      // Vazio é "automático": o Builder tira da build o tier da pessoa e a situação.
      const c = e.compras[i];
      const sw = Object.assign({}, c.swap || {});
      const campo = el.getAttribute('data-campo');
      if (!v) delete sw[campo];
      else if (campo === 'situacao') sw.situacao = v;
      else sw[campo] = /^\d+$/.test(v) ? Number(v) : v;
      if (!Object.keys(sw).length) delete c.swap; else c.swap = sw;
    }); break;
    case 'custo-manual': aplicar((e) => { const n = parseInt(v, 10) || 0; if (n) e.compras[i].custoManual = n; else delete e.compras[i].custoManual; }); break;
    case 'desconto-manual': aplicar((e) => { const n = parseInt(v, 10) || 0; if (n > 0) e.compras[i].descontoManual = n; else delete e.compras[i].descontoManual; }); break;
    case 'backup-arquivo': {
      const f = el.files && el.files[0];
      if (!f) break;
      const leitor = new FileReader();
      leitor.onload = () => carregarBackup(String(leitor.result));
      leitor.readAsText(f);
      break;
    }
    case 'chargen': aplicar((e) => {
      e.chargenEncerrado = el.checked;
      if (el.checked && !e.foto) e.foto = fotoDoEstado(e);
    }); break;
    case 'drx-sete-dias': aplicar((e) => { e.drxSeteDias = el.checked; }); break;
    case 'par-drx': {
      const k = el.getAttribute('data-k');
      const val = String(v || '').trim();
      const atual = parDoDrx();
      if (!atual && k !== 'nome') { rascunhoParDrx = { ...rascunhoParDrx, [k]: val }; renderizarTudo(); break; }
      if (!atual && !val) break;
      aplicar((e) => {
        let c = (e.companions || []).find((x) => x && x.entrada === 'drx');
        if (!c) { c = { nome: val, obra: rascunhoParDrx.obra || '', tier: rascunhoParDrx.tier || 'X', entrada: 'drx', papel: 'contractor', estado: 'no séquito' }; e.companions.push(c); return; }
        if (k === 'nome') {
          if (!val) return;
          // Nome trocado: as compras feitas para ele (Power Swap, Template Stacking...) vão junto.
          for (const cp of e.compras || []) if (cp && typeof cp.pessoa === 'string' && normalizarNome(cp.pessoa) === normalizarNome(c.nome)) cp.pessoa = val;
          c.nome = val;
        } else if (k === 'tier') c.tier = ['X', 'Y', 'Z'].includes(val) ? val : parseInt(val, 10);
        else c.obra = val;
      });
      break;
    }
    case 'recompras-180-dias': aplicar((e) => { e.passaram180Dias = el.checked; }); break;
    case 'tempest-usa': {
      const k = el.getAttribute('data-k');
      destaqueOpcao = ID_TEMPEST;
      aplicar((e) => { e.tempest = Object.assign(normalizarTempest(e.tempest), { [k]: el.checked }); });
      break;
    }
    case 'tempest-pessoa': {
      const k = el.getAttribute('data-k');
      const tp = R && R.resumo && R.resumo.tempest;
      destaqueOpcao = ID_TEMPEST;
      aplicar((e) => {
        const n = normalizarTempest(e.tempest);
        // Save antigo com o número do séquito: a lista que está na tela vira marcas, e o número sai.
        if (tp && tp.usando.legado) for (const p of tp.usando.pessoas) n.quem[p.chave] = p.usa;
        n.sequito = null;
        n.quem[k] = el.checked;
        e.tempest = n;
      });
      break;
    }
    case 'missao-situacao': aplicar((e) => { e.missoes[i].situacao = v; }); break;
    case 'mg-extra-feito': {
      const k = parseInt(el.getAttribute('data-k'), 10);
      aplicar((e) => { const o = e.missoes[i] && e.missoes[i].objetivos && e.missoes[i].objetivos[k]; if (o) { if (el.checked) o.feito = true; else delete o.feito; } });
      break;
    }
    case 'cp-situacao': aplicar((e) => { e.companions[i].estado = v; }); break;
    case 'ganho-situacao': {
      const de = el.getAttribute('data-de');
      const k = parseInt(el.getAttribute('data-k'), 10);
      aplicar((e) => {
        const it = itemDaCompanionGanha(e, de, i, k);
        if (!it) return;
        if (v === 'no séquito') delete it.estado; else it.estado = v;
      });
      break;
    }
    case 'wp-adicionar': {
      const perk = acharWaifuPerk(D, v);
      if (!perk) break;
      wpListaToda = -1;
      aplicar((e) => {
        const cp = donoDosPerks(e, el, i);
        if (!cp) return;
        const atuais = Array.isArray(cp.waifuPerks) ? cp.waifuPerks : [];
        if (atuais.some((x) => chaveWaifuPerk(x) === chaveWaifuPerk(perk.titulo))) return;
        // Os pré-requisitos na mesma pessoa vêm antes; o perk novo entra depois deles.
        cp.waifuPerks = atuais.concat([perk.titulo]);
      });
      break;
    }
    case 'visita-dr': {
      filtroVisita[el.getAttribute('data-k')] = parseInt(v, 10) || 1;
      if (filtroVisita.drMin > filtroVisita.drMax) filtroVisita[el.getAttribute('data-k') === 'drMin' ? 'drMax' : 'drMin'] = filtroVisita[el.getAttribute('data-k')];
      renderizarTudo();
      break;
    }
    case 'mundo-dr': {
      filtroMundos[el.getAttribute('data-k')] = parseInt(v, 10) || 1;
      if (filtroMundos.drMin > filtroMundos.drMax) filtroMundos[el.getAttribute('data-k') === 'drMin' ? 'drMax' : 'drMin'] = filtroMundos[el.getAttribute('data-k')];
      renderizarTudo();
      break;
    }
    case 'meu-marcar':
      if (el.checked) meusMarcados.add(id); else meusMarcados.delete(id);
      renderizarTudo();
      break;
    case 'meus-arquivo': {
      const f = el.files && el.files[0];
      if (!f) break;
      const leitor = new FileReader();
      leitor.onload = () => importarMeus(String(leitor.result));
      leitor.readAsText(f);
      break;
    }
    case 'arquivo': {
      const f = el.files && el.files[0];
      if (!f) break;
      const leitor = new FileReader();
      leitor.onload = () => importar(String(leitor.result));
      leitor.readAsText(f);
      break;
    }
    default: break;
  }
}

// Foca um botão só se ele aparece na tela (no desktop o livro-caixa é um painel fixo e não tem Fechar).
// Troca a missão i de lugar com a vizinha (passo -1 sobe, +1 desce). A ordem da lista é a ordem do texto da build.
// O foco acompanha a missão movida, para dar para subir várias casas seguidas pelo teclado.
function moverMissao(i, passo) {
  const j = i + passo;
  if (!(i >= 0 && j >= 0 && j < E.missoes.length)) return;
  if (missaoEmEdicao === i) missaoEmEdicao = j;
  else if (missaoEmEdicao === j) missaoEmEdicao = i;
  aplicar((e) => { const [m] = e.missoes.splice(i, 1); e.missoes.splice(j, 0, m); });
  const alvo = $('[data-foco="missao-' + (passo < 0 ? 'subir' : 'descer') + ':' + j + '"]');
  const outro = $('[data-foco="missao-' + (passo < 0 ? 'descer' : 'subir') + ':' + j + '"]');
  if (alvo && !alvo.disabled) alvo.focus(); else if (outro) outro.focus();
}

// Troca a companion da posição j do séquito com a vizinha (passo -1 sobe, +1 desce). A ordem do séquito é a ordem do
// texto da build e de todo lugar que lista as companions; fica salva com a build. As ganhas em missão ou PvP entram na
// mesma ordem: duas próprias trocam de lugar em E.companions; com uma ganha no meio, a troca fica em ordemCompanions.
function moverCompanion(j, passo) {
  const k = j + passo;
  const { ordem } = ordemDoSequito();
  if (!(j >= 0 && k >= 0 && k < ordem.length)) return;
  const a = ordem[j];
  const b = ordem[k];
  if (a.p != null && b.p != null) {
    if (companionEmEdicao === a.p) companionEmEdicao = b.p;
    else if (companionEmEdicao === b.p) companionEmEdicao = a.p;
    if (wpListaToda === a.p) wpListaToda = b.p;
    else if (wpListaToda === b.p) wpListaToda = a.p;
  }
  aplicar((e) => {
    const s = ordemDoSequito(e);
    const x = s.ordem[j];
    const y = s.ordem[k];
    if (x.p != null && y.p != null) [e.companions[x.p], e.companions[y.p]] = [e.companions[y.p], e.companions[x.p]];
    else [s.ordem[j], s.ordem[k]] = [y, x];
    e.ordemCompanions = tokensDaOrdemDeCompanions(s.ordem, s.chaves);
  });
  const alvo = $('[data-foco="cp-' + (passo < 0 ? 'subir' : 'descer') + ':' + k + '"]');
  const outro = $('[data-foco="cp-' + (passo < 0 ? 'descer' : 'subir') + ':' + k + '"]');
  if (alvo && !alvo.disabled) alvo.focus(); else if (outro) outro.focus();
}

// Tira a companion i de E.companions sem mexer no lugar das ganhas que vêm depois dela no séquito.
function removerCompanion(e, i) {
  const s = ordemDoSequito(e);
  e.companions.splice(i, 1);
  e.ordemCompanions = tokensDaOrdemDeCompanions(s.ordem.filter((x) => x.p !== i), s.chaves);
}

function focarSeVisivel(seletor) {
  const el = $(seletor);
  if (el && el.getClientRects().length && window.getComputedStyle(el).visibility !== 'hidden') el.focus();
}

function aoTeclar(ev) {
  const mod = ev.ctrlKey || ev.metaKey;
  const alvo = ev.target || {};
  // Várias missões: Enter vai para a próxima linha (e cria uma se for a última); Ctrl+Enter adiciona todas.
  if (ev.key === 'Enter' && missoesLote && alvo.closest && alvo.closest('#lote-missoes') && alvo.tagName !== 'TEXTAREA' && alvo.tagName !== 'BUTTON') {
    if (mod) { ev.preventDefault(); salvarLoteDeMissoes(); return; }
    if (alvo.classList && alvo.classList.contains('lote-campo') && alvo.tagName === 'INPUT') {
      ev.preventDefault();
      const i = parseInt(alvo.getAttribute('data-i'), 10);
      let k = i + 1;
      if (k >= missoesLote.linhas.length) { k = adicionarLinhaNoLote(i); renderizarTudo(); }
      focarNoLote(k);
      return;
    }
  }
  // Várias companions: o mesmo do lote de missões (a busca do banco fica com o Enter dela).
  if (ev.key === 'Enter' && companionsLote && alvo.closest && alvo.closest('#lote-companions') && alvo.tagName !== 'TEXTAREA' && alvo.tagName !== 'BUTTON') {
    if (mod) { ev.preventDefault(); salvarLoteDeCompanions(); return; }
    if (alvo.classList && alvo.classList.contains('lcp-campo') && alvo.tagName === 'INPUT') {
      ev.preventDefault();
      const i = parseInt(alvo.getAttribute('data-i'), 10);
      let k = i + 1;
      if (k >= companionsLote.linhas.length) { k = adicionarLinhaNoLoteCp(i); renderizarTudo(); }
      focarNoLoteCp(k);
      return;
    }
  }
  if (mod && (ev.key === 'z' || ev.key === 'Z') && !ev.target.matches('input[type="text"], input[type="search"], textarea')) {
    ev.preventDefault();
    if (ev.shiftKey) refazer();
    else desfazer();
  } else if (mod && (ev.key === 'y' || ev.key === 'Y') && !ev.target.matches('input[type="text"], input[type="search"], textarea')) {
    ev.preventDefault();
    refazer();
  } else if (mod && (ev.key === 's' || ev.key === 'S')) {
    ev.preventDefault();
    salvarDoTopo();
  } else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp' || ev.key === 'Escape') && alvo.classList && alvo.classList.contains('resultado') && alvo.closest('.resultados-personagem')) {
    // Setas andam pela lista de personagens; Escape volta para a busca.
    const itens = [...alvo.closest('.resultados-personagem').querySelectorAll('.resultado')];
    const k = itens.indexOf(alvo);
    ev.preventDefault();
    if (ev.key === 'Escape' || (ev.key === 'ArrowUp' && k <= 0)) {
      const inp = buscaDosResultados(alvo);
      if (inp) inp.focus();
    } else {
      const prox = itens[ev.key === 'ArrowDown' ? Math.min(k + 1, itens.length - 1) : k - 1];
      if (prox) prox.focus();
    }
  } else if (ev.key === 'ArrowDown' && alvo.classList && alvo.classList.contains('busca-personagem')) {
    const lista = $('#' + alvo.id.replace(/-busca$/, '-resultados'));
    const primeiro = lista && lista.querySelector('.resultado');
    if (primeiro) {
      ev.preventDefault();
      primeiro.focus();
    }
  } else if (ev.key === 'Enter' && alvo.classList && alvo.classList.contains('busca-personagem')) {
    // Enter escolhe o primeiro resultado da busca de personagens.
    const lista = $('#' + alvo.id.replace(/-busca$/, '-resultados'));
    const primeiro = lista && lista.querySelector('.resultado');
    if (primeiro) {
      ev.preventDefault();
      primeiro.click();
    }
  } else if (ev.key === 'Escape' && alvo.id === 'busca' && busca) {
    ev.preventDefault();
    busca = '';
    alvo.value = '';
    renderizarTudo();
    alvo.focus();
  } else if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && menuIdioma && alvo.closest && alvo.closest('.idioma-menu')) {
    ev.preventDefault();
    const itens = [...doc.querySelectorAll('.idioma-menu [role="menuitemradio"]')];
    const k = itens.indexOf(alvo);
    const prox = itens[(k + (ev.key === 'ArrowDown' ? 1 : itens.length - 1)) % itens.length];
    if (prox) prox.focus();
  } else if (ev.key === 'Escape' && menuIdioma) {
    menuIdioma = false;
    renderizarTudo();
    const b = $('[data-a="idioma-menu"]');
    if (b) b.focus();
  } else if (ev.key === 'Escape' && confirmarLimpar) {
    confirmarLimpar = false;
    renderizarTudo();
    const b = $('[data-a="limpar"]');
    if (b) b.focus();
  } else if (ev.key === 'Escape' && livroAberto) {
    livroAberto = false;
    renderizarTudo();
    const b = $('[data-a="abrir-livro"]');
    if (b) b.focus();
  }
}

// ---------------------------------------------------------------------------
// Início

// ---------------------------------------------------------------------------
// Sincronização com a conta Google (fonte/nuvem.js). Sem GOOGLE_CLIENT_ID (fonte/nuvem-config.js), nada disto aparece.
// O login usa o Google Identity Services só com o escopo drive.appdata. O acesso vale uma hora; depois disso,
// a próxima ação com toque (Salvar, Sincronizar agora) pede outro ao Google, numa janela que abre e fecha sozinha.

let nuvem = { ligado: false, email: '', ultimo: null, token: '', expira: 0, estado: 'parado', erro: '', aviso: '', rodando: false, deNovo: false, base: {}, apagados: {}, baseMeus: {}, apagadosMeus: {}, emUsoMudouFora: null };
let clienteGoogle = null; // cliente de token do Google Identity Services
let clienteCodigo = null; // cliente de código (login pelo servidor de renovação, SERVIDOR_NUVEM)
let timerNuvem = null;
let desenhoAdiado = false; // a sincronização trouxe mudanças enquanto a pessoa digitava: desenha quando ela sair do campo
let nuvemLigada = false; // ouvintes de visibilidade e o relógio já foram ligados
let timerAutoSalvar = null;
let recarregarAdiado = null; // { id, estado }: a build aberta mudou em outro aparelho enquanto a pessoa digitava
const CONFERIR_A_CADA = 5000; // com a página aberta, confere a conta a cada 5 s (uma listagem leve, sem baixar nada)

// Nome deste aparelho. Na primeira vez sai do navegador (celular, tablet ou computador); a pessoa pode trocar.
function nomeDoAparelho() {
  const guardado = (lerLocal(CHAVE_APARELHO) || '').trim();
  if (guardado) return guardado.slice(0, 40);
  const ua = (window.navigator && window.navigator.userAgent) || '';
  const tablet = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) || (/Macintosh/i.test(ua) && window.navigator.maxTouchPoints > 1);
  const celular = !tablet && /Mobi|iPhone|iPod|Android/i.test(ua);
  const nome = t(tablet ? 'aparelho.tablet' : celular ? 'aparelho.celular' : 'aparelho.computador');
  gravarLocal(CHAVE_APARELHO, nome);
  return nome;
}

function definirNomeDoAparelho(nome) {
  const n = String(nome || '').trim().slice(0, 40);
  if (n) gravarLocal(CHAVE_APARELHO, n);
}

// Com a conta conectada, a build aberta (que tem nome) é salva sozinha logo depois de cada mudança
// e vai para a conta, para os outros aparelhos acompanharem.
function agendarAutoSalvar() {
  if (!nuvemDisponivel() || !nuvem.ligado || !saveEmUso) return;
  clearTimeout(timerAutoSalvar);
  timerAutoSalvar = setTimeout(autoSalvar, 800);
}

function autoSalvar() {
  timerAutoSalvar = null;
  if (!nuvem.ligado || !saveEmUso) return;
  const s = acharSalvamento(salvamentos, saveEmUso);
  if (!s || !temMudancaNaoSalva()) return;
  try {
    guardarVersaoDeOutroAparelho(s.id);
    salvamentos = atualizarSalvamento(salvamentos, s.id, { texto: renderizar(R, D), resumo: resumoDoSave(), foto: E.foto || undefined, aparelho: nomeDoAparelho() });
  } catch (e) {
    return;
  }
  guardarSalvamentos();
  const b = doc.querySelector('[data-a="salvar-topo"]');
  if (b) b.classList.remove('pendente');
  const est = doc.getElementById('estado-aberta');
  if (est) est.textContent = t('saves.autoOk') + ' ' + t('saves.ultimaMudanca', quandoESonde(acharSalvamento(salvamentos, saveEmUso)));
  atualizarNuvemNaTela();
}

// Confere, sem baixar nada, se outro aparelho gravou na conta; se gravou, sincroniza.
async function conferirNuvem() {
  if (!nuvemDisponivel() || !nuvem.ligado || nuvem.rodando || nuvem.conferindo || doc.visibilityState === 'hidden') return;
  if (nuvem.esperarAte && Date.now() < nuvem.esperarAte) return;
  if (!(await garantirAcesso())) return;
  if (nuvem.esperarAte && Date.now() < nuvem.esperarAte) return;
  if (temPendencia() && !timerNuvem) { sincronizarNuvem(); return; }
  nuvem.conferindo = true;
  try {
    const arqs = await clienteDoDrive(nuvem.token).listar();
    if (assinaturaDosArquivos(arqs) !== nuvem.versaoVista) sincronizarNuvem();
  } catch (e) {
    if (e instanceof ErroDeNuvem && e.codigo === 'login') { nuvem.token = ''; nuvem.expira = 0; nuvem.estado = 'precisaToque'; guardarNuvem(); atualizarNuvemNaTela(); }
    else nuvem.esperarAte = Date.now() + 30000; // sem rede ou Drive ocupado: tenta de novo daqui a pouco
  } finally {
    nuvem.conferindo = false;
  }
}

// O acesso do Google vale uma hora. Perto de vencer (ou vencido), o próximo toque na página pede outro:
// o navegador só abre a janela do Google dentro de um toque.
function renovarNoToque(ev) {
  if (!nuvem.ligado || !clienteGoogle || nuvem.renovacao) return;
  if (ev && ev.target && ev.target.closest && ev.target.closest('[data-a="nuvem-topo"], [data-a="nuvem-sincronizar"], [data-a="nuvem-entrar"], [data-a="nuvem-sair"]')) return;
  if (nuvem.expira - Date.now() > 3 * 60000) return;
  if (nuvem.ultimoPedido && Date.now() - nuvem.ultimoPedido < 120000) return;
  nuvem.ultimoPedido = Date.now();
  pedirAcessoGoogle(false);
}

const nuvemDisponivel = () => !!GOOGLE_CLIENT_ID;
const acessoValido = () => !!nuvem.token && Date.now() < nuvem.expira - 60000;

function lerJsonLocal(chave, padrao) {
  try {
    const v = JSON.parse(lerLocal(chave) || 'null');
    return v && typeof v === 'object' && !Array.isArray(v) ? v : padrao;
  } catch (e) {
    return padrao;
  }
}

function lerNuvemGuardada() {
  const n = lerJsonLocal(CHAVE_NUVEM, {});
  nuvem.ligado = !!n.ligado;
  nuvem.email = typeof n.email === 'string' ? n.email : '';
  nuvem.ultimo = typeof n.ultimo === 'string' ? n.ultimo : null;
  const tk = lerJsonLocal(CHAVE_NUVEM_TOKEN, {});
  nuvem.token = typeof tk.token === 'string' ? tk.token : '';
  nuvem.expira = Number(tk.expira) || 0;
  nuvem.renovacao = typeof tk.renovacao === 'string' ? tk.renovacao : '';
  nuvem.base = lerJsonLocal(CHAVE_NUVEM_BASE, {});
  nuvem.apagados = lerJsonLocal(CHAVE_NUVEM_APAGADOS, {});
  nuvem.baseMeus = lerJsonLocal(CHAVE_NUVEM_BASE_MEUS, {});
  nuvem.apagadosMeus = lerJsonLocal(CHAVE_NUVEM_APAGADOS_MEUS, {});
}

function guardarNuvem() {
  gravarLocal(CHAVE_NUVEM, JSON.stringify({ ligado: nuvem.ligado, email: nuvem.email, ultimo: nuvem.ultimo }));
  gravarLocal(CHAVE_NUVEM_TOKEN, JSON.stringify({ token: nuvem.token, expira: nuvem.expira, renovacao: nuvem.renovacao || '' }));
  gravarLocal(CHAVE_NUVEM_BASE, JSON.stringify(nuvem.base));
  gravarLocal(CHAVE_NUVEM_APAGADOS, JSON.stringify(nuvem.apagados));
  gravarLocal(CHAVE_NUVEM_BASE_MEUS, JSON.stringify(nuvem.baseMeus));
  gravarLocal(CHAVE_NUVEM_APAGADOS_MEUS, JSON.stringify(nuvem.apagadosMeus));
}

// Carrega o script do Google uma vez. Sem internet, falha quieto: o resto do site segue igual.
function carregarGoogle() {
  if (!nuvemDisponivel() || clienteGoogle) return;
  const prontos = () => {
    const g = window.google && window.google.accounts && window.google.accounts.oauth2;
    if (!g || clienteGoogle) return;
    clienteGoogle = g.initTokenClient({ client_id: GOOGLE_CLIENT_ID, scope: ESCOPO_DRIVE, callback: aoReceberAcesso, error_callback: aoFalharAcesso });
    if (SERVIDOR_NUVEM && g.initCodeClient) {
      const cfg = { client_id: GOOGLE_CLIENT_ID, scope: ESCOPO_DRIVE, ux_mode: 'popup', callback: aoReceberCodigo, error_callback: aoFalharAcesso };
      if (nuvem.email) cfg.login_hint = nuvem.email;
      clienteCodigo = g.initCodeClient(cfg);
    }
  };
  if (window.google && window.google.accounts && window.google.accounts.oauth2) { prontos(); return; }
  const velho = doc.getElementById('gsi-google');
  if (velho && !velho.dataset.falhou) return; // ainda carregando
  if (velho) velho.remove();
  const sc = doc.createElement('script');
  sc.id = 'gsi-google';
  sc.src = 'https://accounts.google.com/gsi/client';
  sc.async = true;
  sc.onload = prontos;
  sc.onerror = () => { sc.dataset.falhou = '1'; };
  doc.head.appendChild(sc);
}

// Abre a janela do Google. Precisa rodar dentro de um toque (o navegador bloqueia janela sem toque).
function pedirAcessoGoogle(primeiraVez) {
  if (!clienteGoogle) {
    carregarGoogle();
    nuvem.erro = t('nuvem.semGoogle');
    atualizarNuvemNaTela();
    return;
  }
  nuvem.erro = '';
  if (clienteCodigo && !nuvem.servidorFalhou) { clienteCodigo.requestCode(); return; }
  const op = { prompt: primeiraVez && !nuvem.ligado ? 'select_account' : '' };
  if (nuvem.email) op.hint = nuvem.email;
  clienteGoogle.requestAccessToken(op);
}

function aoReceberAcesso(resp) {
  const g = window.google && window.google.accounts && window.google.accounts.oauth2;
  if (!resp || resp.error || !resp.access_token) {
    nuvem.erro = t('nuvem.loginFalhou');
    atualizarNuvemNaTela();
    return;
  }
  if (g && g.hasGrantedAllScopes && !g.hasGrantedAllScopes(resp, ESCOPO_DRIVE)) {
    nuvem.erro = t('nuvem.semPermissao');
    atualizarNuvemNaTela();
    return;
  }
  usarAcesso(resp.access_token, resp.expires_in);
}

// Grava o acesso novo (de uma hora) e sincroniza. Na primeira vez, liga a conta neste aparelho.
function usarAcesso(token, expiraEm) {
  const primeiraVez = !nuvem.ligado;
  nuvem.token = token;
  nuvem.expira = Date.now() + (Number(expiraEm) || 3600) * 1000;
  nuvem.ligado = true;
  nuvem.erro = '';
  nuvem.aviso = '';
  guardarNuvem();
  if (primeiraVez) renderizarTudo();
  if (!nuvem.email) {
    clienteDoDrive(nuvem.token).quemSou().then((u) => { if (u.email) { nuvem.email = u.email; guardarNuvem(); atualizarNuvemNaTela(); } }, () => { /* sem o e-mail, só não mostra */ });
  }
  sincronizarNuvem();
}

function aoFalharAcesso(err) {
  const tipo = err && err.type;
  nuvem.erro = tipo === 'popup_failed_to_open' ? t('nuvem.janelaBloqueada') : tipo === 'popup_closed' ? t('nuvem.janelaFechada') : t('nuvem.loginFalhou');
  if (nuvem.ligado) nuvem.estado = 'precisaToque';
  atualizarNuvemNaTela();
}

// Login pelo servidor de renovação: o Google manda um código, o servidor troca por um acesso e por uma
// chave de renovação cifrada, que fica neste aparelho e numa cópia na pasta do app (para os outros aparelhos).
async function aoReceberCodigo(resp) {
  if (!resp || resp.error || !resp.code) {
    nuvem.erro = t('nuvem.loginFalhou');
    atualizarNuvemNaTela();
    return;
  }
  if (resp.scope && !String(resp.scope).split(' ').includes(ESCOPO_DRIVE)) {
    nuvem.erro = t('nuvem.semPermissao');
    atualizarNuvemNaTela();
    return;
  }
  let r;
  try {
    r = await clienteDoServidor(SERVIDOR_NUVEM).trocar(resp.code);
  } catch (e) {
    // Servidor fora do ar ou mal configurado: o próximo toque usa o login de uma hora, como antes.
    nuvem.servidorFalhou = true;
    nuvem.erro = t('nuvem.servidorFalhou') + (e && e.message ? ' (' + e.message + ')' : '');
    atualizarNuvemNaTela();
    return;
  }
  if (r.renovacao) nuvem.renovacao = r.renovacao;
  usarAcesso(r.access_token, r.expires_in);
  const drive = clienteDoDrive(r.access_token);
  try {
    if (r.renovacao) await gravarRenovacaoNaConta(drive, r.renovacao);
    else if (!nuvem.renovacao) {
      nuvem.renovacao = await lerRenovacaoDaConta(drive);
      guardarNuvem();
      atualizarNuvemNaTela();
    }
  } catch (e) { /* sem a cópia na conta, este aparelho renova no toque */ }
}

// Pede um acesso novo ao servidor, sem toque. Devolve true se conseguiu.
let renovando = null;
function renovarSemToque() {
  if (!SERVIDOR_NUVEM || !nuvem.ligado || !nuvem.renovacao) return Promise.resolve(false);
  if (renovando) return renovando;
  renovando = (async () => {
    try {
      const r = await clienteDoServidor(SERVIDOR_NUVEM).renovar(nuvem.renovacao);
      nuvem.token = r.access_token;
      nuvem.expira = Date.now() + (Number(r.expires_in) || 3600) * 1000;
      if (nuvem.estado === 'precisaToque') nuvem.estado = 'ok';
      nuvem.erro = '';
      guardarNuvem();
      atualizarNuvemNaTela();
      return true;
    } catch (e) {
      if (e instanceof ErroDeNuvem && e.codigo === 'login') { nuvem.renovacao = ''; nuvem.estado = 'precisaToque'; guardarNuvem(); }
      else nuvem.esperarAte = Date.now() + 30000;
      atualizarNuvemNaTela();
      return false;
    } finally {
      renovando = null;
    }
  })();
  return renovando;
}

// Renova antes de vencer (faltando 5 min), sem toque, quando há o servidor.
async function garantirAcesso() {
  if (nuvem.renovacao && nuvem.expira - Date.now() < 5 * 60000) await renovarSemToque();
  return acessoValido();
}

// Toque em "Sincronizar agora" ou no ícone da nuvem.
function sincronizarComToque() {
  if (!nuvem.ligado) return;
  if (acessoValido()) sincronizarNuvem();
  else if (nuvem.renovacao) sincronizarNuvem(); // renova sozinho antes de sincronizar
  else pedirAcessoGoogle(false);
}

// Os salvamentos mudaram aqui: manda para a conta logo (ou pede o acesso de novo, se venceu).
function nuvemMudou() {
  if (!nuvemDisponivel() || !nuvem.ligado) return;
  if (acessoValido()) {
    clearTimeout(timerNuvem);
    timerNuvem = setTimeout(() => { timerNuvem = null; sincronizarNuvem(); }, 300);
  } else if (nuvem.renovacao) {
    clearTimeout(timerNuvem);
    timerNuvem = setTimeout(() => { timerNuvem = null; sincronizarNuvem(); }, 300);
  } else {
    nuvem.estado = 'precisaToque';
    const ativo = window.navigator && window.navigator.userActivation;
    if (!ativo || ativo.isActive) pedirAcessoGoogle(false); // dentro de um toque: pede o acesso de novo
    else atualizarNuvemNaTela();
  }
}

// Há build ou personagem daqui que a conta ainda não tem?
function temPendencia() {
  return temPendenciaParaNuvem(salvamentos, nuvem.base, nuvem.apagados) || temPendenciaParaNuvem(meus, nuvem.baseMeus, nuvem.apagadosMeus, revDoMeu);
}

function marcarMeuApagadoNaNuvem(id) {
  if (nuvem.ligado && nuvem.baseMeus[id] !== undefined) {
    nuvem.apagadosMeus = { ...nuvem.apagadosMeus, [id]: new Date().toISOString() };
    guardarNuvem();
  }
}

function marcarApagadaNaNuvem(id) {
  if (nuvem.ligado && nuvem.base[id] !== undefined) {
    nuvem.apagados = { ...nuvem.apagados, [id]: new Date().toISOString() };
    guardarNuvem();
  }
}

// A build em uso mudou em outro aparelho e aqui há mudanças não salvas: antes de gravar por cima,
// a versão do outro aparelho vira uma cópia.
function guardarVersaoDeOutroAparelho(id) {
  if (nuvem.emUsoMudouFora !== id) return;
  const s = acharSalvamento(salvamentos, id);
  nuvem.emUsoMudouFora = null;
  if (!s) return;
  salvamentos = criarSalvamento(salvamentos, { nome: t('nuvem.copiaNome', s.nome, dataLegivel(revDoSave(s))), texto: s.texto, resumo: s.resumo, foto: s.foto, aparelho: s.editadoPor });
}

async function sincronizarNuvem() {
  if (!nuvemDisponivel() || !nuvem.ligado) return;
  if (nuvem.rodando) { nuvem.deNovo = true; return; }
  if (!(await garantirAcesso())) { nuvem.estado = 'precisaToque'; atualizarNuvemNaTela(); return; }
  if (nuvem.rodando) { nuvem.deNovo = true; return; }
  clearTimeout(timerNuvem);
  timerNuvem = null;
  nuvem.rodando = true;
  nuvem.estado = 'sincronizando';
  atualizarNuvemNaTela();
  const antes = salvamentos;
  const meusAntes = versaoMeus;
  const mudouAntes = temMudancaNaoSalva();
  let desenhar = false;
  try {
    const r = await sincronizarComNuvem({
      drive: clienteDoDrive(nuvem.token),
      local: salvamentos,
      base: nuvem.base,
      apagadosLocal: nuvem.apagados,
      emUso: saveEmUso,
      versaoBuilder: VERSAO_BUILDER,
      nomeDaCopia: (nome, s) => t('nuvem.copiaNome', nome, dataLegivel(revDoSave(s))),
      meus,
      baseMeus: nuvem.baseMeus,
      apagadosMeus: nuvem.apagadosMeus,
      nomeDaCopiaMeu: (nome) => t('nuvem.copiaNomeMeu', nome),
    });
    if (!nuvem.ligado) return; // saiu da conta no meio
    if (salvamentos !== antes || versaoMeus !== meusAntes) nuvem.deNovo = true; // a pessoa salvou no meio: junta de novo com a lista nova
    else desenhar = aplicarResultadoDaNuvem(r, mudouAntes);
    nuvem.versaoVista = r.versao;
    nuvem.tentouRenovar = false;
    nuvem.esperarAte = 0;
    nuvem.estado = 'ok';
    nuvem.erro = '';
    nuvem.ultimo = new Date().toISOString();
  } catch (e) {
    const codigo = e instanceof ErroDeNuvem ? e.codigo : 'drive';
    if (codigo === 'login') {
      nuvem.token = ''; nuvem.expira = 0; nuvem.estado = 'precisaToque'; nuvem.erro = '';
      if (nuvem.renovacao && !nuvem.tentouRenovar) nuvem.deNovo = true; // o Drive recusou: renova e tenta mais uma vez
      nuvem.tentouRenovar = true;
    }
    else { nuvem.estado = 'erro'; nuvem.erro = t(codigo === 'rede' ? 'nuvem.semRede' : 'nuvem.erroDrive'); nuvem.esperarAte = Date.now() + 30000; }
  } finally {
    nuvem.rodando = false;
    if (nuvem.ligado) guardarNuvem();
  }
  if (desenhar) desenharDepoisDaNuvem();
  else atualizarNuvemNaTela();
  if (nuvem.avisoTopo) { avisarNoTopo(nuvem.avisoTopo); nuvem.avisoTopo = ''; }
  if (nuvem.deNovo) { nuvem.deNovo = false; setTimeout(sincronizarNuvem, 300); }
}

// Grava o que a conta trouxe. Devolve true se a tela precisa ser desenhada de novo.
function aplicarResultadoDaNuvem(r, mudouAntes) {
  const avisosMeus = aplicarMeusDaNuvem(r.meus);
  nuvem.base = r.base;
  nuvem.apagados = r.apagados;
  if (!r.mudouLocal) {
    if (!avisosMeus) return false;
    if (avisosMeus.length) nuvem.aviso = avisosMeus.join(' ');
    return true;
  }
  const emUsoAntes = saveEmUso;
  salvamentos = r.lista;
  guardarSalvamentos(true);
  const avisos = [];
  if (r.emUso !== emUsoAntes) {
    definirSaveEmUso(r.emUso);
    if (!r.emUso) avisos.push(t('nuvem.emUsoApagada'));
  }
  if (r.emUsoMudou && saveEmUso) {
    const s = acharSalvamento(salvamentos, saveEmUso);
    if (!mudouAntes && editando()) {
      // A pessoa está digitando: acompanha a mudança quando ela sair do campo, se não mexer em nada antes.
      recarregarAdiado = { id: saveEmUso, estado: JSON.stringify(E) };
      nuvem.emUsoMudouFora = saveEmUso;
    } else if (!mudouAntes) {
      const guardaMsg = mensagemSaves;
      carregarVersao(saveEmUso);
      mensagemSaves = guardaMsg;
      if (s) { nuvem.avisoTopo = t('nuvem.emUsoAtualizada', s.nome, s.editadoPor || t('nuvem.outroAparelho')); avisos.push(nuvem.avisoTopo); }
    } else if (s) {
      nuvem.emUsoMudouFora = saveEmUso;
      avisos.push(t('nuvem.emUsoMudouFora', s.nome));
    }
  }
  const novas = r.recebidos.filter((id) => id !== saveEmUso).length;
  if (novas) avisos.push(t('nuvem.recebidas', novas));
  if (r.copias.length) avisos.push(t('nuvem.copias', r.copias.length));
  if (avisosMeus) avisos.push(...avisosMeus);
  nuvem.aviso = avisos.join(' ');
  return true;
}

// Grava os personagens que a conta trouxe. Devolve null se nada mudou aqui, ou os avisos para mostrar.
function aplicarMeusDaNuvem(rm) {
  if (!rm) return null;
  nuvem.baseMeus = rm.base;
  nuvem.apagadosMeus = rm.apagados;
  if (!rm.mudouLocal) return null;
  const troca = new Map((rm.trocados || []).map((x) => [x.de, x.para]));
  meus = rm.lista;
  lembrarMeusGravados();
  gravarLocal(CHAVE_MEUS, JSON.stringify(meus));
  const ids = new Set(meus.map((x) => x.id));
  if (meuEmEdicao && troca.has(meuEmEdicao.id)) meuEmEdicao = { ...meuEmEdicao, id: troca.get(meuEmEdicao.id) };
  meusMarcados = new Set([...meusMarcados].map((id) => troca.get(id) || id).filter((id) => ids.has(id)));
  recalcular(); // as tags dos personagens valem para Defense Rebates e o arquétipo Dragon
  const avisos = [];
  const copiasDeLa = rm.copias.filter((c) => !c.deAqui).length;
  const chegaram = rm.recebidos.length - copiasDeLa;
  if (chegaram) avisos.push(t('nuvem.meusRecebidos', chegaram));
  if (rm.removidos.length) avisos.push(t('nuvem.meusApagados', rm.removidos.length));
  if (rm.copias.length) avisos.push(t('nuvem.meusCopias', rm.copias.length));
  return avisos;
}

const editando = () => {
  const a = doc.activeElement;
  return !!(a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|file|range)$/i.test(a.type || ''))));
};

function desenharDepoisDaNuvem() {
  if (editando()) { desenhoAdiado = true; atualizarNuvemNaTela(); return; }
  lembrarFormularioDoMeu();
  renderizarTudo();
}

function sairDaNuvem() {
  // Não revoga o acesso no Google: isso desligaria também os outros aparelhos. Só esquece a conta aqui.
  clearTimeout(timerNuvem);
  nuvem = { ...nuvem, ligado: false, email: '', ultimo: null, token: '', expira: 0, renovacao: '', servidorFalhou: false, estado: 'parado', erro: '', aviso: t('nuvem.saiu'), base: {}, apagados: {}, baseMeus: {}, apagadosMeus: {}, emUsoMudouFora: null, versaoVista: '' };
  recarregarAdiado = null;
  guardarNuvem();
  renderizarTudo();
}

function textoDoEstadoDaNuvem() {
  if (!nuvem.ligado) return t('nuvem.topoEntrar');
  if (nuvem.estado === 'sincronizando') return t('nuvem.sincronizando');
  if (!acessoValido() && nuvem.renovacao) return t('nuvem.renovando');
  if (nuvem.estado === 'precisaToque' || !acessoValido()) return t('nuvem.precisaToque');
  if (nuvem.estado === 'erro' && nuvem.erro) return nuvem.erro;
  if (temPendencia()) return t('nuvem.pendente');
  return nuvem.ultimo ? t('nuvem.ultimo', dataLegivel(nuvem.ultimo)) : t('nuvem.conectadoSemEmail');
}

function classeDaNuvem() {
  if (!nuvem.ligado) return 'desligada';
  if (nuvem.estado === 'sincronizando') return 'sincronizando';
  if (!acessoValido() && nuvem.renovacao) return 'sincronizando';
  if (nuvem.estado === 'precisaToque' || !acessoValido()) return 'precisa';
  if (nuvem.estado === 'erro') return 'erro';
  return 'ok';
}

function botaoNuvemDoTopo() {
  if (!nuvemDisponivel()) return '';
  const txt = textoDoEstadoDaNuvem();
  return '<button class="btn icone nuvem-topo ' + classeDaNuvem() + '" id="nuvem-topo" data-a="nuvem-topo" data-foco="nuvem-topo" title="' + esc(txt) + '" aria-label="' + esc(txt) + '">' + svgIcone('nuvem') + '</button>';
}

function renderNuvem() {
  if (!nuvemDisponivel()) return '';
  const aviso = nuvem.aviso ? '<div class="mensagem" role="status"><p style="margin:2px 0">' + esc(nuvem.aviso) + '</p></div>' : '';
  const erro = nuvem.erro && nuvem.estado !== 'erro' ? '<div class="mensagem erro" role="status"><p style="margin:2px 0">' + esc(nuvem.erro) + '</p></div>' : '';
  const titulo = '<h2>' + svgIcone('nuvem') + ' ' + esc(t('nuvem.titulo')) + '</h2>';
  if (!nuvem.ligado) {
    return (
      '<section class="secao-saves secao-nuvem" id="nuvem-caixa">' + titulo +
      '<p class="dica">' + esc(t('nuvem.dica')) + ' <a href="privacidade.html" target="_blank" rel="noopener">' + esc(t('nuvem.privacidade')) + '</a></p>' +
      '<div class="linha-botoes"><button class="btn primario" data-a="nuvem-entrar" data-foco="nuvem-entrar">' + esc(t('nuvem.entrar')) + '</button></div>' +
      erro + aviso + '</section>'
    );
  }
  const ultima = salvamentos.reduce((m, s) => (!m || Date.parse(revDoSave(s)) > Date.parse(revDoSave(m)) ? s : m), null);
  return (
    '<section class="secao-saves secao-nuvem" id="nuvem-caixa">' + titulo +
    '<p>' + esc(nuvem.email ? t('nuvem.conectado', nuvem.email) : t('nuvem.conectadoSemEmail')) + '</p>' +
    '<p class="dica estado-nuvem ' + classeDaNuvem() + '" id="nuvem-estado" role="status" aria-live="polite">' + esc(textoDoEstadoDaNuvem()) + '</p>' +
    (ultima ? '<p class="dica">' + esc(t('nuvem.ultimaNaConta', ultima.nome, quandoESonde(ultima))) + '</p>' : '') +
    '<div class="formulario"><label class="campo">' + esc(t('nuvem.aparelho')) + '<input type="text" maxlength="40" data-a="aparelho-nome" value="' + esc(nomeDoAparelho()) + '"></label></div>' +
    '<div class="linha-botoes"><button class="btn primario" data-a="nuvem-sincronizar" data-foco="nuvem-sincronizar">' + esc(t('nuvem.sincronizar')) + '</button>' +
    '<button class="btn" data-a="nuvem-sair" data-foco="nuvem-sair">' + esc(t('nuvem.sair')) + '</button></div>' +
    '<p class="dica">' + esc(t('nuvem.oQueSincroniza')) + '</p>' +
    erro + aviso + '</section>'
  );
}

// Atualiza só o ícone e a caixa da nuvem, sem desenhar a página (não atrapalha quem está digitando).
function atualizarNuvemNaTela() {
  if (!doc || !nuvemDisponivel()) return;
  const b = doc.getElementById('nuvem-topo');
  const txt = textoDoEstadoDaNuvem();
  if (b) {
    b.className = 'btn icone nuvem-topo ' + classeDaNuvem();
    b.title = txt;
    b.setAttribute('aria-label', txt);
  }
  const caixa = doc.getElementById('nuvem-caixa');
  if (!caixa) return;
  if (caixa.contains(doc.activeElement)) {
    const e = doc.getElementById('nuvem-estado');
    if (e) { e.textContent = txt; e.className = 'dica estado-nuvem ' + classeDaNuvem(); }
    return;
  }
  const novo = doc.createElement('div');
  novo.innerHTML = renderNuvem();
  if (novo.firstElementChild) caixa.replaceWith(novo.firstElementChild);
}

function ligarNuvem() {
  if (!nuvemDisponivel() || nuvemLigada) return;
  nuvemLigada = true;
  carregarGoogle();
  if (nuvem.ligado) {
    if (acessoValido() || nuvem.renovacao) sincronizarNuvem();
    else { nuvem.estado = 'precisaToque'; atualizarNuvemNaTela(); }
  }
  doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState !== 'visible' || !nuvem.ligado) return;
    if (!acessoValido() && !nuvem.renovacao) { nuvem.estado = 'precisaToque'; atualizarNuvemNaTela(); return; }
    conferirNuvem();
  });
  setInterval(() => {
    if (!nuvem.ligado) return;
    if (acessoValido() || nuvem.renovacao) conferirNuvem();
    else if (nuvem.estado !== 'precisaToque') { nuvem.estado = 'precisaToque'; atualizarNuvemNaTela(); }
  }, CONFERIR_A_CADA);
  doc.addEventListener('focusout', () => {
    setTimeout(() => {
      if (editando()) return;
      if (recarregarAdiado) {
        const r = recarregarAdiado;
        recarregarAdiado = null;
        if (saveEmUso === r.id && JSON.stringify(E) === r.estado) {
          nuvem.emUsoMudouFora = null;
          carregarVersao(r.id);
          const s = acharSalvamento(salvamentos, r.id);
          if (s) avisarNoTopo(t('nuvem.emUsoAtualizada', s.nome, s.editadoPor || t('nuvem.outroAparelho')));
          desenhoAdiado = false;
          return;
        }
      }
      if (desenhoAdiado) { desenhoAdiado = false; lembrarFormularioDoMeu(); renderizarTudo(); }
    }, 0);
  });
  doc.addEventListener('click', renovarNoToque, true);
  window.addEventListener('focus', () => conferirNuvem());
}

// ---------------------------------------------------------------------------
// Versão nova do site (fonte/versao-site.js). Depois de uma publicação, quem está com a página aberta segue na
// versão antiga até recarregar. A página confere o versao.json de tempos em tempos e, se saiu outra, mostra uma
// faixa no alto com o botão Recarregar. Antes de recarregar, guarda tudo: o campo que está sendo digitado, o
// rascunho, a build aberta e, com a conta Google ligada, o que ainda não foi para a conta.

let versaoSite = { atual: '', nova: '', ultima: 0, conferindo: false, recarregando: false, dispensada: '', idioma: '' };

function ligarAvisoDeVersao() {
  const protocolo = window.location && window.location.protocol;
  if (protocolo !== 'https:' && protocolo !== 'http:') return; // arquivo aberto do disco: não há o que conferir
  if (typeof window.fetch !== 'function') return;
  versaoSite.atual = doc.body ? doc.body.getAttribute('data-montagem') || '' : '';
  if (!montagemValida(versaoSite.atual)) return;
  versaoSite.dispensada = lerSessao(CHAVE_VERSAO_DISPENSADA) || '';
  setTimeout(() => conferirVersaoDoSite(true), 20000);
  setInterval(() => conferirVersaoDoSite(true), CONFERIR_VERSAO_A_CADA);
  doc.addEventListener('visibilitychange', () => { if (doc.visibilityState === 'visible') conferirVersaoDoSite(false); });
  window.addEventListener('focus', () => conferirVersaoDoSite(false));
  window.addEventListener('online', () => conferirVersaoDoSite(false));
  window.addEventListener('resize', ajustarAlturaDaFaixa);
}

async function conferirVersaoDoSite(sempre) {
  if (versaoSite.conferindo || versaoSite.recarregando || versaoSite.nova) return;
  if (doc.visibilityState === 'hidden') return;
  if (!sempre && Date.now() - versaoSite.ultima < INTERVALO_MINIMO_VERSAO) return;
  versaoSite.ultima = Date.now();
  versaoSite.conferindo = true;
  try {
    const r = await window.fetch(enderecoDaVersao(window.location.href, Date.now()), { cache: 'no-store' });
    if (!r.ok) return;
    const publicada = lerVersaoPublicada(await r.text());
    if (haVersaoNova(versaoSite.atual, publicada)) {
      versaoSite.nova = publicada;
      desenharFaixaDeVersao();
    }
  } catch (e) {
    /* sem rede: tenta de novo na próxima vez */
  } finally {
    versaoSite.conferindo = false;
  }
}

function desenharFaixaDeVersao() {
  let faixa = doc.getElementById('faixa-versao');
  if (!versaoSite.nova || versaoSite.dispensada === versaoSite.nova) {
    if (faixa) faixa.remove();
    doc.body.classList.remove('com-faixa-versao');
    doc.documentElement.style.removeProperty('--faixa-h');
    return;
  }
  if (!faixa) {
    faixa = doc.createElement('div');
    faixa.id = 'faixa-versao';
    faixa.className = 'faixa-versao';
    faixa.setAttribute('role', 'status');
    faixa.addEventListener('click', aoClicarNaFaixa);
    doc.body.insertBefore(faixa, doc.body.firstChild);
  }
  const ocupado = versaoSite.recarregando;
  faixa.innerHTML =
    '<div class="faixa-versao-dentro">' +
    '<p class="faixa-versao-texto">' + svgIcone('info') + '<span>' + esc(t(ocupado ? 'versaoNova.guardando' : 'versaoNova.texto')) + '</span></p>' +
    '<div class="faixa-versao-botoes">' +
    '<button type="button" class="btn primario" data-versao="recarregar"' + (ocupado ? ' disabled' : '') + ' title="' + esc(t('versaoNova.dica')) + '">' + esc(t(ocupado ? 'versaoNova.recarregando' : 'versaoNova.recarregar')) + '</button>' +
    '<button type="button" class="btn icone" data-versao="depois"' + (ocupado ? ' disabled' : '') + ' aria-label="' + esc(t('versaoNova.depois')) + '" title="' + esc(t('versaoNova.depois')) + '">' + svgIcone('fechar') + '</button>' +
    '</div></div>';
  versaoSite.idioma = idiomaAtual();
  doc.body.classList.add('com-faixa-versao');
  ajustarAlturaDaFaixa();
}

function ajustarAlturaDaFaixa() {
  const faixa = doc.getElementById('faixa-versao');
  if (faixa) doc.documentElement.style.setProperty('--faixa-h', faixa.offsetHeight + 'px');
}

function aoClicarNaFaixa(ev) {
  const b = ev.target && ev.target.closest ? ev.target.closest('[data-versao]') : null;
  if (!b || b.disabled) return;
  if (b.getAttribute('data-versao') === 'depois') {
    versaoSite.dispensada = versaoSite.nova;
    gravarSessao(CHAVE_VERSAO_DISPENSADA, versaoSite.nova);
    desenharFaixaDeVersao();
    return;
  }
  recarregarNaVersaoNova();
}

const esperarMs = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function recarregarNaVersaoNova() {
  if (versaoSite.recarregando) return;
  versaoSite.recarregando = true;
  // Tira o foco antes de desenhar: o campo que estava sendo digitado avisa a mudança e ela entra na build.
  const ativo = doc.activeElement;
  if (ativo && ativo !== doc.body && typeof ativo.blur === 'function') ativo.blur();
  desenharFaixaDeVersao();
  try {
    await guardarTudoAntesDeRecarregar();
  } catch (e) { /* o rascunho já está guardado; segue */ }
  await buscarPaginaNova();
  window.location.reload();
}

// O rascunho e a lista de builds ficam neste aparelho (localStorage) e voltam depois de recarregar. Com a conta
// ligada, espera a build ir para a conta (até 10 s); se a conta não responder, o que faltou sobe ao reabrir.
async function guardarTudoAntesDeRecarregar() {
  gravarLocal(CHAVE_RASCUNHO, JSON.stringify(E));
  if (timerAutoSalvar) { clearTimeout(timerAutoSalvar); autoSalvar(); }
  guardarRolagem();
  if (!nuvemDisponivel() || !nuvem.ligado || !acessoValido()) return;
  const limite = Date.now() + 10000;
  let pedidos = 0;
  while (Date.now() < limite) {
    if (!nuvem.ligado || nuvem.estado === 'erro' || nuvem.estado === 'precisaToque') return;
    const pendente = temPendenciaParaNuvem(salvamentos, nuvem.base, nuvem.apagados);
    if (!nuvem.rodando && !pendente) return;
    if (!nuvem.rodando && pendente) {
      if (pedidos >= 2) return;
      pedidos++;
      sincronizarNuvem();
    }
    await esperarMs(250);
  }
}

// Pede a página de novo ao servidor, sem cache, para o recarregar abrir a versão nova. Logo depois de publicar,
// o servidor pode ainda entregar a antiga por alguns segundos: tenta até 3 vezes.
async function buscarPaginaNova() {
  const endereco = String(window.location.href).split('#')[0];
  for (let i = 0; i < 3; i++) {
    try {
      const r = await Promise.race([window.fetch(endereco, { cache: 'reload' }), esperarMs(6000).then(() => null)]);
      if (r && r.ok && montagemDoHtml(await r.text()) === versaoSite.nova) return;
    } catch (e) { /* sem rede: recarrega mesmo assim */ return; }
    await esperarMs(1500);
  }
}

export function iniciar(documento) {
  doc = documento;
  const bruto = $('#dados').textContent;
  D = JSON.parse(bruto);
  // Regras da casa (fora do livro): catálogo à parte, no <script id="casa">. Sem ele, a casa fica com catálogo vazio.
  let catalogoCasa = null;
  try { const el = $('#casa'); catalogoCasa = el ? JSON.parse(el.textContent) : null; } catch (e) { catalogoCasa = null; }
  D = comCasa(D, catalogoCasa);
  definirTraducaoDeDados((D.documento || {}).traducaoEn);
  IX = indexarDados(D);
  IX.titulos = new Map(BLOCOS.map((b) => [b.categoria, b.titulo]));
  try {
    const p = JSON.parse(lerLocal(CHAVE_PREFS) || 'null');
    if (p && typeof p === 'object') prefs = { ...prefs, ...p };
  } catch (e) { /* preferências inválidas: fica o padrão */ }
  const idioma = lerLocal(CHAVE_IDIOMA);
  if (idioma) definirIdioma(idioma);
  else definirIdioma((window.navigator.language || 'pt').toLowerCase().startsWith('en') ? 'en' : 'pt');
  doc.documentElement.lang = idiomaAtual() === 'en' ? 'en-US' : 'pt-BR';
  salvamentos = lerListaGuardada(lerLocal(CHAVE_SALVAMENTOS));
  saveEmUso = lerLocal(CHAVE_SAVE_EM_USO) || null;
  if (saveEmUso && !acharSalvamento(salvamentos, saveEmUso)) saveEmUso = null;
  meus = lerMeusGuardados(lerLocal(CHAVE_MEUS));
  lembrarMeusGravados();
  recentesPersonagem = lerRecentes();
  if (nuvemDisponivel()) lerNuvemGuardada();
  const rasc = lerLocal(CHAVE_RASCUNHO);
  if (rasc) {
    try {
      E = normalizarEstado(JSON.parse(rasc));
    } catch (e) {
      E = estadoVazio();
    }
  }
  recalcular();
  // A aba vem do link (#defenses...). Sem # ou com aba desconhecida, abre no Contrato, como antes.
  const lido = lerEndereco(window.location.hash, abasValidas());
  if (lido) { aba = lido.aba; pvpVista = lido.vistaPvp; }
  rolagens = lerRolagens(lerSessao(CHAVE_ROLAGEM));
  try { if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'; } catch (e) { /* segue com a do navegador */ }
  sincronizarEndereco(true);
  montarEstrutura();
  const app = $('#app');
  app.addEventListener('click', aoClicar);
  // Quadro "O que é cada opção": guarda o que o jogador abriu ou fechou, para o cartão redesenhado manter igual.
  // (O clique, não o evento toggle: o toggle também dispara quando o quadro já nasce aberto.)
  app.addEventListener('click', (ev) => {
    const s = ev.target && ev.target.closest ? ev.target.closest('summary') : null;
    const d = s && s.parentElement;
    if (d && d.classList.contains('guia-escolha') && d.dataset.guia) guiasAbertas.set(d.dataset.guia, !d.open);
  }, true);
  app.addEventListener('change', aoMudar);
  app.addEventListener('input', (ev) => {
    if (ev.target && aoDigitarNoLote(ev.target)) return;
    if (ev.target && aoDigitarNoLoteCp(ev.target)) return;
    if (ev.target && ev.target.id === 'visita-busca') {
      filtroVisita.q = ev.target.value;
      const r = $('#visita-resultados');
      if (r) r.innerHTML = resultadosDeVisita();
    }
    if (ev.target && ev.target.id === 'save-busca') {
      buscaSaves = ev.target.value;
      const l = $('#lista-saves');
      if (l) l.innerHTML = cartoesDeSaves();
    }
    if (ev.target && ev.target.id === 'mundo-busca') {
      filtroMundos.q = ev.target.value;
      const r = $('#mundo-resultados');
      if (r) r.innerHTML = resultadosDeMundos();
    }
    if (ev.target && ev.target.classList && ev.target.classList.contains('busca-personagem')) atualizarResultados(ev.target);
    if (ev.target && ev.target.id === 'mi-categoria') {
      const d = $('#mi-categoria-dica');
      if (d) d.textContent = ev.target.value ? t('missoes.cat.' + chaveCategoria(ev.target.value)) : t('missoes.categoriaDica');
    }
  });
  // Com a busca vazia, o foco mostra quem foi escolhido por último.
  app.addEventListener('focusin', (ev) => {
    const alvo = ev.target;
    if (alvo && alvo.classList && alvo.classList.contains('busca-personagem') && !alvo.value.trim()) atualizarResultados(alvo);
  });
  doc.addEventListener('keydown', aoTeclar);
  // Botão de voltar ao topo, para as listas longas.
  const subir = doc.createElement('button');
  subir.className = 'btn voltar-topo';
  subir.type = 'button';
  subir.textContent = '↑';
  subir.setAttribute('aria-label', t('topo.voltar'));
  subir.title = t('topo.voltar');
  subir.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  doc.body.appendChild(subir);
  window.addEventListener('scroll', () => {
    subir.classList.toggle('visivel', window.scrollY > 900);
    if (!timerRolagem) { const chave = enderecoAtual(); timerRolagem = setTimeout(() => guardarRolagem(chave), 200); }
  }, { passive: true });
  window.addEventListener('pagehide', () => guardarRolagem()); // F5 logo depois de rolar
  window.addEventListener('hashchange', aoMudarEndereco);
  window.addEventListener('popstate', aoMudarEndereco); // o mesmo; o segundo aviso não muda nada
  ligarBusca();
  renderizarTudo();
  ligarNuvem();
  ligarAvisoDeVersao();
  if (lido) voltarARolagem(enderecoAtual()); // F5: volta ao mesmo ponto da aba
}
