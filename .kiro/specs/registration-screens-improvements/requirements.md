# Requirements Document

## Introduction

Esta spec define melhorias de usabilidade e apresentação nas telas de cadastro de Áreas de cultivo, Culturas e Perfis de solo do frontend Agrofluxo.

O escopo é somente frontend. Os endpoints atuais do backend usam PUT como substituição completa. Por isso, campos retirados da interface não podem ser enviados como `null` sem avaliar perda de dados: valores legados ocultados devem ser preservados no payload de edição. Não criar mapeamentos semânticos entre campos diferentes.

Decisões já tomadas:

- **Nome científico**: o campo será exibido **desabilitado** até que o backend o aceite, e também aparecerá na tabela de Culturas.
- **Unidades do Perfil de solo**: o backend (`SoilProfileInput`/`SoilProfileService`, verificado em `_backend-analysis`) aceita `bulkDensityUnit` e `soilWaterUnit` nulos e não valida a relação entre valor e unidade. Na criação, ambos serão enviados como `null`.
- **Tipo de solo legado**: se o valor carregado não estiver entre as cinco opções, o select exibe valor vazio e o salvamento só é permitido após o usuário escolher uma opção.
- **Texto "Opcional"**: aparece abaixo do campo, inclusive no modo Detalhes.
- **Testes**: seguir o padrão atual (`node --test` sobre módulos `.ts` puros em `src/lib` e arquivos em `tests/`), sem novas dependências.

## Glossary

- **Área**: recurso gerenciado por `AreasPage` e `areasService`.
- **Cultura**: recurso gerenciado por `CulturasPage` e `cropsService`.
- **Perfil de solo**: recurso gerenciado por `SolosPage` e `soilProfilesService`.
- **Campo opcional**: campo que pode ser deixado vazio e deve exibir o texto "Opcional" abaixo do campo.
- **Campo ocultado**: campo que deixa de ser apresentado ao usuário, mas continua existindo no contrato da API.
- **Valor legado**: valor retornado pela API em campo que não será mais editável nesta interface.
- **Módulo puro**: arquivo `.ts` em `src/lib` sem dependência de React, testável com `node --test`.

## Requirements

### Requirement 1: Melhorias no cadastro de Área

**User Story:** Como usuário, quero um formulário e uma tabela de Áreas mais simples, para cadastrar e consultar apenas as informações relevantes.

#### Acceptance Criteria

1. O diálogo de Área NÃO DEVERÁ exibir o texto "Os campos seguem as validações do backend."
2. O diálogo NÃO DEVERÁ exibir os campos "Sistema de irrigação" e "Vazão do sistema".
3. O formulário DEVERÁ exibir o texto "Opcional" abaixo de cada campo opcional, inclusive no modo Detalhes. O único campo obrigatório é "Nome"; Tamanho (ha), Eficiência de irrigação, Latitude, Longitude e Características gerais são opcionais.
4. A remoção dos campos da tela NÃO DEVERÁ alterar o contrato de `Area` ou `AreaInput`.
5. QUANDO uma área for editada, os valores existentes de `irrigationSystemType` e `systemFlowRate` DEVERÃO ser preservados no payload de atualização.
6. A tabela de Áreas NÃO DEVERÁ exibir as colunas "Plano de manejo" nem "Sistema de irrigação".
7. A tabela DEVERÁ exibir as colunas, nesta ordem: Área, Tamanho, Características gerais e Ações. A coluna "Características gerais" DEVERÁ usar `generalCharacteristics` e "—" quando o valor for nulo ou vazio.
8. A tabela DEVERÁ manter as ações existentes, paginação, busca, ordenação e estados de carregamento/erro.

### Requirement 2: Melhorias no cadastro de Cultura

**User Story:** Como usuário, quero identificar claramente os campos obrigatórios e opcionais da Cultura e ver o nome científico, para cadastrar culturas com mais clareza.

#### Acceptance Criteria

1. O diálogo de Cultura NÃO DEVERÁ exibir o texto "Kc e profundidade radicular são obrigatórios no backend."
2. O campo "Nome" DEVERÁ ser rotulado como "Nome popular", mantendo `name` no contrato.
3. O formulário DEVERÁ incluir o campo "Nome científico", exibido **desabilitado**, na mesma linha do "Nome popular" e somente com a indicação "Opcional" abaixo (sem texto adicional).
4. "Nome científico" NÃO DEVERÁ ser mapeado para `variety`, `name` ou qualquer outro campo semanticamente diferente, e NÃO DEVERÁ ser enviado ao backend enquanto o contrato não o aceitar.
5. Como o campo está desabilitado, nenhum valor pode ser digitado nem perdido. A dependência de backend DEVERÁ ser registrada como pendência (tarefa 5.5).
6. A tabela de Culturas DEVERÁ exibir uma coluna "Nome científico", mostrando "—" enquanto a API não retornar o dado. A leitura DEVERÁ passar por uma única função (`getCropScientificName`) para que a futura integração altere um só ponto.
7. Os campos obrigatórios (Nome popular, Kc, Profundidade radicular) DEVERÃO manter o indicador `*`. "Nome científico" fica na mesma linha de "Nome popular"; Kc e Profundidade radicular ficam na linha seguinte, e os demais campos opcionais (Variedade, Ciclo de cultivo e Estágios) ficam abaixo. Todos os opcionais DEVERÃO exibir "Opcional" abaixo do campo, inclusive no modo Detalhes.
8. As validações atuais de `name`, `kc`, `rootDepthMm` e estágios DEVERÃO ser preservadas, ajustando somente rótulos, ordem e indicação de obrigatoriedade.
9. QUANDO o usuário não tiver editado o campo Variedade, o payload de edição DEVERÁ enviar o valor original de `variety` sem alteração.

