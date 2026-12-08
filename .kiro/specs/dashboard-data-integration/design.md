# Documento de Design

## Overview

A Dashboard atual é visualmente estática: `Dashboard.tsx` usa `PageHeader` com a ação “Nova área”, valores `—`, textos fixos e um `EmptyState` permanente para histórico. Esta spec transforma os dados exibidos em dados reais, mantendo a composição visual, remove a ação do cabeçalho e atualiza o título do card “Próximo passo”.

O backend não possui endpoint agregado de Dashboard. A solução compõe os dados com os endpoints existentes:

```text
areasService.list       → lista completa de áreas (todas as páginas) e total
cropsService.list       → total de culturas (size=1, totalElements)
waterBalanceService.list por área → total (size=1) e prévia recente (última página)
```

O `dailyWeatherService` e o `managementPlansService` não são chamados nesta iteração.

## Arquitetura

```text
Dashboard.tsx (UI + estado + id de carga)
  └── src/lib/dashboardData.ts (função pura loadDashboardData)
        ├── src/lib/pagination.ts (loadAllPages, extraído de ManejoPage)
        ├── areasService.list  → areas[], areaCount
        ├── cropsService.list  → cropCount
        └── waterBalanceService.list por área (concorrência 4)
              ├── passo 1: size=1  → totalElements
              └── passo 2: page=ceil(totalElements/5)-1, size=5 → candidatos a recentes
```

`loadDashboardData` recebe os serviços por parâmetro (injeção simples), o que permite testar com `node:test` sem mock de módulo. A página só cuida de estado, id de carga e renderização.

## Remoção do botão e título do card

- Em `Dashboard.tsx`, remover a prop `action` do `PageHeader` e o import `Plus`.
- Não alterar `PageHeader`, `Header`, `modules.ts` nem `AreasPage`.
- Alterar o `h2` do card “Próximo passo” para “Prepare seu manejo hídrico”. O restante do card permanece.

## Extração de `loadAllPages`

Mover a função de `ManejoPage.tsx` para `src/lib/pagination.ts`, exportada, e importá-la na `ManejoPage` sem mudar o comportamento. Cobrir com teste unitário simples (várias páginas, página única).

## Estratégia de paginação e recência

O backend ordena balanços por data crescente (`DATE_ASC`). Para cada área:

1. `list(areaId, { page: 0, size: 1 })` → `totalElements`.
2. Se `totalElements` for 0, nada mais a fazer.
3. Caso contrário, `list(areaId, { page: ceil(totalElements / 5) - 1, size: 5 })` e usar os itens de `content` como candidatos. O índice usa o tamanho da segunda consulta; `totalPages` da consulta de `size: 1` não é usado, pois se refere a páginas de tamanho 1.
4. Agregar candidatos de todas as áreas, ordenar por `date` decrescente (desempate por `areaId`) e limitar a 5.

Limitação aceita: com mais de uma página, a última página pode ter menos de 5 itens, então a prévia de uma área pode ter menos que 5 registros mesmo existindo mais antigos. Como o resultado final pega os 5 mais recentes entre todas as áreas, esse efeito só aparece quando há poucas áreas.

Para evitar sobrecarga, as consultas por área usam um limitador de concorrência local com máximo 4 requisições simultâneas (helper pequeno em `src/lib`, sem biblioteca nova). Lista de áreas vazia não gera chamadas.

## Modelo de estado

```typescript
type DashboardData = {
  areaCount: number | null        // null = indisponível
  cropCount: number | null
  waterBalanceCount: number
  recentBalances: RecentBalance[] // { balance: WaterBalanceResult, areaName: string | null }
}

type DashboardState = {
  status: 'loading' | 'success' | 'partial-error' | 'error'
  data: DashboardData
  error: string | null
  failedAreaIds: string[]
  cropsFailed: boolean
}
```

Regras de status:

- `error`: falha ao carregar a lista de áreas, ou todas as consultas falharam. Exibe `ErrorState`.
- `partial-error`: ao menos uma área sem balanço, ou culturas indisponíveis. Exibe dados + Aviso_Parcial.
- `success`: tudo carregado.

## Ciclo de vida

- A carga inicia na montagem (`useEffect`) e na ação “Tentar novamente”.
- Um `useRef` com contador de carga é incrementado a cada início. Antes de `setState`, comparar o id capturado com o atual; se diferir (nova carga ou desmontagem, com incremento no cleanup), descartar o resultado. `AbortController` não é usado porque `apiClient` não aceita `signal`.
- Falha de culturas não apaga o total de áreas, e vice-versa.
- Falha em uma área não apaga balanços de outras.

## Mapeamento visual

| Componente | Fonte | Loading | Vazio / indisponível |
|---|---|---|---|
| Áreas de cultivo | total de `areasService.list` | “…” / “Carregando” | `Nenhuma área cadastrada` / “Indisponível” |
| Culturas | `cropsService.list(size=1).totalElements` | “…” / “Carregando” | `Nenhuma cultura cadastrada` / “Indisponível” |
| Manejo hídrico | soma de `totalElements` | “…” / “Carregando” | `Sem balanços executados`; “Total parcial” se houver falha |
| Próximo passo | conteúdo fixo, título “Prepare seu manejo hídrico” | n/a | n/a |
| Dados meteorológicos | conteúdo informativo existente | n/a | n/a |
| Histórico de manejo | 5 balanços recentes | `LoadingState` | `Nada por aqui ainda` |

Item do histórico: data, nome da área (mapa `areaId → name`; fallback “Área removida”), “Irrigar” ou “Sem irrigação” conforme `results.irrigationRecommended`, e `results.waterDeficitMm` formatado com `formatters.ts`. Sem link para `/historico`.

## Aviso parcial

Elemento inline simples acima da grade de cards, com texto como “Alguns dados não puderam ser carregados.” e botão “Tentar novamente”. Reutilizar classes existentes (`resource-feedback`, `button secondary`); só criar CSS mínimo em `src/styles/index.css` se necessário.

## O que não fazer

- Não criar endpoint `/dashboard` no backend.
- Não chamar endpoints de criação, cálculo ou reprocessamento.
- Não calcular DH, AFDf, LA ou tempo de operação no frontend.
- Não transformar o card meteorológico em indicador.
- Não adicionar dependências de teste (Vitest, Testing Library, jsdom).
- Não recolocar “Nova área” em outro componente do cabeçalho.
- Não adicionar link para `/historico`.

## Testes

Usar `node:test` (padrão de `tests/managementPlans.test.ts`) e atualizar o script `test` no `package.json` para incluir os novos arquivos (`tests/dashboardData.test.ts`, `tests/pagination.test.ts`). Cobrir com serviços fake injetados:

- totais de áreas e culturas via `totalElements`;
- múltiplas áreas, soma de balanços e seleção da última página;
- ordenação decrescente, desempate e limite de 5;
- lista de áreas vazia sem chamadas de balanço;
- erro geral, falha parcial por área e culturas indisponíveis;
- limite de concorrência 4;
- `loadAllPages` (várias páginas e página única).

Verificação manual: ausência do botão “Nova área”, título do card, loading, aviso parcial e estado vazio.
