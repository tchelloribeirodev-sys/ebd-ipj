-- =========================================================
-- Escola Dominical - Migration 0003
-- Função atômica para cadastrar aluno já com turma(s)
-- =========================================================
--
-- Por quê: cadastrar um aluno era feito em duas chamadas separadas do
-- navegador (insert em students, depois insert em student_classes).
-- No INSERT ... RETURNING do primeiro passo, o Postgres também checa a
-- policy de SELECT da linha nova — e nesse instante o aluno ainda não
-- tinha turma vinculada, então um professor (que só enxerga alunos da
-- própria turma) tomava "new row violates row-level security policy"
-- ao adicionar um visitante na Chamada. Uma função no banco que faz as
-- duas inserções numa transação só resolve isso.

create or replace function public.create_student_with_classes(
  p_full_name text,
  p_birth_date date,
  p_guardian_name text,
  p_guardian_phone text,
  p_class_ids uuid[]
)
returns public.students
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students;
  v_class_id uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then
    raise exception 'Não autorizado.';
  end if;

  insert into public.students (full_name, birth_date, guardian_name, guardian_phone)
  values (p_full_name, p_birth_date, p_guardian_name, p_guardian_phone)
  returning * into v_student;

  if p_class_ids is not null then
    foreach v_class_id in array p_class_ids loop
      if public.is_admin() or public.teaches_class(v_class_id) then
        insert into public.student_classes (student_id, class_id) values (v_student.id, v_class_id);
      end if;
    end loop;
  end if;

  return v_student;
end;
$$;

grant execute on function public.create_student_with_classes(text, date, text, text, uuid[]) to authenticated;
