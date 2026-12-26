# Implementation Plan: Plano de manejo ativo por flag

## Overview

Plano de implementação em ordem de dependência: tipos e lógica pura com testes, formulário do plano (corrige a quebra de contrato com o backend), tela de Manejo, Histórico e verificação final. Os testes seguem o padrão do projeto: `node:test`, `node:assert/strict`, apenas lógica pura, sem novas dependências. As tarefas 1 a 3 devem ser entregues juntas, porque o backend já exige `active` e `endDate` no plano.

## Tasks

- [x] 1. Atualizar os tipos e a lógica pura dos planos
  - [x] 1.1 Atualizar `src/lib/api/types.ts`
    - `ManagementPlan`: `endDate: string` e `active: boolean`
    - `ManagementPlanInput`: `endDate: string` e `active: boolean`
    - _Requisitos: 1.1, 1.2, 1.3_
  - [x] 1.2 Atualizar `src/lib/managementPlans.ts`
    - `getActiveManagementPlan` pela flag e `getInactiveManagementPlans` no lugar de `getClosedManagementPlans`
    - Criar `getActivePlanConflict`, `getPlanDateStatus` e `describePlanDateStatus` (datas formatadas em UTC)
    - `ManagementPlanFormValues` com `active: boolean`; validar `endDate` obrigatória e maior ou igual à data inicial
    - `toManagementPlanInput` enviando `endDate` e `active` nos modos `create` e `edit`
    - Manter o módulo sem React, DOM, `import.meta.env`, CSS nem `fetch`
    - _Requisitos: 2.1, 2.2, 2.3, 2.4, 2.5, 3.2, 3.3, 3.7, 3.8, 5.1, 5.2_
  - [x] 1.3 Atualizar `tests/managementPlans.test.ts`
    - Ajustar a fábrica `basePlan` e os formulários válidos (`active`, `endDate` preenchida) e o teste "identifica o plano ativo exclusivamente por endDate nulo", que passa a validar a flag, sem enfraquecer asserções
    - Novos testes: plano ativo com data final passada, plano inativo cobrindo hoje, `getInactiveManagementPlans`, `getActivePlanConflict` (outro ativo, próprio plano ignorado, nenhum ativo, `active` falso), `getPlanDateStatus` (antes, no primeiro dia, no último dia, depois, nulo), `describePlanDateStatus`, `endDate` vazia e anterior à inicial, e payload com `active` e `endDate` em `create` e `edit`
    - Descrições em PT-BR e imports com extensão `.ts`
    - _Requisitos: 7.1, 7.3_

- [x] 2. Atualizar o formulário do plano em `src/components/ManagementPlanDialog.tsx`
  - Receber a prop `plans` e incluir `active` em `FormState`, `emptyForm` e `fromPlan` (criação: marcado só se a área não tem plano ativo)
  - "Data final" obrigatória e sem a dica antiga
  - Novo campo "Plano ativo" com a explicação, em linha própria depois de Fator F e Taxa
  - Bloquear o envio e exibir o erro em `active` quando houver conflito, citando o período do plano ativo
  - Confirmar que erros 400 e 422 de `active` e `endDate` aparecem junto do campo ou como erro geral
  - Manter os demais campos e o layout
  - _Requisitos: 3.1, 3.4, 3.5, 3.6, 3.9, 3.10, 3.11_

- [x] 3. Atualizar a tela de Manejo
  - [x] 3.1 Atualizar `src/pages/ManejoPage.tsx`
    - Usar `getInactiveManagementPlans`, passar `plans` ao diálogo e manter o avanço condicionado ao Plano_Ativo
    - _Requisitos: 4.6, 4.7_
  - [x] 3.2 Atualizar `src/components/ManagementPlanSummary.tsx`
    - Período completo do plano ativo, lista "Planos inativos" com texto de ajuda novo e aviso quando há planos e nenhum ativo
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5_
  - [x] 3.3 Atualizar `src/components/ReviewStep.tsx`
    - Exibir o aviso de `describePlanDateStatus` quando houver data e a situação não for `within`, sem bloquear o avanço
    - _Requisitos: 5.3, 5.4, 5.6_
  - [x] 3.4 Conferir em `ManejoPage.tsx` (`ResultStep`) que o erro 422 do cálculo mostra a mensagem do backend sem texto contraditório do front
    - _Requisitos: 5.5_

- [x] 4. Atualizar a tela de Histórico
  - [x] 4.1 Atualizar `src/lib/historyData.ts` (`active: plan.active`) e `src/lib/historyFilters.ts` (`HistoryStatusFilter` com `inactive`, período com `endDate` sempre preenchida)
    - _Requisitos: 6.1, 6.3, 6.4_
  - [x] 4.2 Atualizar `tests/historyData.test.ts` e `tests/historyFilters.test.ts`
    - Fábricas com `active` e `endDate` preenchida, filtro `inactive`, sem remover nem enfraquecer asserções
    - _Requisitos: 7.2, 7.3_
  - [x] 4.3 Atualizar `src/pages/HistoricoPage.tsx`
    - "Ativo" e "Inativo" na coluna e no detalhe, filtro "Inativos", coluna "Fim" e "Período" sem "Em aberto"
    - _Requisitos: 6.2, 6.3, 6.4, 6.5, 6.6_

- [x] 5. Verificação final
  - Executar `npm test` e `npm run build`
  - Verificar manualmente, com o backend em execução: criar plano sem data final e sem `active` (bloqueio no formulário), criar plano ativo com outro ativo (aviso de conflito), desativar e ativar planos, área com planos e nenhum ativo (aviso do resumo), revisão com data fora do período, cálculo do dia inicial de um plano novo sem calcular os dias do plano anterior, e Histórico com filtros Ativos e Inativos
  - Registrar: arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente: diálogo, resumo, aviso da revisão e Histórico)
  - _Requisitos: 7.4, 7.5, 7.6_

## Registro da verificação final

- Arquivos alterados: src/lib/api/types.ts, src/lib/managementPlans.ts, src/lib/historyData.ts, src/lib/historyFilters.ts, src/components/ManagementPlanDialog.tsx, src/components/ManagementPlanSummary.tsx, src/components/ReviewStep.tsx, src/pages/ManejoPage.tsx, src/pages/HistoricoPage.tsx, src/styles/index.css, 	ests/managementPlans.test.ts, 	ests/historyData.test.ts e 	ests/historyFilters.test.ts.
- 
pm test: 187 testes passando, 0 falhas, 0 ignorados. 
pm run build: passou.
- Ajustes pós-verificação manual: estilo do campo Plano ativo e taxa do aspersor obrigatória apenas no aspersor, alinhada ao backend (opcional no pivô).
- Limitações (verificadas apenas manualmente, pelo usuário): diálogo do plano, resumo, aviso da revisão e Histórico.
