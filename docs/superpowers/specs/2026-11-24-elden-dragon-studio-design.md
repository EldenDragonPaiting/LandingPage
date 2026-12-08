# Elden Dragon Studio — desenho da landing page

Status: implementado localmente, com conteúdo refinado durante a conversa.

## Objetivo e público

Apresentar o Elden Dragon Studio, divulgar cursos e facilitar o acesso a produtos indicados por links de afiliado. O visitante deve encontrar primeiro a próxima oportunidade de curso e, abaixo, navegar pelos produtos organizados em categorias.

## Requisitos recebidos

- Título principal: **Elden Dragon Studio**.
- Espaço para imagens no topo e divulgação das próximas datas de cursos, com inscrição individual por curso.
- Produtos e links de compra abaixo dos cursos, organizados por categoria.
- Referência de exibição: https://didiravisa.com.br/didirboard. Aproveitar a organização de recomendações e links externos, sem comparação de preços.
- Usar como base o projeto `C:/Users/flavi/OneDrive/D/2026/ProjetosEstudo/LandingPage`.
- Preparar o novo projeto nesta pasta para publicação posterior pela usuária no GitHub e Cloudflare, com domínio próprio e mínimo custo.
- Usar o cartaz fornecido e a descrição do workshop de pintura de miniaturas.

## Abordagens e decisão técnica proposta

1. **Reaproveitar a base React + TypeScript + Vite, com conteúdo em JSON e saída estática.** Atende ao pedido de usar o mesmo sistema, permite editar o conteúdo pelo GitHub e dispensa servidor e banco. Esta é a abordagem recomendada a partir das instruções recebidas.
2. **Adicionar um painel com armazenamento remoto.** Facilitaria alterações sem editar arquivos, mas acrescentaria autenticação, manutenção e dependências de serviços. Não há necessidade apresentada que justifique essa opção neste início.

A recomendação é reaproveitar a estrutura técnica e a organização em componentes da base, adaptando o visual à identidade do Studio. O portfólio original permanece preservado. Não copiar seus dados pessoais, currículos ou histórico Git.

## Composição da página

### Cabeçalho e topo

- Marca textual **Elden Dragon Studio**.
- Navegação por âncoras: Cursos, Produtos e Instagram.
- Título principal com o nome completo da marca e texto curto: “Pintura de miniaturas, aprendizado e inspiração para criar.”
- Preferência final da usuária: preservar o topo anterior com os cartazes de Sorocaba e São Paulo selecionáveis por cidade/data, sem recorte, seguido diretamente pelos cursos. A seção de banners “Miniaturas em destaque” foi removida a pedido. O layout original das informações e inscrições dos cursos foi restaurado.
- Chamadas para “Conhecer o workshop” e “Explorar produtos”.

### Próximos cursos

O primeiro workshop terá uma seção em destaque, com nome, data, horário, cidade, local, investimento e botão de inscrição visíveis sem abrir um modal. Conteúdo, objetivos e materiais inclusos ficam apresentados em grupos legíveis, usando listas curtas. Novos cursos reutilizam o mesmo modelo de dados.

#### Primeiro curso: Workshop de Pintura de Miniaturas

- Público: iniciantes.
- Data: **13 de dezembro de 2026**. O cartaz informa dia e mês; o ano de 2026 é uma suposição baseada na data desta conversa e pode ser alterado no conteúdo.
- Horário: **14h às 18h**.
- Local: **Mancha Ateliê**.
- Endereço transcrito do cartaz: **Rua Duque de Caxias, 345 — Vila Leão, Sorocaba/SP, 18040-425**.
- Investimento total: **R$ 160,00**.
- Reserva: **R$ 50,00 até 5 de dezembro de 2026**.
- Saldo na entrada do evento: **R$ 110,00**.
- Vagas limitadas, conforme o anúncio; não inventar quantidade, disponibilidade em tempo real ou contagem regressiva.

**Conteúdo**

- Teoria básica: base coating e cel shading.
- Prática na miniatura com acompanhamento do progresso de cada aluno e espaço para dúvidas.

**Objetivos**

