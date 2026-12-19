# Requirements Document

## Introduction

Esta spec define a tela de Histórico (rota `/historico`), hoje um placeholder renderizado por `ModulePage`. A tela deverá listar todos os planos de manejo cadastrados, de todas as áreas de cultivo, indicando quais estão ativos e quais estão encerrados, e oferecer filtros de pesquisa para o usuário localizar planos por situação, área de cultivo, cultura, perfil de solo e período.

O backend não possui endpoint que liste planos de manejo de todas as áreas, nem aceita parâmetros de filtro. Os planos são consultados por área em `GET /api/v1/areas/{areaId}/management-plans`, que retorna uma lista sem paginação, ordenada por data de início decrescente. Por isso, o frontend comporá os dados a partir dos endpoints existentes de áreas, planos de manejo, culturas e perfis de solo, e aplicará os filtros localmente, seguindo o mesmo princípio já adotado em `dashboardData.ts`.

Um plano é ativo quando não possui data final (`endDate` nulo) e encerrado quando possui data final, conforme a regra já usada em `getActiveManagementPlan` e `getClosedManagementPlans`. A tela é somente de consulta: criação e edição de planos continuam na tela de Manejo hídrico. A tela deverá respeitar o padrão visual existente (`PageHeader`, `panel table-panel`, `toolbar`, `data-table`, `Pagination`, `LoadingState`, `ErrorState`, `EmptyState`).

## Glossary

- **Tela_Historico**: Página React da rota `/historico` que exibe os planos de manejo.
- **Plano_de_Manejo**: Registro `ManagementPlan` que associa uma área, uma cultura e um perfil de solo a um período, ao fator F, à taxa do aspersor e ao intervalo mínimo de rega.
- **Plano_Ativo**: Plano_de_Manejo cuja data final (`endDate`) é nula.
- **Plano_Encerrado**: Plano_de_Manejo cuja data final (`endDate`) está preenchida.
- **Area_de_Cultivo**: Registro `Area` cadastrado no sistema.
- **Cultura**: Registro `Crop` referenciado por um Plano_de_Manejo.
- **Perfil_de_Solo**: Registro `SoilProfile` referenciado por um Plano_de_Manejo.
- **Item_do_Historico**: Plano_de_Manejo acompanhado do nome da Area_de_Cultivo, da Cultura e do Perfil_de_Solo correspondentes.
- **Servico_de_Historico**: Módulo puro em `src/lib/historyData.ts` que carrega e compõe os Itens_do_Historico a partir de funções de consulta recebidas por parâmetro.
- **Filtros_do_Historico**: Conjunto de critérios de pesquisa da Tela_Historico: situação, Area_de_Cultivo, Cultura, Perfil_de_Solo, período e texto de busca.
- **Modulo_de_Filtros**: Módulo puro em `src/lib/historyFilters.ts` que aplica os Filtros_do_Historico, ordena e pagina os Itens_do_Historico.
- **Situacao_do_Plano**: Valor `active` (Plano_Ativo), `closed` (Plano_Encerrado) ou `all` (todos), usado no filtro de situação.
- **Padrao_Visual**: Conjunto de componentes e classes CSS já usados nas telas de cadastro, como `PageHeader`, `panel table-panel`, `toolbar`, `data-table`, `current-badge` e `Pagination`.

## Requirements

### Requirement 1: Acesso à tela de Histórico

**User Story:** Como usuário, quero abrir a tela de Histórico pelo menu lateral, para consultar todos os planos de manejo em um só lugar.

#### Acceptance Criteria

1. QUANDO o usuário acessa a rota `/historico`, A Tela_Historico DEVERÁ exibir o `PageHeader` com o título "Histórico" e uma descrição que informe que a tela lista os planos de manejo.
2. A Tela_Historico DEVERÁ substituir o placeholder `ModulePage` atualmente associado à rota `/historico`.
3. A Tela_Historico DEVERÁ manter o item "Histórico" no menu lateral apontando para a rota `/historico`.
4. A Tela_Historico DEVERÁ ser uma tela somente de consulta, sem ações de criar, editar ou excluir Planos_de_Manejo.

