# Project rules

- PSI is the only product: `/` redirects to `/psi`, code lives in `src/features/psi/` + `src/pages/psi/`; the old Iluminnados app was removed in the reset — never reintroduce it.
- PSI tokens (black/white/gold/yellow/orange) are the root theme in src/index.css (`.theme-psi` kept as alias for dialogs); components use semantic tokens only.
- PSI participant navigation has a single source: `src/features/psi/config/navigation.ts` — sidebar, bottom bar and pages read from it, so areas are never duplicated.
- PSI pages render inside `PsiLayout` via a parent `<Route>` with `<Outlet />` — one shell for all areas.
- PSI dashboard is the `/psi` index route; its sample data lives only in `src/features/psi/dashboard/demoData.ts` so real data can replace it in one place.
- Meu Mapa: questions/help text in `src/features/psi/mapa/content.ts`, scoring/SWOT/GUT in `engine.ts` (tested); one `psi_maps` row per user, autosaved — keeps content editable without touching logic.
- Meu Projeto (`/psi/projeto`): wizard answers in `psi_projects.details`, milestones/indicators/PEST in `planning` (jsonb, autosaved), actions in `psi_project_actions`; rules in `projeto/engine.ts` (tested). Methodologies are expressed as plain questions, never by name in the UI.
- PSI functional modules are built one phase at a time only after the user authorizes each phase — see docs/psi/fundacao.md.
- Legacy tables (posts, conteudos, stages…, pci_results, psi_weeks/tasks/checkins) and profiles.points/plan are marked DEPRECATED; app code must not use them — dropped once breaking migrations are allowed.
- Minhas Ações (`/psi/acoes`): tasks are rows of `psi_project_actions` (status/origem/resultado columns); a DB trigger keeps `feita` in sync with `status` and sets `origem` ('mentor' when created by someone else, e.g. an admin). View/PDCA rules in `acoes/engine.ts` (tested); learnings in `psi_projects.planning.aprendizados` — one action table shared by Meu Projeto and Minhas Ações.
- Diário de Bordo (`/psi/diario`): one `psi_journal_entries` row per user per day (upsert on user_id,dia, autosaved); questions/behaviours in `diario/content.ts`; pattern hypotheses are fixed rules with evidence in `diario/patterns.ts` (tested), user validation in `psi_pattern_feedback` — keeps a future AI layer swappable behind the same Pattern shape.
- Minha Evolução (`/psi/evolucao`): custom indicators in `psi_indicators` + history in `psi_indicator_records`; progress/trend/consistency/cycle rules in `evolucao/engine.ts` (tested). PDCA cycles are derived (each learning closes one), not stored. Legacy `planning.indicadores` in Meu Projeto is untouched.

- Ambiente do Mentor (`/mentor`, `MentorLayout`, role `mentor` in user_roles): access only via `psi_mentor_links` with status 'ativo' set by the participant (diary only if `compartilha_diario`); RLS uses `mentor_participant_ids()`. Sessions (`psi_mentor_sessions`) are shared with the participant; `psi_mentor_notes` are mentor-only. Alerts/briefing rules in `mentor/engine.ts` (tested), Briefing shape has `fonte` so a future AI can fill it — privacy enforced in the DB, not the UI.
