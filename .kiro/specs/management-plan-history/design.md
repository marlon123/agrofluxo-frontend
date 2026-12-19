# Documento de Design: Histórico de planos de manejo

## Overview

A rota `/historico` deixa de renderizar o placeholder `ModulePage` e passa a renderizar a nova página `HistoricoPage`. A página lista os planos de manejo de todas as áreas, sinaliza planos ativos e encerrados e oferece filtros locais.

Decisões principais:

1. **Composição no frontend.** O backend só expõe `GET /api/v1/areas/{areaId}/management-plans`, que retorna uma lista sem paginação e sem parâmetros de filtro (ver `ManagementPlanController`). Não existe endpoint global. A página carrega áreas, culturas e perfis de solo, consulta os planos de cada área e compõe os itens, no mesmo modelo de `dashboardData.ts` (`loadAllPages` e `mapWithConcurrency`).
2. **Filtros e paginação locais.** Como o backend não filtra, o volume esperado é pequeno (poucos planos por área) e a ordenação já vem decrescente por data de início, todos os dados são carregados uma vez e filtrados em memória. Alternativa descartada: criar endpoint global no backend, por estar fora do escopo e do repositório do frontend.
3. **Regra de situação reutilizada.** Plano ativo é o que tem `endDate === null`, igual a `getActiveManagementPlan` em `managementPlans.ts`.
4. **Lógica em módulos puros.** Carga e composição ficam em `src/lib/historyData.ts`. Filtro, ordenação, paginação e contagens ficam em `src/lib/historyFilters.ts`. A página só cuida de estado e renderização.
5. **Somente consulta.** Edição e criação continuam em `/manejo`. A tela oferece apenas links para essa rota.

## Architecture

```mermaid
flowchart TD
  Rota["/historico (App.tsx)"] --> Pagina[HistoricoPage]
  Pagina -->|carrega| Data["historyData.ts<br/>loadHistoryData"]
  Pagina -->|filtra, ordena, pagina| Filters["historyFilters.ts"]
  Data --> Pag["pagination.ts<br/>loadAllPages"]
  Data --> Conc["dashboardData.ts<br/>mapWithConcurrency"]
  Data -->|injeção por parâmetro| Svc["services.ts<br/>areas, crops, soilProfiles, managementPlans"]
  Pagina --> UI["PageHeader, Pagination, LoadingState,<br/>ErrorState, EmptyState, ResourceDialog"]
```

Fluxo de dados:

```mermaid
sequenceDiagram
  participant P as HistoricoPage
  participant D as loadHistoryData
  participant API as Backend
  P->>D: loadHistoryData(services)
  par áreas, culturas e solos
    D->>API: GET /areas (todas as páginas)
    D->>API: GET /crops (todas as páginas)
    D->>API: GET /soil-profiles (todas as páginas)
  end
  loop por área, no máximo 4 simultâneas
    D->>API: GET /areas/{id}/management-plans
  end
  D-->>P: HistoryResult (itens, status, falhas)
  P->>P: applyHistoryFilters, sortHistoryItems, paginateItems
```

## Components and Interfaces

### `src/lib/historyData.ts` (novo, puro)

Importa apenas `./pagination.ts`, `./dashboardData.ts` (`mapWithConcurrency`) e tipos de `./api/types`. Imports com extensão `.ts`.

```ts
export const HISTORY_PAGE_SIZE = 100          // tamanho de página nas listagens auxiliares
export const PLAN_CONCURRENCY = 4

export type HistoryServices = {
  listAreas: (params: { page: number; size: number }) => Promise<PagedResponse<Area>>
  listCrops: (params: { page: number; size: number }) => Promise<PagedResponse<Crop>>
  listSoilProfiles: (params: { page: number; size: number }) => Promise<PagedResponse<SoilProfile>>
  listPlans: (areaId: string) => Promise<ManagementPlan[]>
}

export type HistoryItem = {
  plan: ManagementPlan
  areaName: string
  cropName: string | null      // null quando a cultura não foi encontrada
  soilName: string | null      // soilType do perfil; null quando não encontrado
  active: boolean              // plan.endDate === null
}

export type HistoryResult = {
  status: 'success' | 'partial-error' | 'error'
  items: HistoryItem[]
  areaCount: number
  failedAreaIds: string[]
  lookupsFailed: boolean       // culturas ou solos não carregados
  error: unknown | null
}

export function buildHistoryItems(plans: ManagementPlan[], areas: Area[], crops: Crop[], soils: SoilProfile[]): HistoryItem[]
export async function loadHistoryData(services: HistoryServices): Promise<HistoryResult>
```

Comportamento de `loadHistoryData`:

- Carrega áreas, culturas e solos com `Promise.allSettled` e `loadAllPages`.
- Falha em áreas: retorna `status: 'error'` com o erro original e `items: []`.
- Com áreas carregadas, consulta os planos de cada área com `mapWithConcurrency(areas, PLAN_CONCURRENCY, ...)`, capturando falha por área.
- Falha de algumas áreas, de culturas ou de solos: `status: 'partial-error'`, com `failedAreaIds` e `lookupsFailed`. Falha de todas as áreas com ao menos uma área existente: `status: 'error'`.
- `areaCount` permite à página distinguir "nenhuma área" de "nenhum plano" (requisito 6).
- Os nomes ausentes ficam `null`. A página traduz para "Cultura não encontrada" e "Solo não encontrado".

### `src/lib/historyFilters.ts` (novo, puro)

Sem imports de React, DOM, `import.meta.env`, CSS ou `fetch`. Importa apenas tipos de `./historyData.ts` (`import type`).

```ts
export const HISTORY_ITEMS_PER_PAGE = 10

export type HistoryStatusFilter = 'all' | 'active' | 'closed'

export type HistoryFilters = {
  status: HistoryStatusFilter   // padrão 'all'
  areaId: string                // '' = todas
  cropId: string                // '' = todas
  soilProfileId: string         // '' = todos
  periodFrom: string            // 'YYYY-MM-DD' ou ''
  periodTo: string              // 'YYYY-MM-DD' ou ''
  search: string
}

export const defaultHistoryFilters: HistoryFilters
export function hasActiveFilters(filters: HistoryFilters): boolean
export function validateHistoryFilters(filters: HistoryFilters): { periodTo?: string }
export function normalizeSearchText(value: string): string   // minúsculas e sem acentos (NFD)
export function applyHistoryFilters(items: HistoryItem[], filters: HistoryFilters): HistoryItem[]
export function sortHistoryItems(items: HistoryItem[]): HistoryItem[]  // início desc, desempate por área asc
export function countActive(items: HistoryItem[]): number
export function buildFilterOptions(items: HistoryItem[]): { areas: Option[]; crops: Option[]; soils: Option[] }  // únicos, ordenados por nome
export function paginateItems<T>(items: T[], page: number, pageSize?: number): { content: T[]; page: number; totalPages: number; totalElements: number }
```

Regras:

- Os filtros são combinados com E lógico.
- Período: um plano intersecta `[periodFrom, periodTo]` quando `plan.startDate <= periodTo` e (`plan.endDate === null` ou `plan.endDate >= periodFrom`). Datas `YYYY-MM-DD` são comparadas como texto, igual a `managementPlans.ts`. Se `periodFrom > periodTo`, `validateHistoryFilters` retorna erro e `applyHistoryFilters` ignora o período inteiro (requisito 4.15).
- Busca: `normalizeSearchText` aplicada ao texto e aos campos área, cultura e solo. Valores `null` entram como texto vazio.
- `paginateItems` limita `page` ao intervalo `[0, totalPages - 1]` (requisito 5.4). Com lista vazia, retorna `page: 0` e `totalPages: 0`.
- `sortHistoryItems` não altera o array de entrada.

### `src/pages/HistoricoPage.tsx` (novo)

- Estado: `status` de carga, `items`, `filters`, `page`, `detail` (item aberto no diálogo), mensagens de erro/aviso.
- Carga em `useEffect` com `loadId` (`useRef`) para descartar respostas obsoletas, como `Dashboard.tsx`. Serviços injetados:

```ts
const services: HistoryServices = {
  listAreas: (params) => areasService.list({ ...params, sortBy: 'name', direction: 'asc' }),
  listCrops: (params) => cropsService.list(params),
  listSoilProfiles: (params) => soilProfilesService.list(params),
  listPlans: (areaId) => managementPlansService.list(areaId),
}
```

- Estrutura visual, reutilizando o padrão de `CulturasPage`:
  - `PageHeader` (eyebrow "Consultas", título "Histórico").
  - `dashboard-warning` para o estado `partial-error` (requisitos 2.9 e 2.10).
  - `section.panel.table-panel` com `toolbar` contendo busca (`search-field search-input`), `select` de situação, área, cultura e solo, campos de data e o botão "Limpar filtros" (visível só com `hasActiveFilters`).
  - Resumo "N planos · M ativos".
  - `table-scroll > table.data-table` com as colunas do requisito 3.1.
  - `Pagination` (reutilizado sem alteração).
  - `ResourceDialog` somente leitura para "Detalhes".
- Selos de situação: "Ativo" reutiliza o estilo de `current-badge` (verde). "Encerrado" usa nova classe `status-badge closed` (cinza neutro). Ambos exibem texto.
- Datas e números: `formatDate` de `formatters.ts` e `toLocaleString('pt-BR')`. Data final nula exibe "Em aberto".
- Alterar qualquer filtro executa `setPage(0)`.
- Estados vazios com `EmptyState` e ações com `useNavigate` para `/manejo` e `/areas`.

### Alterações em arquivos existentes

