# Implementation Plan: Histórico de planos de manejo

## Overview

Plano de implementação da tela de Histórico (`/historico`). A lógica pura vem primeiro, em `src/lib/`, com testes em `tests/`. A página React, os estilos e a rota vêm depois. Os testes seguem o padrão do projeto: `node:test`, `node:assert/strict`, apenas lógica pura, sem novas dependências.

## Tasks

- [x] 1. Criar o módulo de carga e composição dos dados
  - [x] 1.1 Criar `src/lib/historyData.ts` com os tipos `HistoryServices`, `HistoryItem` e `HistoryResult`, as constantes `HISTORY_PAGE_SIZE` e `PLAN_CONCURRENCY` e a função `buildHistoryItems`
    - Resolver nome da área, nome da cultura e `soilType` do perfil de solo, usando `null` quando cultura ou solo não forem encontrados
    - Definir `active` como `plan.endDate === null`
    - Importar `./pagination.ts` e `./dashboardData.ts` com extensão `.ts` e usar `import type` para tipos
    - _Requirements: 2.5, 2.6, 3.2, 3.3, 9.1_
  - [x] 1.2 Implementar `loadHistoryData` em `src/lib/historyData.ts`
    - Carregar áreas, culturas e perfis de solo com `loadAllPages` e `Promise.allSettled`
    - Consultar os planos de cada área com `mapWithConcurrency` e limite `PLAN_CONCURRENCY`, capturando falha por área
    - Retornar `status` `success`, `partial-error` ou `error`, além de `failedAreaIds`, `lookupsFailed` e `areaCount`
    - Registrar em comentário que não existe endpoint global de planos de manejo e que a composição é feita no frontend
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.8, 2.9, 2.10, 6.3, 9.1_

- [x] 2. Criar o módulo de filtros, ordenação e paginação
  - [x] 2.1 Criar `src/lib/historyFilters.ts` com `HistoryFilters`, `defaultHistoryFilters`, `hasActiveFilters`, `validateHistoryFilters`, `normalizeSearchText` e `applyHistoryFilters`
    - Aplicar situação, área, cultura, solo, período e busca com E lógico
    - Tratar plano sem data final como intervalo sem limite superior no filtro de período
    - Ignorar o período quando a data inicial for posterior à data final
    - Não importar React, DOM, `import.meta.env`, CSS nem `fetch`
    - _Requirements: 4.1, 4.2, 4.3, 4.5, 4.7, 4.9, 4.11, 4.13, 4.14, 4.15, 4.16, 4.17, 9.2_
  - [x] 2.2 Implementar em `src/lib/historyFilters.ts` as funções `sortHistoryItems`, `countActive`, `buildFilterOptions` e `paginateItems` e a constante `HISTORY_ITEMS_PER_PAGE`
    - Ordenar por início decrescente com desempate pelo nome da área, sem alterar o array de entrada
    - Gerar opções únicas e ordenadas por nome para área, cultura e solo
    - Limitar a página ao intervalo válido e retornar `page` 0 e `totalPages` 0 para lista vazia
    - _Requirements: 3.6, 3.7, 4.4, 4.6, 4.8, 5.1, 5.4_

- [x] 3. Criar os testes da lógica pura e registrá-los no `package.json`
  - [x] 3.1 Criar `tests/historyData.test.ts` (composição de nomes, nomes ausentes, todas as páginas, planos de várias áreas, limite de concorrência, erro geral, falha parcial por área, falha de culturas ou solos e zero áreas)
    - Usar fábricas locais e funções de serviço simuladas escritas no próprio teste
    - Descrições dos testes em PT-BR
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.8, 2.9, 2.10, 3.2, 3.3, 6.3, 9.3_
  - [x] 3.2 Criar `tests/historyFilters.test.ts` (situação, área, cultura, solo, período com limites e plano aberto, período inválido, busca sem diferenciar maiúsculas e acentos, filtros combinados, `hasActiveFilters`, ordenação, contagem de ativos, opções de filtro e paginação)
    - Incluir ajuste de página fora do limite e lista vazia
    - Descrições dos testes em PT-BR
    - _Requirements: 3.6, 3.7, 4.1, 4.2, 4.3, 4.5, 4.7, 4.9, 4.11, 4.13, 4.14, 4.15, 4.16, 4.17, 5.1, 5.4, 9.4_
  - [x] 3.3 Atualizar o script `test` do `package.json`, adicionando `tests/historyData.test.ts` e `tests/historyFilters.test.ts` ao final da lista
    - Manter o comando base `node --experimental-strip-types --test`
    - _Requirements: 9.5_

