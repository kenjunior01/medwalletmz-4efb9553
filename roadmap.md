# Trabalho: API NVIDIA e triagem avançada

- [x] Ligar a API NVIDIA ao projeto com credencial guardada com segurança.
- [x] Evoluir a triagem: recolha estruturada de sintomas, sinais de alarme, hipóteses prudentes e próximos passos seguros.
- [x] Migrar as restantes funções de IA para a mesma API, sem alterar mapas, pagamentos ou login.
- [x] Executar testes direcionados, verificar a compilação e testar a triagem local de emergência no ecrã móvel.
- [x] Publicar as funções e testar a chamada real à NVIDIA e a regra de emergência.

# Integrações selecionadas
- [x] Ligar Google Analytics, ElevenLabs, Google Calendar e Brevo.
- [ ] Remover marca na autorização Google/Apple (aguarda credenciais próprias; pergunta ignorada, manter login gerido).
- [ ] Ativar Google Analytics com consentimento e proteção de dados clínicos (configuração de recolha segura pendente).
- [x] Integrar leitura ElevenLabs na triagem e verificar áudio real (200, MP3 válido).
- [ ] Sincronizar consultas na agenda de cada médico (cliente ligado; falta configuração do retorno Google e implementação individual).
- [ ] Configurar lembretes Brevo (credencial recusada: API Key is not enabled; requer ativação na Brevo).
- [ ] Usar a agenda pessoal de cada médico; não enviar consultas à conta do proprietário.
- [ ] Manter login gerido sem botão Lovable; marca na autorização depende de credenciais próprias ainda não fornecidas.

# Segurança selecionada
- [x] Carregar os 56 alertas selecionados e agrupar por causa.
- [x] Corrigir e verificar 36 alertas de autenticação, aprovação profissional, informações privadas e códigos de voucher.
- [ ] Resolver 20 restantes: contas de demonstração, regras de prémios/planos e exposição intencional dos catálogos exigem confirmação contextual.

# Segurança: dez alertas selecionados
- [x] Bloquear prémios de doação e desafios sem atividade validada.
- [x] Validar respostas educativas e períodos gratuitos no servidor.
- [x] Restringir alterações de métricas às pessoas autorizadas.
- [x] Remover palavras-passe fixas dos exemplos; conta indiana inexistente confirmada.
- [x] Invalidar credenciais existentes do gestor nacional e cinco pacientes demo: seis palavras-passe invalidadas e rejeitadas no login, com redefinição solicitada.
- [x] Executar testes reais autenticados, verificar ecrãs e atualizar os oito alertas corrigidos.

# Segurança: catálogos e imagens médicas
- [x] Rever os doze alertas selecionados e distinguir dados públicos de documentos privados.
- [x] Tornar imagens médicas privadas e limitar leitura ao titular.
- [x] Testar isolamento de imagens e verificar catálogos públicos sem expor licenças.
- [x] Atualizar um alerta corrigido e nove catálogos intencionalmente públicos.
- [x] Invalidar credenciais do gestor nacional e cinco pacientes de demonstração: palavras-passe invalidadas, sessões encerradas e alertas atualizados.

# Correção de login e triagem NVIDIA
- [x] Manter apenas Google e email/palavra-passe; campos móveis verificados e Google abre a autenticação real no domínio publicado.
- [x] Diagnosticar e corrigir a resposta NVIDIA; ligação atualizada e avaliação real NVIDIA confirmada no formulário.
- [x] Corrigir os erros de carregamento indicados pela compilação; compilação e 19 testes aprovados.
- [ ] Confirmar conclusão do login com a conta pessoal do utilizador: Google abre corretamente, mas consentimento final exige a própria conta; login por palavra-passe não testado até ao fim porque a conta temporária exige reautenticação para definir uma senha.

# Contexto regional na triagem
- [x] Acrescentar contexto Google opcional com consentimento, localização aproximada e autenticação.
- [x] Integrar clima, qualidade do ar e pólen como contexto secundário, com fontes, datas e indisponibilidade explícita.
- [x] Mostrar os dados considerados nos resultados e preservar a resposta imediata de emergência.
- [x] Executar testes de validação/privacidade e verificar ecrãs; função atualizada publicada. Corrigida a consistência do resumo e prazo de atendimento quando a prioridade clínica é elevada.
- [ ] Validar serviços Google no domínio autorizado (verificação ao vivo indisponível no ambiente de testes).

# Instituições do Reino Unido
- [x] Criar diretório por localidade com informação Google consultada sob pedido, sem copiar o catálogo Google.
- [x] Importar 54.547 registos de sete fontes oficiais licenciadas, mantendo códigos, origem e cobertura explícitas.
- [x] Integrar navegação, verificar hospital real no computador/telemóvel e ações por sessão; 13 testes e importação real aprovados.
- [ ] Confirmar pesquisa/detalhes Google no domínio autorizado: verificação ao vivo indisponível no ambiente de testes.

# Registo Google e email
- [x] Confirmar métodos ativos, emails e endereços de retorno.
- [x] Restaurar criação automática e recuperação segura do próprio perfil.
- [x] Corrigir o retorno de autenticação e preservar o destino de registo.
- [x] Verificar formulário com confirmação simulada, retorno cancelado, perfil de conta temporária e abertura real do Google.
- [ ] Confirmar consentimento Google, chegada do email e entrada por palavra-passe com a conta pessoal do utilizador (exige interação do titular; alteração da senha temporária recusada pela proteção de autenticação).

# Entrada Google, hospitais e informação Google
- [x] Corrigir a leitura de hospitais/laboratórios nas listas e nos detalhes, sem esconder os registos antigos, e corrigir leitura pública sem erro de permissão.
- [x] Diagnosticar o erro após escolher a conta Google e distinguir motivos do retorno de autenticação com código visível.
- [x] Disponibilizar contactos, horários, fotos, avaliações, pesquisa por proximidade e percursos Google sob pedido autenticado (`healthcare-places`).
- [ ] Confirmar na pré-visualização do utilizador a pesquisa Google ao vivo e o código exato caso o login Google volte a falhar.

# Nove alertas de Project monitoring
- [x] Confirmar o registo sem país: a proteção já existe no servidor; alerta desatualizado.
- [x] Corrigir estilos partilhados, destinos de gestores, reenvio de email e permissões públicas sem abrir a função de papéis aos visitantes.
- [x] Recuperar países escolhidos e preservar formulários na renovação da sessão.
- [x] Concluir moradas legíveis e sugestões sob pedido; 20 testes passaram, filtros e moradas manuais verificados com sessão real, revisão sem alertas graves.
- [ ] Confirmar sugestões e localização Google na pré-visualização do utilizador (chamadas Google ao vivo não suportadas neste ambiente).
- [x] Manter Inter e atualizar a preferência confirmada pelo utilizador.
