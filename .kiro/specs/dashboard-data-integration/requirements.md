# Requirements Document

## Introduction

Esta spec implementa a integração da Dashboard do Agrofluxo com os dados reais do backend, remove o botão de ação “Nova área” do cabeçalho da Dashboard e atualiza o título do card “Próximo passo”.

O escopo é somente frontend. Devem ser reutilizados os serviços e tipos existentes em `src/lib/api/`. Não criar endpoint novo no backend, não duplicar regras agronômicas e não implementar funcionalidades de cadastro dentro da Dashboard.

### Decisões de escopo

- Testes automatizados cobrem somente a lógica pura (`node:test`, padrão atual de `tests/`). Não serão adicionados Vitest, Testing Library nem jsdom.
- Histórico recente: 5 itens, obtidos com 2 chamadas por área (total e última página), pois o backend ordena balanços por data crescente.
- Falha parcial é sinalizada por um aviso inline simples.
- O helper de paginação completa (`loadAllPages`) é extraído de `ManejoPage.tsx` para `src/lib`.
- Não há link para a tela de Histórico (`/historico` é apenas um placeholder).

## Glossary

- **Dashboard**: página `src/pages/Dashboard.tsx`, rota `/`.
- **Metric_Card**: card de resumo de Áreas de cultivo, Culturas ou Manejo hídrico.
- **Recent_Activity**: os 5 balanços hídricos correntes mais recentes exibidos no card “Histórico de manejo”.
- **PagedResponse**: envelope `{ content, page, size, totalElements, totalPages }` usado pelas consultas paginadas do backend.
- **Dashboard_Data**: estado agregado necessário para renderizar os componentes da Dashboard.
- **API_Error**: erro produzido pelo cliente HTTP existente em `src/lib/api/client.ts`.
- **Aviso_Parcial**: aviso inline simples exibido na Dashboard quando parte dos dados não pôde ser carregada.

## Requirements

### Requirement 1: Remover ação do cabeçalho

**User Story:** Como usuário, quero que o cabeçalho da Dashboard não exiba “Nova área”, para que o cabeçalho permaneça informativo e o cadastro continue pertencendo à tela de Áreas de cultivo.

#### Acceptance Criteria

1. O `PageHeader` da `Dashboard` NÃO DEVERÁ receber nem renderizar a ação “Nova área”.
2. O botão “Nova área” da Dashboard DEVERÁ deixar de aparecer visualmente e não deverá deixar espaço vazio reservado para ação.
3. O botão/ação de cadastro da página de Áreas de cultivo DEVERÁ permanecer inalterado.
4. Nenhuma alteração deverá ser feita no `Header` global, na navegação lateral ou na configuração `modules.areas.action`.
5. O import `Plus` de `lucide-react` DEVERÁ ser removido de `Dashboard.tsx` caso deixe de ser usado.

### Requirement 2: Consultar áreas e culturas

**User Story:** Como usuário, quero ver no Dashboard a quantidade real de áreas e culturas cadastradas.

#### Acceptance Criteria

1. Ao montar a Dashboard, a aplicação DEVERÁ consultar `GET /api/v1/areas` através de `areasService.list`, carregando todas as páginas (tamanho de página 100, máximo do backend) com o helper extraído para `src/lib`.
2. O total de áreas DEVERÁ ser obtido a partir dessa mesma carga completa (`totalElements` do envelope), sem chamada adicional somente para contagem.
3. Ao montar a Dashboard, a aplicação DEVERÁ consultar `GET /api/v1/crops` através de `cropsService.list` com `size` 1 e usar `totalElements` como quantidade total.
4. Os cards “Áreas de cultivo” e “Culturas” DEVERÃO exibir os totais retornados pelo backend.
5. Quando o total for zero, os cards DEVEM manter o estado vazio visual atual, incluindo as mensagens correspondentes.
6. Mudanças de estado visual (loading, erro, sucesso) não DEVERÃO disparar novas chamadas; somente a montagem e a ação “Tentar novamente” iniciam uma carga.
7. Se a consulta de culturas falhar e a de áreas não, o card “Áreas de cultivo” DEVERÁ manter o total obtido e o card “Culturas” DEVERÁ exibir “—” com a nota “Indisponível”. O mesmo vale no sentido inverso.

