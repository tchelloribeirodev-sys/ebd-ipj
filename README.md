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
3. Isso cria as tabelas (`profiles`, `classes`, `students`, `attendance`,
   `class_teachers`) e as regras de permissão (RLS) — cada professor só
   enxerga o que é da própria sala; o admin enxerga tudo.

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

## 4. Publicar a função que cadastra usuários

Quando o admin cadastra um professor ou outro administrador pelo painel,
quem realmente cria o usuário é uma função que roda no servidor do Supabase
(não no navegador) — ela precisa de uma chave secreta que nunca pode ficar
exposta no código do site.

1. Instale a CLI do Supabase: https://supabase.com/docs/guides/cli
2. Na pasta do projeto:
   ```bash
   supabase login
   supabase link --project-ref SEU-PROJECT-REF
   supabase functions deploy create-user
   ```
   O `SEU-PROJECT-REF` fica em **Project Settings → General → Reference ID**
   no painel do Supabase.

Não é preciso configurar nenhuma variável extra — o Supabase já injeta as
credenciais que a função usa.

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
  enviar direto por e-mail/WhatsApp.
- *Alunos* → cadastra os alunos e vincula cada um a uma turma.
- *Relatórios* → escolhe um período (padrão: mês atual) e vê a porcentagem
  de presença de cada turma; clicando numa turma, vê a porcentagem
  individual de cada aluno no período.
- *Administradores* → cadastra outros administradores (mesmo processo de
  nome, e-mail e senha, mas sem vínculo com turmas — um administrador
  enxerga e gerencia tudo no sistema).

**Professor:**
- Vê apenas as turmas que o admin liberou para ele.
- Aba *Chamada* → escolhe a data (padrão: hoje) e marca presente/ausente de
  cada aluno.
- Aba *Relatório* → vê a porcentagem de presença da própria turma num
  período escolhido.

**Qualquer usuário (admin ou professor):**
- Clicando no próprio nome, no topo da tela, abre um menu com a opção
  *Alterar senha* — útil se quiser trocar a senha que o admin gerou por uma
  própria.

---

## Limitações a ter em mente

- Quem envia o e-mail/WhatsApp com a senha para o professor é o
  administrador manualmente (usando os botões de copiar/enviar da tela de
  cadastro) — o sistema não dispara nada sozinho.
- Um aluno pertence a uma turma por vez (não há matrícula em múltiplas
  turmas simultâneas).
- Cadastro de alunos pode ser feito pelo admin ou por qualquer professor que
  tenha acesso à turma; exclusão de aluno é restrita ao admin.
