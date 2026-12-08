# Compartilhamento de produtos Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Compartilhar produtos com prévia própria e abertura direta na loja.

**Architecture:** Helpers TypeScript constroem endereço, mensagem e HTML independente de React. Um plugin Vite entrega o HTML localmente e emite páginas estáticas no build. Ações nos cards abrem WhatsApp ou copiam o endereço, com alternativa manual.

**Tech Stack:** React, TypeScript, Vite 4, testes Node existentes, sem novas dependências.

**Spec:** docs/superpowers/specs/2026-12-08-compartilhamento-produtos-design.md

## Global Constraints

- Preservar integralmente URLs de afiliado.
- Manter publicação estática e compatibilidade com Node 16.
- Usar o domínio público da página aberta; na prévia local, usar o domínio publicado definido em `src/data/site.ts`.

## Review Focus

- Conteúdo com aspas e marcação não pode injetar HTML ou JavaScript.
- IDs não encontrados não devem cair na landing page.
- Bloqueio do clipboard deve permitir cópia manual.
- Links antigos permanecem estáveis ao mudar a URL de compra.
- Build e desenvolvimento devem emitir metadados sem execução de React.

### Task 1: Endereços e páginas de redirecionamento

**Files:** src/lib/material-sharing.ts, vite.material-sharing.ts, vite.config.ts, tests/material-sharing.test.mjs.

**Interfaces:** materialSharePath(id), materialShareUrl(id, origin), materialShareMessage(item, origin), renderMaterialRedirect(item, brandName), materialSharingPlugin().

- [x] Escrever e executar testes que falham para endereço estável, mensagem, destino exato, metadados, conteúdo hostil e protocolo inválido.
- [x] Implementar helpers e plugin com middleware local, emissão de HTML por produto e 404 estático.
- [x] Executar testes e verificar saída real de build e rotas HTTP.

### Task 2: Ações nos cards e entrega

**Files:** src/components/Materials.tsx, src/components/MaterialShare.tsx, src/styles/index.css, tests/catalog.test.mjs, package.json, README.md.

**Interfaces:** MaterialShare({ item: Material }) consome os helpers da tarefa 1.

- [x] Verificar que os cards renderizam controles de compartilhamento mantendo a compra direta.
- [x] Implementar WhatsApp, cópia com feedback e alternativa manual quando bloqueada.
- [x] Conferir visualmente em desktop/largura reduzida e testar as ações sem enviar mensagens.
- [x] Documentar publicação e limites de prévia; executar npm test e npm run build.

## Verificação

- 27 verificações de catálogo e 8 de compartilhamento passaram; as verificações novas começaram falhando antes da implementação.
- Build de produção concluído com 42 páginas individuais e `r/404.html`.
- Chrome: WhatsApp prepara nome, loja, URL individual e aviso de afiliado; Copiar link exibiu sucesso e o endereço real foi conferido na barra do navegador. Abrir esse endereço levou ao Mercado Livre. Nenhuma mensagem enviada.
- Interface conferida em desktop e largura reduzida; zoom original de 90% restaurado.
- Teste integrado do painel local atualizado para copiar o novo plugin na pasta temporária; salvar curso e banner também gerou a página individual de produto. Fonte real do projeto não foi alterada pelo teste.
- Revisão independente concluída sem achados acionáveis. Prévia real do WhatsApp continua dependendo de validação após publicação.

## Correção da prévia e formatação

- Reproduzida por teste a emissão de endereço local, a ausência de título em negrito e a ausência de `og:url`; três verificações falharam antes da correção.
- Compartilhamento local agora aponta a `https://elden-dragon-studio.pages.dev`, com aviso para publicar a atualização. Mensagem sem emojis, com título em negrito e rodapé curto em itálico.
- Metadados incluem endereço público e imagem absoluta. Suite atual: 27 verificações do catálogo e 10 de compartilhamento aprovadas; build aprovado.
- Consulta ao site público confirmou que `/r/grama-cenarios/` ainda não entrega metadados desse produto. Não houve publicação externa nem envio de mensagem.