### Requirement 3: Consultar balanços para o resumo de manejo

**User Story:** Como usuário, quero ver no Dashboard se existem balanços executados e quantos registros correntes existem.

#### Acceptance Criteria

1. Para cada área carregada, a aplicação DEVERÁ consultar `GET /api/v1/areas/{areaId}/water-balance` através de `waterBalanceService.list` com `page` 0 e `size` 1, e ler `totalElements` da resposta.
2. A soma dos `totalElements` de todas as áreas DEVERÁ ser o total de balanços correntes da operação. Não é necessário percorrer todas as páginas.
3. A implementação DEVERÁ tratar lista de áreas vazia sem realizar chamadas de balanço.
4. O card “Manejo hídrico” DEVERÁ exibir o total agregado de balanços correntes.
5. Quando o total agregado for zero, o card DEVERÁ manter o texto “Sem balanços executados”.
6. A Dashboard NÃO DEVERÁ chamar `waterBalanceService.calculate`, `reprocess` ou qualquer operação mutável.
7. Erros de uma consulta de balanço por área DEVEM ser tratados sem derrubar a Dashboard inteira. Nesse caso o total exibido é parcial e a nota do card DEVERÁ indicar que o valor está incompleto (por exemplo, “Total parcial”), além do Aviso_Parcial.
8. As consultas por área DEVERÃO executar com no máximo 4 requisições simultâneas.

### Requirement 4: Histórico de manejo recente

**User Story:** Como usuário, quero visualizar os balanços mais recentes realizados para acompanhar a atividade da operação.

#### Acceptance Criteria

1. O painel “Histórico de manejo” DEVERÁ usar balanços correntes retornados por `waterBalanceService.list`.
2. O backend ordena balanços por data crescente. Para cada área com `totalElements` maior que zero, a implementação DEVERÁ buscar a última página (`page = ceil(totalElements / 5) - 1`, `size` 5) e DEVERÁ pegar os itens dessa página. O índice DEVERÁ ser calculado com o tamanho da segunda consulta, e não com `totalPages` da consulta de `size` 1.
3. Quando a última página tiver menos de 5 itens e houver mais de uma página, os itens faltantes DEVEM ser ignorados. Essa limitação é aceita nesta etapa, pois o painel é apenas uma prévia.
4. A coleção agregada de todas as áreas DEVERÁ ser ordenada por `date` decrescente (desempate por `areaId` para resultado determinístico) e limitada a 5 itens.
5. Cada item exibido DEVERÁ mostrar a data do balanço, o nome da área (obtido do mapa de áreas já carregado; fallback neutro como “Área removida” se não encontrado), o status de recomendação (“Irrigar” ou “Sem irrigação”) e o DH em mm. Os campos usados são `date`, `areaId`, `results.irrigationRecommended` e `results.waterDeficitMm`. A formatação de números e datas DEVERÁ reutilizar `src/lib/formatters.ts`.
6. Quando não houver balanços, o painel DEVERÁ manter o estado vazio atual: “Nada por aqui ainda” e “Os balanços realizados aparecerão neste espaço.”
7. A Dashboard NÃO DEVERÁ reconstruir nem recalcular DH, AFDf, lâmina aplicada ou tempo de operação; deve apenas apresentar valores retornados pelo backend.
8. O painel NÃO DEVERÁ conter link para a tela de Histórico. Nenhuma nova rota será criada.
9. Durante o carregamento, o painel DEVERÁ exibir o `LoadingState`; em erro geral, o `ErrorState`. O estado vazio só aparece quando a carga termina sem balanços.

### Requirement 5: Estados de carregamento e erro

#### Acceptance Criteria

