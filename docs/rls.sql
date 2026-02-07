-- Enable RLS and basic policies

alter table projects enable row level security;
alter table project_steps enable row level security;
alter table pages enable row level security;
alter table api_usage enable row level security;

-- Projects: owner only
create policy "projects_owner_select" on projects
for select using (auth.uid() = user_id);

create policy "projects_owner_insert" on projects
for insert with check (auth.uid() = user_id);

create policy "projects_owner_update" on projects
for update using (auth.uid() = user_id);

create policy "projects_owner_delete" on projects
for delete using (auth.uid() = user_id);

-- Steps: owner only (via project)
create policy "steps_owner_select" on project_steps
for select using (
  exists (select 1 from projects p where p.id = project_steps.project_id and p.user_id = auth.uid())
);

create policy "steps_owner_write" on project_steps
for all using (
  exists (select 1 from projects p where p.id = project_steps.project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from projects p where p.id = project_steps.project_id and p.user_id = auth.uid())
);

-- Pages: owner only (via project)
create policy "pages_owner_select" on pages
for select using (
  exists (select 1 from projects p where p.id = pages.project_id and p.user_id = auth.uid())
);

create policy "pages_owner_write" on pages
for all using (
  exists (select 1 from projects p where p.id = pages.project_id and p.user_id = auth.uid())
) with check (
  exists (select 1 from projects p where p.id = pages.project_id and p.user_id = auth.uid())
);

-- API usage: owner only
create policy "usage_owner_select" on api_usage
for select using (auth.uid() = user_id);

create policy "usage_owner_insert" on api_usage
for insert with check (auth.uid() = user_id);
