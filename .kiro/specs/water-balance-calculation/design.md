# Documento de Design

## Overview

Esta funcionalidade conecta o wizard de quatro etapas do `ManejoPage` ao motor de cálculo do balanço hídrico do backend. Após o usuário confirmar uma área, um plano de manejo ativo e os dados climáticos do dia, a etapa de resultado (`ResultStep`) passa de um placeholder bloqueado para um painel funcional capaz de:

1. Consultar automaticamente se já existe um balanço calculado para a área e data confirmadas.
2. Disparar um novo cálculo via `POST /api/v1/areas/{areaId}/water-balance/calculate`.
3. Exibir todos os indicadores do balanço — ETc, CAD, AFD inicial, AFD final, recomendação de irrigação e tempo de aspersor — através de um novo componente dedicado `WaterBalanceResult.tsx`.
4. Tratar todos os erros retornados pelo backend, incluindo o formato Problem Details RFC 7807 com o array `preconditions` para respostas HTTP 422.

A implementação segue as convenções existentes do projeto: tipos em `src/lib/api/types.ts`, serviço em `src/lib/api/services.ts` e estado orquestrado em `ManejoPage.tsx`.

> **Nota sobre contrato do backend (Requisito 7):** Os campos de `WaterBalanceResult` descritos neste documento são uma estimativa baseada nos requisitos. Antes de finalizar a implementação dos tipos, o desenvolvedor **deve** inspecionar as fontes reais do backend: `WaterBalanceController`, os DTOs de requisição e resposta, `WaterBalanceDtoMapper`, `WaterBalanceOutput` e os tipos de exceção que contêm o array `preconditions`. Os nomes de campos, tipos e flags de nulabilidade devem ser confirmados nessas fontes e este documento deve ser atualizado se houver divergências.

---

## Architecture

A funcionalidade é composta por quatro camadas, todas já presentes no projeto:

```
ManejoPage (orquestrador de estado)
  └── ResultStep (etapa 4 do wizard — recebe props do ManejoPage)
        └── WaterBalanceResult.tsx (componente de exibição — recebe o Balance_Response)

src/lib/api/
  ├── types.ts         ← novos tipos: WaterBalanceInput, WaterBalanceResult,
  │                       WaterBalanceListParams, PreconditionViolation
  │                       extensão: ProblemDetails com preconditions?
  └── services.ts      ← novo objeto: waterBalanceService
```

### Diagrama de fluxo — ciclo de vida do ResultStep

```mermaid
sequenceDiagram
    participant U as Usuário
    participant RS as ResultStep
    participant WBS as waterBalanceService
    participant BE as Backend

    Note over RS: Monta com areaId + date (props do ManejoPage)
    RS->>WBS: get(areaId, date)
    WBS->>BE: GET /areas/{areaId}/water-balance/{date}
    alt 2xx
        BE-->>WBS: WaterBalanceResult
        WBS-->>RS: result
        RS-->>U: Exibe WaterBalanceResult (sem clique)
    else 404
        BE-->>WBS: 404
        WBS-->>RS: ApiError(404)
        RS-->>U: Exibe botão "Calcular balanço"
    end

    U->>RS: Clica em "Calcular balanço"
    RS->>WBS: calculate(areaId, { date })
    WBS->>BE: POST /areas/{areaId}/water-balance/calculate
    alt 201 Created
        BE-->>WBS: WaterBalanceResult
        WBS-->>RS: result
        RS->>RS: onResultAvailable(true)
        RS-->>U: Exibe WaterBalanceResult
    else 4xx / 5xx
        BE-->>WBS: Problem Details
        WBS-->>RS: ApiError
        RS-->>U: Exibe mensagem de erro (botão reabilitado)
    end
```

---

## Components and Interfaces

### 1. Tipos — `src/lib/api/types.ts`

#### Extensão de `ProblemDetails`

```typescript
// Adicionar o campo preconditions ao tipo já existente
export type PreconditionViolation = {
  field?: string   // campo a confirmar no backend
  message: string  // mensagem a confirmar no backend
}

// ProblemDetails deve ser estendido:
export type ProblemDetails = {
  type?: string
  title?: string
  status?: number
  detail?: string
  violations?: ValidationViolation[]
  preconditions?: PreconditionViolation[]  // ← novo campo
  [key: string]: unknown
}
```

