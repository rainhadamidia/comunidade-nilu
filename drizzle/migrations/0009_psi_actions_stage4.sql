ALTER TABLE public.psi_project_actions
  ADD COLUMN status text NOT NULL DEFAULT 'nao_iniciada',
  ADD COLUMN data_inicio date,
  ADD COLUMN bloqueio text,
  ADD COLUMN origem text NOT NULL DEFAULT 'participante',
  ADD COLUMN created_by uuid,
  ADD COLUMN resultado text,
  ADD COLUMN comentario text,
  ADD COLUMN evidencia text,
  ADD COLUMN motivo_nao text,
  ADD COLUMN status_changed_at timestamptz;

UPDATE public.psi_project_actions SET status = 'concluida' WHERE feita;

ALTER TABLE public.psi_project_actions
  ADD CONSTRAINT psi_actions_status_chk CHECK (status IN ('nao_iniciada','em_andamento','concluida','parcial','nao_realizada','bloqueada')),
  ADD CONSTRAINT psi_actions_origem_chk CHECK (origem IN ('participante','mentor'));

CREATE OR REPLACE FUNCTION public.psi_actions_sync()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := coalesce(auth.uid(), NEW.created_by);
    NEW.origem := CASE WHEN NEW.created_by IS NOT NULL AND NEW.created_by <> NEW.user_id THEN 'mentor' ELSE 'participante' END;
  ELSE
    NEW.origem := OLD.origem; NEW.created_by := OLD.created_by;
    IF NEW.feita IS DISTINCT FROM OLD.feita AND NEW.status IS NOT DISTINCT FROM OLD.status THEN
      NEW.status := CASE WHEN NEW.feita THEN 'concluida' ELSE 'nao_iniciada' END;
    END IF;
  END IF;
  NEW.feita := NEW.status = 'concluida';
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN NEW.status_changed_at := now(); END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER psi_actions_sync BEFORE INSERT OR UPDATE ON public.psi_project_actions
FOR EACH ROW EXECUTE FUNCTION public.psi_actions_sync();

DROP POLICY "Owners insert actions" ON public.psi_project_actions;
CREATE POLICY "Owners and mentors insert actions" ON public.psi_project_actions FOR INSERT TO authenticated
WITH CHECK (
  ((select auth.uid()) = user_id AND project_id IN (SELECT id FROM public.psi_projects WHERE user_id = (select auth.uid())))
  OR ((select public.has_role((select auth.uid()), 'admin')) AND project_id IN (SELECT id FROM public.psi_projects p WHERE p.user_id = psi_project_actions.user_id))
);

CREATE INDEX IF NOT EXISTS psi_project_actions_user_idx ON public.psi_project_actions (user_id, prazo);