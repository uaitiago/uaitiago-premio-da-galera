# 🏆 Prêmio da Galera

**Seus amigos têm defeitos. Agora eles terão troféus.**

Votação secreta. Vergonha pública.

## MVP gratuito
Site responsivo de premiações entre amigos e familiares. Sem pagamentos, planos premium, cadastro tradicional ou API de WhatsApp. Prioridade: lançar antes do Réveillon de 2026.

## Fluxo
1. Criar evento com nome, prazo e modo de jogo.
2. Selecionar perguntas prontas ou personalizadas e cadastrar participantes.
3. Compartilhar o link único do grupo manualmente e guardar o link privado do organizador.
4. Votar em segredo, uma escolha por categoria, inclusive em si mesmo. Permitir pular e revisar até o encerramento.
5. Revelar resultados agregados após encerramento, com cerimônia simples e cards compartilháveis. Empates: vencedores conjuntos; sem votos: inconclusivo.

Proposta inicial: até 50 participantes por evento. Campanha de Réveillon: 31/12/2026 às 20h de Brasília como opção predefinida; outros eventos com prazo configurável. Limites e regras ajustáveis após testes.

## Modos
- Família: perguntas leves para todas as idades.
- Resenha: humor entre amigos.
- Sem Filtro: humor ácido sem exposição íntima ou discriminação.
- Retrospectiva 2026: especial de fim de ano.
- Personalizado: misturar e criar perguntas.

Começar com 15 perguntas originais por modo predefinido (60 no total), expansíveis para 100. Cada categoria tem pergunta, título de troféu e descrição engraçada. Permitir remover categorias antes de abrir votação.

## Identidade visual
Logotipo principal aprovado: troféu dourado, tipografia marcante e roxo escuro. Paleta #151024, #2B2140, #F9CE72, #FFFFFF, #C6BBD9. Montserrat e Poppins como sugestões. CTA: Começar a resenha.

## Arquitetura
Next.js, TypeScript, Tailwind CSS, Supabase/PostgreSQL e hospedagem compatível com o uso do projeto. Vercel é uma opção a validar conforme condições do plano. Não incluir integrações de pagamento ou mensagens automáticas no MVP.

## Segurança
Tokens aleatórios de alta entropia para organizador e convidados, armazenados como hashes, sessões seguras, autorização no servidor, RLS, unicidade de votos, prazo validado no servidor, limitação de requisições. Bloquear alteração de candidatos e categorias após abertura. Não expor votos individuais nem resultados parciais. Não exigir telefone. Minimizar dados, permitir exclusão do evento e evitar categorias abusivas. Não incluir segredos no GitHub.

## Implementação
- [x] Inicializar aplicação e catálogo
- [x] Criar banco local e migrations
- [x] Aplicar migrations no Supabase
- [ ] Implementar criação, convites e votação real entre dispositivos
- [x] Implementar resultados e compartilhamento
- [ ] Testar fluxo, segurança e responsividade
- [ ] Configurar hospedagem e publicar

## Futuro (fora do MVP)
Monetização, certificados PDF elaborados, notificações automáticas e modo de festa ao vivo. Não implementar agora.

## Execução local

Use Node.js 24.5 ou superior e npm. Execute `npm ci` e `npm run dev`. Abra http://localhost:3000 e escolha um modo. Para produção local, pare o servidor de desenvolvimento e execute `npm run build` e `npm start`.

- `src/app` contém a página inicial, estilos, navegação e rota /criar.
- `src/components/Editor.tsx` gerencia o formulário e um rascunho por perfil do navegador, salvo manualmente em localStorage. Use apelidos. Os dados ficam em texto claro e podem ser excluídos no editor. Alterações não salvas se perdem ao sair.
- `src/lib/catalog.ts` contém 15 categorias por modo predefinido. Personalizado permite combinar os quatro e adicionar perguntas.
- `src/lib/event.ts` valida a configuração local com 2 a 50 nomes distintos e horário de Brasília (UTC−3). O relógio local serve apenas ao rascunho.
### Verificação

Execute `npm test` para validar catálogo e regras. Com a aplicação na porta 3000, execute `npx playwright install chromium` e `node tests/browser.mjs`. Para usar Chromium instalado, defina CHROME_PATH com o caminho do executável. O teste verifica largura em 320, 390 e 1440 px, criação personalizada e recuperação após recarga.

## Banco de dados em desenvolvimento

A primeira migração em `supabase/migrations` cria o esquema privado `awards` com RLS sem políticas de acesso direto. Execute `npm test` para testar o SQL em PostgreSQL local em memória (PGlite). Os testes de interface são independentes e usam `npm run test:browser` com a aplicação em execução.

Eventos começam como rascunhos. Preencha participantes e categorias antes de atualizar opened_at. O banco usa o próprio relógio para abrir a votação e validar o prazo. Cada eleitor pode revisar o voto ou marcar a categoria como pulada. Apenas hashes de 32 bytes devem ser persistidos para convites e organizador.

### Convites e votos

