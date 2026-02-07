-- Core tables for McKinsey Consultant SaaS

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  industry text,
  status text not null default 'draft',
  current_step int not null default 1,
  theme_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists project_steps (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  step_number int not null,
  step_name text not null,
  ai_conversation jsonb not null default '[]',
  output_data jsonb not null default '{}',
  completed_at timestamptz,
  unique (project_id, step_number)
);

create table if not exists pages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  page_number int not null,
  title text not null,
  layout_type text not null,
  chart_type text not null,
  content_requirements jsonb not null default '{}',
  dependencies jsonb not null default '[]',
  search_queries jsonb not null default '[]',
  data_sources jsonb not null default '[]',
  generated_content jsonb not null default '{}',
  status text not null default 'pending'
);

create table if not exists api_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  project_id uuid references projects(id) on delete set null,
  step_number int,
  tokens_input int,
  tokens_output int,
  cost numeric,
  created_at timestamptz not null default now()
);

create table if not exists report_shares (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  slug text not null unique,
  access text not null default 'internal',
  password_hash text,
  created_at timestamptz not null default now()
);
