# Elden Dragon Studio

Landing page de cursos e materiais para pintura de miniaturas. Usa a base React + TypeScript + Vite de `ProjetosEstudo/LandingPage`, com componentes adaptados ao Studio e conteúdo em JSON.

## Executar

### Pelo Visual Studio 2022

Abra **`Elden_Dragon_Studio.sln`**, selecione **Elden Dragon Studio (Chrome + Vite)** na barra de depuração e clique em **Iniciar** (ou pressione **F5**). O Visual Studio executa o Vite e abre o Chrome em **http://127.0.0.1:5180/**. Para encerrar o navegador e o servidor juntos, use **Parar Depuração** (**Shift+F5**). O perfil inicia os dois processos na mesma sessão, liberando a porta para a próxima execução.

O cache de dependências do Vite usa a pasta temporária do Windows, separado por projeto, para evitar bloqueios de arquivos na pasta sincronizada pelo OneDrive.

Na primeira execução em outra máquina, instale as dependências com `npm ci`. O Visual Studio precisa do suporte a projetos JavaScript/TypeScript e o Google Chrome deve estar instalado.

A inicialização pelo Visual Studio usa a porta fixa **5180**. Se ela estiver ocupada, encerre a execução anterior antes de iniciar novamente; a opção `--strictPort` impede abrir o navegador em uma porta diferente daquela usada pelo Vite.

### Pelo terminal

```sh
npm ci
npm run dev
```

Abra a URL exibida pelo Vite. Para conferir a entrega final:

```sh
npm test
npm run build
npm run preview
```

O build inclui a checagem de tipos e gera a pasta `dist`. A configuração herdada usa Vite 4.5 para permitir a execução no Node 16.16 instalado nesta máquina. Para uma instalação nova e para o Cloudflare, prefira Node 22, indicado em `.node-version`.

Para testar o cadastro de fotos e a geração dos links pelo painel, use `node tests/local-admin.test.mjs`.

O Vite também verifica datas, valores, links, categorias e IDs únicos antes de servir ou gerar o site. Se houver um erro de conteúdo, a mensagem informa o item a corrigir no JSON.

## Editar conteúdo

Durante a execução local (`npm run dev` ou F5), abra **`/admin`**. O painel tem as seções **Cursos** e **Produtos**. Em **Produtos**, busque pelo nome ou loja, clique em **Editar link**, cole a URL HTTPS completa e use **Salvar e gerar versão para publicação**. Você também pode anexar uma nova foto. O salvamento preserva o ID do produto, atualiza `src/data/studio.json` e gera `dist/`, incluindo o novo destino do link de compartilhamento. Links inválidos ou já usados por outro produto são recusados. **Cancelar** descarta a edição.

Publique a pasta `dist/` atualizada para aplicar a mudança no site público. O painel administrativo está disponível apenas no servidor local de desenvolvimento.

Para cadastrar um produto, use **Produtos → Adicionar Produto**, preencha nome, loja, categoria, descrição e URL, e salve. O painel tenta baixar a foto anunciada pela loja. Se a busca falhar, selecione um arquivo JPEG, PNG ou WebP de até 8 MB e salve novamente. A foto é gravada em `public/images/products/` e incluída em `dist/images/products/`. O card e a página em `dist/r/` usam essa mesma imagem.

Os seletores **Loja** e **Categoria** oferecem **Outro** para informar um nome diferente. A loja e a categoria são salvas com o produto e ficam disponíveis nos próximos cadastros. Categorias com o mesmo nome, desconsiderando acentos e maiúsculas, são reutilizadas.

Para remover um material, use **Produtos → Excluir** na linha do item e confirme. O painel remove o cadastro, atualiza a prévia e gera `dist/`, retirando também a página de redirecionamento do produto excluído. Se a foto em `public/images/products/` for usada apenas pelo produto excluído, ela será removida do projeto e de `dist/`. As categorias são preservadas. Publique a pasta atualizada para aplicar a exclusão ao site público e desativar o link compartilhado.

O arquivo principal é **`src/data/studio.json`**:

- `brand`: nome, descrição e perfil do Instagram.
- `hero.images`: cartazes dos cursos selecionáveis no topo, no layout original. Inclua `src`, `alt`, `width`, `height`, `label` com a cidade e `courseId` igual ao `id` da turma. A data fica cadastrada somente em `courses[].date` e é aplicada automaticamente à aba e ao evento selecionado. A aba selecionada também determina o cartaz, local e destino do botão Inscrições, mesmo se os cartazes forem reordenados.
- `courses`: lista de cursos no layout original de informações e inscrição. Para uma nova turma, copie um objeto e dê a ele um `id` único. Mantenha a data apenas em `date` (`AAAA-MM-DD`); abas, evento selecionado e demais datas textuais da página são derivados desse campo.
- `gallery`: carrossel de fotos dos workshops, entre os cursos e os materiais. Edite `title`, `description` e `images` (cada foto com `src`, `label`, `alt`, `width` e `height`). As cinco fotos recebidas aparecem na ordem enviada, sem corte. O visitante pode usar Anterior/Próxima, miniaturas, teclado ou gesto horizontal no celular; não há troca automática.
- `materials.categories`: categorias usadas nos filtros.
- `materials.items`: materiais e links de afiliado.

As imagens ficam em **`public/images`**. No JSON, use caminhos como `/images/workshop-miniaturas.jpeg`, e não caminhos do Windows. O cartaz recebido está incluído integralmente, sem recorte. Imagens dos produtos são opcionais: sem elas, cada material usa um ícone ilustrativo de sua categoria. Para adicionar uma foto, inclua no material:

```json
"image": {
  "src": "/images/meu-material.jpg",
  "alt": "Descrição do material na foto",
  "width": 800,
  "height": 800
}
```

### Cursos iniciais

Workshop de Pintura de Miniaturas, em 13/12/2026, das 14h às 18h, no Mancha Ateliê, em Sorocaba. O ano foi assumido com base nesta conversa, pois não aparece no cartaz. Valor R$ 160: reserva de R$ 50 até 05/12 e R$ 110 na entrada. A miniatura, o pincel e as tintas para uso em aula estão descritos na página.

A segunda turma acontece em **20/12/2026, das 14h30 às 19h**, na **Arena BG**, Rua Lino Coutinho, 1791 — Ipiranga, São Paulo/SP, CEP 04207-002, ao lado do metrô Sacomã. Valor **R$ 180**, com **R$ 70 até 12/12** para reservar e **R$ 110 na entrada**. O ano também foi assumido como 2026. Cada turma tem sua própria data, local, preço e botão de inscrição. O segundo cartaz está em `public/images/workshop-miniaturas-sao-paulo.jpg`.

