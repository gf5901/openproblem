-- REQ-4: a person can take back their own verdict on a finding.
-- Applied 2026-12-10 in the Supabase SQL editor.

create policy "retract verdict" on public.verifications for delete to authenticated using (user_id = auth.uid());
grant delete on public.verifications to authenticated;
