GRANT SELECT, INSERT, UPDATE, DELETE ON public.pci_results, public.psi_projects, public.psi_weeks, public.psi_tasks, public.psi_checkins, public.personality_notes TO authenticated;
GRANT ALL ON public.pci_results, public.psi_projects, public.psi_weeks, public.psi_tasks, public.psi_checkins, public.personality_notes TO service_role;
REVOKE EXECUTE ON FUNCTION public.award_points(uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.award_points(uuid, integer) TO authenticated, service_role;
CREATE INDEX idx_psi_checkins_task ON public.psi_checkins(task_id);
CREATE INDEX idx_psi_projects_pci ON public.psi_projects(pci_result_id);