> **Atenção:** A estrutura exata de `PreconditionViolation` (nomes de campos `field` e `message`) deve ser confirmada nas fontes de exceção do backend antes da implementação.

#### Novos tipos de domínio

```typescript
export type WaterBalanceInput = {
  date: string  // formato ISO: yyyy-MM-dd
}

export type WaterBalanceResult = {
  id: UUID
  areaId: UUID
  date: string
  revision: number
  current: boolean
  etcMm: number
  cadMm: number
  afdInitialMm: number
  afdFinalMm: number
  irrigationRecommended: boolean
  recommendedIrrigationMm: number | null
  sprinklerRuntimeHours: number | null
  noIrrigationReason: string | null
}

export type WaterBalanceListParams = {
  from?: string
  to?: string
  page?: number
  size?: number
}
```

> **Atenção:** Os nomes de campos acima são estimativas. Devem ser confirmados em `WaterBalanceDtoMapper` e `WaterBalanceOutput` no backend antes de usar na implementação.

---

### 2. Serviço — `src/lib/api/services.ts`

Novo objeto `waterBalanceService`, seguindo o padrão exato dos serviços existentes:

```typescript
export const waterBalanceService = {
  calculate: (areaId: string, input: WaterBalanceInput) =>
    apiClient.post<WaterBalanceResult>(
      `/areas/${areaId}/water-balance/calculate`,
      input
    ),

  list: (areaId: string, params: WaterBalanceListParams) =>
    apiClient.get<PagedResponse<WaterBalanceResult>>(
      `/areas/${areaId}/water-balance${buildQuery(params)}`
    ),

  get: (areaId: string, date: string) =>
    apiClient.get<WaterBalanceResult>(
      `/areas/${areaId}/water-balance/${date}`
    ),
}
```

A resposta HTTP 201 do `calculate` já é tratada como sucesso pelo `fetch` nativo (`.ok === true`), portanto não é necessário nenhum tratamento especial no cliente.

---

### 3. `ResultStep` — atualização em `src/pages/ManejoPage.tsx`

#### Props recebidas

```typescript
type ResultStepProps = {
  areaId: string
  date: string
  canCalculate: boolean
  onResultAvailable: (available: boolean) => void
  onBack: () => void
}
```

#### Estado interno

```typescript
type ResultStepState = {
  result: WaterBalanceResult | null
  loading: boolean      // consulta inicial (get)
  calculating: boolean  // disparo do cálculo (calculate)
  error: string
  preconditionErrors: PreconditionViolation[]
}
```

#### Comportamento

| Gatilho | Ação |
|---|---|
| Montagem ou mudança de `areaId`/`date` | Chama `get(areaId, date)` → 2xx: exibe resultado; 404: exibe botão; outro erro: exibe mensagem |
| Clique em "Calcular balanço" | Chama `calculate(areaId, { date })` → 201: exibe resultado + `onResultAvailable(true)`; erro: exibe mensagem + reabilita botão |
| `canCalculate === false` | Exibe estado bloqueado sem botão de calcular |
| `areaId` ou `date` muda após resultado carregado | Limpa `result`, `error` e `preconditionErrors`; reinicia ciclo de consulta |

---

### 4. `WaterBalanceResult.tsx` — novo componente

**Caminho:** `src/components/WaterBalanceResult.tsx`

```typescript
type WaterBalanceResultProps = {
  result: WaterBalanceResult
}
```

#### Seções do layout

1. **Grade de indicadores** — ETc, CAD, AFD inicial, AFD final (sempre presentes)
2. **Seção de recomendação**
   - Se `irrigationRecommended === true`: exibe `recommendedIrrigationMm` em mm e `sprinklerRuntimeHours` em horas
   - Se `irrigationRecommended === false`: exibe `noIrrigationReason`
3. **Metadados** — data do cálculo, número de revisão, badge visual se `current === true`

---

### 5. Atualização em `ManejoPage` — estado `resultAvailable`

O campo `resultAvailable` em `getManejoStepCompletion` atualmente é `false` fixo. Deve ser controlado dinamicamente:

```typescript
// Estado adicional em ManejoPage
const [resultAvailable, setResultAvailable] = useState(false)

// Callback passado para ResultStep
const handleResultAvailable = (available: boolean) => setResultAvailable(available)

// ResultStep agora recebe props completas
{currentStep === 3 && (
  <ResultStep
    areaId={selectedAreaId}
    date={form.launchDate}
    canCalculate={areaReady && dailyDataValid && reviewConfirmed}
    onResultAvailable={handleResultAvailable}
    onBack={() => goToStep(2)}
  />
)}
```

Quando o usuário navegar para outra área (via `selectArea`) ou mudar a data, `setResultAvailable(false)` deve ser chamado para resetar a etapa 4.

---

## Data Models

### Fluxo de dados entre componentes

```
ManejoPage
  selectedAreaId: string ──────────────────────────────► ResultStep.areaId
  form.launchDate: string ─────────────────────────────► ResultStep.date
  areaReady && dailyDataValid && reviewConfirmed ───────► ResultStep.canCalculate
  setResultAvailable ──────────────────────────────────► ResultStep.onResultAvailable

ResultStep (estado interno)
  result: WaterBalanceResult | null ───────────────────► WaterBalanceResult.result
  loading: boolean ────────────────────────────────────► indicador de carregamento
  calculating: boolean ────────────────────────────────► botão desabilitado + spinner
  error: string ───────────────────────────────────────► mensagem de erro genérica
  preconditionErrors: PreconditionViolation[] ─────────► lista de violações (422)
```

### Resposta do backend — campos esperados

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | `UUID` | Identificador do registro |
| `areaId` | `UUID` | Área associada |
| `date` | `string` | Data do balanço (yyyy-MM-dd) |
| `revision` | `number` | Número da revisão do cálculo |
| `current` | `boolean` | Indica se é a revisão mais recente |
| `etcMm` | `number` | Evapotranspiração da cultura (mm) |
| `cadMm` | `number` | Capacidade de água disponível (mm) |
| `afdInitialMm` | `number` | Água facilmente disponível — início (mm) |
| `afdFinalMm` | `number` | Água facilmente disponível — final (mm) |
| `irrigationRecommended` | `boolean` | Se há recomendação de irrigação |
| `recommendedIrrigationMm` | `number \| null` | Volume recomendado; nulo se não há recomendação |
| `sprinklerRuntimeHours` | `number \| null` | Tempo de aspersor em horas; nulo se não há recomendação |
| `noIrrigationReason` | `string \| null` | Justificativa quando não há recomendação |

> Todos os nomes de campos acima devem ser verificados e corrigidos conforme as fontes do backend.

---

## Correctness Properties

*Uma propriedade é uma característica ou comportamento que deve se manter verdadeiro em todas as execuções válidas de um sistema — essencialmente, uma afirmação formal sobre o que o sistema deve fazer. As propriedades funcionam como ponte entre especificações legíveis por humanos e garantias de corretude verificáveis por máquina.*

### Property 1: Preservação das violações de pré-condição no ApiError

*Para qualquer* array de objetos `PreconditionViolation` presente no corpo de uma resposta HTTP 422, o `ApiError` lançado pelo cliente deve ter `problem.preconditions` igual a esse array — sem perder itens, alterar mensagens ou reordenar entradas.

**Validates: Requirements 1.4**

---

### Property 2: Mapeamento correto da URL no `calculate`

*Para qualquer* `areaId` e `WaterBalanceInput`, a operação `waterBalanceService.calculate(areaId, input)` deve enviar uma requisição `POST` exatamente para `/api/v1/areas/{areaId}/water-balance/calculate` com o corpo igual a `input`.

**Validates: Requirements 2.1, 2.4**

---

### Property 3: Mapeamento correto da URL no `list`

*Para qualquer* `areaId` e `WaterBalanceListParams`, a operação `waterBalanceService.list(areaId, params)` deve enviar uma requisição `GET` para `/api/v1/areas/{areaId}/water-balance` com os parâmetros de consulta correspondentes ao objeto `params`.

**Validates: Requirements 2.2**

---

### Property 4: Mapeamento correto da URL no `get`

