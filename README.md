# 🏆 Prêmio da Galera

**Seus amigos têm defeitos. Agora eles terão troféus.**

Votação secreta. Vergonha pública.

## Produto
Plataforma brasileira de premiações divertidas entre amigos, responsiva para celular e computador, inspirada na simplicidade do Cravada e no humor de jogos de festa. Identidade própria: troféu dourado, roxo escuro e estética de premiação.

## Regras e fluxo
- Organizador cria evento, escolhe categorias prontas ou personalizadas e compartilha convite pelo WhatsApp.
- Participantes entram com nome e identificação simplificada. Proposta: lista de convidados aprovada antes da votação, para garantir que todos possam receber votos.
- Um voto por participante por categoria; proposta: permitir abstenção, impedir voto em si mesmo e permitir revisão até o encerramento.
- Votos individuais privados; resultados agregados somente após o prazo. Empates geram vencedores conjuntos.
- Campanha inaugural: 31/12/2026 às 20h, horário de Brasília. Eventos permanentes com data configurável.
- Gratuito: até 10 participantes, resultado disponível ao organizador e compartilhável via WhatsApp.
- Premium: R$ 9,90 por evento, mais de 10 participantes (limite a definir), certificados PDF/imagem e distribuição dos resultados aos participantes que autorizarem notificações.

## Catálogo
Meta inicial: 100 perguntas originais em seis pacotes temáticos. Exemplos: quem chega mais atrasado, quem ri de tudo, quem cairia em um golpe, quem sobreviveria ao apocalipse, quem passaria vergonha em público. Evitar categorias discriminatórias e exposição de informações sensíveis; permitir denúncia e remoção.

## Arquitetura proposta
Next.js, TypeScript, Tailwind CSS, Supabase/PostgreSQL, Vercel, Mercado Pago e WhatsApp Cloud API. Integrações externas ainda não configuradas. Verificar custos e condições comerciais antes do lançamento.

## Segurança e privacidade
Autorização no servidor, políticas RLS, convites aleatórios, restrições de unicidade dos votos, validação do prazo no servidor, controle de abuso, consentimento para notificações, minimização de dados pessoais e exclusão de eventos. Não expor telefones ou chaves privadas. Confirmar pagamentos via webhook autenticado e idempotente. Não tratar número digitado como identidade verificada.

## Roadmap
- [ ] Inicializar aplicação e identidade visual
- [ ] Criar catálogo de categorias
- [ ] Implementar criação de eventos e convites
- [ ] Implementar identificação e votação
- [ ] Implementar encerramento e resultados
- [ ] Integrar pagamento e certificados
- [ ] Integrar notificações com consentimento
- [ ] Testar segurança, acessibilidade e responsividade
- [ ] Publicar

## Escopo inicial
Priorizar o fluxo gratuito completo antes de ativar pagamentos e mensagens automáticas. Não simular integrações como se estivessem operacionais. As propostas de regras e limites ainda devem ser validadas pelo proprietário.
