# Registro — plano: docs/superpowers/plans/2026-11-24-landing-page.md

- Desenho revisado por agente independente: nada importante pendente.
- Refinamento recebido: Link de Materiais abaixo do curso, dez URLs únicas.
- Execução local escolhida para reaproveitar a base e minimizar dependências; sem publicação automática, conforme fluxo GitHub/Cloudflare indicado pela usuária.
- A pasta está vazia além da documentação e não é repositório: executar diretamente nela; não há branch ou worktree a isolar.
- Task 1 produz tipos e helpers usados por Task 2; interfaces revisadas no plano, sem conflito.
- Task 1: concluída. Configurações herdadas e dependências locais copiadas sem dados pessoais/Git. Testes de helpers observados em 0/10 e depois 10/10.
- Task 2: concluída. Workshop, cartaz integral e dez links únicos renderizados; destino Amazon preservado exatamente uma vez.
- Revisão independente: ajustes feitos em filtros de categorias vazias, título dos materiais inclusos, aviso Amazon, contraste, exposição das categorias a leitores de tela e validação de IDs.
- Testes de regressão da revisão observados em 10/15 e depois 15/15. O teste Amazon verifica a saída React real com exatamente um href original, sem afirmar associação específica.
- Decisão: manter categorias cadastradas mesmo vazias, para que possam ser selecionadas e mostrar o estado vazio. Custo: categorias novas podem aparecer antes de receber produtos; comportamento intencional para facilitar manutenção.
- Navegador: conferidos filtro Pincéis (1 resultado), combinação com busca sem resultados, restauração de todos os materiais (10) e busca Amazon (1 resultado com URL original). Cartaz carregado integralmente. Teclado mostra foco visível.
- Navegador: desktop e celular de 390 px sem transbordamento; detectado e corrigido min-width no body para viewport de 320 px.
- Revisão deixou aparência/teclado ao implementador: verificados no navegador; publicação externa continua fora desta entrega por indicação da usuária.
- Segunda turma recebida: Arena BG em São Paulo, 20/12/2026, 14h30–19h, R$ 180 (reserva R$ 70 até 12/12 e saldo R$ 110). Cartaz copiado integralmente.
- Galeria do topo alterada para seleção manual por cidade/data e abertura do cartaz integral, evitando empilhar duas artes grandes no topo.
- Regressões da segunda turma e galeria observadas em 15/17, corrigidas e verificadas em 17/17. Build final concluído sem erros.
- Conferência final no navegador: cartaz de São Paulo selecionado e carregado; duas turmas identificadas e dez links comerciais presentes. Viewport 320 px: clientWidth=305 e scrollWidth=305, sem rolagem horizontal. Viewport temporário restaurado.
- Task 3: concluída. README de manutenção/publicação, revisão e evidências de testes/build registrados. Prévia local disponibilizada em http://127.0.0.1:5173/ para revisão da usuária; publicação remota não realizada.
- Atualização solicitada: fotos das miniaturas no topo. Selecionadas três entre as seis novas imagens recebidas, conforme liberdade de escolha dada pela usuária: dragão completo, close da pintura e ferreiro de frente. Originais preservados, sem edição.
- Cartazes movidos para o campo poster de cada curso e exibidos ao lado das informações. Galeria do topo mantém seleção manual e ampliação. Testes 17/17 e novo build aprovados.
- Correção solicitada pela usuária: restaurar a versão anterior; usar dragão e ferreiro como exemplos/banners. Restaurados o topo com cartazes por cidade/data e o layout original dos cursos. Fotos aplicadas como dois banners de exemplos abaixo do topo, sem recorte. README e desenho alinhados à preferência final. Testes 17/17 e build aprovados após a alteração.
- Remoção solicitada: seção “Miniaturas em destaque” retirada por completo, incluindo banners, componente, configuração e estilos. Topo segue diretamente para cursos. Testes 17/17 e build aprovados.
- Nova solicitação: galeria em carrossel com cinco fotos de workshops. Adicionada após os cursos e antes dos materiais; fotos originais sem corte, seleção por miniaturas, controles Anterior/Próxima, teclado e gesto horizontal. Sem troca automática e sem novas dependências. Três testes de navegação observados em 17/20 e depois 20/20; build aprovado.
- QA do carrossel no navegador: Próxima mostra Foto 2 de 5; End mostra Foto 5 de 5; seta direita retorna à Foto 1 de 5; miniatura 3 mostra a turma reunida. Cinco fotos carregadas. Viewport 390 px: clientWidth=375 e scrollWidth=375, sem transbordamento; proporção preservada por contain. Viewport restaurado.
- Revisão independente encontrou foco da foto recortado pela moldura; corrigido com outline interno. Nenhum outro problema importante encontrado.
- Inscrições por aba: CTA do topo renomeado para Inscrições. Cartazes associados à turma por courseId, atualizando URL, data e local ao selecionar a cidade. Sorocaba usa o Google Forms enviado; São Paulo tem URL vazia, botão desabilitado e aviso em breve no topo e na turma. Validador aceita URL vazia e continua rejeitando URL inválida. Testes de regressão observados em 20/23 e depois 23/23; build aprovado.

# Registro — painel local de cursos (02/12/2026)

- A usuária aprovou a tela de administração exclusiva do modo local e a geração automática da pasta pronta para publicação ao salvar.
- Decisão: o painel é servido apenas pelo middleware Vite de desenvolvimento em loopback (`127.0.0.1`); a landing page não inclui link nem import de produção para ele. A API rejeita conexões de rede e origem não local.
- Implementado `/admin` com tabela de cidade, data, horário, edição e exclusão; formulário responsivo de banner, cidade, data, início/fim, local/endereço, valor total, reserva, prazo e inscrição opcional.
- Cadastro central continua em `src/data/studio.json`; banners recebidos são gravados em `public/images/courses/`. Cada alteração válida atualiza a prévia e prepara o build em pasta temporária; `dist/` só é trocada após uma compilação bem-sucedida.
- Ao excluir um curso, o cartaz associado também deixa de aparecer no topo. O último curso pode ser removido; novos cursos continuam criando conteúdo didático padrão.
- Publicação no GitHub/Cloudflare permanece manual, sem mudança de domínio ou DNS.
- Painel local aberto em `http://127.0.0.1:5173/admin`: a tabela mostrou Sorocaba e São Paulo; o formulário de novo curso exibiu os campos esperados. Nenhum curso foi criado, editado ou excluído durante a conferência visual.
- Verificação final: `npm run build` concluiu sem erros. Inspeção da pasta `dist/` encontrou os arquivos da landing page e nenhum marcador do painel ou API local. Nenhuma suíte de testes foi adicionada ou executada.
- Revisão final: auto-revisão do implementador; não foi usado subagente. Pontos críticos revistos: gravação local e origem/socket, limite e formato de banner, validação do cadastro, compilação temporária e ausência do painel no bundle publicado.