*Para qualquer* `areaId` e `date`, a operação `waterBalanceService.get(areaId, date)` deve enviar uma requisição `GET` exatamente para `/api/v1/areas/{areaId}/water-balance/{date}`.

**Validates: Requirements 2.3**

---

### Property 5: Disparo do cálculo com os valores corretos de props

*Para qualquer* `areaId` e `date` recebidos como props pelo `ResultStep`, ao clicar no botão de calcular, o componente deve invocar `waterBalanceService.calculate` com exatamente esse `areaId` e um `WaterBalanceInput` cujo campo `date` é igual à prop `date`.

**Validates: Requirements 3.2**

---

### Property 6: Renderização completa dos indicadores

*Para qualquer* objeto `WaterBalanceResult` válido passado como prop, o componente `WaterBalanceResult` deve produzir uma saída que contenha os valores de `etcMm`, `cadMm`, `afdInitialMm`, `afdFinalMm` e `date`.

**Validates: Requirements 4.1**

---

### Property 7: Renderização condicional da recomendação de irrigação

*Para qualquer* `WaterBalanceResult` onde `irrigationRecommended === true`, o componente `WaterBalanceResult` deve exibir `recommendedIrrigationMm` e `sprinklerRuntimeHours`. *Para qualquer* `WaterBalanceResult` onde `irrigationRecommended === false`, o componente deve exibir `noIrrigationReason` no lugar desses campos.

**Validates: Requirements 4.2, 4.3**

---

### Property 8: Exibição de revisão e indicação de corrente

*Para qualquer* `WaterBalanceResult`, o componente `WaterBalanceResult` deve exibir o campo `revision` e uma indicação visual que reflita corretamente o valor do campo `current`.

**Validates: Requirements 4.4**

---

### Property 9: Exibição de todas as violações de pré-condição (HTTP 422)

*Para qualquer* array `PreconditionViolation[]` não vazio retornado em uma resposta 422 ao chamar `calculate`, o `ResultStep` deve renderizar cada mensagem de violação individualmente na interface — sem omitir nenhuma entrada do array.

**Validates: Requirements 5.4**

---

### Property 10: Reabilitação do botão após qualquer erro de cálculo

*Para qualquer* `ApiError` lançado por `waterBalanceService.calculate` (independente do código de status), após o tratamento do erro o botão de calcular do `ResultStep` deve estar habilitado.

**Validates: Requirements 5.5**

---

### Property 11: Consulta automática ao montar com área e data

*Para qualquer* `areaId` e `date` recebidos como props não vazias pelo `ResultStep` ao montar, o componente deve chamar `waterBalanceService.get(areaId, date)` sem nenhuma interação do usuário.

**Validates: Requirements 6.1**

---

### Property 12: Exibição imediata do resultado existente

*Para qualquer* `WaterBalanceResult` retornado por `waterBalanceService.get`, o `ResultStep` deve renderizar o componente `WaterBalanceResult` com esse resultado sem exigir que o usuário clique em nenhum botão.

**Validates: Requirements 6.2**

---

### Property 13: Limpeza do resultado ao mudar área ou data

*Para qualquer* resultado previamente carregado no `ResultStep`, ao receber novas props `areaId` ou `date` diferentes das anteriores, o componente deve limpar o resultado exibido e chamar `waterBalanceService.get` com os novos valores.

**Validates: Requirements 6.5**

---

## Error Handling

### Mapeamento de códigos HTTP para mensagens na UI

```
ApiError.status === 400 → getApiErrorMessage(error)
                           (exibe problem.detail ou problem.title)

ApiError.status === 404 (no calculate / outros) → getApiErrorMessage(error)

ApiError.status === 404 (na consulta inicial get) → silencioso
                           → exibe botão "Calcular balanço" sem mensagem de erro

ApiError.status === 409 → mensagem fixa:
                           "Outra operação está em andamento para esta área.
                            Aguarde e tente novamente."

ApiError.status === 422 → iterar sobre error.problem.preconditions[]
                           → se array vazio ou ausente: getApiErrorMessage(error)
                           → caso contrário: exibir lista com cada violation.message

TypeError (rede) →       → getApiErrorMessage(error)
                           (retorna mensagem sobre falha de conectividade)
```

