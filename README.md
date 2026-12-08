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

O Vite também verifica datas, valores, links, categorias e IDs únicos antes de servir ou gerar o site. Se houver um erro de conteúdo, a mensagem informa o item a corrigir no JSON.

## Editar conteúdo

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

Sorocaba usa o [formulário de inscrições](https://docs.google.com/forms/d/e/1FAIpQLSdlketXroDLqijbhqzUBbjeNkKtvH9fit9c7W2gjDfBQ-9rfQ/viewform). São Paulo permanece com `enrollmentUrl` vazio: o botão fica desabilitado e informa “Inscrições em breve”. Para liberar essa turma, preencha seu `enrollmentUrl` no JSON. O botão do topo acompanha a aba selecionada. Datas usam `AAAA-MM-DD` e horários `HH:MM`. Os cursos permanecem exibidos até serem removidos/atualizados no JSON; não há calendário ou sistema de reservas remoto.

### Link de Materiais

O catálogo atualizado contém **42 cards com URLs distintas**: 8 do Mercado Livre, 1 da Bangstore e 33 da Amazon. Os nomes, categorias, links e imagens estão no [registro de manutenção](docs/MANUTENCAO_LANDING_PAGE.md). O kit aerógrafo aparece apenas com o link mais recente. Os preços dos produtos não são exibidos e não há comparação de ofertas.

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
