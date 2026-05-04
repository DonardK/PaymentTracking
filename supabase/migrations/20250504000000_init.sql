-- Apartment payment tracking schema (Prizren)

create extension if not exists "pgcrypto";

-- Projects (residence / building)
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz default now()
);

-- Contracts (clients)
create table public.contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  client_name text not null,
  contract_number text,
  total_price numeric(12, 2),
  notes text,
  created_at timestamptz default now()
);

create index contracts_project_id_idx on public.contracts (project_id);

-- Past payments received
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  amount numeric(12, 2) not null,
  payment_method text not null,
  payment_date date,
  notes text,
  created_at timestamptz default now(),
  constraint payments_method_chk check (
    payment_method in ('PCB', 'NLB', 'BKT', 'KESH', 'KOMPENZIM')
  )
);

create index payments_contract_id_idx on public.payments (contract_id);
create index payments_method_idx on public.payments (payment_method);

-- Future installments
create table public.installments (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references public.contracts (id) on delete cascade,
  amount_expected numeric(12, 2) not null,
  trigger_event text,
  due_date date,
  status text not null default 'PENDING',
  notes text,
  created_at timestamptz default now(),
  constraint installments_status_chk check (status in ('PENDING', 'PAID'))
);

create index installments_contract_id_idx on public.installments (contract_id);
create index installments_status_idx on public.installments (status);

-- Seed projects (names trimmed as in app)
insert into public.projects (name)
values
  ('TARA RESIDENCE'),
  ('TIANI RESIDENCE'),
  ('BANESAT TARA'),
  ('BANESAT TIANI')
on conflict (name) do nothing;

-- RLS
alter table public.projects enable row level security;
alter table public.contracts enable row level security;
alter table public.payments enable row level security;
alter table public.installments enable row level security;

-- Single-user / family app: any authenticated Supabase user has full CRUD
create policy "projects_authenticated_all" on public.projects
  for all to authenticated
  using (true)
  with check (true);

create policy "contracts_authenticated_all" on public.contracts
  for all to authenticated
  using (true)
  with check (true);

create policy "payments_authenticated_all" on public.payments
  for all to authenticated
  using (true)
  with check (true);

create policy "installments_authenticated_all" on public.installments
  for all to authenticated
  using (true)
  with check (true);
