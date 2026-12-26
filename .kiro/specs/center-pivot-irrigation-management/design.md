# Documento de Design: Manejo de irrigação por pivô central

## Overview

O backend passou a tratar o sistema de irrigação como atributo do **plano de manejo** (`irrigationSystem`: `SPRINKLER` ou `CENTER_PIVOT`) e a devolver, em dias recomendados de plano de pivô, o objeto `results.pivotTiming`. O frontend precisa (a) enviar o campo novo, hoje obrigatório, ao criar e atualizar planos, e (b) exibir o sistema e o resultado do pivô.

Decisões principais:

1. **O frontend não calcula nada do pivô.** A tabela de 19 configurações, a seleção por déficit e o arredondamento vivem no backend. O frontend exibe `speedPercent`, `depthMm`, `lapTimeHours` e `status` como recebidos. Alternativa descartada: replicar a tabela no frontend, por duplicar regra e correr o risco de divergir.
2. **Sem valor padrão no formulário.** O backend recusa a requisição sem `irrigationSystem` (decisão PV-12 do backend). O formulário segue o mesmo princípio: o usuário escolhe o sistema, e um plano de pivô nunca é criado como aspersor por omissão.
3. **A decisão de exibição usa só dados do balanço.** O rótulo do tempo e o bloco do pivô dependem de `results.pivotTiming` e `inputs.irrigationSystem` do próprio balanço, nunca do plano atual nem de `Area.irrigationSystemType`. Isso mantém coerência com o histórico, porque o sistema do plano pode mudar depois do cálculo.
4. **Aviso por `status`, não por tempo.** `REIRRIGATION_REQUIRED` é identificado pelo `status`. Um `operatingTime` de 74,40 h também ocorre em `CONFIGURATION_FOUND` (configuração 10%).
5. **Lógica em módulo puro.** Rótulos, opções e preparação dos textos ficam em `src/lib/irrigationSystem.ts`, testável sem React. O componente só renderiza.
6. **Campo legado da área intocado.** `Area.irrigationSystemType` continua nos tipos e preservado por `areaForm.ts`. Nenhuma tela passa a usá-lo.

## Architecture

```mermaid
flowchart TD
  Types["api/types.ts<br/>PlanIrrigationSystem, PivotTiming"] --> Mod["lib/irrigationSystem.ts<br/>(puro)"]
  Types --> Plans["lib/managementPlans.ts<br/>validação e payload"]
  Mod --> Dialog["ManagementPlanDialog"]
  Mod --> Summary["ManagementPlanSummary"]
  Mod --> Hist["HistoricoPage"]
  Mod --> WB["WaterBalanceResult"]
  Plans --> Dialog
```

## Components and Interfaces

### `src/lib/api/types.ts`

```ts
export type PlanIrrigationSystem = 'SPRINKLER' | 'CENTER_PIVOT'
export type PivotTimingStatus = 'CONFIGURATION_FOUND' | 'REIRRIGATION_REQUIRED'
export type PivotTiming = { status: PivotTimingStatus; speedPercent: number; depthMm: number; lapTimeHours: number }
// ManagementPlan e ManagementPlanInput: + irrigationSystem: PlanIrrigationSystem
// WaterBalanceInputsSnapshot: + irrigationSystem: PlanIrrigationSystem | null
// WaterBalanceResults: + pivotTiming: PivotTiming | null
```

`IrrigationSystemType`, `Area` e `AreaInput` não mudam.

### `src/lib/irrigationSystem.ts` (novo, puro)

Sem import de React, DOM, `import.meta.env`, CSS nem `fetch`. Importa apenas tipos de `./api/types.ts` (com `import type`).

| Exportação | Comportamento |
|---|---|
| `IRRIGATION_SYSTEM_OPTIONS` | Lista `[{ value: 'SPRINKLER', label: 'Aspersor' }, { value: 'CENTER_PIVOT', label: 'Pivô central' }]`, usada pelo formulário. |
| `isPlanIrrigationSystem(value: unknown): value is PlanIrrigationSystem` | `true` somente para `SPRINKLER` e `CENTER_PIVOT` (comparação exata). |
| `getIrrigationSystemLabel(value: string \| null \| undefined): string` | Rótulo do valor, ou `'Não informado'` para nulo, ausente ou desconhecido. |
| `describeOperatingTime(results, inputs)` | Devolve `{ label, value, pivot }`. `label` é `'Tempo de uma volta do pivô'` quando `results.pivotTiming` está presente e `'Tempo de aspersor'` caso contrário. `value` é `{wholeHours}h {minutes}min`. `pivot` é o resultado de `describePivotTiming` ou `null`. Aceita `pivotTiming` e `irrigationSystem` ausentes (`undefined`) como nulos. |
| `describePivotTiming(pivot: PivotTiming \| null \| undefined)` | Devolve `null` se ausente. Senão devolve `{ speed, depth, lapTime, reirrigationRequired, warning }`: `speed` como `'10 %'`, `depth` como `'22,0 mm por volta'`, `lapTime` como `'74,40 h'` (vírgula decimal, valor sem recalcular), `reirrigationRequired` verdadeiro somente para `REIRRIGATION_REQUIRED`, e `warning` com o texto do aviso nesse caso ou `null`. |
| `describeIrrigationSystemHint(system)` | Textos de dica do formulário: explicação do campo (pivô: tabela do pivô; aspersor: déficit ÷ taxa) e dica da taxa do aspersor quando o sistema for `CENTER_PIVOT` (`null` caso contrário). |