Sorocaba usa o [formulário de inscrições](https://docs.google.com/forms/d/e/1FAIpQLSdlketXroDLqijbhqzUBbjeNkKtvH9fit9c7W2gjDfBQ-9rfQ/viewform). O botão de inscrição da turma de São Paulo fica desabilitado enquanto `enrollmentUrl` estiver vazio. Para liberar essa turma, preencha seu `enrollmentUrl` no JSON. O botão do topo acompanha a aba selecionada. Datas usam `AAAA-MM-DD` e horários `HH:MM`. Os cursos permanecem exibidos até serem removidos/atualizados no JSON; não há calendário ou sistema de reservas remoto.

### Link de Materiais

O catálogo atualizado contém **42 cards com URLs distintas**: 8 do Mercado Livre, 1 da Bangstore e 33 da Amazon. Os nomes, categorias, links e imagens estão no [registro de manutenção](docs/MANUTENCAO_LANDING_PAGE.md). O kit aerógrafo aparece apenas com o link mais recente. Os preços dos produtos não são exibidos e não há comparação de ofertas.

### Compartilhar produtos

Cada material tem **Compartilhar**, com as opções **WhatsApp** e **Copiar link**. O WhatsApp prepara uma mensagem com nome, loja, link e aviso de afiliado; o envio é feito pela pessoa. Copiar link guarda apenas o endereço individual. Se o navegador bloquear a cópia, aparece um campo selecionável para copiar manualmente.

O link usa o domínio público da página aberta, com o caminho `/r/<id-do-material>/`. Na prévia local (`127.0.0.1`, `localhost` ou `::1`), usa **`https://elden-dragon-studio.pages.dev`**, configurado em **`src/data/site.ts`**, para que o endereço possa ser acessado por outras pessoas e pelo WhatsApp. Atualize esse arquivo ao trocar o domínio público. Por exemplo, `/r/pincel-keramik/` abre o endereço cadastrado em `materials.items[].url`, preservando todos os parâmetros de afiliado. O navegador redireciona imediatamente à loja, sem carregar a landing page; com JavaScript desativado, há redirecionamento automático e um link de reserva. O destino final de URLs encurtadas continua sendo definido pela loja.

O build gera **`dist/r/<id>/index.html`** para cada produto, com nome, descrição, loja e imagem nos metadados Open Graph. Publique a pasta `dist` completa, incluindo `r`. Não edite os arquivos gerados: atualize o JSON e execute `npm run build`. Mantenha os IDs dos materiais para preservar links já compartilhados. Produtos removidos em um build novo deixam de ter página; o `r/404.html` informa link indisponível. O [Cloudflare Pages usa essa página por diretório antes do fallback da aplicação](https://developers.cloudflare.com/pages/configuration/serving-pages/).

Os dados para a prévia ficam no HTML, sem depender da execução de React, com URL pública do produto e imagem absoluta. A exibição efetiva de foto e título depende do aplicativo de mensagens, de seu cache e do acesso ao endereço da imagem. Confira a prévia do WhatsApp depois da publicação. A prévia local avisa para publicar a nova versão antes de enviar o link: mudar o endereço no texto não atualiza o site público. O texto usa título em negrito, loja, endereço em linha separada e aviso curto de afiliado em itálico. Não inclui preços nem descontos, pois não estão cadastrados no catálogo.

## Publicar no GitHub e Cloudflare Pages

Repositório do projeto: [EldenDragonPaiting/LandingPage](https://github.com/EldenDragonPaiting/LandingPage). O envio ao GitHub e a publicação do site no Cloudflare Pages são etapas separadas.

1. Envie as alterações para a branch `main` do repositório GitHub. O `.gitignore` exclui `node_modules`, `dist`, arquivos de ambiente, prévias e artefatos temporários. Inclua `package-lock.json`, `public` e `src`.
2. No Cloudflare, abra **Workers & Pages**, crie um projeto **Pages** e conecte o repositório GitHub.
3. Use a raiz do repositório como diretório do projeto, **`npm run build`** como comando e **`dist`** como diretório de saída.
4. Use Node **22**, definido em `.node-version`; se necessário, informe `NODE_VERSION=22` nas variáveis do build.
5. Faça o deploy e confira primeiro a URL `*.pages.dev`. Novos pushes na branch configurada atualizam o site.
6. No projeto Pages, acesse **Custom domains** e cadastre o domínio comprado. Para o domínio raiz, adicione a zona à sua conta Cloudflare e configure os nameservers indicados no registrador. Para um subdomínio, siga a configuração CNAME apresentada pelo Cloudflare. Cadastre o domínio no projeto Pages antes de criar manualmente um CNAME.
7. Depois de definir o domínio, configure URL canônica e imagem Open Graph absoluta no `index.html` se desejar compartilhamentos com imagem. Nenhum domínio fictício foi inserido no projeto.

### Custo previsto

O projeto é inteiramente estático, sem banco, funções, login ou serviços pagos. O plano gratuito do Pages permite este tipo de hospedagem e domínio próprio dentro dos limites do plano. O custo previsto para esse escopo é a compra e renovação do domínio, conforme o registrador escolhido. Não foi contratado nenhum serviço.

Documentação consultada em 24/11/2026:

- [Limites do Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/)
- [Domínios próprios](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Integração com GitHub](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/)

## Organização

```text
src/
  components/   Cabeçalho, topo, cursos, materiais e rodapé
  data/         Conteúdo editável
  lib/          Datas, links e filtros
  styles/       Estilos responsivos
  types/        Tipos do conteúdo
public/
  images/       Cartaz e futuras fotos
  _headers      Cabeçalhos estáticos para o Pages
tests/          Verificações dos filtros, datas e links
```

O projeto original foi apenas lido; dados pessoais, currículos e histórico Git dele não foram copiados.