### Requirement 2: Carregamento dos planos de manejo de todas as áreas

**User Story:** Como usuário, quero que a tela reúna os planos de todas as minhas áreas, para não precisar consultar área por área.

#### Acceptance Criteria

1. QUANDO a Tela_Historico é aberta, O Servico_de_Historico DEVERÁ carregar todas as páginas de Areas_de_Cultivo.
2. QUANDO as Areas_de_Cultivo são carregadas, O Servico_de_Historico DEVERÁ consultar os Planos_de_Manejo de cada Area_de_Cultivo.
3. QUANDO a Tela_Historico é aberta, O Servico_de_Historico DEVERÁ carregar todas as páginas de Culturas e de Perfis_de_Solo para resolver os nomes exibidos.
4. O Servico_de_Historico DEVERÁ limitar a quantidade de consultas simultâneas de Planos_de_Manejo por Area_de_Cultivo.
5. O Servico_de_Historico DEVERÁ compor cada Item_do_Historico com o nome da Area_de_Cultivo, o nome da Cultura e o tipo do Perfil_de_Solo do plano.
6. SE a Cultura ou o Perfil_de_Solo de um plano não for encontrado, ENTÃO A Tela_Historico DEVERÁ exibir "Cultura não encontrada" ou "Solo não encontrado" no lugar do nome ausente.
7. ENQUANTO os dados estão sendo carregados, A Tela_Historico DEVERÁ exibir o componente `LoadingState`.
8. SE o carregamento de Areas_de_Cultivo falhar, ENTÃO A Tela_Historico DEVERÁ exibir o `ErrorState` com a mensagem do erro e um botão "Tentar novamente".
9. SE a consulta de Planos_de_Manejo de uma ou mais Areas_de_Cultivo falhar, ENTÃO A Tela_Historico DEVERÁ exibir os planos das demais áreas e um aviso informando que a lista pode estar incompleta, com um botão "Tentar novamente".
10. SE o carregamento de Culturas ou de Perfis_de_Solo falhar, ENTÃO A Tela_Historico DEVERÁ exibir os planos disponíveis e um aviso informando que alguns nomes podem não ser exibidos.
11. QUANDO o usuário aciona "Tentar novamente", A Tela_Historico DEVERÁ repetir o carregamento completo dos dados.

### Requirement 3: Listagem e sinalização de planos ativos e encerrados

**User Story:** Como usuário, quero ver na lista quais planos estão ativos e quais estão encerrados, para entender rapidamente a situação de cada área.

#### Acceptance Criteria

1. A Tela_Historico DEVERÁ exibir cada Item_do_Historico em uma linha da tabela com as colunas: área, cultura, perfil de solo, início, fim, situação, fator F, taxa do aspersor e intervalo mínimo de rega.
2. QUANDO um Plano_de_Manejo é um Plano_Ativo, A Tela_Historico DEVERÁ exibir o indicador "Ativo" na coluna de situação, com o estilo visual de destaque verde já usado em `current-badge`.
3. QUANDO um Plano_de_Manejo é um Plano_Encerrado, A Tela_Historico DEVERÁ exibir o indicador "Encerrado" na coluna de situação, com estilo neutro distinto do indicador "Ativo".
4. QUANDO um Plano_Ativo não possui data final, A Tela_Historico DEVERÁ exibir "Em aberto" na coluna de fim.
5. A Tela_Historico DEVERÁ formatar datas no padrão `pt-BR` e valores numéricos no padrão `pt-BR`.
6. A Tela_Historico DEVERÁ ordenar os Itens_do_Historico por data de início decrescente, com desempate pelo nome da Area_de_Cultivo em ordem alfabética crescente.
7. A Tela_Historico DEVERÁ exibir o total de Itens_do_Historico correspondentes aos filtros aplicados e, dentre eles, o total de Planos_Ativos.

