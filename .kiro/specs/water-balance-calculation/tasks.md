# Implementation Plan: Cálculo do Balanço Hídrico

## Overview

Conectar o wizard de quatro etapas do `ManejoPage` ao motor de cálculo do balanço hídrico do backend. A implementação segue as camadas existentes do projeto: tipos em `src/lib/api/types.ts`, serviço em `src/lib/api/services.ts`, orquestração de estado em `ManejoPage.tsx`, novo componente de exibição `src/components/WaterBalanceResult.tsx` e atualização do `ResultStep` em `src/pages/ManejoPage.tsx`.

> **Pré-requisito obrigatório (Requisito 7):** Antes de finalizar os tipos TypeScript, inspecionar as fontes reais do backend — `WaterBalanceController`, DTOs de requisição e resposta, `WaterBalanceDtoMapper`, `WaterBalanceOutput` e os tipos de exceção com o array `preconditions` — para confirmar nomes de campos, tipos e flags de nulabilidade. Atualizar este documento se houver divergências.

## Tasks

- [x] 1. Verificar o contrato do backend e adicionar os novos tipos em `src/lib/api/types.ts`
  - Inspecionar `WaterBalanceController`, DTOs de requisição/resposta, `WaterBalanceDtoMapper` e `WaterBalanceOutput` no backend para confirmar os campos reais
  - Confirmar a estrutura exata do array `preconditions` nos tipos de exceção do backend
  - Adicionar o tipo `PreconditionViolation` com os campos `field?` e `message` confirmados no backend
  - Estender o tipo `ProblemDetails` existente com o campo opcional `preconditions?: PreconditionViolation[]`
  - Adicionar o tipo `WaterBalanceInput` com o campo `date: string` (formato ISO `yyyy-MM-dd`)
  - Adicionar o tipo `WaterBalanceResult` com todos os campos confirmados no backend (`id`, `areaId`, `date`, `revision`, `current`, `etcMm`, `cadMm`, `afdInitialMm`, `afdFinalMm`, `irrigationRecommended`, `recommendedIrrigationMm`, `sprinklerRuntimeHours`, `noIrrigationReason`)
  - Adicionar o tipo `WaterBalanceListParams` com os campos opcionais `from`, `to`, `page` e `size`
  - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 7.1, 7.2, 7.3, 7.4_

- [ ] 2. Implementar o `waterBalanceService` em `src/lib/api/services.ts`
  - [ ] 2.1 Implementar a operação `calculate(areaId, input)` que envia `POST /areas/{areaId}/water-balance/calculate` e retorna `WaterBalanceResult`
    - Seguir o mesmo padrão de exportação de `areasService` e `dailyWeatherService`
    - _Requisitos: 2.1, 2.4, 2.5_

  - [ ]* 2.2 Escrever testes de propriedade para `calculate` — URL e corpo corretos
    - **Propriedade 2: Mapeamento correto da URL no `calculate`**
    - Para qualquer `areaId` e `WaterBalanceInput`, verificar que a URL enviada é exatamente `/api/v1/areas/{areaId}/water-balance/calculate` e o corpo é igual ao `input`
    - Usar `fast-check` com mock de `apiClient.post`
    - **Valida: Requisitos 2.1, 2.4**

  - [ ] 2.3 Implementar a operação `list(areaId, params)` que envia `GET /areas/{areaId}/water-balance` com parâmetros de consulta opcionais e retorna `PagedResponse<WaterBalanceResult>`
    - Usar `buildQuery` para serializar `WaterBalanceListParams`
    - _Requisitos: 2.2, 2.5_

  - [ ]* 2.4 Escrever testes de propriedade para `list` — URL e parâmetros corretos
    - **Propriedade 3: Mapeamento correto da URL no `list`**
    - Para qualquer `areaId` e `WaterBalanceListParams`, verificar que a URL contém `/api/v1/areas/{areaId}/water-balance` com os query params correspondentes
    - Usar `fast-check` com mock de `apiClient.get`
    - **Valida: Requisito 2.2**

  - [ ] 2.5 Implementar a operação `get(areaId, date)` que envia `GET /areas/{areaId}/water-balance/{date}` e retorna `WaterBalanceResult`
    - _Requisitos: 2.3, 2.5_

  - [ ]* 2.6 Escrever testes de propriedade para `get` — URL correta
    - **Propriedade 4: Mapeamento correto da URL no `get`**
    - Para qualquer `areaId` e `date`, verificar que a URL enviada é exatamente `/api/v1/areas/{areaId}/water-balance/{date}`
    - Usar `fast-check` com mock de `apiClient.get`
    - **Valida: Requisito 2.3**

