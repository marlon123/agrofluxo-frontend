# Implementation Plan: Manejo de irrigação por pivô central

## Overview

Plano de implementação em ordem de dependência: tipos, módulo puro com testes, formulário do plano (corrige a quebra de contrato com o backend), telas de consulta e resultado do balanço, e verificação final. Os testes seguem o padrão do projeto: `node:test`, `node:assert/strict`, apenas lógica pura, sem novas dependências. As tarefas 1 a 3 devem ser entregues juntas, porque o backend já exige `irrigationSystem` no plano.

## Tasks

- [x] 1. Atualizar os tipos do contrato em `src/lib/api/types.ts`
  - Declarar `PlanIrrigationSystem`, `PivotTimingStatus` e `PivotTiming`
  - Acrescentar `irrigationSystem` em `ManagementPlan` e `ManagementPlanInput`, `irrigationSystem: PlanIrrigationSystem | null` em `WaterBalanceInputsSnapshot` e `pivotTiming: PivotTiming | null` em `WaterBalanceResults`
  - Não alterar `IrrigationSystemType`, `Area` nem `AreaInput`
  - _Requisitos: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 2. Criar o módulo puro de sistema de irrigação
  - [x] 2.1 Criar `src/lib/irrigationSystem.ts` com `IRRIGATION_SYSTEM_OPTIONS`, `isPlanIrrigationSystem`, `getIrrigationSystemLabel`, `describeOperatingTime`, `describePivotTiming` e `describeIrrigationSystemHint`
    - Usar `import type` para tipos de `./api/types.ts` e extensão `.ts` nos imports
    - Não importar React, DOM, `import.meta.env`, CSS nem `fetch`
    - Tratar `pivotTiming` e `irrigationSystem` ausentes como nulos
    - Formatar lâmina com 1 casa e tempo de volta com 2 casas, vírgula decimal, sem recalcular valores
    - Identificar o aviso somente por `status === 'REIRRIGATION_REQUIRED'`
    - _Requisitos: 2.1, 2.9, 2.10, 3.5, 4.1, 4.2, 4.3, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.6, 6.1, 6.2, 6.3_
  - [x] 2.2 Atualizar `src/lib/managementPlans.ts`
    - Acrescentar `irrigationSystem: string` em `ManagementPlanFormValues`
    - Validar com `isPlanIrrigationSystem` e devolver erro em `irrigationSystem` quando vazio ou inválido
    - Incluir `irrigationSystem` no resultado de `toManagementPlanInput` nos modos `create` e `edit`
    - _Requisitos: 2.4, 2.5, 2.6, 2.8_
  - [x] 2.3 Criar `tests/irrigationSystem.test.ts` (opções e rótulos, rótulo "Não informado" para nulo, ausente e desconhecido, type guard, `describeOperatingTime` com pivô, com aspersor e com balanço legado sem os campos, `describePivotTiming` com `CONFIGURATION_FOUND` e `REIRRIGATION_REQUIRED`, formatação de `22` como `22,0 mm por volta` e `74.4` como `74,40 h`, aviso apenas por `status` mesmo com 74,40 h em `CONFIGURATION_FOUND`, status desconhecido sem aviso, dicas do formulário para pivô e aspersor)
    - Usar fábricas locais, descrições em PT-BR e imports com extensão `.ts`
    - _Requisitos: 2.9, 2.10, 3.5, 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.3, 5.6, 6.1, 6.2, 6.3, 7.1_
  - [x] 2.4 Atualizar `tests/managementPlans.test.ts`
    - Acrescentar `irrigationSystem` na fábrica `basePlan` e nos formulários válidos, sem remover nem enfraquecer asserções
    - Novos testes: criação sem sistema selecionado devolve erro, valor `DRIP` devolve erro, `SPRINKLER` e `CENTER_PIVOT` passam, e `toManagementPlanInput` inclui `irrigationSystem` em `create` e `edit` preservando os demais campos
    - _Requisitos: 2.4, 2.5, 2.6, 7.2_
  - [x] 2.5 Registrar `tests/irrigationSystem.test.ts` ao final da lista do script `test` em `package.json`
    - Manter o comando base `node --experimental-strip-types --test`
    - _Requisitos: 7.3_

