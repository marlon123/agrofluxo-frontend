# Implementation Plan: Melhorias nas telas de cadastro

## Fase 1 — Contratos e preparação

- [ ] 1.1 Confirmar os tipos/serviços atuais de Área, Cultura e Perfil de solo no frontend.
- [ ] 1.2 Confirmar os DTOs atuais do backend e registrar a ausência de `scientificName` em Cultura.
- [ ] 1.3 Definir com o responsável se Nome científico exige alteração do backend antes da persistência.
- [ ] 1.4 Definir estratégia de preservação dos campos ocultados nos PUTs completos.

## Fase 2 — Tela de Áreas

- [ ] 2.1 Remover a descrição sobre validações do backend do diálogo.
- [ ] 2.2 Remover Sistema de irrigação e Vazão do sistema do formulário.
- [ ] 2.3 Sinalizar todos os campos opcionais.
- [ ] 2.4 Remover as colunas Plano de manejo e Sistema de irrigação.
- [ ] 2.5 Inserir Características gerais na tabela, com fallback “—”.
- [ ] 2.6 Preservar campos ocultados ao editar uma área.
- [ ] 2.7 Atualizar testes da tela e dos payloads.

## Fase 3 — Tela de Culturas

- [ ] 3.1 Remover o texto sobre Kc e profundidade radicular obrigatórios no backend.
- [ ] 3.2 Renomear Nome para Nome popular sem alterar o campo de contrato `name`.
- [ ] 3.3 Adicionar Nome científico sem mapear para `variety` ou outro campo existente.
- [ ] 3.4 Resolver a dependência de backend para persistência de Nome científico.
- [ ] 3.5 Reorganizar o formulário, deixando obrigatórios acima e opcionais abaixo.
- [ ] 3.6 Sinalizar obrigatórios e opcionais.
- [ ] 3.7 Atualizar testes de rótulos, ordem e payload.

## Fase 4 — Tela de Perfis de solo

- [ ] 4.1 Alterar o eyebrow do cabeçalho de Configuração para Cadastro.
- [ ] 4.2 Trocar Tipo de solo por select fechado com as cinco opções definidas.
- [ ] 4.3 Remover umidade volumétrica, texto de umidade gravimétrica, profundidade e todos os campos de unidade.
- [ ] 4.4 Manter somente Tipo de solo, Capacidade de campo (%), Ponto de murcha permanente (%) e Densidade aparente.
- [ ] 4.5 Tornar todos os campos visíveis obrigatórios no frontend.
- [ ] 4.6 Aplicar os novos rótulos gravimétricos.
- [ ] 4.7 Atualizar a tabela para as quatro colunas finais definidas.
- [ ] 4.8 Preservar campos ocultados no PUT de edição.
- [ ] 4.9 Atualizar testes do formulário, select, tabela e payload.

## Fase 5 — Verificação

- [ ] 5.1 Executar `npm test`.
- [ ] 5.2 Executar `npm run build`.
- [ ] 5.3 Validar manualmente criação, edição, detalhes, campos opcionais, estados de erro e tabelas.
- [ ] 5.4 Confirmar que nenhuma alteração de backend foi feita.
- [ ] 5.5 Registrar a decisão final sobre Nome científico e limitações.

## Restrições

- Não alterar regras de cálculo hídrico.
- Não remover campos do backend nesta spec frontend.
- Não mapear Nome científico para Variedade.
- Não apagar valores legados ocultados durante edição.
- Não criar dependências novas sem justificativa.