- [x] 4. Checkpoint: executar `npm test` e confirmar que todos os testes passam, sem `skip`, `todo` nem `only`

- [x] 5. Implementar a interface da tela de Histórico
  - [x] 5.1 Adicionar em `src/styles/index.css` as classes `history-filters`, `status-badge` (variante `closed`) e ajustes responsivos
    - Reutilizar variáveis de cor, `current-badge`, `toolbar`, `search-field`, `data-table` e `table-scroll` existentes
    - Em larguras abaixo de 900px, exibir os filtros em coluna e manter rolagem horizontal da tabela
    - _Requirements: 3.2, 3.3, 8.1, 8.2, 8.3, 8.5_
  - [x] 5.2 Criar `src/pages/HistoricoPage.tsx` com carga de dados, estados de carregamento, erro e aviso parcial
    - Injetar os serviços `areasService`, `cropsService`, `soilProfilesService` e `managementPlansService` em `loadHistoryData`
    - Descartar respostas obsoletas com `loadId`, como em `Dashboard.tsx`
    - Exibir `LoadingState`, `ErrorState` com "Tentar novamente" e o aviso `dashboard-warning` para falhas parciais ou de nomes
    - Usar `PageHeader` com título "Histórico"
    - _Requirements: 1.1, 1.4, 2.7, 2.8, 2.9, 2.10, 2.11_
  - [x] 5.3 Implementar em `HistoricoPage.tsx` a barra de filtros, a tabela, o resumo de totais e a paginação
    - Filtros: busca, situação, área, cultura, solo, período, aviso de período inválido e "Limpar filtros" visível apenas com filtros ativos
    - Tabela com as colunas área, cultura, perfil de solo, início, fim, situação, fator F, taxa do aspersor e intervalo mínimo de rega
    - Selo "Ativo" e selo "Encerrado" com texto, "Em aberto" para data final nula, datas e números em `pt-BR`
    - Voltar à página 0 ao alterar qualquer filtro e reutilizar o componente `Pagination` com 10 itens por página
    - Associar cada campo de filtro a um rótulo textual acessível
    - Exibir "Cultura não encontrada" e "Solo não encontrado" para nomes ausentes
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.4, 4.6, 4.8, 4.10, 4.12, 4.15, 4.16, 4.17, 4.18, 4.19, 5.1, 5.2, 5.3, 8.4, 8.5_
  - [x] 5.4 Implementar em `HistoricoPage.tsx` os estados vazios e o diálogo de detalhes
    - `EmptyState` "Nenhum plano de manejo cadastrado" com ação para `/manejo` quando não há planos e para `/areas` quando não há áreas
    - `EmptyState` "Nenhum plano encontrado" com ação "Limpar filtros" quando os filtros não retornam itens
    - `ResourceDialog` somente leitura com área, cultura, solo, situação, período, fator F, taxa do aspersor e intervalo mínimo de rega
    - Ação para `/manejo` no diálogo de plano ativo e manutenção de filtros e página ao fechar o diálogo
    - _Requirements: 6.1, 6.2, 6.3, 7.1, 7.2, 7.3, 7.4_
  - [x] 5.5 Integrar a página ao aplicativo
    - Em `src/App.tsx`, trocar `<ModulePage module="historico" />` por `<HistoricoPage />` na rota `/historico`
    - Em `src/lib/modules.ts`, atualizar a descrição do módulo `historico` para mencionar os planos de manejo
    - Manter o item "Histórico" do menu lateral apontando para `/historico`
    - _Requirements: 1.1, 1.2, 1.3, 9.6_

