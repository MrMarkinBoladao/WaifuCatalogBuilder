# Sincronização das builds entre aparelhos (conta Google)

Com a conta Google, as builds salvas ficam iguais no celular, no tablet e no computador.

## Como funciona

- Na aba **Salvamentos** do painel (ou no ícone da nuvem no topo), toque em **Entrar com Google**.
- O site pede ao Google só o escopo `drive.appdata`: uma pasta escondida do Drive que só este site enxerga. O resto do Drive fica fora do alcance, e o arquivo não aparece na lista de arquivos do Drive.
- As builds ficam num arquivo só, `wcb-builds.json`, nessa pasta.
- **Primeiro login em cada aparelho:** as builds salvas no navegador daquele aparelho sobem para a conta e se juntam com as que já estão lá. Nada é apagado e as iguais (mesmo id e mesmo conteúdo) não se repetem.
- Depois disso, o site sincroniza ao abrir, ao voltar para a aba, a cada 2 minutos com a aba aberta e logo depois de salvar, renomear ou apagar.
- **Editou a mesma build em dois aparelhos:** vale a versão mais nova, e a outra fica guardada como cópia ("Nome (cópia de outro aparelho, data)").
- **A build aberta mudou em outro aparelho:** se aqui não há mudança sem salvar, ela é recarregada sozinha. Se há, aparece um aviso, e ao salvar a versão do outro aparelho vira cópia antes de ser substituída.
- **Apagou num aparelho:** some dos outros na próxima sincronização, a não ser que outro aparelho tenha mexido nela depois.
- **Sem internet:** tudo continua salvo no aparelho e sobe quando a conexão voltar.
- **Acesso de uma hora:** o Google dá ao site um acesso que vale uma hora. Depois disso, o primeiro toque em Salvar, em Sincronizar agora ou no ícone da nuvem pede outro, numa janela do Google que abre e fecha sozinha.
- **Sair da conta** esquece a conta só naquele aparelho. As builds continuam no aparelho e na conta.
- Sincroniza as builds salvas. *Meus personagens* e o rascunho aberto (sem salvar) continuam só no aparelho.
- Quem não entra com o Google usa o site igual a antes.

## Configuração (uma vez, pelo dono do site)

O login precisa de um **ID do cliente OAuth** do Google Cloud. Ele vai em `fonte/nuvem-config.js` (`GOOGLE_CLIENT_ID`). Vazio, o botão de login não aparece.

1. Abra <https://console.cloud.google.com/> com a sua conta Google e crie um projeto (por exemplo, "Waifu Catalog Builder").
2. Em **APIs e serviços > Biblioteca**, procure **Google Drive API** e clique em **Ativar**.
3. Em **Google Auth Platform** (o antigo "Tela de consentimento OAuth"), clique em **Primeiros passos**:
   - Nome do app: Waifu Catalog Builder; e-mail de suporte: o seu.
   - Público: **Externo**.
   - E-mail de contato: o seu. Concorde com a política de dados do usuário e conclua.
4. Em **Público > Usuários de teste**, adicione o seu Gmail (e o de quem mais for usar, enquanto o app estiver em teste).
5. Em **Clientes > Criar cliente**:
   - Tipo de aplicativo: **Aplicativo da Web**.
   - **Origens JavaScript autorizadas:** `https://mrmarkinboladao.github.io` (sem barra e sem `/WaifuCatalogBuilder` no fim).
   - Não precisa de URI de redirecionamento.
   - Clique em **Criar** e copie o **ID do cliente** (termina em `.apps.googleusercontent.com`). A "chave secreta do cliente" não é usada: não precisa copiar nem compartilhar.
6. Ponha o ID em `fonte/nuvem-config.js` e publique.

Opcional: em **Acesso a dados**, adicione o escopo `.../auth/drive.appdata`. Para outras pessoas usarem sem estar na lista de teste, em **Público** clique em **Publicar app**.