Formatação de `depth` e `lapTime`: a API envia `22.0` e `74.40`, mas o JSON numérico perde zeros à direita (`22` e `74.4`). Por isso `depth` usa 1 casa decimal fixa e `lapTime` usa 2 casas fixas (`toLocaleString('pt-BR', { minimumFractionDigits, maximumFractionDigits })`), que reproduzem as casas da tabela sem alterar o valor. `speed` é inteiro.

Texto do aviso: `O pivô não consegue aplicar a lâmina necessária em uma única volta. Foi aplicada a lâmina máxima de 22,0 mm por volta. É necessário irrigar novamente.`

### `src/lib/managementPlans.ts`

- `ManagementPlanFormValues` ganha `irrigationSystem: string`.
- `validateManagementPlanForm` ganha: `if (!isPlanIrrigationSystem(form.irrigationSystem)) errors.irrigationSystem = 'Selecione o sistema de irrigação.'`. Importa `isPlanIrrigationSystem` de `./irrigationSystem.ts`.
- `toManagementPlanInput` inclui `irrigationSystem: form.irrigationSystem as PlanIrrigationSystem` nos dois modos. Depois da validação o valor é garantidamente válido.

### Componentes (verificação manual)

- **`ManagementPlanDialog`**: `FormState` ganha `irrigationSystem` (vazio na criação, do plano na edição). Novo `SelectField` "Sistema de irrigação" com `IRRIGATION_SYSTEM_OPTIONS` e dica. A dica da taxa do aspersor aparece com `CENTER_PIVOT`. Na edição, aviso de que a troca vale para os cálculos seguintes. Erros do backend chegam por `getFieldErrors`.
- **`ManagementPlanSummary`**: novo `PlanInfo` "Sistema de irrigação" no `PlanDetails`; rótulo do sistema na linha de cada plano encerrado; a taxa do aspersor exibe "(não usada no pivô)" em plano de pivô.
- **`HistoricoPage`**: coluna e campo de detalhe "Sistema de irrigação". Sem filtro novo.
- **`WaterBalanceResult`**: usa `describeOperatingTime` para o rótulo e o valor do tempo. Quando `pivot` existe, mostra três indicadores (velocidade, lâmina por volta, tempo de volta). Quando `reirrigationRequired`, mostra o bloco de aviso. Mostra "Sistema de irrigação" na seção de recomendação quando `inputs.irrigationSystem` está preenchido.
- **`src/styles/index.css`**: classe nova `wb-reirrigation-alert`, reaproveitando as variáveis de cor de alerta já usadas (por exemplo as de `form-error`/`wb-no-reason`), sem biblioteca nova.

## Data Models

Tipos da seção "Components and Interfaces". Exemplo de resposta do balanço (dia recomendado, pivô, déficit acima de 22,0 mm):

```json
{
  "inputs": { "irrigationSystem": "CENTER_PIVOT", "sprinklerRateMmPerHour": 5.00 },
  "results": {
    "irrigationRecommended": true,
    "operatingTime": { "hours": 74.4000, "wholeHours": 74, "minutes": 24 },
    "pivotTiming": { "status": "REIRRIGATION_REQUIRED", "speedPercent": 10, "depthMm": 22.0, "lapTimeHours": 74.40 }
  }
}
```

## Error Handling

- Violação de `irrigationSystem` na resposta 400: exibida no campo, via `getFieldErrors`.
- `pivotTiming` ou `inputs.irrigationSystem` ausentes ou nulos: tratados como Balanco_Legado, sem erro.
- `status` desconhecido: dados do pivô exibidos, sem aviso.
- `irrigationSystem` desconhecido em plano: rótulo "Não informado".

## Testing Strategy

Segue o padrão de testes do projeto: `node:test` nativo, `node:assert/strict`, apenas lógica pura em `src/lib/`, sem novas dependências, sem testes de componente React nem end-to-end.

Módulos a testar:

- `src/lib/irrigationSystem.ts` em `tests/irrigationSystem.test.ts` (opções e rótulos, type guard, `describeOperatingTime` com pivô, aspersor e balanço legado, `describePivotTiming` com `CONFIGURATION_FOUND` e `REIRRIGATION_REQUIRED`, formatação com zeros à direita, status desconhecido, dicas do formulário).
- `src/lib/managementPlans.ts` em `tests/managementPlans.test.ts` (já existente, atualizado): validação e payload de `irrigationSystem`.

Limitações (verificação manual): diálogo do plano, resumo, Histórico, bloco do pivô e aviso no resultado do balanço, contra o backend em execução.

## Riscos e premissas

- **Quebra de contrato já em vigor.** Enquanto a tarefa 2 não for entregue, criar ou editar plano devolve 400 no backend com a mudança. A tarefa 1 e a tarefa 2 devem ser entregues juntas.
- **Planos de pivô com TR de 8 a 10 dias** terão `REIRRIGATION_REQUIRED` em todo dia recomendado (o limiar de recomendação já supera 22 mm). Isso é comportamento esperado do backend, e o aviso precisa ser claro para não parecer erro.
- **Taxa do aspersor em plano de pivô** continua obrigatória por exigência do backend. A dica evita confusão. Tornar o campo opcional depende de spec futura no backend.
- **Formatação de números:** valores como `22.0` chegam como `22` no JSON. A formatação com casas fixas é decisão de apresentação, sem recalcular o valor.
