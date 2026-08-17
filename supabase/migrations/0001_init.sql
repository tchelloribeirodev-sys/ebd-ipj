-- =========================================================
-- Escola Dominical - Sistema de Presença
-- Migration inicial: tabelas, funções auxiliares e RLS
-- =========================================================

-- Extensão para gerar UUIDs
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------
-- profiles: dados de cada usuário autenticado (admin/professor)
-- ---------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('admin', 'teacher')) default 'teacher',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- classes: as turmas/salas da escola dominical
-- ---------------------------------------------------------
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- class_teachers: quais professores têm acesso a qual turma
-- ---------------------------------------------------------
create table public.class_teachers (
  class_id uuid not null references public.classes(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  primary key (class_id, teacher_id)
);

-- ---------------------------------------------------------
-- students: alunos, cada um vinculado a uma turma
-- ---------------------------------------------------------
create table public.students (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  class_id uuid references public.classes(id) on delete set null,
  birth_date date,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------
-- attendance: um registro por aluno por data
-- ---------------------------------------------------------
create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  date date not null,
  present boolean not null,
  recorded_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (student_id, date)
);

create index attendance_class_date_idx on public.attendance (class_id, date);
create index students_class_idx on public.students (class_id);

-- ---------------------------------------------------------
-- Funções auxiliares (usadas nas políticas de RLS)
-- ---------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.teaches_class(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.class_teachers
    where class_id = cid and teacher_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------
-- Trigger: cria automaticamente o profile quando um usuário
-- aceita o convite e é criado em auth.users
-- ---------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Professor(a)'),
    coalesce(new.raw_user_meta_data->>'role', 'teacher')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.class_teachers enable row level security;
alter table public.students enable row level security;
alter table public.attendance enable row level security;

-- profiles
create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_or_admin" on public.profiles
  for update using (id = auth.uid() or public.is_admin());

create policy "profiles_admin_write" on public.profiles
  for insert with check (public.is_admin());

create policy "profiles_admin_delete" on public.profiles
  for delete using (public.is_admin());

-- classes
create policy "classes_select" on public.classes
  for select using (public.is_admin() or public.teaches_class(id));

create policy "classes_admin_write" on public.classes
  for insert with check (public.is_admin());

create policy "classes_admin_update" on public.classes
  for update using (public.is_admin());

create policy "classes_admin_delete" on public.classes
  for delete using (public.is_admin());

-- class_teachers (permissões de sala)
create policy "class_teachers_select" on public.class_teachers
  for select using (public.is_admin() or teacher_id = auth.uid());

create policy "class_teachers_admin_write" on public.class_teachers
  for insert with check (public.is_admin());

create policy "class_teachers_admin_delete" on public.class_teachers
  for delete using (public.is_admin());

-- students
create policy "students_select" on public.students
  for select using (public.is_admin() or public.teaches_class(class_id));

create policy "students_write" on public.students
  for insert with check (public.is_admin() or public.teaches_class(class_id));

create policy "students_update" on public.students
  for update using (public.is_admin() or public.teaches_class(class_id));

create policy "students_delete" on public.students
  for delete using (public.is_admin());

-- attendance
create policy "attendance_select" on public.attendance
  for select using (public.is_admin() or public.teaches_class(class_id));

create policy "attendance_write" on public.attendance
  for insert with check (public.is_admin() or public.teaches_class(class_id));

create policy "attendance_update" on public.attendance
  for update using (public.is_admin() or public.teaches_class(class_id));

create policy "attendance_delete" on public.attendance
  for delete using (public.is_admin() or public.teaches_class(class_id));
