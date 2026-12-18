# Verificação de registo Google e email

## Correções
- Google e email/password estavam ativos; domínio de email ativo e fila saudável.
- Restabelecida a criação de perfil, cliente, paciente e carteira na criação de contas.
- Recuperação autenticada do próprio perfil em falta, sem permissões profissionais/administrativas.
- Nome, telefone, país validado e tipo guardados pelo servidor na criação.
- Retorno público `/auth/callback`, com processamento de sessão pelo cliente existente e navegação pelo router.
- Destinos externos, barras invertidas e variantes codificadas rejeitados.
- Confirmação de email continua obrigatória. Não foi desativada qualquer proteção.

## Verificações
- 10 testes: métodos permitidos, confirmação, destinos e mensagens; retorno autenticado, perfil indisponível e autorização cancelada.
- Navegador: formulário envia metadados e mostra confirmação pendente (resposta de signup simulada; não prova entrega de email).
- Conta temporária real criada com perfil e sessão: encaminhada à conclusão do registo.
- Google no domínio publicado abre a página real de seleção de conta. Consentimento pessoal não exercitado.
- Login por palavra-passe com credenciais inválidas: rejeição real e nova tentativa permitida.
- Configuração da senha da conta temporária foi recusada pela proteção de autenticação (HTTP 400). Login por palavra-passe bem-sucedido e confirmação recebida numa caixa de email não foram verificados.

## Revisão
- Corrigida a preservação dos metadados pelo trigger de criação.
- O alerta baseado num CHECK antigo de user_type não se aplica ao estado consultado: a tabela real profiles não contém esse CHECK e user_type não tem default. Não foi alterado o esquema legado nem recriada user_types.

## Validação pelo titular
Publicar as alterações e testar com a própria conta: Google até ao consentimento final, email até à receção/abertura da confirmação e entrada com palavra-passe.