1. Enquanto os dados iniciais estiverem sendo carregados, os Metric_Cards DEVEM exibir um placeholder de carregamento (por exemplo “…” com nota “Carregando”), sem apresentar “—” como se fosse um valor confirmado. O painel de histórico DEVERÁ usar o `LoadingState` existente.
2. Após todas as consultas necessárias concluírem, a Dashboard DEVERÁ renderizar os valores agregados e o histórico.
3. Em falha geral (falha ao carregar a lista de áreas, ou culturas e todas as consultas de balanço falhando), a Dashboard DEVERÁ usar `getApiErrorMessage` e exibir o `ErrorState` com “Tentar novamente”, sem quebrar o layout.
4. Em falha parcial (uma ou mais áreas sem balanço, ou culturas indisponíveis), a Dashboard DEVERÁ manter os dados já obtidos e exibir um Aviso_Parcial inline simples, com texto em PT-BR indicando que alguns dados não puderam ser carregados e uma ação “Tentar novamente”.
5. Uma requisição antiga não poderá sobrescrever o estado de uma carga mais recente ou de uma Dashboard desmontada. Como `apiClient` não aceita `AbortSignal`, a proteção DEVERÁ usar um identificador de carga (contador/ref) comparado antes de atualizar o estado.
6. A Dashboard DEVERÁ permitir nova tentativa por meio do `ErrorState` e do Aviso_Parcial, sem criar mecanismo global de retry.
7. O Aviso_Parcial DEVERÁ usar estilos mínimos compatíveis com a identidade visual existente (reutilizar classes como `resource-feedback`, quando possível).

### Requirement 6: Card de dados meteorológicos

#### Acceptance Criteria

1. Nesta etapa, o painel “Dados meteorológicos” DEVERÁ permanecer informativo, pois não exibe atualmente um valor que possa ser ligado sem inventar uma métrica.
2. A Dashboard NÃO DEVERÁ chamar `dailyWeatherService.list` somente para preencher texto estático.
3. A criação de indicadores meteorológicos, período de consulta e regras de agregação fica fora do escopo e deverá ser tratada em spec própria caso seja necessária.

### Requirement 7: Card “Próximo passo”

#### Acceptance Criteria

1. O título do card “Próximo passo” DEVERÁ ser alterado de “Prepare seu primeiro manejo” para “Prepare seu manejo hídrico”.
2. O restante do card (kicker, parágrafo, botão “Cadastrar área”, ilustração) DEVERÁ permanecer fixo e não depender dos dados carregados.

### Requirement 8: Contratos e arquitetura

#### Acceptance Criteria

1. Os serviços DEVERÃO ser reutilizados conforme definidos em `src/lib/api/services.ts` e os tipos reais de `src/lib/api/types.ts`.
2. O código DEVERÁ respeitar os contratos atuais:
   - áreas: `GET /areas?page&size&sortBy&direction`, resposta paginada;
   - culturas: `GET /crops?page&size`, resposta paginada;
   - balanços: `GET /areas/{areaId}/water-balance?from&to&page&size`, resposta paginada, ordenada por data crescente, `size` de 1 a 100.
3. Nenhum tipo deverá assumir campos que não existam no contrato atual.
4. A Dashboard não deverá duplicar fórmulas ou regras do backend.
5. A solução DEVERÁ manter a identidade visual atual: cards, espaçamentos, estados vazios e responsividade.
6. `loadAllPages` DEVERÁ ser extraído de `src/pages/ManejoPage.tsx` para um módulo em `src/lib`, e `ManejoPage.tsx` DEVERÁ passar a importá-lo sem alteração de comportamento.
7. A lógica de agregação DEVERÁ ficar em módulo puro em `src/lib` (por exemplo `src/lib/dashboardData.ts`), recebendo os serviços por parâmetro para permitir teste sem mocks de módulo.

### Requirement 9: Testes e validação

#### Acceptance Criteria

1. Os testes DEVEM usar `node:test` e cobrir somente lógica pura em `src/lib`. O script `npm test` DEVERÁ ser atualizado para incluir os novos arquivos de teste.
2. DEVEM ser adicionados testes para o total de áreas e culturas via `totalElements`.
3. DEVEM ser adicionados testes para agregação de balanços entre múltiplas áreas.
4. DEVEM ser adicionados testes para lista de áreas vazia (nenhuma chamada de balanço), erro geral e falha parcial (por área e culturas).
5. DEVEM ser adicionados testes para seleção da última página, ordenação decrescente, desempate e limite de 5 itens.
6. DEVEM ser adicionados testes para o limite de concorrência (no máximo 4 simultâneas) e para o descarte de carga obsoleta, quando a lógica for extraível.
7. A remoção do botão e o título do card “Próximo passo” DEVERÃO ser verificados manualmente e por inspeção do código, pois não há infraestrutura de teste de renderização.
8. `npm test` e `npm run build` DEVEM passar.
