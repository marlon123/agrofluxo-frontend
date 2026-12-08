# Requirements Document

## Introduction

Esta spec define melhorias de usabilidade e apresentação nas telas de cadastro de Áreas de cultivo, Culturas e Perfis de solo do frontend Agrofluxo.

O escopo desta spec é frontend. Os endpoints atuais do backend usam PUT como substituição completa. Por isso, campos retirados da interface não podem ser enviados como `null` sem avaliar perda de dados; valores legados ocultados devem ser preservados quando o contrato permitir. Não criar mapeamentos semânticos entre campos diferentes.

## Glossary

- **Área**: recurso gerenciado por `AreasPage` e `areasService`.
- **Cultura**: recurso gerenciado por `CulturasPage` e `cropsService`.
- **Perfil de solo**: recurso gerenciado por `SolosPage` e `soilProfilesService`.
- **Campo opcional**: campo que pode ser deixado vazio e deve ter indicação visual explícita “Opcional”.
- **Campo ocultado**: campo que deixa de ser apresentado ao usuário, mas pode continuar existindo no contrato da API.
- **Valor legado**: valor retornado pela API em campo que não será mais editável nesta interface.

## Requirements

### Requirement 1: Melhorias no cadastro de Área

1. O diálogo de Área NÃO DEVERÁ exibir o texto “Os campos seguem as validações do backend.”
2. O diálogo NÃO DEVERÁ exibir os campos “Sistema de irrigação” e “Vazão do sistema”.
3. O formulário DEVERÁ sinalizar visualmente todos os campos opcionais. O único campo atualmente obrigatório pelo fluxo frontend é “Nome”; os demais campos exibidos devem indicar “Opcional”.
4. A remoção dos campos da tela NÃO DEVERÁ alterar o contrato de `Area` ou `AreaInput` sem confirmação do backend.
5. Ao editar uma área, valores existentes dos campos ocultados DEVEM ser preservados no payload de atualização, salvo se uma alteração explícita de contrato determinar sua remoção.
6. A tabela de Áreas NÃO DEVERÁ exibir as colunas “Plano de manejo” nem “Sistema de irrigação”.
7. A tabela DEVERÁ exibir uma coluna “Características gerais”, usando `generalCharacteristics` e “—” quando o valor for nulo ou vazio.
8. A tabela DEVERÁ manter as ações existentes, paginação, busca, ordenação e estados de carregamento/erro.

### Requirement 2: Melhorias no cadastro de Cultura

1. O diálogo de Cultura NÃO DEVERÁ exibir o texto “Kc e profundidade radicular são obrigatórios no backend.”
2. O campo “Nome” DEVERÁ ser rotulado como “Nome popular”. O nome técnico do campo no contrato atual continua sendo `name` até eventual alteração de API.
3. O formulário DEVERÁ incluir o campo “Nome científico”.
4. “Nome científico” NÃO DEVERÁ ser mapeado para `variety`, `name` ou qualquer outro campo semanticamente diferente.
5. Como o `CropRequest` atual do backend não possui `scientificName`, a implementação DEVERÁ registrar e tratar essa dependência antes de permitir persistência do novo valor. Não descartar o valor digitado silenciosamente.
6. Os campos obrigatórios e opcionais DEVEM ser visualmente identificados.
7. Os campos obrigatórios DEVEM aparecer antes dos opcionais. Os campos opcionais (nome científico, variedade, ciclo de cultivo e estágios, conforme contrato confirmado) DEVEM ficar mais abaixo na tela.
8. As validações atuais de `name`, `kc`, `rootDepthMm` e estágios DEVEM ser preservadas, ajustando somente rótulos, ordem e indicação de obrigatoriedade.
9. O cadastro e a edição NÃO DEVEM alterar `variety` sem que o usuário tenha editado o campo correspondente.

### Requirement 3: Melhorias no cadastro de Perfil de solo

1. O `PageHeader` da tela DEVERÁ usar o eyebrow “Cadastro” em vez de “Configuração”.
2. “Tipo de solo” DEVERÁ ser um select fechado com exatamente as opções: Arenoso, Argiloso, Siltoso, Humoso e Calcário.
3. A tela NÃO DEVERÁ exibir campos de umidade volumétrica (`fieldCapacity` e `permanentWiltingPoint`).
4. A tela NÃO DEVERÁ exibir a seção ou o texto “Umidade gravimétrica”.
5. A tela NÃO DEVERÁ exibir “Profundidade efetiva”.
6. A tela NÃO DEVERÁ exibir campos de unidade, incluindo unidade da densidade, unidade da profundidade, unidade da água disponível e unidade da umidade volumétrica.
7. Os campos visíveis finais DEVEM ser obrigatórios: Tipo de solo, Capacidade de campo (%), Ponto de murcha permanente (%) e Densidade aparente.
8. O rótulo “Capacidade de campo gravimétrica (%)” DEVERÁ ser “Capacidade de campo (%)”.
9. O rótulo “Ponto de murcha gravimétrico (%)” DEVERÁ ser “Ponto de murcha permanente (%)”.
10. As validações de faixa e relação entre capacidade de campo e ponto de murcha DEVEM ser mantidas para os campos gravimétricos.
11. Ao editar um perfil, valores existentes dos campos ocultados DEVEM ser preservados no payload de substituição, para evitar apagar dados legados sem ação explícita do usuário.
12. A tabela de perfis DEVERÁ remover as colunas atuais de Densidade aparente, Profundidade efetiva e Água disponível e apresentar, nesta ordem, Tipo de solo, Capacidade de campo (%), Ponto de murcha permanente (%) e Densidade aparente.
13. A coluna de densidade DEVERÁ usar a unidade de domínio já conhecida (`g/cm³`) sem apresentar um controle de unidade editável.
14. A tabela DEVERÁ manter ações, busca, paginação e estados existentes.

### Requirement 4: Contratos e compatibilidade

1. A implementação DEVERÁ inspecionar `AreaRequest/Response`, `CropRequest/Response` e `SoilProfileRequest/Response` antes de alterar tipos ou payloads.
2. O frontend NÃO DEVERÁ enviar `scientificName` para o backend enquanto o contrato não aceitar esse campo.
3. Se a entrega do campo “Nome científico” exigir alteração de backend, a dependência DEVERÁ ser registrada como pendência e o valor não poderá ser perdido silenciosamente.
4. Campos ocultados da Área e do Perfil de solo DEVEM ser preservados durante edição sempre que fizerem parte do objeto carregado e o backend ainda aceitar esses campos.
5. Nenhuma fórmula ou regra do manejo hídrico deverá ser implementada ou alterada nesta spec.

### Requirement 5: Testes e validação

1. Testar a ausência dos textos removidos.
2. Testar a ausência dos campos removidos e a presença das indicações “Opcional”.
3. Testar a preservação de campos ocultados em payloads de edição.
4. Testar o select fechado de Tipo de solo com as cinco opções e rejeição de valor fora da lista no formulário.
5. Testar os rótulos e a ordem dos campos obrigatórios/opcionais.
6. Testar as colunas finais das três tabelas.
7. Executar `npm test` e `npm run build` após a implementação.