### Requirement 4: Filtros de pesquisa

**User Story:** Como usuário, quero filtrar os planos por situação, área, cultura, solo, período e texto, para encontrar rapidamente o plano que procuro.

#### Acceptance Criteria

1. A Tela_Historico DEVERÁ oferecer um filtro de situação com as opções "Todos", "Ativos" e "Encerrados", com "Todos" selecionado por padrão.
2. QUANDO o filtro de situação é "Ativos", O Modulo_de_Filtros DEVERÁ retornar apenas Planos_Ativos.
3. QUANDO o filtro de situação é "Encerrados", O Modulo_de_Filtros DEVERÁ retornar apenas Planos_Encerrados.
4. A Tela_Historico DEVERÁ oferecer um filtro de Area_de_Cultivo, uma lista de seleção com as áreas que possuem ao menos um plano e a opção "Todas as áreas".
5. QUANDO uma Area_de_Cultivo é selecionada no filtro, O Modulo_de_Filtros DEVERÁ retornar apenas planos dessa área.
6. A Tela_Historico DEVERÁ oferecer um filtro de Cultura, com as culturas presentes nos planos carregados e a opção "Todas as culturas".
7. QUANDO uma Cultura é selecionada no filtro, O Modulo_de_Filtros DEVERÁ retornar apenas planos dessa cultura.
8. A Tela_Historico DEVERÁ oferecer um filtro de Perfil_de_Solo, com os perfis presentes nos planos carregados e a opção "Todos os solos".
9. QUANDO um Perfil_de_Solo é selecionado no filtro, O Modulo_de_Filtros DEVERÁ retornar apenas planos desse perfil.
10. A Tela_Historico DEVERÁ oferecer um filtro de período com data inicial e data final opcionais.
11. QUANDO um período é informado, O Modulo_de_Filtros DEVERÁ retornar apenas planos cujo intervalo entre data de início e data final intersecta o período, tratando a ausência de data final do plano como intervalo sem limite superior.
12. A Tela_Historico DEVERÁ oferecer um campo de busca textual.
13. QUANDO o usuário informa um texto de busca, O Modulo_de_Filtros DEVERÁ retornar apenas planos em que o nome da área, o nome da cultura ou o tipo do perfil de solo contenha o texto, sem diferenciar maiúsculas, minúsculas e acentos.
14. QUANDO mais de um filtro está aplicado, O Modulo_de_Filtros DEVERÁ retornar apenas os planos que atendem a todos os filtros ao mesmo tempo.
15. SE a data inicial do filtro de período for posterior à data final, ENTÃO A Tela_Historico DEVERÁ exibir uma mensagem de validação e manter a lista sem aplicar o período.
16. QUANDO algum filtro difere do valor padrão, A Tela_Historico DEVERÁ exibir a ação "Limpar filtros".
17. QUANDO o usuário aciona "Limpar filtros", A Tela_Historico DEVERÁ restaurar todos os Filtros_do_Historico aos valores padrão.
18. QUANDO o usuário altera qualquer filtro, A Tela_Historico DEVERÁ retornar à primeira página da listagem.
19. QUANDO o usuário aplica filtros, A Tela_Historico DEVERÁ filtrar localmente sem nova chamada à API.

### Requirement 5: Paginação da listagem

**User Story:** Como usuário, quero que a lista seja paginada, para navegar com conforto quando houver muitos planos.

#### Acceptance Criteria

1. A Tela_Historico DEVERÁ paginar os Itens_do_Historico filtrados com 10 itens por página.
2. QUANDO há ao menos um Item_do_Historico filtrado, A Tela_Historico DEVERÁ exibir o componente `Pagination` com a página atual, o total de páginas e o total de itens.
3. QUANDO o usuário muda de página, A Tela_Historico DEVERÁ exibir os itens correspondentes à página selecionada.
4. SE o número da página atual excede o total de páginas após uma mudança dos dados filtrados, ENTÃO O Modulo_de_Filtros DEVERÁ ajustar a página para a última página existente.