Em desenvolvimento, defina `AWARDS_LOCAL=1` em `.env.local` antes de iniciar. O servidor aplica as migrações locais em `.awards/` (PGlite em disco, processo único). Use dados de teste e não execute servidores simultâneos no mesmo diretório. Sem banco configurado só há rascunhos. Para testar o fluxo completo na porta 3000, execute `npm run test:voting`. O teste de prazo aguarda a próxima virada de minuto.

Em /criar, guarde os dois links antes de sair. O link privado do organizador permite encerrar e excluir a sala. Envie o link do grupo somente à turma. Ele dá acesso à lista de nomes e, depois do encerramento, à cerimônia. Os links individuais das salas antigas continuam funcionando.

O primeiro acesso reserva o nome com um PIN de seis dígitos. O link não verifica identidade real. Quem entrar primeiro pode reservar outro nome. Não há recuperação do PIN. Cinco erros bloqueiam novas tentativas naquele nome por dez minutos. Cada participante deve guardar o PIN e usar o mesmo link do grupo para voltar. A credencial depende da chave do servidor, que deve permanecer estável durante a votação. O banco guarda hashes. Convites saem da URL após o acesso e os cookies de sessão são HttpOnly.

A seleção salva automaticamente. Os dois botões **Salvar** reenviam respostas pendentes e sincronizam com o servidor. Uma linha de voto com candidato nulo registra um pulo. A ausência de linha indica pergunta sem resposta. Pulos antigos não podem ser reconstruídos. O modo Personalizado aceita até 100 categorias, inclusive perguntas criadas pelo organizador. O atalho **Adicionar mais perguntas** mantém a seleção.

### Encerramento

O prazo de Brasília (mesmo horário de Goiânia) continua valendo. No painel do organizador, **Encerrar votação agora** solicita confirmação e antecipa o fim de forma definitiva. O banco preserva o prazo original, usa seu próprio relógio e aguarda votos em andamento antes de encerrar. Os convidados com a tela aberta podem tocar em **Atualizar** para ver a apuração. A exclusão é uma ação separada.

### Integração com Supabase

O projeto em São Paulo recebeu as cinco primeiras migrações em dois lotes. A migração group_ballots adiciona o acesso do grupo e os pulos persistentes. Não reaplique as mesmas migrações nesse projeto. Em um novo projeto Supabase, execute os arquivos SQL em ordem. A última migração configura o acesso via Data API com as funções dos papéis anon e authenticated do Supabase.

- Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, desative AWARDS_LOCAL e defina AWARDS_PREVIEW=1 somente para testes privados. Esse sinalizador controla textos e links de teste. A restrição de acesso depende do ambiente de hospedagem.
- Gere uma credencial aleatória de 32 bytes em hexadecimal para AWARDS_SERVER_KEY, exclusiva do servidor. Grave em awards.gateway_keys.digest apenas o SHA-256 dos caracteres UTF-8 da credencial, como bytea. Mantenha a credencial em um gerenciador de segredos. Não a inclua no Git nem em variáveis públicas.
- A rota /api/evento valida o pedido e chama a função awards_event usando a credencial adicional. A chave publicável sozinha não concede acesso aos dados. As tabelas privadas mantêm RLS sem políticas para o navegador. A função interna valida a autorização e retorna somente as escolhas do próprio eleitor ou a apuração depois do encerramento.
- Como alternativa, é possível usar DATABASE_URL com TLS verificado e permissões adequadas, sem AWARDS_SERVER_KEY. Cada ambiente usa apenas seu próprio banco. A troca de banco não transfere salas antigas.

Antes da publicação, validar concorrência e cookies HTTPS na hospedagem final e substituir o limite global por processo por controle distribuído. A prévia privada não permite convidados externos.

### Cerimônia e cards

Após o encerramento, cada pessoa pode revelar uma categoria por vez ou usar **Ver todos**. Quem já estiver com a votação aberta pode tocar em **Salvar** após o encerramento para carregar o resultado. A navegação pela cerimônia é independente em cada aparelho. A animação respeita a preferência de movimento reduzido do navegador.

**Baixar card** gera um PNG de 1080 × 1350 pixels no próprio aparelho. Em um empate, selecione um dos vencedores para gerar o card correspondente. Categorias sem votos ficam inconclusivas. O arquivo inclui o nome da premiação, o título do troféu, o nome escolhido e a quantidade de votos. Verifique esses dados antes de compartilhar. Em navegadores com suporte a arquivos pela Web Share API, **Compartilhar** abre as opções do aparelho.

O teste em `tests/voting.mjs` verifica revelação, dimensões do arquivo, empate, escolha do vencedor, resumo e categoria sem votos. Ele simula a API de compartilhamento e não envia arquivos a terceiros.  

### Hospedagem na Vercel

Para o uso pessoal e não comercial, confirme o plano Hobby gratuito. Use o preset Next.js e configure as variáveis do Supabase em produção. Mantenha AWARDS_SERVER_KEY como segredo e AWARDS_PREVIEW e AWARDS_LOCAL desativados. O arquivo .vercelignore exclui dados de teste locais e variáveis do ambiente. Use a URL de produção para gerar os convites. Preserve o domínio usado na criação enquanto houver salas ativas.
