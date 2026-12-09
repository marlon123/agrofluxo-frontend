---
inclusion: always
---

# Padrão de Testes do Projeto

Este documento define como os testes são escritos, organizados e executados. Todo agente que criar specs, tarefas ou código de teste neste projeto DEVE seguir estas regras. Em caso de dúvida, copie a estrutura de um teste existente em `tests/` (por exemplo `tests/pagination.test.ts` ou `tests/areaForm.test.ts`).

## Stack de testes

- Runner: `node:test` nativo do Node.js. Asserções: `node:assert/strict`.
- Execução: `node --experimental-strip-types --test` (TypeScript executado diretamente, sem etapa de build).
- NÃO adicionar dependências de teste (Jest, Vitest, Mocha, Testing Library, Playwright, Cypress, jsdom, happy-dom, sinon etc.), nem arquivos de configuração de runner. Se um requisito parecer exigir uma dessas ferramentas, pare e peça decisão ao usuário.
- NÃO criar testes de renderização de componentes React nem testes end-to-end. Comportamento visual é verificado manualmente e registrado na seção de limitações da spec.

## O que testar

- Testar apenas lógica pura, isto é, funções e constantes exportadas por módulos em `src/lib/` (formulários, formatadores, paginação, agregação, payloads, validações, regras de cálculo).
- Quando uma regra estiver embutida em um componente ou página (`src/components/`, `src/pages/`), extraí-la para um módulo puro em `src/lib/` e testar esse módulo. Não testar o componente.
- Módulos testados NÃO podem importar React, DOM, `import.meta.env`, CSS nem `fetch` real. Dependências externas (chamadas de API) entram por parâmetro e são substituídas por funções simples escritas no próprio teste.
- Cobrir, quando aplicável: caminho feliz, lista vazia ou valor nulo, limites, validações e erros, e preservação de campos não editados.

## Organização dos arquivos

| Item | Regra |
|---|---|
| Local | Pasta `tests/` na raiz, sem subpastas |
| Nome do arquivo | `<nomeDoModulo>.test.ts`, com o mesmo nome do módulo de `src/lib/` testado (camelCase). Exemplo: `src/lib/areaForm.ts` tem `tests/areaForm.test.ts` |
| Relação | Um arquivo de teste por módulo de `src/lib/` |
| Extensão | Apenas `.ts`. Não usar `.spec.ts`, `.test.tsx`, `.js` nem pastas `__tests__` |

## Estrutura do código de teste

- Imports no topo, nesta ordem: `node:assert/strict` (como `assert`), `node:test` (como `test`), módulos de `../src/...`, depois imports `type`.
- Imports de código do projeto usam caminho relativo COM extensão `.ts` (exigência do strip-types). Exemplo: `import { loadAllPages } from '../src/lib/pagination.ts'`.
- Usar `import type { ... }` para tipos.
- Usar `test('descrição', () => { ... })` de `node:test`, no nível superior do arquivo. Evitar `describe`, `it`, hooks (`before`, `after`) e estado compartilhado entre testes.
- Cada teste é independente e determinístico: sem rede, sem relógio real, sem acesso a disco, sem dependência de ordem. Dados de entrada ficam em constantes ou fábricas locais (por exemplo `makePage`).
- Usar `assert.equal`, `assert.deepEqual`, `assert.ok` e `assert.rejects` do modo estrito. Não usar `console.log` para validar resultado.
- Mocks são funções simples que registram chamadas em arrays ou contadores locais. Não usar bibliotecas de mock.
- Uma ideia por teste. Nomes das funções testadas e das variáveis permanecem no idioma original do código.

## Idioma

- A descrição de cada `test('...')` e os comentários são escritos em PT-BR, começando pelo sujeito do comportamento. Exemplo: `'loadAllPages faz uma única chamada quando há uma página'`.
- Salvar arquivos de teste em UTF-8, para que acentos não sejam corrompidos.

## Registro no `package.json`

O script `test` lista cada arquivo explicitamente (não usa glob). Ao criar um teste:

1. Adicionar `tests/<nomeDoModulo>.test.ts` ao final da lista do script `test` em `package.json`.
2. Manter o comando base `node --experimental-strip-types --test`.
3. Nunca deixar um arquivo de teste fora do script, nem listar um arquivo que não existe.

## Specs e tarefas (requirements, design, tasks)

Ao criar ou atualizar uma spec que envolva testes:

- `design.md`: incluir uma seção de estratégia de testes que cite apenas este padrão (`node:test`, lógica pura em `src/lib/`, sem novas dependências) e liste os módulos a testar. Não propor property-based testing com bibliotecas externas, snapshots nem testes de UI.
- `tasks.md`: cada módulo novo em `src/lib/` deve ter uma tarefa de teste no formato `Criar tests/<nomeDoModulo>.test.ts (casos cobertos)`, com referência aos requisitos (`_Requisitos: x.y_`). Incluir tarefa para atualizar o script `test` do `package.json`.
- A tarefa final de verificação executa `npm test` e `npm run build`, e registra: arquivos alterados, quantidade de testes passando e limitações (comportamentos verificados apenas manualmente).
- Não criar tarefas opcionais de teste, de instalação de framework ou de configuração de cobertura.

## Verificação antes de concluir

1. `npm test` passa, sem testes ignorados (`skip`, `todo`) nem `only`.
2. `npm run build` passa (`tsc -b && vite build`). Os arquivos de `tests/` ficam fora do `include` de `tsconfig.app.json` (`src`), portanto o tipo dos testes não é verificado no build. Escrever tipos corretos mesmo assim.
3. Todo teste novo está no script `test` do `package.json`.
4. Alterar testes existentes só quando o requisito mudou. Nunca remover ou enfraquecer uma asserção para fazer um teste passar.