| Arquivo | Alteração |
|---|---|
| `src/App.tsx` | Rota `/historico` passa a renderizar `<HistoricoPage />` |
| `src/lib/modules.ts` | Descrição do módulo `historico` passa a mencionar planos de manejo |
| `src/styles/index.css` | Novas classes `history-filters`, `status-badge` e ajustes responsivos, com as variáveis de cor existentes |
| `package.json` | Script `test` recebe `tests/historyData.test.ts` e `tests/historyFilters.test.ts` |

## Data Models

Nenhum tipo de API novo. Reutiliza `ManagementPlan`, `Area`, `Crop`, `SoilProfile` e `PagedResponse` de `src/lib/api/types.ts`. Os tipos `HistoryItem`, `HistoryResult`, `HistoryFilters` e `HistoryServices` são definidos nos módulos acima.

## Error Handling

| Situação | Comportamento |
|---|---|
| Falha ao carregar áreas | `ErrorState` com `getApiErrorMessage` e "Tentar novamente" |
| Falha em planos de algumas áreas | Planos das demais áreas exibidos, aviso de lista incompleta |
| Falha em culturas ou solos | Planos exibidos, aviso e nomes ausentes como "Cultura não encontrada" ou "Solo não encontrado" |
| Cultura ou solo inexistente nos dados | Texto de nome não encontrado, sem quebrar a linha |
| Período inválido | Mensagem de validação no campo de data final, período ignorado |
| Resposta de carga obsoleta ou página desmontada | Descartada via `loadId` |

## Testing Strategy

Segue o padrão do projeto (regra `testes`): `node:test` com `node:assert/strict`, apenas lógica pura em `src/lib/`, sem novas dependências, sem testes de renderização e sem property-based testing com bibliotecas externas. Por isso este design não define propriedades de correção formais. Os critérios são cobertos por testes baseados em exemplos, com dados em fábricas locais e funções de serviço escritas no próprio teste.

**`tests/historyData.test.ts`** (requisitos 2.1 a 2.6, 2.8 a 2.10, 3.2, 3.3, 9.1, 9.3):

- `buildHistoryItems` resolve nomes de área, cultura e solo, e marca `active` conforme `endDate`.
- `buildHistoryItems` deixa `cropName` e `soilName` nulos quando não encontrados.
- `loadHistoryData` percorre todas as páginas de áreas, culturas e solos.
- `loadHistoryData` consulta os planos de cada área e junta os resultados.
- `loadHistoryData` respeita o limite de concorrência (contador de execuções simultâneas no serviço simulado).
- `loadHistoryData` retorna `error` quando áreas falham.
- `loadHistoryData` retorna `partial-error` com `failedAreaIds` quando uma área falha e as demais são mantidas.
- `loadHistoryData` retorna `partial-error` com `lookupsFailed` quando culturas ou solos falham.
- `loadHistoryData` com zero áreas retorna `success`, `items` vazio e `areaCount` 0.

**`tests/historyFilters.test.ts`** (requisitos 3.6, 3.7, 4.1 a 4.15, 5.1, 5.4, 9.2, 9.4):

- Filtro de situação: `all`, `active` e `closed`.
- Filtros de área, cultura e solo, individuais e combinados.
- Período: plano dentro, fora, tocando os limites e plano aberto (sem data final).
- Período inválido (início maior que fim): erro de validação e período ignorado.
- Busca ignora maiúsculas e acentos e procura em área, cultura e solo, incluindo nomes nulos.
- `hasActiveFilters` e restauração com `defaultHistoryFilters`.
- `sortHistoryItems` por início decrescente com desempate por área, sem alterar a entrada.
- `countActive` e `buildFilterOptions` (únicos e ordenados).
- `paginateItems`: lista vazia, página intermediária, última página parcial e ajuste de página fora do limite.

**Verificação manual** (limitações): aparência da tela e responsividade (requisito 8), foco e rótulos de acessibilidade (8.4), diálogo de detalhes (requisito 7), navegação para `/manejo` e `/areas` (requisitos 6 e 7.4) e estados de carregamento.

Verificação final: `npm test` e `npm run build`.

## Correctness Properties

Este design não define propriedades de correção formais. O padrão de testes do projeto (`node:test`, sem bibliotecas externas) não permite property-based testing, e as regras são cobertas por testes baseados em exemplos descritos em Testing Strategy.

## Cobertura dos requisitos

| Requisito | Onde é atendido |
|---|---|
| 1 | `HistoricoPage`, `App.tsx`, `modules.ts` |
| 2 | `historyData.ts`, `HistoricoPage` (estados de carga, erro e aviso) |
| 3 | `HistoricoPage` (tabela e selos), `historyFilters.ts` (ordenação e contagem) |
| 4 | `historyFilters.ts`, `HistoricoPage` (barra de filtros) |
| 5 | `paginateItems`, componente `Pagination` |
| 6 | `HistoricoPage` com `EmptyState` e `areaCount` |
| 7 | `HistoricoPage` com `ResourceDialog` |
| 8 | `index.css`, componentes reutilizados |
| 9 | Módulos em `src/lib/`, testes em `tests/`, `package.json` |
