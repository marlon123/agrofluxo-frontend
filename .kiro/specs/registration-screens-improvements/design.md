# Documento de Design

## Overview

As telas atuais estão concentradas em `src/pages/AreasPage.tsx`, `src/pages/CulturasPage.tsx` e `src/pages/SolosPage.tsx`, com diálogos locais baseados em `ResourceDialog`, serviços em `src/lib/api/services.ts` e tipos em `src/lib/api/types.ts`.

Esta mudança é de apresentação e experiência do formulário, com preservação dos contratos existentes. A exceção é o campo Nome científico, que não existe no contrato atual do backend e precisa de decisão antes de ser persistido.

## Mapeamento final da Área

### Formulário

- Nome — obrigatório.
- Tamanho (ha) — opcional.
- Eficiência de irrigação — opcional.
- Latitude — opcional.
- Longitude — opcional.
- Características gerais — opcional.

Remover Sistema de irrigação, Vazão do sistema e a descrição sobre validações do backend.

### Tabela

```text
Área | Tamanho | Características gerais | Ações
```

Não realizar chamadas de plano de manejo para preencher a tabela.

## Mapeamento final da Cultura

### Contrato atual

O backend atual possui `name`, `variety`, `cultivationCycleDays`, `stages`, `kc` e `rootDepthMm`, mas não possui `scientificName`.

### Formulário

Campos obrigatórios no topo:

- Nome popular (`name`).
- Kc (`kc`).
- Profundidade radicular (`rootDepthMm`).

Campos opcionais abaixo:

- Nome científico — dependência de backend/API ainda não resolvida.
- Variedade (`variety`).
- Ciclo de cultivo (`cultivationCycleDays`).
- Estágios de desenvolvimento (`stages`).

Não usar `variety` como substituto do nome científico. Se o backend não for alterado, a spec deve deixar o campo desabilitado, não persistível ou explicitamente pendente, conforme decisão do responsável; nunca aceitar e perder o valor.

## Mapeamento final do Perfil de solo

### Formulário

- Tipo de solo: select fechado, valores de apresentação mapeados para os valores enviados ao backend; como o backend atual aceita `String`, manter os textos exatamente como as cinco opções.
- Capacidade de campo (%): `fieldCapacityGravimetricPct`, obrigatório.
- Ponto de murcha permanente (%): `permanentWiltingPointGravimetricPct`, obrigatório.
- Densidade aparente: `bulkDensity`, obrigatório, unidade implícita g/cm³.

Remover da renderização volumétricos, seção “Umidade gravimétrica”, profundidade efetiva, água disponível e todos os controles de unidade. Os nomes dos campos gravimétricos permanecem os mesmos no payload.

Na criação, campos removidos devem seguir o contrato atual como nulos/ausentes conforme a convenção de `SoilProfileInput`. Na edição, preservar os valores já carregados dos campos removidos para não apagar dados por causa do PUT de substituição completa.

### Tabela

```text
Tipo de solo | Capacidade de campo (%) | Ponto de murcha permanente (%) | Densidade aparente | Ações
```

Valores nulos devem ser apresentados como “—”, sem expor unidades configuráveis.

## Risco de contrato: Nome científico

O DTO atual `CropRequest`/`CropResponse` não possui `scientificName`. A implementação frontend não deve fazer uma alteração unilateral de tipo/payload esperando que o backend aceite o campo. A spec deve ser implementada em duas partes se necessário:

1. Ajustar rótulo, ordem e campos existentes sem alterar o contrato.
2. Integrar Nome científico somente após contrato de backend compatível ou decisão explícita de persistência alternativa.

## Preservação de valores ocultos

Os serviços usam PUT completo. O formulário deve separar estado visual de estado de persistência, ou carregar os valores legados no estado inicial, para que `toAreaInput` e `toSoilInput` mantenham campos ocultos existentes durante edição. Não enviar `null` indiscriminadamente.

## Testes

Priorizar testes de renderização dos diálogos/tabelas, testes de construção de payload e testes de contrato do select de solo. Não adicionar dependências sem necessidade; seguir o runner já usado pelo frontend.