- [x] 3. Atualizar o formulário do plano em `src/components/ManagementPlanDialog.tsx`
  - Incluir `irrigationSystem` em `FormState`, `emptyForm` (vazio) e `fromPlan`
  - Adicionar o `SelectField` "Sistema de irrigação" (obrigatório, habilitado também na edição) com `IRRIGATION_SYSTEM_OPTIONS` e a dica de `describeIrrigationSystemHint`
  - Exibir a dica da taxa do aspersor quando o sistema for `CENTER_PIVOT`
  - Na edição, exibir o aviso de que a troca vale para os cálculos seguintes e não altera balanços já gravados
  - Confirmar que o erro 400 em `irrigationSystem` aparece junto do campo
  - _Requisitos: 2.1, 2.2, 2.3, 2.7, 2.8, 2.9, 2.10, 2.11_

- [x] 4. Exibir o sistema do plano nas telas de consulta
  - [x] 4.1 Atualizar `src/components/ManagementPlanSummary.tsx`
    - Novo `PlanInfo` "Sistema de irrigação" em `PlanDetails` e rótulo do sistema nos planos encerrados
    - Complemento "(não usada no pivô)" na taxa do aspersor de Plano_de_Pivo
    - _Requisitos: 3.1, 3.2, 3.4, 3.5_
  - [x] 4.2 Atualizar `src/pages/HistoricoPage.tsx`
    - Coluna "Sistema de irrigação" na tabela e campo no detalhe, com o complemento da taxa para Plano_de_Pivo
    - Sem filtro novo
    - _Requisitos: 3.3, 3.4, 3.5_

- [x] 5. Atualizar o resultado do balanço
  - [x] 5.1 Atualizar `src/components/WaterBalanceResult.tsx`
    - Usar `describeOperatingTime` para rótulo e valor do tempo
    - Exibir velocidade, lâmina por volta e tempo de volta quando houver `pivotTiming`
    - Exibir o bloco de aviso quando `reirrigationRequired`
    - Exibir "Sistema de irrigação" apenas quando `inputs.irrigationSystem` estiver preenchido
    - Manter déficit, recomendação, revisão e demais campos sem alteração
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.5, 5.6, 6.1, 6.4_
  - [x] 5.2 Acrescentar a classe `wb-reirrigation-alert` em `src/styles/index.css`, reaproveitando as variáveis de cor de alerta existentes
    - _Requisitos: 5.4_

- [x] 6. Verificação final
  - Executar `npm test` e `npm run build`
  - Verificar manualmente, com o backend em execução: criar plano de pivô e de aspersor, editar e trocar o sistema, erro 400 sem sistema, resumo, Histórico, cálculo em plano de aspersor, cálculo em plano de pivô com `CONFIGURATION_FOUND` e com `REIRRIGATION_REQUIRED` (por exemplo TR de 8 a 10), dia não recomendado e balanço anterior à metodologia 4.0
  - Registrar: arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente: diálogo, resumo, Histórico e resultado do balanço)
  - _Requisitos: 6.4, 7.2, 7.4, 7.5_

## Registro da verificação final

- Arquivos alterados: src/lib/api/types.ts, src/lib/irrigationSystem.ts (novo), src/lib/managementPlans.ts, src/components/ManagementPlanDialog.tsx, src/components/ManagementPlanSummary.tsx, src/components/ReviewStep.tsx, src/components/WaterBalanceResult.tsx, src/pages/HistoricoPage.tsx, src/styles/index.css, 	ests/irrigationSystem.test.ts (novo), 	ests/managementPlans.test.ts, 	ests/historyData.test.ts, 	ests/historyFilters.test.ts e package.json.
- 
pm test: 187 testes passando, 0 falhas, 0 ignorados. 
pm run build: passou.
- Mudanças posteriores à spec, a pedido do usuário: layout do formulário do plano, taxa do aspersor opcional no pivô (alinhada ao backend) e agrupamento dos cards da revisão.
- Limitações (verificadas apenas manualmente): diálogo do plano, resumo, Histórico, bloco do pivô e aviso de nova irrigação no resultado do balanço.
