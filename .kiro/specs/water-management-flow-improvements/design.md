# Documento de Design

## Overview

O fluxo atual em `ManejoPage` mantém estado de área, plano, dados diários, histórico, mensagens e resultado. A etapa diária usa `dailyWeatherService` e `manualIrrigationService`; a etapa de resultado renderiza `WaterBalanceResult` e consulta/calcula balanços via `waterBalanceService`.

As melhorias serão implementadas sem alterar o contrato do backend e sem criar integração real com estação meteorológica ou acionamento automático. Os dois novos botões reutilizam o `ResourceDialog` e o padrão visual já usado na Dashboard.

## Componentes afetados

- `src/pages/ManejoPage.tsx`: coordenação do reset, mensagens, carregamento do histórico, botão Fechar e remoção dos componentes inline não utilizados `DailyStep` e `ReviewStep`.
- `src/components/DailyLaunchStep.tsx`: textos, botão da estação e remoção do aviso de DH e da mensagem “Lançamento carregado do backend.”.
- `src/components/ReviewStep.tsx`: remoção do aviso de execução indisponível.
- `src/components/WaterBalanceResult.tsx`: indicador “Déficit Hídrico” e botão de irrigação automática.
- `src/components/InfoDialogButton.tsx` (novo): botão `button primary` que abre um `ResourceDialog` informativo (título, mensagem e rodapé “Entendi”), conforme o popup da Dashboard.
- `src/pages/Dashboard.tsx`: referência de layout e comportamento; não alterar nesta spec.
- `src/lib/dailyLaunch.ts`: nova função pura `getDailyHistoryQuery`.
- `src/lib/manejoFlow.ts`: nova função pura `createInitialManejoState`.

## Carregamento do histórico diário

O histórico deve ser carregado quando a etapa de dados diários for aberta com uma área selecionada, usando o período definido por uma função pura em `src/lib/dailyLaunch.ts`:

```ts
getDailyHistoryQuery(areaId: string, today: string): { key: string; from: string; to: string }
```

- `to` é `today` (valor de `todayUtc()` passado por parâmetro, para o teste ser determinístico) e `from` vem de `getDailyQueryRange(today)`.
- `key` identifica o `History_Context`, por exemplo `${areaId}|${from}|${to}`.

A lógica em `ManejoPage` deve separar:

1. Consulta do histórico da área (`loadDailyHistory`), independente de haver data preenchida. Disparada por `useEffect` quando `currentStep === 1` e há `selectedAreaId`.
2. Consulta do registro correspondente à data selecionada (`loadDailyEntries`), quando houver data, que preenche somente os campos do formulário (`getDailyFormValues`) e não substitui `dailyRecords`.
3. Preenchimento dos campos somente com o registro da data selecionada. Sem data, os campos não são alterados.

Anti-duplicação: um `useRef` guarda a `key` do último histórico carregado com sucesso. Se a `key` calculada for igual, não há nova chamada. A `key` armazenada é descartada quando a área muda, quando um lançamento é salvo (o histórico muda) e no reset do fluxo.

As chamadas continuam sendo:

```text
dailyWeatherService.list(areaId, { from, to })
manualIrrigationService.list(areaId, { from, to })
```

As respostas continuam combinadas por `mergeDailyLaunchRecords`, ordenadas pela data mais recente primeiro e protegidas contra respostas obsoletas pelo contador `dailyRequest`.

Em caso de erro, o `dailyError` é exibido conforme o padrão atual. Não será criado botão de nova tentativa.

## Informação em popup (estação e irrigação automática)

Componente `InfoDialogButton` com props `label`, `title` e `message`. Renderiza:

- botão `.button.primary` com `label`;
- `ResourceDialog` com `title`, parágrafo com `message` e rodapé com botão `.button.primary` “Entendi”;
- fechamento pelo ×, pelo clique fora (já suportado por `ResourceDialog`) e pelo “Entendi”.

Usos:

| Local | Botão | Título | Mensagem |
|---|---|---|---|
| `DailyLaunchStep`, abaixo de ETP e precipitação | Conectar a estação meteorológica | Conectar a estação meteorológica | Contate o administrador do sistema para conectar a estação meteorológica |
| `WaterBalanceResult`, abaixo dos campos de recomendação | Acionar irrigação automaticamente | Acionar irrigação automaticamente | Contate o administrador do sistema para habilitar o acionamento automático da irrigação |

