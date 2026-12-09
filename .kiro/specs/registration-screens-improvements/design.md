# Documento de Design

## Overview

As telas atuais estão concentradas em `src/pages/AreasPage.tsx`, `src/pages/CulturasPage.tsx` e `src/pages/SolosPage.tsx`, com diálogos locais baseados em `ResourceDialog`, serviços em `src/lib/api/services.ts` e tipos em `src/lib/api/types.ts`.

A mudança é de apresentação e experiência do formulário, com preservação dos contratos existentes. O campo Nome científico não existe no contrato do backend e será exibido desabilitado.

## Estratégia de testes e módulos puros

O projeto roda `node --test` sobre arquivos `.ts` (`--experimental-strip-types`) e não possui ambiente de teste de componentes. Para testar sem novas dependências, a lógica sai das páginas para módulos puros em `src/lib`, que as páginas passam a consumir:

| Módulo | Conteúdo |
|---|---|
| `src/lib/areaForm.ts` | definição dos campos (rótulo, obrigatório), colunas da tabela, `toAreaInput(form, original?)` |
| `src/lib/cropForm.ts` | definição dos campos na ordem final, colunas, `toCropInput(form, original?)`, `getCropScientificName(crop)` |
| `src/lib/soilForm.ts` | `SOIL_TYPE_OPTIONS`, definição dos campos, colunas, `normalizeSoilType`, validação, `toSoilInput(form, original?)` |

Os testes ficam em `tests/areaForm.test.ts`, `tests/cropForm.test.ts` e `tests/soilForm.test.ts`, adicionados ao script `test` do `package.json`. Os módulos importam apenas tipos (`import type`) e outros módulos `.ts` com extensão explícita, como `src/lib/managementPlans.ts`.

A renderização real (ausência dos textos removidos, ordem visual) é validada manualmente e pelo `npm run build`.

## Indicação de obrigatório/opcional

Cada página (`AreasPage`, `CulturasPage`, `SolosPage`) tem seu `FormField` local, e cada um ganha a propriedade opcional `optional?: boolean`. Quando verdadeira, renderiza `<small className="field-optional">Opcional</small>` abaixo do campo, também em modo somente leitura. Erro e dica continuam no espaço atual abaixo do campo, e "Opcional" vem depois deles. Sem a propriedade, o comportamento permanece idêntico para as outras telas. Obrigatórios mantêm o `*`. O textarea de Características gerais e o campo de estágios recebem a mesma indicação.

## Mapeamento final da Área

### Formulário
- Nome — obrigatório.
- Tamanho (ha) — opcional.
- Eficiência de irrigação — opcional.
- Latitude — opcional.
- Longitude — opcional.
- Características gerais — opcional.

Remover Sistema de irrigação, Vazão do sistema e a descrição sobre validações do backend. O `ResourceDialog` deve ser verificado quanto à obrigatoriedade da propriedade `description`.

### Payload
`toAreaInput(form, original)` envia `irrigationSystemType` e `systemFlowRate` a partir de `original` (edição) ou `null` (criação).

### Tabela
```text
Área | Tamanho | Características gerais | Ações
```
Remover chamadas ou textos de plano de manejo.

## Mapeamento final da Cultura

### Contrato atual
O backend possui `name`, `variety`, `cultivationCycleDays`, `stages`, `kc` e `rootDepthMm`, mas não possui `scientificName`. Os tipos não serão alterados.

### Formulário
Layout:
- Linha 1: Nome popular (`name`, obrigatório) e Nome científico (opcional, desabilitado, apenas com "Opcional" abaixo).
- Linha 2: Kc (`kc`) e Profundidade radicular (`rootDepthMm`), obrigatórios.
- Linha 3: Variedade (`variety`) e Ciclo de cultivo (`cultivationCycleDays`), opcionais.
- Estágios de desenvolvimento (`stages`), opcionais.

### Payload
`toCropInput(form, original)` nunca inclui `scientificName`. Se o texto de `variety` for igual ao valor original (`original.variety ?? ''`), envia `original.variety` sem alteração.

