# casa/: regras da casa (fora do livro)

Esta pasta guarda o catálogo das **regras da casa**: regras opcionais que **não vêm do Main Sourcebook**. Elas só valem numa build quando o autor liga a chave "Usar regras da casa nesta build", na aba Regras da casa (grupo "Fora do livro").

- `regras-prontas.json`: os limites das regras próprias e as regras prontas, com nome, resumo, texto para a narradora em português e em inglês, o nome do desafio original (`desafio`) e o bônus fixo de cada versão.
- Algumas regras tomam a ideia de um desafio do Waifu Catalog Interactive, reescrita para a economia do Main Sourcebook. O campo `origem` diz de onde veio a ideia; nenhum texto do Interactive é regra aqui.
- Desde 02/01/2027 a aba é simples, igual ao BuildFix (pedido do Marcos): cada regra é uma caixinha com o bônus fixo dela, em porcentagem do budget inicial da build, que entra uma vez só, no chargen. Não há seletor de bônus, condição, suspensão nem aviso. As porcentagens são as do BuildFix quando ele dá bônus (Power Trip 100%, Good Luck Smiles on the Daring 50%, Forgetful Hopper 60%, Lost Goods 40%, Frog in a Well 20%, Rebellious Brats 10%) e as do catálogo nas outras. As regras do autor têm nome, texto e bônus em porcentagem.
- Nada desta pasta entra em `dados/`. `carregarDados()`, `ferramentas/validar-dados.mjs`, `ferramentas/extrair-referencia.mjs` e o vigia do documento não leem esta pasta; só `montarPagina()` a põe na página, num `<script id="casa">` à parte.
- **Versões:** nunca mude nem apague os números de uma versão publicada (`versoes`). Para rebalancear uma regra, acrescente uma versão nova. `testes/fixtures/casa-publicadas.json` guarda as versões publicadas, e o teste falha se uma delas mudar.
- O cálculo (bônus fixo sobre o budget, sorteio do mundo) está em `fonte/casa.js`. A proposta que definiu os números está no canal do projeto (regras-da-casa/proposta.md).
