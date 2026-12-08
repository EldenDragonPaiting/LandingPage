# Elden Dragon Studio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Entregar uma landing page local com workshop e Link de Materiais, pronta para GitHub e Cloudflare Pages.

**Architecture:** Reaproveitar a configuração React/TypeScript/Vite do projeto indicado. Conteúdo em JSON tipado, componentes de apresentação e helpers puros para datas, URLs e filtro. Sem backend.

**Tech Stack:** React 19, TypeScript 5.8, Vite 4.5 compatível com o Node 16 local, lucide-react; CSS responsivo.

**Spec:** `docs/superpowers/specs/2026-11-24-elden-dragon-studio-design.md`.

## Global Constraints

- Marca: Elden Dragon Studio. Categoria principal: Link de Materiais, abaixo dos cursos.
- Preservar links curtos de afiliado; nenhum preço de produto ou comparador.
- Curso em 13/12/2026, 14h–18h; R$ 160, R$ 50 até 05/12 e R$ 110 na entrada.
- Cartaz fornecido preservado integralmente. Usar perfil Instagram enquanto faltar inscrição direta.
- Publicação posterior pela usuária: preparar arquivos locais, README e saída dist.

## Review Focus

- Datas locais não podem mudar de dia por conversão de fuso: testar formatação ISO de data civil em pt-BR.
- Duplicação de URLs não deve repetir cards nem remover parâmetros: testar deduplicação e preservação literal.
- Categoria sem resultados deve ter estado vazio: testar filtro para categoria conhecida e desconhecida.
- URLs inválidas ou protocolos executáveis não devem virar links: testar rejeição de javascript, dados e URLs com credenciais.
- Celular e navegação por teclado devem permitir acessar toda a página sem recorte do cartaz: revisão no navegador.

## Task 1: Dados e projeto

**Files:** `package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig.app.json`, `tsconfig.json`, `.gitignore`, `src/types/studio.ts`, `src/data/studio.json`, `src/lib/catalog.ts`, `tests/catalog.test.mjs`.

**Interfaces:** `Material`, `Course`, `StudioContent`; helpers `isExternalUrl(value: string): boolean`, `uniqueMaterials(items: Material[]): Material[]`, `filterMaterials(items: Material[], category: string): Material[]`, `formatCourseDate(value: string): string`.

- [x] Copiar apenas configurações necessárias da base e dependências locais, sem dados pessoais ou Git.
- [x] Escrever testes de comportamento para helpers e rodar antes da implementação; verificar falhas pela ausência das funções.
- [x] Implementar os helpers e conteúdo real recebido; rodar suíte e confirmar sucesso.

## Task 2: Página responsiva

**Files:** `index.html`, `src/main.tsx`, `src/App.tsx`, `src/components/{Header,Hero,Courses,Materials,Footer}.tsx`, `src/styles/index.css`, `public/images/workshop-miniaturas.jpeg`, `public/favicon.svg`, `public/_headers`.

**Interfaces:** componentes recebem `StudioContent` ou as listas tipadas da Task 1. `Materials` mantém apenas categoria selecionada e busca; filtro combina ambos.

- [x] Montar marca e destaque com cartaz integral; criar seção do workshop com conteúdo e inscrições externas.
- [x] Montar Link de Materiais com dez destinos únicos, filtros acessíveis, busca e estado vazio.
- [x] Aplicar paleta do cartaz, foco, redução de movimento e layout de celular; manter fontes do sistema.
- [x] Rodar build TypeScript/Vite; revisar conteúdo e comportamento em desktop e celular no navegador.

## Task 3: Entrega e revisão

**Files:** `README.md`, este plano e registro `docs/superpowers/progress.md`.

- [x] Documentar edição de cursos/materiais, caminho das imagens, build e publicação no Cloudflare Pages com domínio.
- [x] Solicitar revisão independente focada em requisitos, links e possíveis regressões.
- [x] Corrigir problemas importantes observados; executar suíte e build finais, registrar evidências e entregar caminho local.

Sem commits: a pasta de destino ainda não é um repositório. Não inicializar nem conectar contas sem necessidade nesta entrega.
