# Implementation Plan: Melhorias no fluxo de manejo hídrico

## Fase 1 — Preparação e lógica pura

- [x] 1.1 Confirmar os contratos e serviços usados por `ManejoPage`, `DailyLaunchStep`, `ReviewStep` e `WaterBalanceResult`, e confirmar por busca que `DailyStep` e `ReviewStep` inline de `ManejoPage.tsx` não são referenciados.
  - _Requisitos: 4.2, 8.1, 8.2_
- [x] 1.2 Criar `getDailyHistoryQuery(areaId, today)` em `src/lib/dailyLaunch.ts`, retornando `{ key, from, to }` com `to = today` e `from` obtido de `getDailyQueryRange`.
  - _Requisitos: 1.4, 1.5, 1.9_
- [x] 1.3 Criar `createInitialManejoState()` em `src/lib/manejoFlow.ts`, com todos os valores do `Initial_Manejo_State` descritos no design.
  - _Requisitos: 7.2, 7.3_
- [x] 1.4 Criar `tests/dailyLaunch.test.ts` (casos: `getDailyQueryRange` com 365 dias e virada de ano; `getDailyHistoryQuery` com período terminando na data atual, `key` estável para mesma área e data e `key` diferente para outra área ou data; `mergeDailyLaunchRecords` com listas vazias, mesma data nas duas listas e ordem decrescente; `getDailyFormValues` sem registro, parcial e completo; `validateDailyLaunchForm` com campos vazios, limites 0 e 1000, mais de 2 casas decimais e data futura).
  - _Requisitos: 1.5, 1.9, 1.10, 8.3, 8.4_
- [x] 1.5 Criar `tests/manejoFlow.test.ts` (casos: `createInitialManejoState` com valores limpos e nova instância a cada chamada sem referências compartilhadas; `isDailyDataValid`; `getManejoStepCompletion`).
  - _Requisitos: 7.3, 8.3, 8.4_
- [x] 1.6 Atualizar o script `test` do `package.json`, adicionando `tests/dailyLaunch.test.ts` e `tests/manejoFlow.test.ts` ao final da lista e mantendo o comando base `node --experimental-strip-types --test`.
  - _Requisitos: 8.3, 8.4_

## Fase 2 — Componente de popup informativo

- [x] 2.1 Criar `src/components/InfoDialogButton.tsx` (props `label`, `title`, `message`), com botão `button primary`, `ResourceDialog` e rodapé “Entendi”, no padrão do popup da Dashboard e sem chamada HTTP. Não alterar `Dashboard.tsx`.
  - _Requisitos: 2.2, 2.3, 2.4, 2.5, 2.6, 6.2, 6.3_

## Fase 3 — Etapa de dados diários

- [x] 3.1 Alterar a dica de data para “Datas futuras não são aceitas.”.
  - _Requisitos: 1.1, 1.2_
- [x] 3.2 Remover a div `.input-note` de orientação sobre cálculo do DH de `DailyLaunchStep.tsx`.
  - _Requisitos: 1.3_
- [x] 3.3 Adicionar o `InfoDialogButton` “Conectar a estação meteorológica” abaixo de ETP e precipitação, com a mensagem “Contate o administrador do sistema para conectar a estação meteorológica”.
  - _Requisitos: 2.1, 2.3, 2.5_
- [x] 3.4 Em `ManejoPage`, criar `loadDailyHistory` (histórico da área, período de `getDailyHistoryQuery(areaId, todayUtc())`, contador `dailyRequest`) e dispará-lo por `useEffect` ao abrir a etapa 2 com área selecionada, com guarda por `key` em `useRef` para não repetir a consulta no mesmo `History_Context`.
  - _Requisitos: 1.4, 1.5, 1.6, 1.7, 1.8, 1.9_
- [x] 3.5 Separar `loadDailyEntries` para preencher apenas o formulário a partir da data selecionada, sem substituir `dailyRecords`, e sem alterar os campos quando não houver data. Descartar a `key` do histórico ao mudar a área e após salvar o lançamento, recarregando o histórico.
  - _Requisitos: 1.9, 1.10_
- [x] 3.6 Remover a renderização da mensagem “Lançamento carregado do backend.”.
  - _Requisitos: 3.1_
- [x] 3.7 Em `continueDaily`, limpar o aviso de sucesso após salvar com sucesso e antes de abrir a revisão, sem apagar o formulário. Em caso de erro, não manter o aviso de sucesso.
  - _Requisitos: 3.2, 3.3, 3.4, 3.5_

