# Escola Dominical · Sistema de Presença

Sistema web para controlar turmas, alunos, presenças e professores da escola
dominical. O administrador cadastra cada professor já com e-mail e senha
definidos, e pode repassar esse acesso por e-mail ou WhatsApp. Qualquer
usuário pode trocar a própria senha depois, pelo menu do seu nome.

**Stack:** Supabase (banco de dados + autenticação) e React (interface).
Tudo com plano gratuito do Supabase — não é preciso configurar nenhum
serviço de e-mail.

---

## 1. Criar o projeto no Supabase

1. Crie uma conta em https://supabase.com e clique em **New project**.
2. Anote a **Project URL** e a **anon public key** (Project Settings → API).
   Você vai usar isso no passo 4.

## 2. Criar as tabelas do banco

1. No painel do Supabase, abra **SQL Editor**.
2. Copie todo o conteúdo de `supabase/migrations/0001_init.sql` deste
   projeto, cole no editor e clique em **Run**.
3. Depois, faça o mesmo com `supabase/migrations/0002_multi_class_and_features.sql`
   — essa segunda migration adiciona o contato do responsável e permite que
   um aluno esteja em mais de uma turma ao mesmo tempo.
4. Isso cria as tabelas (`profiles`, `classes`, `students`, `attendance`,
   `class_teachers`, `student_classes`) e as regras de permissão (RLS) —
   cada professor só enxerga o que é da própria sala; o admin enxerga tudo.

## 3. Criar o primeiro administrador

O cadastro pelo painel (passo 5 do app) só existe para professores — o
primeiro administrador você cria manualmente, direto no Supabase:

1. No Supabase, vá em **Authentication → Users → Add user** e crie um
   usuário com seu e-mail e uma senha.
2. Vá em **SQL Editor** e rode, trocando pelo seu e-mail:
   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Seu Nome'
   where id = (select id from auth.users where email = 'seu@email.com');
   ```
3. Pronto — esse é o login do administrador.

## 4. Publicar as funções que cadastram e excluem usuários

Quando o admin cadastra ou exclui um professor ou outro administrador pelo
painel, quem realmente faz isso é uma função que roda no servidor do
Supabase (não no navegador) — ela precisa de uma chave secreta que nunca
pode ficar exposta no código do site.

1. Instale a CLI do Supabase: https://supabase.com/docs/guides/cli
2. Na pasta do projeto:
   ```bash
   supabase login
   supabase link --project-ref SEU-PROJECT-REF
   supabase functions deploy create-user
   supabase functions deploy delete-user
   ```
   O `SEU-PROJECT-REF` fica em **Project Settings → General → Reference ID**
   no painel do Supabase.

Não é preciso configurar nenhuma variável extra — o Supabase já injeta as
credenciais que as funções usam.

## 5. Rodar o site no seu computador (opcional, para testar)

```bash
npm install
cp .env.example .env.local
# edite .env.local com a Project URL e a anon key do passo 1
npm run dev
```

Acesse `http://localhost:5173` e entre com o login do administrador criado
no passo 3.

## 6. Publicar o site (deploy)

Mais simples com [Vercel](https://vercel.com) (gratuito):

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project**, importe o repositório.
3. Em **Environment Variables**, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Clique em **Deploy**.

---

## Como usar

**Administrador:**
- *Turmas* → cadastra as salas (ex: "Jardim de Infância", "Juniores").
- *Professores* → cadastra nome, e-mail e senha (dá pra clicar em "Gerar
  senha" para criar uma automaticamente) e marca quais turmas a pessoa vai
  atender. Depois de cadastrar, aparecem botões para copiar os dados ou
  enviar direto por e-mail/WhatsApp. Também é possível excluir um professor
  — o histórico de presença que ele registrou permanece no sistema. Um
  campo de busca ajuda a encontrar um professor pelo nome quando a lista
  crescer.
- *Alunos* → cadastra os alunos, com data de nascimento e contato do
  responsável (opcionais), e vincula cada um a uma ou mais turmas ao mesmo
  tempo. Tem filtro por turma e busca por nome. Em vez de excluir um aluno
  que saiu da igreja, dá pra **arquivar** — ele some das listas e da
  chamada, mas o histórico de presença é mantido (e dá pra reativar
  depois). Um aviso de **aniversariantes do mês** aparece no topo da lista.
- *Relatórios* → escolhe um período (padrão: mês atual) e vê: um resumo
  geral da escola dominical (todas as turmas somadas) com gráfico de
  evolução por domingo, a porcentagem de cada turma (com opção de ordenar
  por nome ou por porcentagem — útil pra identificar rapidamente qual sala
  precisa de atenção), e, ao expandir uma turma, o gráfico daquela turma e
  a porcentagem individual de cada aluno. Um botão "Exportar CSV" baixa a
  planilha (abre certinho no Excel/Google Sheets, com acentos e tudo) — tem
  um botão para a visão geral das turmas e outro, dentro de cada turma
  expandida, só com os alunos daquela turma.
- *Administradores* → cadastra outros administradores (mesmo processo de
  nome, e-mail e senha, mas sem vínculo com turmas — um administrador
  enxerga e gerencia tudo no sistema). Também é possível excluir um
  administrador por aqui; por segurança, não é possível excluir a própria
  conta nem o último administrador restante.

**Professor:**
- Vê apenas as turmas que o admin liberou para ele.
- Aba *Chamada* → escolhe a data (padrão: hoje) e marca presente/ausente de
  cada aluno. Se aparecer uma criança que não está cadastrada (visitante),
  dá pra adicionar o nome dela ali mesmo, na hora — ela já entra marcada
  como presente e pode ser completada depois na aba Alunos. Se uma chamada
  foi registrada por engano numa data errada, o botão "Excluir chamada
  deste dia" remove todos os registros daquele dia para a turma.
- Aba *Relatório* → vê a porcentagem de presença da própria turma num
  período escolhido, com gráfico de evolução por domingo, a lista de cada
  aluno com sua porcentagem individual, e pode exportar tudo em CSV.

**Qualquer usuário (admin ou professor):**
- Clicando no próprio nome, no topo da tela, abre um menu com a opção
  *Alterar senha* — útil se quiser trocar a senha que o admin gerou por uma
  própria.

---

## Limitações a ter em mente

- Quem envia o e-mail/WhatsApp com a senha para o professor é o
  administrador manualmente (usando os botões de copiar/enviar da tela de
  cadastro) — o sistema não dispara nada sozinho.
- Cadastro de alunos pode ser feito pelo admin ou por qualquer professor que
  tenha acesso a pelo menos uma turma (inclusive na hora da chamada, via
  "Adicionar visitante"); exclusão definitiva de aluno é restrita ao admin.
  Arquivar (em vez de excluir) está disponível para o admin.
- O gráfico de evolução e o "resumo geral" somam todos os registros de
  presença do período — se uma turma teve poucos domingos com chamada
  feita, o gráfico pode aparecer com poucos pontos.
