# Atualização da votação do Prêmio da Galera

Atualize o aplicativo existente em Next.js, TypeScript, Tailwind e Supabase. Preserve as salas, os convites e os votos anteriores. Use a identidade visual do README e priorize celulares.

- No questionário, mantenha o nome escolhido e a marca de seleção visíveis com fundo dourado #F9CE72 e texto roxo #151024, inclusive no Safari durante o salvamento. Use aria-pressed e contraste suficiente.
- Distinga pergunta sem resposta, voto e pulo. Mantenha “Pular ✓” marcado depois de recarregar e ao entrar novamente. Escolher um nome substitui o pulo. Não conte pulos nos resultados.
- Mantenha salvamento automático e mostre “Salvar” no topo fixo e ao fim do questionário. Reenvie alterações pendentes e confirme apenas após sucesso no servidor. Preserve o botão de atualização do organizador.
- Exiba o limite de 100 perguntas e um atalho para ampliar a seleção de 15 perguntas pelo modo Personalizado sem perder as que já foram escolhidas.
- Nas novas premiações, gere um link privado do organizador e um link único do grupo. Peça nome e PIN pessoal de seis dígitos no primeiro acesso. Proteja acessos seguintes, limite tentativas e informe o risco de alguém reservar um nome antes do dono. Não exponha PINs, tokens privados ou votos de terceiros. Permita o autovoto e a revisão até o encerramento.
- Preserve as regras de encerramento, empates e categorias inconclusivas. Teste com sessões isoladas, PIN incorreto, mudanças de escolha, recarga, links antigos e telas estreitas. Documente as alterações e confirme o funcionamento em produção.