- [ ] 3. Estender o `ApiError` em `src/lib/api/client.ts` para propagar `preconditions`
  - [ ] 3.1 Confirmar e ajustar o tratamento de `preconditions` no `ApiError`
    - Verificar que o campo `preconditions` presente no corpo de uma resposta 422 é preservado em `problem.preconditions` sem perder itens, alterar mensagens ou reordenar entradas
    - Não é necessária alteração de código se `ProblemDetails` já usa `[key: string]: unknown` — apenas confirmar que a extensão do tipo é suficiente
    - _Requisitos: 1.4_

  - [ ]* 3.2 Escrever testes de propriedade para preservação de `preconditions` no `ApiError`
    - **Propriedade 1: Preservação das violações de pré-condição no `ApiError`**
    - Para qualquer array de objetos `PreconditionViolation` em uma resposta 422, o `ApiError` lançado deve ter `problem.preconditions` igual a esse array
    - Usar `fast-check` com mock de `fetch` retornando 422 com body gerado
    - **Valida: Requisito 1.4**

- [ ] 4. Checkpoint — Garantir que todos os testes passam antes de prosseguir para os componentes
  - Garantir que todos os testes passam, tirar dúvidas com o usuário se necessário.

- [ ] 5. Criar o componente `src/components/WaterBalanceResult.tsx`
  - [ ] 5.1 Implementar a grade de indicadores com ETc, CAD, AFD inicial e AFD final (sempre presentes)
    - Aceitar `result: WaterBalanceResult` como prop tipada
    - Exibir a data do cálculo na grade
    - _Requisitos: 4.1, 4.5_

  - [ ]* 5.2 Escrever testes de propriedade para renderização de indicadores
    - **Propriedade 6: Renderização completa dos indicadores**
    - Para qualquer `WaterBalanceResult` válido, o componente deve produzir saída contendo os valores de `etcMm`, `cadMm`, `afdInitialMm`, `afdFinalMm` e `date`
    - Usar `fast-check` com render do componente
    - **Valida: Requisito 4.1**

  - [ ] 5.3 Implementar a seção de recomendação com renderização condicional
    - Se `irrigationRecommended === true`: exibir `recommendedIrrigationMm` em mm e `sprinklerRuntimeHours` em horas
    - Se `irrigationRecommended === false`: exibir `noIrrigationReason`
    - _Requisitos: 4.2, 4.3_

  - [ ]* 5.4 Escrever testes de propriedade para renderização condicional da recomendação
    - **Propriedade 7: Renderização condicional da recomendação de irrigação**
    - Para `irrigationRecommended === true`: verificar exibição de `recommendedIrrigationMm` e `sprinklerRuntimeHours`
    - Para `irrigationRecommended === false`: verificar exibição de `noIrrigationReason`
    - Usar `fast-check` com render do componente
    - **Valida: Requisitos 4.2, 4.3**

  - [ ] 5.5 Implementar a seção de metadados com número de revisão e badge de revisão atual
    - Exibir o campo `revision`
    - Exibir indicação visual quando `current === true`
    - _Requisitos: 4.4_

  - [ ]* 5.6 Escrever testes de propriedade para exibição de revisão e indicação de corrente
    - **Propriedade 8: Exibição de revisão e indicação de corrente**
    - Para qualquer `WaterBalanceResult`, verificar que `revision` e a indicação visual de `current` são renderizados corretamente
    - Usar `fast-check` com render do componente
    - **Valida: Requisito 4.4**

