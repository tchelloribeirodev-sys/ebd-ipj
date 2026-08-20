-- =========================================================
-- Escola Dominical - Migration 0002
-- Múltiplas turmas por aluno + contato do responsável
-- =========================================================
--
-- Por quê: até aqui, cada aluno pertencia a uma única turma
-- (students.class_id). Isso não afetava o histórico de presença
-- (attendance.class_id já é gravado separadamente, no momento da
-- chamada, então mudar um aluno de turma nunca alterou registros
-- antigos). A mudança agora é permitir que um aluno esteja em
-- mais de uma turma ao mesmo tempo (ex: culto infantil + coral).

-- ---------------------------------------------------------
-- Contato do responsável
-- ---------------------------------------------------------
alter table public.students add column if not exists guardian_name text;
alter table public.students add column if not exists guardian_phone text;

-- ---------------------------------------------------------
-- Tabela de vínculo aluno-turma (substitui students.class_id)
-- ---------------------------------------------------------
create table if not exists public.student_classes (
  student_id uuid not null references public.students(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  primary key (student_id, class_id)
);

create index if not exists student_classes_class_idx on public.student_classes (class_id);
create index if not exists student_classes_student_idx on public.student_classes (student_id);

-- Migra os vínculos existentes antes de remover a coluna antiga
insert into public.student_classes (student_id, class_id)
select id, class_id from public.students where class_id is not null
on conflict do nothing;

-- As políticas antigas de RLS (migration 0001) referenciam students.class_id,
-- então precisam ser removidas antes de dropar a coluna.
drop policy if exists "students_select" on public.students;
drop policy if exists "students_write" on public.students;
drop policy if exists "students_update" on public.students;
drop policy if exists "students_delete" on public.students;

alter table public.students drop column if exists class_id;

-- ---------------------------------------------------------
-- Função auxiliar: o usuário atual pode ver este aluno?
-- (admin vê todos; professor vê quem está em alguma turma dele)
-- ---------------------------------------------------------
create or replace function public.can_access_student(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin() or exists (
    select 1 from public.student_classes sc
    where sc.student_id = sid and public.teaches_class(sc.class_id)
  );
$$;

-- ---------------------------------------------------------
-- Novas políticas de RLS para students (baseadas em student_classes)
-- ---------------------------------------------------------
create policy "students_select" on public.students
  for select using (public.can_access_student(id));

create policy "students_insert" on public.students
  for insert with check (exists (select 1 from public.profiles where id = auth.uid()));

create policy "students_update" on public.students
  for update using (public.can_access_student(id));

create policy "students_delete" on public.students
  for delete using (public.is_admin());

-- ---------------------------------------------------------
-- RLS de student_classes
-- ---------------------------------------------------------
alter table public.student_classes enable row level security;

create policy "student_classes_select" on public.student_classes
  for select using (public.is_admin() or public.teaches_class(class_id));

create policy "student_classes_insert" on public.student_classes
  for insert with check (public.is_admin() or public.teaches_class(class_id));

create policy "student_classes_delete" on public.student_classes
  for delete using (public.is_admin() or public.teaches_class(class_id));