### Requirement 6: Estados vazios

**User Story:** Como usuário, quero mensagens claras quando não houver planos, para saber se devo cadastrar dados ou ajustar os filtros.

#### Acceptance Criteria

1. SE não existe nenhum Plano_de_Manejo cadastrado, ENTÃO A Tela_Historico DEVERÁ exibir o `EmptyState` com a mensagem "Nenhum plano de manejo cadastrado" e uma ação que leve o usuário à rota `/manejo`.
2. SE existem Planos_de_Manejo mas nenhum corresponde aos Filtros_do_Historico, ENTÃO A Tela_Historico DEVERÁ exibir o `EmptyState` com a mensagem "Nenhum plano encontrado" e a ação "Limpar filtros".
3. SE não existe nenhuma Area_de_Cultivo cadastrada, ENTÃO A Tela_Historico DEVERÁ exibir o `EmptyState` com a mensagem "Nenhum plano de manejo cadastrado" e uma ação que leve o usuário à rota `/areas`.

### Requirement 7: Detalhes de um plano

**User Story:** Como usuário, quero abrir os detalhes de um plano, para ver todos os parâmetros sem poluir a tabela.

#### Acceptance Criteria

1. QUANDO o usuário aciona "Detalhes" em uma linha, A Tela_Historico DEVERÁ abrir um `ResourceDialog` somente leitura com os dados do plano.
2. A Tela_Historico DEVERÁ exibir no diálogo a área, a cultura, o perfil de solo, a situação, o período, o fator de disponibilidade F, a taxa do aspersor em mm/h e o intervalo mínimo de rega em dias.
3. QUANDO o usuário fecha o diálogo, A Tela_Historico DEVERÁ retornar à listagem mantendo os filtros e a página atuais.
4. ONDE o plano é um Plano_Ativo, A Tela_Historico DEVERÁ exibir no diálogo uma ação que leve o usuário à rota `/manejo`.

### Requirement 8: Consistência visual e responsividade

**User Story:** Como usuário, quero que a tela de Histórico tenha a mesma aparência das demais telas, para uma experiência coerente.

#### Acceptance Criteria

1. A Tela_Historico DEVERÁ usar o Padrao_Visual, reutilizando componentes e classes CSS existentes antes de criar novas classes.
2. ONDE novas classes CSS são necessárias, A Tela_Historico DEVERÁ defini-las em `src/styles/index.css` usando as variáveis de cor e o espaçamento já adotados no projeto.
3. ENQUANTO a largura da tela é inferior a 900px, A Tela_Historico DEVERÁ manter os filtros e a tabela utilizáveis, com rolagem horizontal da tabela e filtros em coluna.
4. A Tela_Historico DEVERÁ associar cada campo de filtro a um rótulo textual acessível.
5. A Tela_Historico DEVERÁ exibir o indicador de situação com texto, sem depender apenas de cor.

### Requirement 9: Lógica testável e padrão de testes

**User Story:** Como desenvolvedor, quero que as regras da tela fiquem em módulos puros, para testá-las com o padrão de testes do projeto.

#### Acceptance Criteria

1. O Servico_de_Historico DEVERÁ residir em `src/lib/historyData.ts` e receber as funções de consulta à API por parâmetro.
2. O Modulo_de_Filtros DEVERÁ residir em `src/lib/historyFilters.ts` e não importar React, DOM, `import.meta.env`, CSS nem `fetch`.
3. O Servico_de_Historico DEVERÁ ter o arquivo de teste `tests/historyData.test.ts`, escrito com `node:test` e `node:assert/strict`.
4. O Modulo_de_Filtros DEVERÁ ter o arquivo de teste `tests/historyFilters.test.ts`, escrito com `node:test` e `node:assert/strict`.
5. O script `test` do `package.json` DEVERÁ listar `tests/historyData.test.ts` e `tests/historyFilters.test.ts`.
6. A Tela_Historico DEVERÁ adicionar suas dependências de dados sem incluir novas bibliotecas ao projeto.
