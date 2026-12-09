# Implementation Plan: Melhorias nas telas de cadastro

## Fase 1 — Contratos e preparação

- [x] 1.1 Confirmar os tipos/serviços atuais de Área, Cultura e Perfil de solo no frontend. _Requisitos: 4.1_
- [x] 1.2 Confirmar os DTOs do backend (`_backend-analysis`): `scientificName` ausente em Cultura; unidades e pares de umidade do Perfil de solo aceitam `null`. _Requisitos: 4.1, 3.12_
- [x] 1.3 Decisão: Nome científico exibido desabilitado e incluído na tabela, sem persistência. _Requisitos: 2.3, 2.5, 2.6_
- [x] 1.4 Decisão: preservar campos ocultados mesclando o objeto original no payload. _Requisitos: 1.5, 3.11_
- [x] 1.5 Criar os módulos puros (`src/lib/areaForm.ts` nesta fase; `cropForm.ts` e `soilForm.ts` nas Fases 3 e 4) e adicionar cada novo teste ao script `test` do `package.json`. _Requisitos: 5.1, 5.2_
- [x] 1.6 Adicionar `optional` opt-in ao `FormField` e o estilo `field-optional` (aplicado em `AreasPage`; `CulturasPage` recebeu a mesma prop na Fase 3; `SolosPage` não precisa dela, pois todos os campos visíveis são obrigatórios). _Requisitos: 4.6, 1.3_

## Fase 2 — Tela de Áreas

- [x] 2.1 Remover a descrição sobre validações do backend do diálogo. _Requisitos: 1.1_
- [x] 2.2 Remover Sistema de irrigação e Vazão do sistema do formulário. _Requisitos: 1.2_
- [x] 2.3 Exibir "Opcional" abaixo dos campos opcionais, inclusive em Detalhes. _Requisitos: 1.3_
- [x] 2.4 Remover as colunas Plano de manejo e Sistema de irrigação. _Requisitos: 1.6_
- [x] 2.5 Inserir Características gerais na tabela, com fallback "—". _Requisitos: 1.7, 1.8_
- [x] 2.6 Preservar `irrigationSystemType` e `systemFlowRate` ao editar. _Requisitos: 1.5, 4.3_
- [x] 2.7 Escrever `tests/areaForm.test.ts` (campos, opcionais, colunas, payload de criação e edição). _Requisitos: 5.3, 5.4, 5.6, 5.7_

## Fase 3 — Tela de Culturas

- [x] 3.1 Remover o texto sobre Kc e profundidade radicular obrigatórios no backend. _Requisitos: 2.1_
- [x] 3.2 Renomear Nome para Nome popular, mantendo `name`. _Requisitos: 2.2_
- [x] 3.3 Adicionar Nome científico desabilitado, sem mapear para outro campo nem enviar no payload. _Requisitos: 2.3, 2.4, 4.2_
- [x] 3.4 Adicionar a coluna Nome científico na tabela via `getCropScientificName` ("—" por enquanto). _Requisitos: 2.6_
- [x] 3.5 Reorganizar o formulário, com obrigatórios acima e opcionais abaixo. _Requisitos: 2.7_
- [x] 3.6 Sinalizar obrigatórios (`*`) e opcionais ("Opcional"), inclusive em Detalhes. _Requisitos: 2.7_
- [x] 3.7 Preservar `variety` quando não editada. _Requisitos: 2.9_
- [x] 3.8 Escrever `tests/cropForm.test.ts` (rótulos, ordem, colunas, payload sem `scientificName`, `variety` preservada, validações). _Requisitos: 5.3, 5.6, 5.7, 5.8, 2.8_

## Fase 4 — Tela de Perfis de solo

- [x] 4.1 Alterar o eyebrow do cabeçalho de Configuração para Cadastro. _Requisitos: 3.1_
- [x] 4.2 Trocar Tipo de solo por select fechado com as cinco opções. _Requisitos: 3.2_
- [x] 4.3 Tratar `soilType` legado: select vazio e bloqueio de salvamento até selecionar. _Requisitos: 3.13_
- [x] 4.4 Remover umidade volumétrica, seção/texto de umidade gravimétrica, descrição obsoleta, profundidade, água disponível e todos os campos de unidade. _Requisitos: 3.3, 3.4, 3.5, 3.6_
- [x] 4.5 Manter somente Tipo de solo, Capacidade de campo (%), Ponto de murcha permanente (%) e Densidade aparente, todos obrigatórios, com os novos rótulos e `g/cm³` fixo. _Requisitos: 3.7, 3.8, 3.9, 3.14_
- [x] 4.6 Manter as validações de faixa e a relação CC > PMP gravimétrica. _Requisitos: 3.10_
- [x] 4.7 Atualizar a tabela para as quatro colunas finais, com `g/cm³` fixo e "—" para nulos. _Requisitos: 3.15, 3.16, 3.17_
- [x] 4.8 Preservar campos ocultados no PUT de edição e enviar `null` na criação. _Requisitos: 3.11, 3.12_
- [x] 4.9 Escrever `tests/soilForm.test.ts` (opções, valor fora da lista, legado, rótulos, colunas, payloads). _Requisitos: 5.4, 5.5, 5.6, 5.7_

## Fase 5 — Verificação

- [x] 5.1 Executar `npm test`. _Requisitos: 5.10_
- [x] 5.2 Executar `npm run build`. _Requisitos: 5.10_
- [x] 5.3 Validar manualmente criação, edição, detalhes, campos opcionais, textos removidos, estados de erro e tabelas. _Requisitos: 5.9_
- [x] 5.4 Confirmar que nenhuma alteração de backend ou de tipos da API foi feita. _Requisitos: 4.4_
- [x] 5.5 Registrar a pendência de backend para Nome científico (`scientificName` em `CropRequest/Response`) e as limitações. _Requisitos: 2.5_

## Restrições

- Não alterar regras de cálculo hídrico.
- Não remover campos do backend nesta spec frontend.
- Não mapear Nome científico para Variedade.
- Não apagar valores legados ocultados durante edição.
- Não criar dependências novas.