- Aprender os fundamentos para começar a pintar miniaturas com autonomia.
- Receber orientação sobre o que comprar para iniciar.

**Incluído**

- Uma miniatura individual, utilizada na aula, para levar para casa.
- Um pincel individual, utilizado na aula, para levar para casa.
- Tintas disponibilizadas para a prática em sala.
- Destaque: **Não precisa trazer nenhum material.**

**Inscrição**

Sorocaba usa o formulário enviado pela usuária: `https://docs.google.com/forms/d/e/1FAIpQLSdlketXroDLqijbhqzUBbjeNkKtvH9fit9c7W2gjDfBQ-9rfQ/viewform`, com rótulo **“Inscrições”**. O botão do topo acompanha a aba selecionada, usando a associação `courseId` de cada cartaz. São Paulo permanece sem link, com botão desabilitado e aviso “Inscrições em breve”. Não criar cobrança ou confirmação de vaga na página.

**Imagem**

Arquivo fornecido: `C:/Users/flavi/Downloads/WhatsApp Image 2026-11-23 at 11.02.52.jpeg`. Na implementação, incluir uma cópia no diretório público do novo projeto, com nome estável. A descrição textual deve transmitir as informações do cartaz também a leitores de tela.

#### Segunda turma: São Paulo, Arena BG

- Acrescentada pela usuária durante a implementação.
- Data: **20 de dezembro de 2026**, com ano assumido a partir desta conversa.
- Horário: **14h30 às 19h**.
- Local: **Arena BG**, ao lado do metrô Sacomã.
- Endereço do cartaz: **Rua Lino Coutinho, 1791 — Ipiranga, São Paulo/SP, 04207-002**.
- Total: **R$ 180**, com **R$ 70 até 12 de dezembro** para reserva e **R$ 110 na entrada**.
- Conteúdo, objetivos e materiais inclusos equivalentes aos da primeira turma, com prática e acompanhamento individual.
- Inscrição de São Paulo ainda sem URL, conforme solicitação da usuária. Não redirecionar automaticamente para Instagram ou para o formulário de Sorocaba.
- Cartaz fornecido: `C:/Users/flavi/Downloads/SaveClip.App_906076826_17994166002076492_340380086513200177_n.jpg`; cópia no projeto: `public/images/workshop-miniaturas-sao-paulo.jpg`, 928 × 1152 px.

### Galeria dos workshops

- Carrossel com as cinco fotos de aulas e turmas enviadas pela usuária, entre os cursos e os materiais.
- Uma foto por vez, preservada integralmente, com legenda e contador.
- Controles Anterior/Próxima com retorno circular, seleção por miniaturas, teclado (setas, Home e End) e gesto horizontal no celular.
- Fotos abrem em tamanho completo; sem troca automática e sem novas dependências.
- Conteúdo editável em `gallery` no JSON.

### Link de Materiais

- Seção abaixo dos cursos, preparada para categorias e produtos definidos em JSON.
- Título solicitado pela usuária: **Link de Materiais**, abaixo dos cursos.
- Os dez links únicos recebidos ficam nesta seção, com filtros por tipo de material quando identificável. O link `https://meli.la/2ENP4yZ`, enviado duas vezes, aparece uma vez.
- Destinos conferidos no navegador: aerógrafo com compressor, grama para cenários, papel Assalight Wyda, kit de pintura Acrilex, duas luminárias com lupa, primer Smooth Color e pincel de precisão Keramik. Bangstore corresponde à categoria Acrilex.
- Preservar os links curtos originais, que carregam a vinculação de afiliado. O destino Amazon ainda não revelou seu título na consulta; usar nome genérico e permitir edição sem inventar um produto.
- Links recebidos: `https://meli.la/2ENP4yZ`, `https://www.bangstoretintas.com.br/acrilex`, `https://meli.la/1SYWbTM`, `https://meli.la/2TBLdUK`, `https://meli.la/1oiyaXt`, `https://meli.la/2y5WzuD`, `https://meli.la/26mnJg4`, `https://meli.la/2qbfqru`, `https://link.amazon/B0dtTFKsd`, `https://meli.la/1qzLNpi`.
- Cada produto futuro terá imagem, nome, descrição curta, categoria e URL completa de afiliado, preservando seus parâmetros.
- Filtro por categoria e opção “Todos” quando houver produtos; categorias cadastradas permanecem selecionáveis mesmo sem itens, com resultado vazio explícito.
- Botão “Ver na loja”, ou nome da loja quando cadastrado.
- Não exibir preço, comparador, desconto ou alegação de melhor oferta nos produtos. O preço do curso permanece visível, pois faz parte do anúncio recebido.
- Aviso: “Alguns links são de afiliados. O Elden Dragon Studio pode receber uma comissão pelas compras realizadas por eles.” Ajustar avisos específicos quando as lojas e programas forem informados.

