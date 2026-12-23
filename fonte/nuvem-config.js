// Configuração do login com Google (sincronização das builds pelo Google Drive).
//
// GOOGLE_CLIENT_ID é o "ID do cliente OAuth" do projeto no Google Cloud, do tipo "Aplicativo da Web",
// com a origem https://mrmarkinboladao.github.io autorizada. Ele termina em .apps.googleusercontent.com
// e não é segredo: o navegador precisa dele para abrir a tela de login do Google.
//
// Vazio = o site funciona como sempre, sem o botão "Entrar com Google".
// O passo a passo para criar o ID está em docs/sincronizacao.md.
export const GOOGLE_CLIENT_ID = '1025359069579-sqphuatqsndvnrqfkr46siasur93b40d.apps.googleusercontent.com';

// Endereço do servidor de renovação (servidor/worker.js, publicado no Cloudflare Workers), por exemplo
// https://wcb-renovacao.seu-nome.workers.dev. Com ele, o login fica ligado por meses: o site renova o acesso
// sozinho. Vazio = o acesso vale uma hora e o próximo toque na página renova, como antes.
export const SERVIDOR_NUVEM = 'https://wcb-renovacao.www-marquinho55.workers.dev';