O `ResourceDialog` exibe o rótulo fixo “Cadastro” acima do título. Isso é mantido, por ser o mesmo padrão do popup da Dashboard. Nenhuma chamada HTTP é feita.

## Resultado e irrigação automática

`WaterBalanceResult` deve manter uma única seção de recomendação. O indicador “Déficit Hídrico” (`results.waterDeficitMm`, formatado com o `fmtMm` existente) fica sempre visível nessa seção, com ou sem recomendação, e aparece uma única vez: o indicador atual “Volume (déficit hídrico)” do ramo “Irrigação recomendada” é substituído por ele. O indicador é renderizado em um bloco `.wb-rec-fields` comum aos dois ramos, antes do tempo de aspersor (exibido apenas quando há recomendação).

O botão “Acionar irrigação automaticamente” é um ponto de extensão visual. Como o backend atual não oferece endpoint para acionar equipamento, o popup apenas informa a situação. Não chamar cálculo, reprocessamento ou upsert de irrigação manual.

Decisão de produto: o botão é sempre exibido quando houver um balanço carregado, com ou sem recomendação, abaixo dos campos da seção. Como o popup é somente informativo e não aciona equipamento, não há risco de aplicação indevida. Nos estados bloqueado, carregando ou sem balanço, o botão não aparece.

## Reset do fluxo

Função pura em `src/lib/manejoFlow.ts`:

```ts
createInitialManejoState(): {
  currentStep: 0
  form: DailyFormData        // { launchDate: '', etp: '', precipitation: '', realIrrigation: '' }
  errors: {}
  selectedAreaId: ''
  plans: []
  plansError: ''
  planDialog: null
  dailyRecords: []
  dailyError: ''
  dailyLoading: false
  dailySaving: false
  dailySaved: false
  notice: ''
  reviewConfirmed: false
  resultAvailable: false
}
```

`ManejoPage` cria `resetFlow()`, que:

1. aplica cada valor de `createInitialManejoState()` aos respectivos estados;
2. incrementa `selectionRequest`, `dailyRequest` e um novo contador `catalogRequest`, invalidando respostas pendentes (`loadCatalogs` passa a ignorar respostas cujo contador não seja o atual);
3. descarta a `key` do `History_Context` armazenada;
4. chama `loadCatalogs()` novamente.

O botão “Fechar” do `ResultStep` recebe a prop `onClose` ligada a `resetFlow`. Não usar apenas `navigate('/manejo')`, pois a rota pode não desmontar o componente. Como `ResultStep` é desmontado ao sair da etapa 4, seus estados internos (`result`, `error`, `preconditionErrors`) são descartados.

## Mensagens

- Remover a renderização da mensagem “Lançamento carregado do backend.” de `DailyLaunchStep`. A flag `dailySaved` pode continuar existindo internamente.
- `saveDailyData` mantém o aviso “Lançamento diário salvo com sucesso.” para o botão “Salvar lançamento”.
- `continueDaily` limpa o aviso (`setNotice('')`) depois do salvamento com sucesso e antes de ir para a revisão.
- Remover o aviso de execução indisponível de `ReviewStep.tsx` e os componentes inline mortos de `ManejoPage.tsx`.

## Estratégia de testes

Seguir `.kiro/steering/testes.md`: apenas `node:test` e `node:assert/strict`, lógica pura em `src/lib/`, sem novas dependências, sem testes de renderização React nem E2E. Serviços, quando necessário, entram como funções injetadas.

Módulos a testar:

| Módulo | Arquivo de teste | Casos |
|---|---|---|
| `src/lib/dailyLaunch.ts` | `tests/dailyLaunch.test.ts` | `getDailyQueryRange` (365 dias, virada de ano), `getDailyHistoryQuery` (período terminando na data atual, `key` estável para mesma área e data, `key` diferente para outra área ou data), `mergeDailyLaunchRecords` (listas vazias, mesma data nas duas listas, ordem decrescente), `getDailyFormValues` (sem registro, registro parcial, completo), `validateDailyLaunchForm` (campos vazios, limites 0 e 1000, mais de 2 casas decimais, data futura) |
| `src/lib/manejoFlow.ts` | `tests/manejoFlow.test.ts` | `createInitialManejoState` (valores limpos, nova instância a cada chamada, sem compartilhar referências mutáveis), `isDailyDataValid`, `getManejoStepCompletion` |

Testes de textos, presença ou ausência de botões, abertura de popup e navegação serão manuais, pois o steering proíbe testes de renderização React e E2E.
