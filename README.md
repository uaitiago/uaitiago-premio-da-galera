# 🏆 Prêmio da Galera

**Seus amigos têm defeitos. Agora eles terão troféus.**

Votação secreta. Vergonha pública.

## MVP gratuito
Site responsivo de premiações entre amigos e familiares. Sem pagamentos, planos premium, cadastro tradicional ou API de WhatsApp. Prioridade: lançar antes do Réveillon de 2026.

## Fluxo
1. Criar evento com nome, prazo e modo de jogo.
2. Selecionar perguntas prontas ou personalizadas e cadastrar participantes.
3. Compartilhar convites individuais pelo WhatsApp, manualmente.
4. Votar em segredo, uma escolha por categoria, inclusive em si mesmo. Permitir pular e revisar até o prazo.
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
- [ ] Aplicar migrations no Supabase
- [ ] Implementar criação, convites e votação real entre dispositivos
- [ ] Implementar resultados e compartilhamento
- [ ] Testar fluxo, segurança e responsividade
- [ ] Configurar hospedagem e publicar

## Futuro (fora do MVP)
Monetização, certificados PDF elaborados, notificações automáticas e modo de festa ao vivo. Não implementar agora.

## Execução local

Use Node.js 24 e npm. Execute `npm ci` e `npm run dev`. Abra http://localhost:3000 e escolha um modo. Para produção local, pare o servidor de desenvolvimento e execute `npm run build` e `npm start`.

- `src/app` contém a página inicial, estilos, navegação e rota /criar.
- `src/components/Editor.tsx` gerencia o formulário e um rascunho por perfil do navegador, salvo manualmente em localStorage. Use apelidos. Os dados ficam em texto claro e podem ser excluídos no editor. Alterações não salvas se perdem ao sair.
- `src/lib/catalog.ts` contém 15 categorias por modo predefinido. Personalizado permite combinar os quatro e adicionar perguntas.
- `src/lib/event.ts` valida a configuração local com 2 a 50 nomes distintos e horário de Brasília (UTC−3). O relógio local serve apenas ao rascunho.
### Verificação

Execute `npm test` para validar catálogo e regras. Com a aplicação na porta 3000, execute `npx playwright install chromium` e `node tests/browser.mjs`. Para usar Chromium instalado, defina CHROME_PATH com o caminho do executável. O teste verifica largura em 320, 390 e 1440 px, criação personalizada e recuperação após recarga.

## Banco de dados em desenvolvimento

A primeira migração em `supabase/migrations` cria o esquema privado `awards` com RLS sem políticas de acesso direto. Execute `npm test` para testar o SQL em PostgreSQL local em memória (PGlite). Os testes de interface são independentes e usam `npm run test:browser` com a aplicação em execução.

Eventos começam como rascunhos. Preencha participantes e categorias antes de atualizar opened_at. O banco usa o próprio relógio para abrir a votação e validar o prazo. Cada eleitor pode revisar o voto ou apagar a escolha para pular. Apenas hashes de 32 bytes devem ser persistidos para convites e organizador.

### Convites e votos

Em desenvolvimento, defina `AWARDS_LOCAL=1` em `.env.local` antes de iniciar. O servidor aplica as duas migrações em `.awards/` (PGlite em disco, processo único). Use dados de teste e não execute servidores simultâneos no mesmo diretório. Sem banco configurado só há rascunhos. Para testar o fluxo completo na porta 3000, execute `npm run test:voting`. O teste de prazo aguarda a próxima virada de minuto.

Em /criar, abrir a votação grava o evento e gera links individuais exibidos uma vez. Guarde o link do organizador para ver o resultado e excluir o evento. O convite funciona como uma senha. Quem o copiar poderá ver e alterar o voto daquela pessoa até o prazo. O token vem no fragmento, sai da barra após validação e fica em cookie HttpOnly de sessão. O banco armazena apenas hashes. O servidor identifica o eleitor pelo convite. A segunda migração permite votar em si mesmo. Atualize a votação após o prazo para ver os vencedores conjuntos ou as categorias sem votos.

### Integração pendente

Aplique os arquivos de supabase/migrations em ordem no PostgreSQL do projeto. Configure DATABASE_URL apenas no servidor, com TLS verificado e acesso ao esquema privado por uma função de banco autorizada para RLS. Desative AWARDS_LOCAL. A API em /api/evento usa pg diretamente, sem expor credenciais ao navegador. A fábrica do cliente Supabase público não participa desse fluxo.

Antes da publicação, validar acesso ao banco remoto, concorrência e cookies em HTTPS, substituir o limite global por processo por controle distribuído e testar a hospedagem. A prévia privada não permite convidados externos. Cards compartilháveis e cerimônia visual continuam pendentes.
