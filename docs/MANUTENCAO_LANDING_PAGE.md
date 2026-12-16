# Manutenção da landing page — Elden Dragon Studio

**Registro atualizado em 24/11/2026.** Este arquivo resume a implementação e os dados atuais. Para editar o conteúdo, a fonte de verdade é sempre **src/data/studio.json**; este documento é um guia de manutenção, não substitui o JSON.

## Projeto e publicação

- Landing page estática em **React + TypeScript + Vite**, adaptada da base existente.
- Diretório de trabalho: C:\Users\flavi\OneDrive\D\2026\Elden_Dragon_Studio.
- Destino planejado pela proprietária: GitHub + Cloudflare Pages, domínio próprio e custo mínimo.
- **Ainda não foi publicada nem conectada a um repositório remoto.** A página gera arquivos estáticos em dist/.
- Node indicado para instalação e publicação: **22** (arquivo .node-version).

## Onde alterar

| Conteúdo | Arquivo |
| --- | --- |
| Nome, redes, cartazes, cursos, produtos, links, categorias e fotos da galeria | src/data/studio.json |
| Composição das seções da página | src/App.tsx |
| Cartazes selecionáveis no topo, data/local do curso selecionado e CTA | src/components/Hero.tsx |
| Cards e inscrições dos cursos | src/components/Courses.tsx |
| Filtros, pesquisa, cards, imagens e links afiliados | src/components/Materials.tsx |
| Carrossel da galeria | src/components/WorkshopGallery.tsx e src/lib/gallery.ts |
| Deduplicação por URL, validação e datas | src/lib/catalog.ts |
| Tipos dos dados | src/types/studio.ts |
| Layout, responsividade e regras de impressão | src/styles/index.css |
| Cartazes e fotos locais | public/images/ |
| Painel local de cursos | /admin durante npm run dev (somente desenvolvimento) |

## Atualizar cursos pelo painel local

Com o projeto aberto localmente no Visual Studio, execute `npm run dev` e acesse `http://127.0.0.1:5173/admin` no navegador. Se a porta 5173 já estiver ocupada, use a porta que o Vite mostrar no terminal. O painel não tem link na landing page e só é servido pelo servidor de desenvolvimento; a versão de produção não inclui sua tela nem sua API.

Na lista, escolha **Editar os dados** ou **Excluir**; para cadastrar um evento, use **Adicionar mais cursos**. O formulário atualiza cidade, cartaz, data, horários, local, endereço, valores, prazo e link de inscrição. O texto didático padrão vem do curso existente e é preservado ao editar.

Ao salvar, o projeto grava `src/data/studio.json`, armazena o cartaz em `public/images/courses/`, atualiza a prévia local e atualiza os arquivos de `dist/` para publicação. A geração acontece primeiro na pasta temporária do Windows. Depois, os recursos são copiados e o `index.html` é atualizado por último, sem renomear a pasta sincronizada pelo OneDrive. Se a cópia falhar, os arquivos anteriores são restaurados. A confirmação de sucesso aparece somente quando essa geração termina. A pasta `dist/` não é enviada automaticamente ao GitHub ou à Cloudflare; a publicação continua manual.

## Cursos cadastrados

As datas ficam em um só lugar: courses[].date no JSON. As abas do topo, a data/local do evento selecionado e os cartões dos cursos leem o mesmo objeto do curso.

