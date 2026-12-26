# Documento de Design: Plano de manejo ativo por flag

## Overview

O backend passou a definir "plano ativo" pela flag `active`, com `endDate` obrigatória, períodos que podem se sobrepor e um único plano ativo por área. O cálculo do balanço usa só o plano ativo e exige a data dentro do período dele. O frontend ainda decide "ativo" por `endDate === null` e envia `endDate` opcional, o que quebra criação e edição de planos (HTTP 400) e deixa a tela de Manejo com o plano errado.

Decisões principais:

1. **A flag é a única fonte de "ativo".** Nenhum módulo ou tela usa `endDate` para essa decisão. Um plano ativo com data final no passado continua ativo.
2. **Sem desativação automática.** O backend recusa (422) ativar um plano com outro já ativo. O front reproduz essa checagem antes de enviar (`getActivePlanConflict`), para dar uma mensagem clara, e mantém o tratamento do 422 caso a checagem local esteja desatualizada.
3. **Padrão inicial do campo "Plano ativo".** Em criação, o campo vem marcado quando a área não tem plano ativo e desmarcado quando tem. O backend não tem padrão, então o front sugere o valor que não gera conflito.
4. **Avisos, não bloqueios, para data fora do período.** A revisão avisa quando a data do lançamento está fora do plano ativo, mas não impede avançar. A validação definitiva é do backend, e o plano pode mudar entre a revisão e o cálculo.
5. **Sem módulo novo.** As funções novas entram em `src/lib/managementPlans.ts`, que já tem o teste `tests/managementPlans.test.ts`.
6. **Renomear "Encerrado" para "Inativo".** O termo antigo sugeria que a data final encerra o plano, o que deixou de ser verdade.

## Architecture

```mermaid
flowchart TD
  Types["api/types.ts<br/>ManagementPlan, ManagementPlanInput"] --> Plans["lib/managementPlans.ts<br/>(puro)"]
  Plans --> Dialog["ManagementPlanDialog"]
  Plans --> Manejo["ManejoPage / ManagementPlanSummary"]
  Plans --> Review["ReviewStep"]
  Types --> HData["lib/historyData.ts"]
  HData --> HFilters["lib/historyFilters.ts"]
  HFilters --> Hist["HistoricoPage"]
```

## Components and Interfaces

### `src/lib/api/types.ts`

```ts
export type ManagementPlan = { ...; endDate: string; ...; active: boolean }
export type ManagementPlanInput = { ...; endDate: string; ...; active: boolean }
```

### `src/lib/managementPlans.ts` (puro)

| Exportação | Comportamento |
|---|---|
| `ManagementPlanFormValues` | Ganha `active: boolean`. `endDate` continua `string`. |
| `getActiveManagementPlan(plans)` | `plans.find((plan) => plan.active) ?? null`. |
| `getInactiveManagementPlans(plans)` | `plans.filter((plan) => !plan.active)`. Substitui `getClosedManagementPlans`. |
| `getActivePlanConflict(plans, editingPlanId, active)` | Devolve o outro plano ativo da área (ignorando `editingPlanId`) quando `active` é verdadeiro. Senão `null`. |
| `getPlanDateStatus(activePlan, date)` | `'no-active-plan'` (plano nulo), `'before-start'` (`date < startDate`), `'after-end'` (`date > endDate`) ou `'within'`. Comparação de texto `AAAA-MM-DD`, limites inclusivos. |
| `describePlanDateStatus(status, plan)` | Texto de aviso em PT-BR, ou `null` para `within`. Nos casos `before-start` e `after-end`, cita o período do plano (`dd/mm/aaaa a dd/mm/aaaa`). Para `no-active-plan`, diz que a área não tem plano ativo. |
| `validateManagementPlanForm(form)` | `endDate` obrigatória e `endDate >= startDate` (erro em `endDate`). As demais regras ficam como estão. |
| `toManagementPlanInput(form, mode)` | Inclui `endDate: form.endDate` e `active: form.active` nos dois modos. |

A formatação da data no aviso usa uma função local de `managementPlans.ts` baseada em `Intl.DateTimeFormat('pt-BR')` com `timeZone: 'UTC'`, para o teste não depender do fuso do computador.

