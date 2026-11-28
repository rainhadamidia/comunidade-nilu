# PSI — Projeto de Sucesso Integrado · Fundação

## 1. Arquitetura sugerida
- App React (SPA) + Lovable Cloud (banco PostgreSQL com regras de acesso por linha, autenticação, armazenamento e funções no servidor).
- O PSI vive em `/psi/*`, ao lado do app Iluminnados existente, reaproveitando login e banco.
- Organização por módulos (`src/features/psi/<modulo>`): cada área tem seus componentes, consultas e regras isoladas.
- Regras de negócio sensíveis (pontuação, permissões, progresso) ficam no banco/funções, nunca só na tela.
- Leitura e escrita de dados via TanStack Query (cache, carregamento e erros padronizados).

## 2. Estrutura de pastas
```text
src/
  features/psi/
    config/navigation.ts      fonte única das 5 áreas
    components/               layout, logo, cabeçalho, progresso (compartilhados)
    mapa/ projeto/ acoes/ diario/ evolucao/   (criadas só na fase de cada uma)
    mentor/                   ambiente do mentor (fase própria)
  pages/psi/                  páginas finas que montam os módulos
docs/psi/                     planejamento e decisões
```

## 3. Design system
- Cores (tema `.theme-psi`): fundo preto #111111, texto branco, primária dourado #D6A42D, destaques amarelo #F2C94C e laranja #F28C28, cinzas neutros para cartões e bordas.
- Gradiente da marca (dourado → amarelo → laranja) reservado para progresso e conquistas.
- Tipografia Manrope; corpo mínimo 16px, títulos 30–48px.
- Cartões arredondados (16px), espaçamento generoso, animação de entrada suave.
- Classes: `psi-card`, `psi-card-interactive`, `psi-gradient-text`, `psi-gradient-bg`; cores Tailwind `psi-gold`, `psi-yellow`, `psi-orange`.

## 4. Banco de dados planejado (não implementado)
Reaproveita: `profiles`, `user_roles` (adicionar papel `mentor`), `pci_results` (base do Meu Mapa).
Futuro, uma tabela por fase:
- `psi_projects` / `psi_goals` — projeto e metas (já existe `psi_projects`; revisar na Fase 3)
- `psi_actions` — ações semanais ligadas às metas
- `psi_journal_entries` — diário de bordo (privado; mentor só vê se o participante permitir)
- `psi_mentor_assignments` — vínculo mentor ↔ participante
- Evolução calculada a partir das tabelas acima (sem tabela própria no início).

## 5. Plano por fases
1. Fundação visual e estrutural ✅ (Etapa 1: Dashboard ✅)
2. Meu Mapa ✅
3. Meu Projeto ✅


4. Minhas Ações
5. Diário de Bordo
6. Minha Evolução
7. Ambiente do Mentor
Cada fase começa só com autorização.

## 6. Layout inicial
Desktop: menu lateral fixo com logo e as 5 áreas. Celular: cabeçalho com logo e barra inferior com 5 ícones grandes.

## 7. Navegação
`/psi/mapa`, `/psi/projeto`, `/psi/acoes`, `/psi/diario`, `/psi/evolucao`. Mentor: `/mentor/*` (separado, protegido por papel).

## 8. Componentes reutilizáveis
Prontos: `PsiLayout`, `PsiLogo`, `PsiPageHeader`, `PsiProgress`.
Planejados: `PsiField` (campo com orientação + exemplo de preenchimento), `PsiNextStep` (qual é o próximo passo), `PsiEmptyState`, `PsiStatCard`, `PsiAchievement`, `PsiStepper`.

## 9. Tecnologias
React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, React Router, Lovable Cloud, Vitest.

## 10. Riscos técnicos
- Convivência com o app Iluminnados (tema escopado e rotas separadas mitigam).
- Tabela `psi_projects` já existente pode não servir ao novo modelo — revisar antes da Fase 3.
- Privacidade do diário e dos dados comportamentais (LGPD): acesso do mentor precisa de consentimento explícito.
- Permissões de mentor devem ficar no banco (`user_roles`), nunca na tela.
- Conteúdo comportamental não tem finalidade de diagnóstico clínico.