### Tabela
Colunas: Cultura, Nome científico, Kc, Profundidade radicular, Estágios e Ações. `getCropScientificName(crop)` retorna `null` hoje (exibido como "—"). Quando o backend passar a retornar o campo, apenas essa função e o tipo mudam.

## Mapeamento final do Perfil de solo

### Verificação do backend
Em `_backend-analysis` (`SoilProfileService.buildSoilProfile`, `SoilProfile`): `soilType` exige apenas não-nulo e não-branco; os pares volumétrico e gravimétrico são opcionais ("ambos ou nenhum", CC > PMP); as quatro unidades são aceitas como `null`; `bulkDensity` é obrigatório. Portanto, criar com unidades `null` é válido, e o valor `mm` sugerido como alternativa para `soilWaterUnit` não se aplica (é unidade de comprimento, e o enum de umidade usa `VOLUMETRIC_WATER_CONTENT`/`FRACTION`).

### Formulário
Layout: linha 1 com Tipo de solo e Densidade aparente; linha 2 com Capacidade de campo (%) e Ponto de murcha permanente (%).

- Tipo de solo: select fechado com Arenoso, Argiloso, Siltoso, Humoso e Calcário; valor enviado igual ao texto. `normalizeSoilType(value)` retorna a opção correspondente (comparação exata) ou `''`.
- Capacidade de campo (%): `fieldCapacityGravimetricPct`, obrigatório.
- Ponto de murcha permanente (%): `permanentWiltingPointGravimetricPct`, obrigatório.
- Densidade aparente: `bulkDensity`, obrigatório, com sufixo/legenda fixa `g/cm³` (sem select).

Descrição do diálogo: remover o texto sobre pares de umidade (sugestão: "Informe o tipo de solo e as características de retenção de água.").

### Edição de perfil legado
- `soilType` fora da lista: o estado inicial do select é `''`. Salvar sem escolher exibe "Selecione o tipo de solo." no campo.
- Gravimétricos nulos: tratados como vazios e validados como obrigatórios.

### Payload
`toSoilInput(form, original)`:
- Edição: `fieldCapacity`, `permanentWiltingPoint`, `effectiveRootDepth`, `availableWater`, `soilWaterUnit`, `bulkDensityUnit`, `rootDepthUnit` e `availableWaterUnit` vêm de `original`.
- Criação: esses campos são `null`.

### Tabela
```text
Tipo de solo | Capacidade de campo (%) | PMP (%) | Densidade aparente | Ações
```
Densidade exibida como `valor g/cm³` (texto fixo). Nulos como "—".

## Preservação de valores ocultos

Os serviços usam PUT completo. Os formulários não carregam os campos ocultados no estado; os construtores de payload recebem o objeto original e o mesclam, o que mantém estado visual e persistência separados. Não enviar `null` indiscriminadamente na edição.

## Testes

Seguir o padrão atual: `node:test` com `assert/strict`, sobre os módulos puros (ver seção de estratégia). Sem novas dependências.

## Decisão final e limitações

- **Nome científico:** exibido desabilitado no formulário de Cultura e na coluna da tabela (sempre "—"). Não é enviado ao backend nem armazenado em outro campo. **Pendência de backend:** incluir `scientificName` em `CropRequest` e `CropResponse`. Depois disso, é necessário: (1) adicionar o campo aos tipos `Crop`/`CropInput`; (2) fazer `getCropScientificName` ler o valor; (3) habilitar o campo e incluí-lo em `toCropInput`; (4) atualizar `tests/cropForm.test.ts`.
- **Perfil de solo:** unidades e campos volumétricos ocultados são enviados como `null` na criação e preservados na edição. Perfis legados com `soilType` fora das cinco opções ou sem valores gravimétricos exigem novo preenchimento antes de salvar.
- **Testes:** cobrem módulos puros em `src/lib`. A renderização das telas foi validada manualmente, pois o projeto não tem ambiente de teste de componentes.
- **Validação de faixa (0 a 100)** dos campos gravimétricos passou a ser feita também no formulário, além do backend.
