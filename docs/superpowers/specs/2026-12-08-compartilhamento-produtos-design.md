# Compartilhamento de produtos

O pedido é compartilhar produtos da landing page com abertura direta na loja vendedora, como no exemplo recebido. Os anexos são referências do comportamento desejado.

Cada card oferece Compartilhar, WhatsApp e Copiar link. O texto contém nome, loja, link individual e aviso de afiliado. Não há preços cadastrados, portanto não serão inventados preços ou descontos.

## Abordagem

Gerar uma página estática `/r/<id>/` por produto no build, com metadados Open Graph do próprio produto e redirecionamento imediato no navegador para a URL original. Sem JavaScript, usar atualização automática e link de compra de reserva. Os robôs podem ler os metadados sem executar React. A aparência final e o cache da prévia dependem do aplicativo de mensagens e precisam ser conferidos após publicação.

Compartilhar apenas a URL da loja seria mais simples, mas a prévia seria controlada pela loja. Uma função de servidor permitiria distinguir robôs e visitantes com redirecionamentos HTTP, porém acrescentaria infraestrutura. A geração estática é a decisão de implementação para aproveitar a hospedagem existente e a pasta dist já usada na publicação.

IDs são estáveis: editar o endereço de compra mantém o link compartilhável. IDs inexistentes devem mostrar página de link indisponível, não a landing page. URLs externas continuam HTTPS e sem credenciais. Títulos, atributos e scripts devem escapar conteúdo cadastrado.

## Aceite

- Os 42 produtos têm links individuais e ações de compartilhamento.
- Abrir o link leva à URL original, incluindo parâmetros de afiliado.
- HTML entregue contém nome, descrição e imagem do produto quando cadastrada.
- Falha de cópia oferece o endereço selecionável para cópia manual.
- Desenvolvimento e build têm o mesmo comportamento nas rotas individuais.
- Nenhuma publicação externa faz parte desta alteração local.

## Correção após teste da usuária

A captura recebida mostrou link `127.0.0.1`, que o WhatsApp não pode consultar, caracteres substitutos no lugar dos emojis e texto sem destaque. Compartilhamentos locais passam a usar o endereço público definido em `src/data/site.ts`; o card avisa que a nova versão precisa estar publicada. A mensagem usa título em negrito, loja, link isolado e aviso breve em itálico, sem emojis. O HTML identifica a URL pública com `og:url` e resolve caminhos de imagem relativos para endereços absolutos. Na consulta realizada, a rota pública de grama ainda não continha metadados individuais; a prévia real depende da publicação.
