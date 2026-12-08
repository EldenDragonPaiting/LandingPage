# Painel local de cursos — Elden Dragon Studio

**Data:** 02/12/2026  
**Status:** proposta revisada para aprovação

## Objetivo

Facilitar o cadastro, a edição e a remoção de workshops sem editar manualmente várias partes da landing page, mantendo a área administrativa disponível apenas durante a execução local do projeto.

## Como funciona hoje

A landing page é uma aplicação estática React, TypeScript e Vite. Os cursos, os cartazes do topo e os detalhes dos eventos já são carregados de `src/data/studio.json`. O build valida esse conteúdo e gera a versão estática usada na publicação.

## Decisões de desenho

- Criar uma tela de administração em `/admin`, sem adicionar um link para ela na landing page.
- Exibir a tela e registrar seus componentes somente no modo de desenvolvimento do Vite. A compilação de produção não incluirá a tela administrativa.
- Acrescentar ao servidor de desenvolvimento uma API local para ler e gravar `src/data/studio.json` e receber banners. A API aceitará conexões locais; o servidor Vite usará `127.0.0.1` por padrão.
- Guardar os banners enviados em `public/images/courses/` e registrar seu caminho junto ao curso.
- Persistir os dados no arquivo-fonte do projeto. Ao salvar, atualizar a prévia e executar automaticamente o build de produção, gerando `dist/` com a landing page atualizada e pronta para publicação.
- A tela informa quando os dados foram salvos e a nova versão de `dist/` foi gerada. Se o build falhar, informa que a fonte foi salva, mas que a versão de publicação precisa ser gerada novamente após corrigir o erro.
- O painel prepara os arquivos de publicação, mas não envia nada ao GitHub, Cloudflare ou domínio.
- Não alterar hospedagem, GitHub, Cloudflare, domínio ou DNS.

## Tela de administração

### Lista de cursos

Uma tabela com as colunas:

1. Cidade
2. Data do curso
3. Horário do curso
4. Ação **Editar os dados**
5. Ação **Excluir**

Um botão **Adicionar mais cursos** abre o formulário de cadastro.

### Formulário

Campos editáveis:

- Banner/cartaz do curso (arquivo de imagem).
- Cidade.
- Data do curso.
- Horário de início e término.
- Local e endereço.
- Valor total.
- Valor de reserva.
- Data limite para reservar a vaga.
- Link de inscrição, que pode ficar vazio enquanto não estiver disponível.

O formulário oferece **Salvar** e **Cancelar**. Para manter coerência com os detalhes que a página já exibe, a criação usa o conteúdo, os objetivos, os materiais inclusos e o aviso padrão do workshop cadastrado; a edição preserva esses campos.

Excluir pede confirmação. A exclusão remove o curso e a associação do cartaz no cadastro central.

## Atualização da landing page

Salvar um curso atualiza o cadastro central. Cada curso cadastrado aparece na seção de cursos e pode ter seu cartaz selecionado no topo. Editar reflete as mudanças nos mesmos lugares. Excluir remove o curso e seu cartaz das listagens. Os materiais e a galeria não são alterados.

## Limites e proteção

- A API só existe no servidor Vite de desenvolvimento e verifica que a solicitação veio da máquina local.
- O banner aceitará somente JPEG, PNG ou WebP e terá limite de tamanho definido na implementação.
- Os dados serão validados antes da gravação, incluindo datas, valores, links HTTPS e relação entre curso e cartaz.
- O build de produção será verificado para garantir que a tela e a API administrativa não estejam presentes.
- A tela local não exige login porque só será servida pelo processo de desenvolvimento local.

## Critérios de aceite

- As duas postagens atuais permanecem disponíveis na tabela ao abrir o painel local.
- É possível adicionar um curso com banner e vê-lo na prévia da landing page após salvar; o mesmo salvamento atualiza `dist/` para publicação.
- É possível editar data, horário, cidade/local, valores e inscrição, e ver os detalhes atualizados na landing page.
- É possível excluir um curso após confirmar; seu cartaz deixa de ser uma opção no topo.
- Uma inscrição vazia aparece como **Inscrições em breve**.
- `/admin` não exibe a tela administrativa na compilação de produção, e a API local não é emitida no build.
- Falhas de validação ou gravação informam o problema sem substituir o cadastro válido.
- A mensagem de sucesso só aparece depois que a geração da versão de produção termina sem erros.
