-- Topics: every problem has one, from a fixed list, so the index can be filtered by it.
-- Run after edit.sql. Applied 2026-12-11 in the Supabase SQL editor.
--
-- The list is fixed, not free tags: the filter stays short, and nobody has to
-- tidy up "math", "maths" and "Mathematics". To add a topic, add it to the
-- check below and to TOPICS in src/lib/types.ts.

alter table public.problems
  add column topic text not null default 'other'
  constraint problems_topic_check
  check (topic in ('math', 'physics', 'life', 'chemistry', 'earth', 'computing', 'society', 'other'));

-- The problems posted before topics existed.
update public.problems set topic = 'math' where id in (
  '72207b0d-0f4f-43c3-932b-c8621998e736',  -- math results credited to AI systems
  '6528b9d5-e75c-4fd8-ab9a-93fea76b8a17',  -- small Ramsey numbers
  'a6222391-2b58-4d3f-a02f-c05249e7184a'); -- Erdős problems
update public.problems set topic = 'life' where id = '89595f46-e96a-4ded-9737-28aa958191fc';    -- antibiotic candidates
update public.problems set topic = 'physics' where id = 'd9d8a98e-f4d7-4ce5-bac3-ef13d6e7ef9d'; -- trans-Neptunian objects

-- Posting sets the topic in the insert (the table grant covers the new column).
-- Editing goes through edit_problem(), which gains a topic argument. The body
-- is edit.sql's, plus the topic line in the last update. A call without topic
-- (a page loaded before this ran) leaves the topic as it was.
drop function public.edit_problem(uuid, text, text, integer, jsonb);

create function public.edit_problem(
  problem uuid, title text, description text, goal_cents integer, criteria jsonb, topic text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  p problems;
  item jsonb;
  v_cid uuid;
  v_body text;
  pos integer := 0;
  kept uuid[] := '{}';
  bodies text[] := '{}';
  old_bodies text[];
  old_ids uuid[];
  changed boolean;
begin
  if auth.uid() is null then raise exception 'Sign in to edit this problem.'; end if;
  select * into p from problems where id = problem for update;
  if p.id is null or p.owner <> auth.uid() then
    raise exception 'Only the person who posted this problem can edit it.';
  end if;
  if p.status = 'solved' then raise exception 'A solved problem can no longer be edited.'; end if;
  if jsonb_typeof(criteria) <> 'array' or jsonb_array_length(criteria) = 0 then
    raise exception 'Add at least one criterion, so everyone knows when it is solved.';
  end if;

  -- Validate and collect the new list.
  for item in select * from jsonb_array_elements(criteria) loop
    v_body := trim(coalesce(item ->> 'body', ''));
    if char_length(v_body) not between 1 and 300 then
      raise exception 'Each criterion needs 1 to 300 characters.';
    end if;
    v_cid := nullif(item ->> 'id', '')::uuid;
    if v_cid is not null then
      if not exists (select 1 from problem_criteria c where c.id = v_cid and c.problem_id = problem) then
        raise exception 'A criterion no longer exists. Reload the page and try again.';
      end if;
      if v_cid = any (kept) then raise exception 'A criterion appears twice.'; end if;
      kept := kept || v_cid;
    end if;
    bodies := bodies || v_body;
  end loop;

  -- Did the criteria change at all (wording, order, added, removed)?
  select coalesce(array_agg(c.body order by c.position), '{}'), coalesce(array_agg(c.id order by c.position), '{}')
    into old_bodies, old_ids
    from problem_criteria c where c.problem_id = problem;
  changed := old_bodies is distinct from bodies
    or old_ids is distinct from (select coalesce(array_agg(nullif(e ->> 'id', '')::uuid), '{}')
                                 from jsonb_array_elements(criteria) e);

  if changed then
    -- The waiting proposal cites evidence against the current criteria.
    if exists (select 1 from solution_proposals where problem_id = problem and status = 'proposed') then
      raise exception 'Someone has proposed this is solved. Confirm or turn down the proposal before changing the criteria.';
    end if;

    delete from problem_criteria c where c.problem_id = problem and not (c.id = any (kept));

    for item in select * from jsonb_array_elements(criteria) loop
      v_body := trim(item ->> 'body');
      v_cid := nullif(item ->> 'id', '')::uuid;
      if v_cid is null then
        insert into problem_criteria (problem_id, body, position) values (problem, v_body, pos);
      else
        -- Reworded: the evidence was cited for the old wording.
        if exists (select 1 from problem_criteria c where c.id = v_cid and c.body <> v_body) then
          delete from finding_criteria l where l.criterion_id = v_cid;
        end if;
        update problem_criteria c set body = v_body, position = pos where c.id = v_cid;
      end if;
      pos := pos + 1;
    end loop;
  end if;

  update problems
    set title = trim(edit_problem.title),
        description = trim(coalesce(edit_problem.description, '')),
        goal_cents = edit_problem.goal_cents,
        criteria = bodies,
        topic = coalesce(edit_problem.topic, problems.topic)
    where id = problem;
end $$;

revoke execute on function public.edit_problem(uuid, text, text, integer, jsonb, text) from public, anon;
grant execute on function public.edit_problem(uuid, text, text, integer, jsonb, text) to authenticated, service_role;

-- Tell the API about the new column and argument now, not on its next reload.
notify pgrst, 'reload schema';
