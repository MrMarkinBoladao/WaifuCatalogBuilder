# casa/: regras da casa (fora do livro)

Esta pasta guarda o catálogo das **regras da casa**: regras opcionais que **não vêm do Main Sourcebook**. Elas só valem numa build quando o autor liga a chave "Usar regras da casa nesta build", na aba Regras da casa (grupo "Fora do livro").

- `regras-prontas.json`: os limites (teto da casa por Intensity, pesos, limites das regras próprias e do sorteio) e as regras prontas, com nome, resumo e texto para a narradora em português e em inglês.
- Algumas regras tomam a ideia de um desafio do Waifu Catalog Interactive, reescrita para a economia do Main Sourcebook. O campo `origem` diz de onde veio a ideia; nenhum texto do Interactive é regra aqui.
- Nada desta pasta entra em `dados/`. `carregarDados()`, `ferramentas/validar-dados.mjs`, `ferramentas/extrair-referencia.mjs` e o vigia do documento não leem esta pasta; só `montarPagina()` a põe na página, num `<script id="casa">` à parte.
- **Versões:** nunca mude nem apague os números de uma versão publicada (`versoes`). Para rebalancear uma regra, acrescente uma versão nova. `testes/fixtures/casa-publicadas.json` guarda as versões publicadas, e o teste falha se uma delas mudar.
- O cálculo (teto, pesos, cortes, suspensões, sorteio) está em `fonte/casa.js`. A proposta que definiu os números está no canal do projeto (regras-da-casa/proposta.md).