## Fase 4 — Etapa de revisão e limpeza

- [x] 4.1 Remover a div `.review-warning` de `src/components/ReviewStep.tsx`.
  - _Requisitos: 4.1, 4.3, 4.4_
- [x] 4.2 Remover de `ManejoPage.tsx` os componentes inline `DailyStep` e `ReviewStep` não utilizados e os imports que ficarem sem uso.
  - _Requisitos: 4.2_

## Fase 5 — Etapa de resultado

- [x] 5.1 Em `WaterBalanceResult.tsx`, exibir o indicador “Déficit Hídrico” uma única vez, sempre visível, em um bloco `.wb-rec-fields` comum aos dois ramos, substituindo o indicador “Volume (déficit hídrico)”.
  - _Requisitos: 5.1, 5.2, 5.4, 5.6, 5.7_
- [x] 5.2 Usar `results.waterDeficitMm` com `fmtMm`, sem cálculo local.
  - _Requisitos: 5.1, 5.3, 5.5_
- [x] 5.3 Adicionar o `InfoDialogButton` “Acionar irrigação automaticamente” abaixo dos campos de recomendação, sempre visível quando houver balanço carregado, com a mensagem “Contate o administrador do sistema para habilitar o acionamento automático da irrigação”.
  - _Requisitos: 6.1, 6.2, 6.3, 6.5, 6.6_
- [x] 5.4 Garantir que o popup não execute `calculate`, `reprocess`, `upsert` nem chamada de acionamento.
  - _Requisitos: 6.4_
- [x] 5.5 Em `ManejoPage`, criar `catalogRequest` e fazer `loadCatalogs` ignorar respostas obsoletas.
  - _Requisitos: 7.4, 7.5_
- [x] 5.6 Em `ManejoPage`, criar `resetFlow` usando `createInitialManejoState()`, incrementando `selectionRequest`, `dailyRequest` e `catalogRequest`, descartando a `key` do histórico e chamando `loadCatalogs()`.
  - _Requisitos: 7.2, 7.3, 7.4, 7.5, 7.6_
- [x] 5.7 Adicionar o botão “Fechar” em `ResultStep` (prop `onClose` ligada a `resetFlow`), mantendo “Voltar para revisão” como ação distinta.
  - _Requisitos: 7.1, 7.2, 7.6, 7.7_

## Fase 6 — Verificação e entrega

- [x] 6.1 Executar `npm test` e confirmar que passam sem `skip`, `todo` ou `only`.
  - _Requisitos: 8.3, 8.4_
- [x] 6.2 Executar `npm run build`.
  - _Requisitos: 8.1, 8.3_
- [x] 6.3 Verificar manualmente: dica de data, remoção da div do DH, botão “Conectar a estação meteorológica” e popup (fechar por ×, clique fora e “Entendi”).
  - _Requisitos: 1.1, 1.2, 1.3, 2.1, 2.3, 2.4, 2.5_
- [x] 6.4 Verificar manualmente: histórico carregado ao abrir a etapa sem data, estados de carregamento, vazio e erro, ausência de chamada duplicada ao reabrir a etapa, e mensagens após salvar.
  - _Requisitos: 1.4, 1.6, 1.7, 1.8, 1.9, 1.10, 3.1, 3.2, 3.3, 3.5_
- [x] 6.5 Verificar manualmente a remoção do aviso da revisão e o funcionamento dos botões da revisão.
  - _Requisitos: 4.1, 4.3, 4.4_
- [x] 6.6 Verificar manualmente: “Déficit Hídrico” sem duplicação e botão “Acionar irrigação automaticamente” visíveis com e sem recomendação, ausentes nos estados bloqueado, carregando e sem balanço, popup informativo e ausência de chamada HTTP.
  - _Requisitos: 5.1, 5.2, 5.4, 6.1, 6.3, 6.4, 6.5, 6.6_
- [x] 6.7 Verificar manualmente: “Fechar” retorna à etapa 1 com todos os campos limpos, sem repopular por respostas antigas, e com recarga dos catálogos, inclusive estando na rota `/manejo`.
  - _Requisitos: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_
- [x] 6.8 Registrar arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente).
  - _Requisitos: 8.5_

## Restrições

- Não alterar o backend nem `src/pages/Dashboard.tsx`.
- Não criar integração real com estação meteorológica.
- Não criar acionamento real de irrigação.
- Não duplicar fórmulas do balanço hídrico.
- Não adicionar dependências de teste.
- Não criar commit automaticamente.