### Extração das violações de pré-condição

```typescript
function extractPreconditionErrors(error: unknown): PreconditionViolation[] {
  if (!(error instanceof ApiError)) return []
  if (error.status !== 422) return []
  return error.problem.preconditions ?? []
}
```

### Estados de erro no `ResultStep`

O componente mantém dois estados de erro separados para permitir renderização diferenciada:

- `error: string` — mensagem genérica para 400, 404, 409, rede
- `preconditionErrors: PreconditionViolation[]` — lista estruturada para 422

Quando `preconditionErrors.length > 0`, a lista de violações substitui a mensagem genérica na UI.

---

## Testing Strategy

### Abordagem dual

A cobertura é obtida pela combinação de testes unitários com exemplos concretos e testes baseados em propriedades com entradas geradas aleatoriamente. Os testes de exemplo cobrem transições específicas de estado da UI; os testes de propriedade cobrem o espaço de dados de forma abrangente.

### Biblioteca de testes de propriedade

Usar [**fast-check**](https://github.com/dubzzz/fast-check) (amplamente utilizado no ecossistema TypeScript/Vitest). Cada teste de propriedade deve ser configurado com no mínimo 100 iterações.

O comentário de rastreabilidade em cada teste deve seguir o formato:

```
// Feature: water-balance-calculation, Property N: <texto da propriedade>
```

### Testes de propriedade

| Propriedade | Módulo alvo | Estratégia de mock |
|---|---|---|
| P1 — Preservação de `preconditions` no `ApiError` | `src/lib/api/client.ts` | Mock de `fetch` retornando 422 com body gerado |
| P2 — URL correta no `calculate` | `src/lib/api/services.ts` | Mock de `apiClient.post` |
| P3 — URL correta no `list` | `src/lib/api/services.ts` | Mock de `apiClient.get` |
| P4 — URL correta no `get` | `src/lib/api/services.ts` | Mock de `apiClient.get` |
| P5 — Disparo com props corretas | `ResultStep` | Mock de `waterBalanceService.calculate` |
| P6 — Renderização de indicadores | `WaterBalanceResult.tsx` | Render com objeto gerado |
| P7 — Renderização condicional da recomendação | `WaterBalanceResult.tsx` | Render com objeto gerado |
| P8 — Revisão e indicação de corrente | `WaterBalanceResult.tsx` | Render com objeto gerado |
| P9 — Todas as violações 422 exibidas | `ResultStep` | Mock de `waterBalanceService.calculate` |
| P10 — Botão reabilitado após erro | `ResultStep` | Mock de `waterBalanceService.calculate` lançando `ApiError` gerado |
| P11 — Consulta automática ao montar | `ResultStep` | Mock de `waterBalanceService.get` |
| P12 — Exibição imediata do resultado existente | `ResultStep` | Mock de `waterBalanceService.get` |
| P13 — Limpeza ao mudar área/data | `ResultStep` | Mock de `waterBalanceService.get` |

### Testes unitários com exemplos

Cobrir os casos específicos não adequados para propriedades:

- HTTP 201 retornado por `calculate` não lança erro (Requisito 2.4)
- HTTP 404 no `get` inicial não exibe mensagem de erro — apenas exibe o botão (Requisito 6.3)
- HTTP 404 no `calculate` exibe mensagem de erro via `getApiErrorMessage` (Requisito 5.2)
- HTTP 409 exibe a mensagem fixa sobre operação em andamento (Requisito 5.3)
- Falha de rede (TypeError) exibe resultado de `getApiErrorMessage` (Requisito 5.6)
- `canCalculate === false` renderiza estado bloqueado sem botão (Requisito 3.5)
- Enquanto `loading === true`: indicador de carregamento visível, botão desabilitado (Requisito 6.4)
- Enquanto `calculating === true`: botão desabilitado, spinner visível (Requisito 3.3)

### Cobertura de integração (manual / ambiente de desenvolvimento)

As verificações de contrato do backend (Requisito 7) não são automatizadas. São realizadas por inspeção direta das fontes do backend (`WaterBalanceController`, DTOs, `WaterBalanceDtoMapper`) antes da implementação dos tipos.
