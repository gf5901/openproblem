-- Paid pledges are a public record of where money came from and went; they outlive accounts.
-- Deleting an account now unlinks its pledges and problems instead of deleting them.

alter table public.pledges alter column user_id drop not null;
alter table public.pledges drop constraint pledges_user_id_fkey,
  add constraint pledges_user_id_fkey foreign key (user_id) references auth.users (id) on delete set null;

-- A problem holds its pledges, runs and findings; it stays (without an owner) when its poster's account goes.
alter table public.problems alter column owner drop not null;
alter table public.problems drop constraint problems_owner_fkey,
  add constraint problems_owner_fkey foreign key (owner) references auth.users (id) on delete set null;

-- A problem with pledges can't be deleted outright: close it instead, and refund through Stripe.
alter table public.pledges drop constraint pledges_problem_id_fkey,
  add constraint pledges_problem_id_fkey foreign key (problem_id) references public.problems (id) on delete restrict;