| Turma | Data | Horário | Local | Investimento/reserva | Inscrição |
| --- | --- | --- | --- | --- | --- |
| Workshop de Pintura de Miniaturas · Sorocaba | 13/12/2026 | 14:00–18:00 | Mancha Ateliê · Sorocaba/SP | R$ 160 (reserva R$ 50 até 05/12/2026) | [Abrir formulário](https://docs.google.com/forms/d/e/1FAIpQLSdlketXroDLqijbhqzUBbjeNkKtvH9fit9c7W2gjDfBQ-9rfQ/viewform) |
| Workshop de Pintura de Miniaturas · São Paulo | 20/12/2026 | 14:30–19:00 | Arena BG · São Paulo/SP | R$ 180 (reserva R$ 70 até 12/12/2026) | Ainda sem link; botão desabilitado |

O curso de Sorocaba inclui teoria básica (base coating e cel shading), prática acompanhada, miniatura, pincel e tintas para uso em sala; não é necessário levar material. A turma de São Paulo segue o mesmo conteúdo. A inscrição de São Paulo deve permanecer vazia até a proprietária enviar o link. Não redirecionar a inscrição de São Paulo para o formulário de Sorocaba.

### Cartazes do topo

| Aba | Arquivo público | Associação |
| --- | --- | --- |
| Sorocaba | /images/workshop-miniaturas.jpeg | workshop-pintura-miniaturas-dezembro-2026 |
| São Paulo | /images/workshop-miniaturas-sao-paulo.jpg | workshop-pintura-miniaturas-sao-paulo-dezembro-2026 |

A aba selecionada controla o cartaz, a data, o local e o destino do CTA **Inscrições** do banner. Esse CTA usa o `course.id` da turma selecionada para rolar até o título dos detalhes; o espaçamento do cabeçalho fixo é controlado por `scroll-padding-top`. O botão Inscrições dentro do card de valores continua levando ao formulário externo quando existe. A data não deve ser duplicada manualmente nos rótulos das abas.

## Materiais e links de afiliado

O catálogo tem **42 cards e 42 URLs distintas**. Links diferentes permanecem como cards separados mesmo quando levam ao mesmo produto. A função uniqueMaterials elimina apenas URLs repetidas, não produtos repetidos.

- **Mercado Livre:** 8
- **Bangstore:** 1
- **Amazon:** 33

**Fotos:** os 42 cards desta tabela usam imagens hospedadas nas lojas ou em CDNs. As novas fotos salvas pelo painel ficam em `public/images/products/`.

As categorias existentes são:

- **tintas** — Tintas e preparação
- **pinceis** — Pincéis
- **equipamentos** — Equipamentos
- **cenarios** — Cenários
- **acessorios** — Acessórios

| Categoria | Cards |
| --- | ---: |
| Tintas e preparação | 33 |
| Pincéis | 1 |
| Equipamentos | 3 |
| Cenários | 3 |
| Acessórios | 2 |

### Lista atual de cards

A coluna **Imagem** indica se o JSON tem image.src; quando houver atualização, preserve também o texto alternativo e as dimensões.

| Material | ID da categoria | Loja | Imagem | URL parceira |
| --- | --- | --- | --- | --- |
| Kit aerógrafo com compressor | equipamentos | Mercado Livre | Sim | <https://meli.la/1nZLsti> |
| Tintas Acrilex | tintas | Bangstore | Sim | <https://www.bangstoretintas.com.br/acrilex> |
| Grama para cenários e bases | cenarios | Mercado Livre | Sim | <https://meli.la/1SYWbTM> |
| Papel Assalight Wyda | acessorios | Mercado Livre | Sim | <https://meli.la/2TBLdUK> |
| Kit de pintura Acrilex · 25 cores | tintas | Mercado Livre | Sim | <https://meli.la/1oiyaXt> |
| Luminária com lupa de bancada | equipamentos | Mercado Livre | Sim | <https://meli.la/2y5WzuD> |
| Luminária com lupa · 120 LEDs | equipamentos | Mercado Livre | Sim | <https://meli.la/26mnJg4> |
| Primer preto Smooth Color · 60 ml | tintas | Mercado Livre | Sim | <https://meli.la/2qbfqru> |
| Pincel de precisão Keramik · nº 0 | pinceis | Mercado Livre | Sim | <https://meli.la/1qzLNpi> |
| Kit de tintas Vallejo · 48 cores | tintas | Amazon | Sim | <https://link.amazon/B0dtTFKsd> |
| Kit de tintas Vallejo · 48 cores | tintas | Amazon | Sim | <https://link.amazon/B0bJPcLBr> |
| Vallejo 72299 · Game Color com 16 cores | tintas | Amazon | Sim | <https://link.amazon/B03263iht> |
| Vallejo Face/Skin Colors · 8 cores | tintas | Amazon | Sim | <https://link.amazon/B01If5me3> |
| Vallejo Model Color · Madeira e Couro | tintas | Amazon | Sim | <https://link.amazon/B08rMWtk0> |
| Vallejo Game Color Wash · 8 cores | tintas | Amazon | Sim | <https://link.amazon/B0atlA4Ce> |
| Vallejo · Set acrílico para wargames (16 cores) | tintas | Amazon | Sim | <https://link.amazon/B0bQF1w3t> |
| Vallejo Game Color Specialist · 16 cores | tintas | Amazon | Sim | <https://link.amazon/B0aOTZvGt> |
| Vallejo · Set preto e branco (8 cores) | tintas | Amazon | Sim | <https://link.amazon/B0gF1UBus> |
| Vallejo Xpress Color · Kit inicial com miniatura | tintas | Amazon | Sim | <https://link.amazon/B00haC4VR> |
| Vallejo True Metallic Metal · Copper Ancient | tintas | Amazon | Sim | <https://link.amazon/B0bqF3Sp0> |
| Vallejo Model Color · Waffen-SS WWII | tintas | Amazon | Sim | <https://link.amazon/B07Jc07bx> |
| Vallejo · Ork Skin (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B06FhArPK> |
| Vallejo · Ork Skin (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B03a7SGOf> |
| Vallejo Game Color · Gold NMM (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B037PhgBT> |
| Vallejo Model Color · Wargames Basics | tintas | Amazon | Sim | <https://link.amazon/B0dY8DXkV> |
| Vallejo Game Color 72376 · Azul (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B0j8wAgbH> |
| Vallejo Weathering FX · Pigmentos Dust & Dirt | cenarios | Amazon | Sim | <https://link.amazon/B0iiloZS8> |
| Vallejo Game Color · Pale Skin (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B0hxSkss9> |
| Vallejo Game Color · Ultramarine (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B02CnD8i1> |
| Vallejo Game Color · Preto (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B0h5ENgOd> |
| Vallejo Game Color 772380 · Cores sortidas | tintas | Amazon | Sim | <https://link.amazon/B0h2dtuO8> |
| Vallejo Game Color · Conjunto acrílico | tintas | Amazon | Sim | <https://link.amazon/B0cApduaF> |
| Vallejo Game Color · Turquesa (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B05ANULj7> |
| Vallejo Game Color · Dark Skin (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B0deHP5gH> |
| Vallejo Game Color · Silver NMM (4 cores) | tintas | Amazon | Sim | <https://link.amazon/B02YDHCNU> |
| The Army Painter Speedpaint 2.0 · Most Wanted | tintas | Amazon | Sim | <https://link.amazon/B06n76oIR> |
| The Army Painter Speedpaint 2.0 · Starter Set | tintas | Amazon | Sim | <https://link.amazon/B00dlAj70> |
| The Army Painter GameMaster · Wandering Monsters | tintas | Amazon | Sim | <https://link.amazon/B02w8XTtc> |
| The Army Painter Warpaints Fanatic · 15 tintas | tintas | Amazon | Sim | <https://link.amazon/B0dzKJs1u> |
| The Army Painter · Wet Palette | acessorios | Amazon | Sim | <https://link.amazon/B08mkIKhk> |
| The Army Painter Warpaints Air · Starter Set | tintas | Amazon | Sim | <https://link.amazon/B09Yqke3b> |
| The Army Painter Battlefields · Basing Set | cenarios | Amazon | Sim | <https://link.amazon/B06hahban> |

### Cards de produtos repetidos

- O kit aerógrafo usa somente o link mais recente enviado: https://meli.la/1nZLsti.
- Os dois links do kit Vallejo de 48 cores ficam juntos: https://link.amazon/B0dtTFKsd e https://link.amazon/B0bJPcLBr; usam a mesma foto.
- Os dois links nomeados Vallejo Ork Skin ficam juntos: https://link.amazon/B06FhArPK e https://link.amazon/B03a7SGOf.

A ordem em materials.items controla a posição no grid; mantenha pares próximos ao reordenar. Em desktop eles ficam lado a lado quando estão na mesma linha do grid; no celular os cards são empilhados.

O endereço que chegou truncado, https://link.amazo…, não foi incluído. Se a proprietária enviar a URL completa, cadastre-a como um novo item com id exclusivo.

### Imagens de produtos

Ao salvar um produto novo, o painel busca a foto no link da loja. Se a loja não fornecer uma foto utilizável, anexe um JPEG, PNG ou WebP de até 8 MB no campo **Foto do produto**. O painel grava o arquivo em `public/images/products/`, preenche o objeto `image` no catálogo e copia a foto para `dist/images/products/` durante a geração. O card e a página de compartilhamento usam a imagem do catálogo.

As imagens dos cards ficam limitadas por um quadro com altura máxima, mantendo a proporção inteira do produto. O selo da categoria ocupa uma faixa própria abaixo da imagem para não cobri-la.

O catálogo não exibe comparação ou preço de produto. O aviso de afiliados informa que o Studio pode receber comissão; valores, frete e disponibilidade devem ser consultados na loja.

## Galeria de fotos

A galeria contém cinco fotos, preservadas em public/images/ e descritas no campo gallery.images:

| Legenda | Arquivo |
| --- | --- |
| Demonstração de pintura | /images/workshop-demonstracao.jpg |
| Prática em grupo | /images/workshop-pratica-grupo.jpg |
| Turma reunida | /images/workshop-turma-reunida.jpg |
| Pintura de detalhes | /images/workshop-pintura-dragao.jpg |
| Aprendizado na prática | /images/workshop-sala-aula.jpg |

O carrossel oferece foto destacada, botões anterior/próxima nas laterais, miniaturas, legenda e contador. O título e a descrição ficam acima das imagens. Ao alterar a galeria, mantenha a versão de impressão coerente com a visualização normal.

## Preferências que devem ser mantidas

- Título principal: **Elden Dragon Studio**.
- Link do Instagram: [@eldendragonstudio](https://www.instagram.com/eldendragonstudio/).
- O CTA é **Inscrições** e acompanha a aba selecionada.
- Não mostrar comparação de preços de materiais.
- Não reintroduzir **“Miniaturas em destaque”**, **“NO STUDIO”** nem o texto **“Selecione a cidade. Toque no cartaz para ampliar”**.
- A impressão deve manter o carrossel visualmente próximo ao que aparece na página; revisar o diálogo de impressão do Chrome ao alterar regras @media print.
- Não publicar, configurar domínio, enviar para GitHub ou alterar DNS sem solicitação da proprietária.

## Executar e validar

Na pasta do projeto:

    npm ci
    npm run dev

Para gerar a versão estática:

    npm run build
    npm run preview

O comando npm run build verifica TypeScript e produz dist/. Última compilação registrada neste documento: **24/11/2026, sem erros**. Não foram feitas alterações de hospedagem neste registro.
