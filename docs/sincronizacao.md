# Sincronização das builds e de Meus personagens entre aparelhos (conta Google)

A aba **Salvamentos** tem, de cima para baixo: a conta Google, a **build aberta** (nome, se está salva, última mudança), **Minhas builds** (com busca, Abrir, Renomear, Duplicar, Baixar e Apagar) e, recolhido, **Sem conta: código e backup**.

Com a conta Google, as builds salvas e *Meus personagens* ficam iguais no celular, no tablet e no computador.

## Como funciona

- Na aba **Salvamentos** do painel (ou no ícone da nuvem no topo), toque em **Entrar com Google**.
- O site pede ao Google só o escopo `drive.appdata`: uma pasta escondida do Drive que só este site enxerga. O resto do Drive fica fora do alcance, e o arquivo não aparece na lista de arquivos do Drive.
- As builds e *Meus personagens* ficam num arquivo só, `wcb-builds.json`, nessa pasta (campos `salvamentos` e `personagens`, cada um com a sua lista de apagados).
- **Primeiro login em cada aparelho:** as builds salvas no navegador daquele aparelho sobem para a conta e se juntam com as que já estão lá. Nada é apagado e as iguais (mesmo id e mesmo conteúdo) não se repetem.
- **Quase em tempo real:** com a conta conectada, a build aberta (que já tem nome) é salva sozinha menos de um segundo depois de cada mudança e vai para a conta. Os outros aparelhos com o site aberto conferem a conta a cada 5 segundos (só uma listagem leve; baixam o arquivo só quando ele mudou), e também ao voltar para a aba. Se estão com a mesma build aberta, acompanham as compras sozinhos. Se a pessoa está digitando num campo, a mudança entra quando ela sai do campo.
- **Onde foi a última mudança:** cada build guarda o nome do aparelho que mudou por último ("Celular", "Tablet" ou "Computador", tirado do navegador; dá para trocar o nome do aparelho na caixa da conta).
- **Editou a mesma build em dois aparelhos:** vale a versão mais nova, e a outra fica guardada como cópia ("Nome (cópia de outro aparelho, data)").
- **A build aberta mudou em outro aparelho:** se aqui não há mudança sem salvar, ela é recarregada sozinha. Se há, aparece um aviso, e ao salvar a versão do outro aparelho vira cópia antes de ser substituída.
- **Apagou num aparelho:** some dos outros na próxima sincronização, a não ser que outro aparelho tenha mexido nela depois.
- **Sem internet:** tudo continua salvo no aparelho e sobe quando a conexão voltar.
- **Acesso de uma hora:** o Google dá a sites só de navegador um acesso que vale uma hora, e só deixa pedir outro dentro de um toque. Com o servidor de renovação (abaixo), o site renova sozinho e o login fica ligado por meses. Sem ele, o próximo toque na página pede outro acesso, numa janela do Google que abre e fecha sozinha.
- **Meus personagens** seguem as mesmas regras: criar, editar ou apagar um personagem vai para a conta logo em seguida e chega nos outros aparelhos em poucos segundos. Na primeira vez que os personagens de um aparelho se juntam aos da conta, o mesmo personagem (mesmo nome e obra, ou mesmo uid do Interactive) com ids diferentes vira um só, com o id da conta; se os dados forem diferentes, fica a versão mais nova e a outra vira cópia com "(cópia de outro aparelho)" no nome. As builds acham os personagens pelo nome e pela obra, então continuam iguais.
- **Sair da conta** esquece a conta só naquele aparelho. As builds e os personagens continuam no aparelho e na conta.
- Sincroniza as builds salvas e *Meus personagens*. O rascunho aberto (sem salvar) continua só no aparelho.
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

## Servidor de renovação (Cloudflare Worker)

O código está em `servidor/worker.js`. Ele troca o código do login do Google por um acesso e por uma chave de renovação, que volta para o navegador cifrada (só o servidor consegue usá-la). O Google só entrega a chave no primeiro login; os outros aparelhos pegam uma cópia cifrada em `wcb-renovacao.json`, na pasta escondida do app. O servidor não guarda nada.

1. No Cloudflare (dash.cloudflare.com), em **Workers e Pages**, crie um Worker a partir do "Hello World" com o nome `wcb-renovacao` e implante.
2. Em **Editar código**, troque todo o conteúdo pelo de `servidor/worker.js` e implante.
3. Em **Configurações > Variáveis e segredos**, adicione um **Secret** chamado `GOOGLE_CLIENT_SECRET` com a chave secreta do cliente OAuth (Google Cloud > Clientes > o cliente do site) e implante.
4. Ponha o endereço do Worker (`https://wcb-renovacao.<subdomínio>.workers.dev`) em `SERVIDOR_NUVEM`, em `fonte/nuvem-config.js`.

No Google Cloud:

5. Em **Clientes**, no cliente do site, adicione `https://mrmarkinboladao.github.io` em **URIs de redirecionamento autorizados**.
6. Em **Branding**: página inicial `https://mrmarkinboladao.github.io/WaifuCatalogBuilder/`, política de privacidade `https://mrmarkinboladao.github.io/WaifuCatalogBuilder/privacidade.html` e domínio autorizado `mrmarkinboladao.github.io`.
7. Em **Público**, **Publicar app**. Enquanto o app estiver em teste, o Google invalida a chave de renovação a cada 7 dias.

Se o servidor não responder, o site volta sozinho para o acesso de uma hora.