- [x] 6. Verificação final
  - Executar `npm test` e `npm run build`
  - Registrar neste arquivo, ao fim da execução, os arquivos alterados, a quantidade de testes passando e as limitações verificadas apenas manualmente (aparência, responsividade, acessibilidade, diálogo de detalhes e navegação)
  - _Requirements: 8.1, 8.3, 8.4, 9.3, 9.4, 9.5, 9.6_

- [x] 7. Ajustes de layout e textos após validação visual
  - Corrigir em `src/pages/HistoricoPage.tsx` e `src/styles/index.css` o cabeçalho da coluna de intervalo mínimo de rega, que invade o cabeçalho da coluna "Detalhes" (ajustar largura, quebra de linha ou espaçamento)
  - Colocar os campos de período (de/até) no mesmo padrão visual dos demais campos de filtro (rótulo, altura, borda e largura)
  - Mover os campos de período e o botão "Limpar filtros" para uma segunda linha, abaixo dos demais filtros
  - Trocar o título "Cadastro" por "Detalhes" no diálogo de detalhes do plano
  - Melhorar o texto do campo Período no diálogo: "dd/mm/aaaa a dd/mm/aaaa" para plano encerrado e "Desde dd/mm/aaaa (em aberto)" para plano sem data final
  - Rodar `npx tsc -b`, `npm test` e `npm run build`
  - _Requirements: 3.1, 3.2, 4.10, 4.12, 7.1, 8.1, 8.5_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "2.1"] },
    { "id": 1, "tasks": ["1.2", "2.2"] },
    { "id": 2, "tasks": ["3.1", "3.2"] },
    { "id": 3, "tasks": ["3.3"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.2"] },
    { "id": 6, "tasks": ["5.3"] },
    { "id": 7, "tasks": ["5.4"] },
    { "id": 8, "tasks": ["5.5"] },
    { "id": 9, "tasks": ["6"] },
    { "id": 10, "tasks": ["7"] }
  ]
}
```

## Registro da verificação final

### Resultados dos comandos

- `npm test`: 130 testes executados, 130 passando, 0 falhas, 0 cancelados, 0 ignorados (`skipped`) e 0 `todo`.
- `npm run build` (`tsc -b && vite build`): concluído sem erros, com 2169 módulos transformados.
- Testes novos desta spec: 53 (12 em `tests/historyData.test.ts` e 41 em `tests/historyFilters.test.ts`). Busca por `skip`, `todo` e `only` nesses arquivos não encontrou ocorrências. Não há `describe`, `it` nem hooks.
- Os dois arquivos novos estão no script `test` do `package.json`, ao final da lista.

### Arquivos criados

- `src/lib/historyData.ts`
- `src/lib/historyFilters.ts`
- `src/pages/HistoricoPage.tsx`
- `tests/historyData.test.ts`
- `tests/historyFilters.test.ts`
- `.kiro/specs/management-plan-history/` (documentos da spec)

### Arquivos alterados

- `package.json` (script `test`)
- `src/App.tsx` (rota `/historico` usa `HistoricoPage`)
- `src/lib/modules.ts` (descrição do módulo `historico`)
- `src/styles/index.css` (classes `history-filters`, `status-badge` e ajustes responsivos)

### Limitações (verificadas apenas manualmente)

Não há testes automatizados de renderização nem end-to-end, conforme o padrão do projeto. Os itens abaixo dependem de verificação manual no navegador e não foram exercitados nesta execução:

- Aparência: selos "Ativo" e "Encerrado", tabela, barra de filtros e consistência visual com as demais telas.
- Responsividade: filtros em coluna abaixo de 900px e rolagem horizontal da tabela.
- Acessibilidade: rótulos textuais dos campos de filtro, selos com texto (sem depender só de cor) e navegação por teclado.
- Diálogo de detalhes: conteúdo somente leitura, ação para `/manejo` em plano ativo e manutenção de filtros e página ao fechar.
- Navegação: item "Histórico" do menu lateral, rota `/historico` e ações dos estados vazios para `/manejo` e `/areas`.