### Componentes (verificação manual)

- **`ManagementPlanDialog`**:
  - recebe a nova prop `plans: ManagementPlan[]` (planos da área);
  - `FormState` ganha `active`; criação inicia com `!getActiveManagementPlan(plans)`, edição com `plan.active`;
  - "Data final" fica `required` e sem a dica antiga;
  - novo campo "Plano ativo" (caixa de seleção) com a explicação do requisito 3.4;
  - ao salvar, `getActivePlanConflict` bloqueia o envio e preenche `errors.active`.
  O layout em linhas dos demais campos não muda. "Plano ativo" entra em linha própria, depois de Fator F e Taxa.
- **`ManejoPage`**: usa `getInactiveManagementPlans`, passa `plans` ao diálogo e `activePlan` ao `ReviewStep`.
- **`ManagementPlanSummary`**: período do plano ativo sem "Em aberto"; lista "Planos inativos" com texto de ajuda novo; aviso quando há planos e nenhum ativo.
- **`ReviewStep`**: nova prop `activePlan` já existente. Calcula `getPlanDateStatus(activePlan, form.launchDate)` e, se não for `within` e a data estiver preenchida, exibe o aviso (classe de alerta existente `wb-reirrigation-alert` ou equivalente neutro, sem estilo novo se possível).
- **`HistoricoPage`**: "Inativo" no lugar de "Encerrado", filtro "Inativos" (`inactive`), coluna "Fim" e "Período" sem "Em aberto".
- **`historyData.ts`**: `active: plan.active`.
- **`historyFilters.ts`**: `HistoryStatusFilter` passa a `'all' | 'active' | 'inactive'`; filtro de período usa `plan.endDate < periodFrom` sem checar nulo.

## Data Models

Resposta e corpo do plano:

```json
{ "startDate": "2026-12-03", "endDate": "2026-12-31", "active": true, "irrigationSystem": "SPRINKLER" }
```

## Error Handling

- **400** em `active` ou `endDate`: mensagem junto do campo (`getFieldErrors`).
- **422** por segundo plano ativo (checagem local desatualizada): mensagem geral do formulário, e a lista de planos é recarregada ao fechar.
- **422** de cálculo (sem plano ativo, data fora do período, lacuna no plano): mensagem do backend, sem alteração.
- Plano sem `active` na resposta (backend antigo): tratado como inativo, sem falhar.

## Testing Strategy

Segue o padrão de testes do projeto: `node:test`, `node:assert/strict`, apenas lógica pura em `src/lib/`, sem novas dependências, sem testes de componente nem end-to-end.

Módulos a testar (todos já têm arquivo de teste):

- `src/lib/managementPlans.ts` em `tests/managementPlans.test.ts`: plano ativo pela flag (inclusive plano ativo com data final passada e inativo cobrindo hoje), inativos, conflito de plano ativo (próprio plano ignorado, nenhum ativo, `active` falso), `getPlanDateStatus` (limites inclusivos, nulo), `describePlanDateStatus`, validação de `endDate` e `active`, e payload.
- `src/lib/historyData.ts` em `tests/historyData.test.ts`: `active` vindo da flag.
- `src/lib/historyFilters.ts` em `tests/historyFilters.test.ts`: filtro `inactive` e período com `endDate` sempre preenchida.

Limitações (verificação manual): diálogo, resumo, aviso da revisão e Histórico, contra o backend em execução.

## Riscos e premissas

- **Implantação:** com a V12, todos os planos existentes ficam inativos. Até o usuário ativar um plano, nenhuma área calcula balanço. O aviso do requisito 4.4 existe por isso.
- **Ordem de ativação:** para trocar o plano ativo, o usuário precisa desativar o atual (editar e desmarcar) e depois ativar o outro. O backend não faz a troca sozinho. Se isso incomodar, uma ação "Ativar este plano" que faça as duas chamadas exigiria uma spec própria.
- **Sobreposição:** planos podem se sobrepor, e o front não valida isso.
- **Backend sem commit:** o contrato foi lido do código local ainda não commitado. Se os nomes `active` e `endDate` mudarem, revisar os tipos.