### Requirement 3: Melhorias no cadastro de Perfil de solo

**User Story:** Como usuário, quero um cadastro de Perfil de solo com apenas os campos essenciais, para evitar confusão com unidades e medidas que não utilizo.

#### Acceptance Criteria

1. O `PageHeader` da tela DEVERÁ usar o eyebrow "Cadastro" em vez de "Configuração".
2. "Tipo de solo" DEVERÁ ser um select fechado com exatamente as opções: Arenoso, Argiloso, Siltoso, Humoso e Calcário. Os valores enviados ao backend DEVERÃO ser exatamente esses textos.
3. A tela NÃO DEVERÁ exibir campos de umidade volumétrica (`fieldCapacity` e `permanentWiltingPoint`).
4. A tela NÃO DEVERÁ exibir a seção ou o texto "Umidade gravimétrica" nem a descrição "Os pares de umidade devem ser preenchidos em conjunto.", e DEVERÁ ter descrição adequada ao novo formulário.
5. A tela NÃO DEVERÁ exibir "Profundidade efetiva" nem "Água disponível".
6. A tela NÃO DEVERÁ exibir campos de unidade (densidade, profundidade, água disponível e umidade volumétrica).
$&
8. O rótulo "Capacidade de campo gravimétrica (%)" DEVERÁ ser "Capacidade de campo (%)".
9. O rótulo "Ponto de murcha gravimétrico (%)" DEVERÁ ser "Ponto de murcha permanente (%)".
10. As validações de faixa e a relação entre capacidade de campo e ponto de murcha (ponto de murcha menor que capacidade de campo) DEVERÃO ser mantidas para os campos gravimétricos.
11. QUANDO um perfil for editado, os valores existentes dos campos ocultados (`fieldCapacity`, `permanentWiltingPoint`, `effectiveRootDepth`, `availableWater` e as quatro unidades) DEVERÃO ser preservados no payload de substituição.
12. QUANDO um perfil for criado, os campos ocultados DEVERÃO ser enviados como `null` (valor aceito pelo backend).
13. SE o `soilType` carregado em edição não estiver entre as cinco opções, ENTÃO o select DEVERÁ exibir valor vazio, e o formulário DEVERÁ impedir o salvamento até que uma opção seja selecionada, com mensagem de erro no campo.
14. SE os campos gravimétricos de um perfil legado estiverem vazios, ENTÃO o formulário DEVERÁ exigir o preenchimento antes de salvar.
15. A tabela de perfis DEVERÁ exibir, nesta ordem: Tipo de solo, Capacidade de campo (%), PMP (%) (rótulo abreviado apenas na coluna da tabela), Densidade aparente e Ações. As colunas Profundidade efetiva e Água disponível DEVERÃO ser removidas.
16. A coluna de densidade DEVERÁ exibir a unidade fixa `g/cm³` ao lado do valor, sem controle de unidade editável. Valores nulos DEVERÃO ser exibidos como "—".
17. A tabela DEVERÁ manter ações, busca, paginação e estados existentes.

### Requirement 4: Contratos e compatibilidade

**User Story:** Como desenvolvedor, quero que as mudanças de interface respeitem os contratos do backend, para não causar perda de dados nem erros de integração.

#### Acceptance Criteria

1. A implementação DEVERÁ conferir `AreaRequest/Response`, `CropRequest/Response` e `SoilProfileRequest/Response` antes de alterar tipos ou payloads.
2. O frontend NÃO DEVERÁ enviar `scientificName` para o backend enquanto o contrato não o aceitar.
3. Campos ocultados da Área e do Perfil de solo DEVERÃO ser preservados durante a edição, a partir do objeto carregado.
4. Os tipos `Area`, `AreaInput`, `Crop`, `CropInput`, `SoilProfile` e `SoilProfileInput` NÃO DEVERÃO ser alterados.
5. Nenhuma fórmula ou regra do manejo hídrico DEVERÁ ser implementada ou alterada.
6. A indicação "Opcional" DEVERÁ ser adicionada ao `FormField` de forma opt-in, sem alterar o comportamento de outras telas que o utilizam.

### Requirement 5: Testes e validação

**User Story:** Como desenvolvedor, quero testes no padrão já existente do projeto, para validar as mudanças sem adicionar dependências.

#### Acceptance Criteria

1. A lógica testável DEVERÁ ficar em módulos puros em `src/lib` (definições de campos, definições de colunas, textos, opções de solo, validações e construtores de payload), consumidos pelas páginas, e testada com `node:test` em arquivos dentro de `tests/`.
2. Os novos arquivos de teste DEVERÃO ser incluídos no script `test` do `package.json`.
3. Testar que as definições de campos e textos não contêm os campos e textos removidos e que os campos opcionais estão marcados como opcionais.
4. Testar a preservação dos campos ocultados nos payloads de edição de Área e Perfil de solo, e o envio de `null` na criação.
5. Testar as cinco opções de Tipo de solo, a rejeição de valor fora da lista e o tratamento de `soilType` legado.
6. Testar rótulos e a ordem dos campos obrigatórios e opcionais.
7. Testar as colunas finais das três tabelas e o fallback "—".
8. Testar que o payload de Cultura não contém `scientificName` e que `variety` não editada permanece igual à original.
9. A ausência visual dos itens removidos na renderização real e o comportamento do diálogo DEVERÃO ser validados manualmente (tarefa 5.3), pois o projeto não possui ambiente de teste de componentes.
10. Executar `npm test` e `npm run build` após a implementação.