- [ ] 6. Atualizar o estado do `ManejoPage` e refatorar o `ResultStep` em `src/pages/ManejoPage.tsx`
  - [ ] 6.1 Adicionar o estado `resultAvailable` ao `ManejoPage` e passar as props completas para o `ResultStep`
    - Substituir `const resultAvailable = false` por `const [resultAvailable, setResultAvailable] = useState(false)`
    - Adicionar o callback `handleResultAvailable` e resetar `resultAvailable` em `selectArea` e em `handleDailyDateChange`
    - Passar as props `areaId`, `date`, `canCalculate` e `onResultAvailable` para o `ResultStep`
    - _Requisitos: 3.1, 3.5_

  - [ ] 6.2 Implementar a lógica de consulta automática ao montar (`waterBalanceService.get`) no `ResultStep`
    - Ao receber `areaId` e `date` não vazios, chamar `waterBalanceService.get(areaId, date)` sem interação do usuário
    - HTTP 404 na consulta inicial: exibir botão "Calcular balanço" sem mensagem de erro
    - Outros erros: exibir mensagem via `getApiErrorMessage`
    - Exibir indicador de carregamento enquanto a consulta estiver em andamento e desabilitar o botão
    - _Requisitos: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 6.3 Escrever testes de propriedade para consulta automática ao montar
    - **Propriedade 11: Consulta automática ao montar com área e data**
    - Para qualquer `areaId` e `date` não vazios recebidos como props ao montar, verificar que `waterBalanceService.get` é chamado sem interação do usuário
    - Usar `fast-check` com mock de `waterBalanceService.get`
    - **Valida: Requisito 6.1**

  - [ ]* 6.4 Escrever testes de propriedade para exibição imediata do resultado existente
    - **Propriedade 12: Exibição imediata do resultado existente**
    - Para qualquer `WaterBalanceResult` retornado por `waterBalanceService.get`, verificar que o `ResultStep` renderiza `WaterBalanceResult` sem clique do usuário
    - Usar `fast-check` com mock de `waterBalanceService.get`
    - **Valida: Requisito 6.2**

  - [ ]* 6.5 Escrever testes de propriedade para limpeza do resultado ao mudar área ou data
    - **Propriedade 13: Limpeza do resultado ao mudar área ou data**
    - Para qualquer resultado previamente carregado, ao receber novas props `areaId` ou `date`, verificar que o resultado é limpo e `waterBalanceService.get` é chamado com os novos valores
    - Usar `fast-check` com mock de `waterBalanceService.get`
    - **Valida: Requisito 6.5**

  - [ ] 6.6 Implementar o disparo do cálculo via botão no `ResultStep`
    - Ao clicar em "Calcular balanço", chamar `waterBalanceService.calculate(areaId, { date })`
    - Enquanto `calculating === true`: desabilitar botão e exibir indicador de processamento
    - Após sucesso: passar o `WaterBalanceResult` para o componente e chamar `onResultAvailable(true)`
    - _Requisitos: 3.2, 3.3, 3.4_

  - [ ]* 6.7 Escrever testes de propriedade para disparo do cálculo com as props corretas
    - **Propriedade 5: Disparo do cálculo com os valores corretos de props**
    - Para qualquer `areaId` e `date` recebidos como props, ao clicar no botão, verificar que `waterBalanceService.calculate` é chamado com exatamente esse `areaId` e `WaterBalanceInput` cujo `date` é igual à prop `date`
    - Usar `fast-check` com mock de `waterBalanceService.calculate`
    - **Valida: Requisito 3.2**

  - [ ] 6.8 Implementar o tratamento de erros no `ResultStep`
    - HTTP 400: exibir `problem.detail` via `getApiErrorMessage`
    - HTTP 404 (no `calculate`): exibir mensagem via `getApiErrorMessage`
    - HTTP 409: exibir mensagem fixa `"Outra operação está em andamento para esta área. Aguarde e tente novamente."`
    - HTTP 422: iterar sobre `error.problem.preconditions[]` e exibir cada `violation.message` em lista; se array vazio ou ausente, usar `getApiErrorMessage`
    - `TypeError` (falha de rede): exibir resultado de `getApiErrorMessage`
    - Reabilitar o botão de calcular após qualquer erro
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - [ ]* 6.9 Escrever testes de propriedade para exibição de violações de pré-condição (HTTP 422)
    - **Propriedade 9: Exibição de todas as violações de pré-condição (HTTP 422)**
    - Para qualquer `PreconditionViolation[]` não vazio em uma resposta 422, verificar que cada `message` é renderizada individualmente no `ResultStep`
    - Usar `fast-check` com mock de `waterBalanceService.calculate` lançando `ApiError` com `preconditions` gerado
    - **Valida: Requisito 5.4**

  - [ ]* 6.10 Escrever testes de propriedade para reabilitação do botão após erro
    - **Propriedade 10: Reabilitação do botão após qualquer erro de cálculo**
    - Para qualquer `ApiError` lançado por `waterBalanceService.calculate` (independente do código HTTP), verificar que o botão de calcular está habilitado após o tratamento do erro
    - Usar `fast-check` com `ApiError` gerado aleatoriamente
    - **Valida: Requisito 5.5**

- [ ] 7. Checkpoint final — Garantir que todos os testes passam
  - Garantir que todos os testes passam, tirar dúvidas com o usuário se necessário.

## Notes

- Tarefas marcadas com `*` são opcionais e podem ser puladas para uma entrega mais rápida
- Os testes de propriedade requerem a instalação do `fast-check`: `npm install --save-dev fast-check`
- O runner de testes do projeto é o Node.js nativo (`node --experimental-strip-types --test`) — os testes de propriedade devem ser compatíveis com esse runner (sem dependência de Vitest ou Jest)
- Cada tarefa referencia os requisitos específicos para rastreabilidade
- Checkpoints garantem validação incremental antes de avançar para as próximas camadas
- Os testes de propriedade validam invariantes universais; os testes unitários com exemplos concretos cobrem transições de estado específicas da UI
- O contrato real do backend (Requisito 7) deve ser verificado antes da tarefa 1 — os tipos podem precisar de ajuste após essa inspeção

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.3", "2.5"] },
    { "id": 2, "tasks": ["2.2", "2.4", "2.6", "3.1"] },
    { "id": 3, "tasks": ["3.2"] },
    { "id": 4, "tasks": ["4"] },
    { "id": 5, "tasks": ["5.1", "5.3", "5.5"] },
    { "id": 6, "tasks": ["5.2", "5.4", "5.6", "6.1"] },
    { "id": 7, "tasks": ["6.2", "6.6", "6.8"] },
    { "id": 8, "tasks": ["6.3", "6.4", "6.5", "6.7", "6.9", "6.10"] },
    { "id": 9, "tasks": ["7"] }
  ]
}
```