### Rodapé

Nome do Studio, ano e link para o Instagram. Não inventar telefone, e-mail, depoimentos ou canais de contato.

## Direção visual proposta

- Marrom profundo, dourado suave e áreas claras inspirados no cartaz. Evitar copiar a identidade visual do portfólio técnico.
- Hierarquia forte para marca, data e inscrição; detalhes do curso com leitura confortável.
- Cartaz integral com proporção preservada, sem retirar texto ou personagens.
- Tipografia do sistema para evitar dependência de fontes remotas; ícones da biblioteca da base quando úteis.
- Layout responsivo: imagem e informações em colunas no desktop, empilhadas no celular. Sem rolagem horizontal.
- Links e controles com foco visível, contraste legível, alvos confortáveis e respeito a movimento reduzido.

## Estrutura e manutenção

- Conteúdo central em `src/data/studio.json`, com tipos TypeScript para imagens, cursos, categorias e produtos.
- Componentes separados para cabeçalho, destaque visual, cursos, produtos e rodapé, aproveitando padrões do projeto de referência.
- JSON validado no carregamento/desenvolvimento para evitar datas inválidas, identificadores duplicados e URLs perigosas nos links externos.
- Links de afiliado abertos em nova aba com `rel="sponsored noopener noreferrer"`.
- Imagens locais, dimensões reservadas e carregamento tardio fora do primeiro destaque.
- Sem analytics, login, backend, banco de dados ou serviços pagos neste escopo.
- README com edição do conteúdo, execução local e configuração de build no Cloudflare Pages (`npm run build`, saída `dist`).
- Domínio configurável posteriormente, sem inventar URL canônica nesta fase.

## Custos e publicação

A arquitetura permite hospedagem estática no plano gratuito do Cloudflare Pages, dentro dos limites vigentes. O custo previsto é a compra e renovação do domínio escolhido; não é necessária contratação de hospedagem mensal para este escopo.

Referências consultadas em 24/11/2026:

- https://developers.cloudflare.com/pages/platform/limits/
- https://developers.cloudflare.com/pages/configuration/custom-domains/

Preparar os arquivos e instruções localmente. A usuária indicou que fará o envio ao GitHub e depois ao Cloudflare; este trabalho não cria hospedagem no Sites, publica a página ou altera DNS.

## Verificação prevista

- Build de produção com checagem de tipos.
- Verificar o conteúdo real do curso, cálculos de pagamento, links e ausência de ofertas fictícias.
- Conferir navegação por âncoras, comportamento das categorias e dos estados vazios.
- Revisar desktop e celular no navegador, incluindo cartaz completo, foco do teclado e ausência de rolagem horizontal.
- Confirmar que os arquivos finais podem ser publicados como site estático.

## Pendências e decisões delegadas à implementação

- Link de inscrição de Sorocaba recebido e configurado; São Paulo aguarda seu próprio link e permanece desabilitado.
- Ano de 2026: assumido e editável, sem impedir preparação.
- Imagens adicionais: aguardando conteúdo. Catálogo inicial recebido e registrado acima; o item Amazon usa descrição genérica até identificação.
- Domínio e repositório: serão definidos na publicação pela usuária.
- Espaçamentos, disposição exata, ícones e detalhes responsivos: a cargo da implementação, respeitando esta composição e o cartaz.
