# Diagnóstico e plano de limpeza — PSI

Nada foi apagado. Esta é a lista exata do que existe e do que proponho remover.

## A. Versão antiga (app "Iluminnados") — remover

**Telas:** Início/Dashboard, Mapa de Desafios, Desafios Anuais, Praça (comunidade), Feed, Ranking, Espaço Seguro, Conteúdos, Autocuidado, Personalidades, Perfil, Admin, Premium, Diagnóstico, Meu Projeto antigo e Novo Projeto antigo.
**Partes de suporte:** menu e layout antigos, aviso de pontos, presença "online", dados de demonstração, cálculo de pontos, desafios anuais, diagnóstico antigo (com PDF), modelos de tarefas semanais antigos.
**Estilo:** tema escuro com neon do app antigo.
**Memórias do projeto:** 9 anotações sobre o app antigo (pontos, autocuidado, desafios, espaço seguro, personalidades, admin, etc.).

**Banco de dados — tabelas antigas:**
| Tabela | Uso antigo | Registros |
|---|---|---|
| posts | Feed / Espaço Seguro | 0 |
| conteudos | Dicas de livros, filmes… | 0 |
| stages, stage_challenges | Etapas e desafios | 0 |
| user_stage_progress, user_challenge_progress | Progresso nos desafios | 5 + 5 |
| personality_notes | Relatos de personalidades | 0 |
| pci_results | Diagnóstico antigo | 1 |
| psi_weeks, psi_tasks, psi_checkins | Semanas/tarefas do projeto antigo | 4 + 18 + 0 |

**Funções/automações antigas:** pontos (award_points), conclusão de desafios, início de progresso nos desafios, leitura do feed e da lista pública de membros. No cadastro, a automação hoje também cria o progresso de desafios — ela seria simplificada.
**Colunas antigas em perfis:** pontos e plano (grátis/premium).
**Tempo real:** feed e conteúdos.

## B. O PSI construído nas Etapas 0–6 desta conversa

Fica em `/psi`: painel, Meu Mapa, Meu Projeto, Minhas Ações, Diário de Bordo e Minha Evolução, com as próprias tabelas (mapas, projetos, ações, diário, padrões, indicadores). Parte das tabelas do projeto foi criada antes e ampliada depois.
**Decisão sua:** manter como base da nova construção, ou apagar também e refazer do zero pela Etapa 0.

## C. Preservar (técnico, sem regras antigas)

- Conexão com o Lovable Cloud (banco, login, chaves de ambiente).
- Login por e-mail e senha com confirmação e proteção contra senhas vazadas.
- Tabela de perfis (só nome, e-mail, avatar) e tabela de papéis (admin/mentor), para o futuro ambiente do mentor.
- Biblioteca de componentes visuais básicos (botões, campos, janelas) e a fonte/tema do PSI.

## D. O que precisa da sua aprovação (irreversível)

1. Apagar as tabelas antigas da seção A e seus dados.
2. Apagar as funções antigas e simplificar a automação de cadastro.
3. Remover as colunas de pontos e plano dos perfis.
4. Apagar as telas e arquivos antigos e as memórias do app antigo.
5. Se você escolher: apagar também o PSI atual (seção B) e seus dados.
6. Contas de usuários já cadastradas **não** serão apagadas, a menos que você peça.

## E. Plano seguro

1. Você aprova a lista (e decide a seção B).
2. Removo telas, menus e arquivos antigos; o endereço inicial passa a abrir o PSI e o login ganha a identidade PSI.
3. Removo, no banco, só o que foi aprovado; confiro que login e cadastro continuam funcionando.
4. Atualizo as regras do projeto: o PSI passa a ser o único produto.
5. Começo pela Etapa 0 (ou valido a Etapa 0 existente, conforme sua decisão).
