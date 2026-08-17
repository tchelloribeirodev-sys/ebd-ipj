# Escola Dominical · Sistema de Presença

Sistema web para controlar turmas, alunos, presenças e professores da escola
dominical. Administrador cadastra professores e define quais salas cada um
pode acessar; o professor recebe um e-mail automático para criar a própria
senha.

**Stack:** Supabase (banco de dados + autenticação + e-mail de convite) e
React (interface). Tudo com plano gratuito do Supabase.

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

O convite automático só existe para professores (quem cria o primeiro admin
é você, manualmente):

1. No Supabase, vá em **Authentication → Users → Add user** e crie um
   usuário com seu e-mail e uma senha.
2. Vá em **SQL Editor** e rode, trocando pelo seu e-mail:
   ```sql
   update public.profiles
   set role = 'admin', full_name = 'Seu Nome'
   where id = (select id from auth.users where email = 'seu@email.com');
   ```
3. Pronto — esse é o login do administrador.

## 4. Configurar o envio de e-mail de convite (via Gmail)

O Supabase já envia e-mails de convite automaticamente no modo padrão, mas
esse modo é limitado a poucos e-mails por hora e pode cair em spam. Para uso
real da igreja, configure o Gmail como servidor de envio (SMTP):

### 4.1. Criar uma "senha de app" no Gmail

O Gmail não aceita a senha normal da conta para SMTP — é preciso gerar uma
senha específica:

1. Ative a **verificação em duas etapas** na conta Google, se ainda não
   tiver: https://myaccount.google.com/security
2. Depois disso, acesse https://myaccount.google.com/apppasswords
3. Crie uma senha de app (nome sugerido: "Escola Dominical")
4. O Google vai gerar uma senha de 16 caracteres — copie e guarde, ela só
   aparece uma vez

### 4.2. Configurar no Supabase

Em **Project Settings → Authentication → SMTP Settings**, ative "Enable
Custom SMTP" e preencha:

| Campo | Valor |
|---|---|
| Sender email | seu-email@gmail.com |
| Sender name | Escola Dominical |
| Host | smtp.gmail.com |
| Port | 587 |
| Username | seu-email@gmail.com |
| Password | a senha de app de 16 caracteres (não a senha normal da conta) |
| Minimum interval | pode deixar o padrão |

Salve — o próximo convite de professor já sai pelo Gmail.

### 4.3. Liberar a URL do site

Em **Authentication → URL Configuration**, adicione a URL do seu site (ex:
`https://sua-escola.vercel.app`) em **Redirect URLs** — sem isso o link do
e-mail não vai funcionar depois do deploy.

### Vale saber

- Gmail pessoal permite cerca de **500 e-mails/dia**, bem acima do que a
  igreja precisa.
- Se o e-mail cair na caixa de spam do professor na primeira vez, é normal
  em contas Gmail comuns — oriente-o a verificar essa pasta.
- Se um dia a igreja tiver um domínio próprio (ex:
  `contato@suaigreja.com.br`), trocar para esse e-mail deixa a entrega mais
  confiável, mas não é obrigatório agora.

## 5. Publicar a função que envia o convite

Essa função roda no servidor do Supabase (não no navegador), porque ela
precisa de uma chave secreta para criar usuários — por segurança, essa chave
nunca pode ficar no código do site.

1. Instale a CLI do Supabase: https://supabase.com/docs/guides/cli
2. Na pasta do projeto:
   ```bash
   supabase login
   supabase link --project-ref SEU-PROJECT-REF
   supabase functions deploy invite-teacher
   supabase secrets set SITE_URL=https://sua-escola.vercel.app
   ```
   (troque pela URL onde o site vai ficar publicado — no passo 7)

## 6. Rodar o site no seu computador (opcional, para testar)

```bash
npm install
cp .env.example .env.local
# edite .env.local com a Project URL e a anon key do passo 1
npm run dev
```

Acesse `http://localhost:5173` e entre com o login do administrador criado
no passo 3.

## 7. Publicar o site (deploy)

Mais simples com [Vercel](https://vercel.com) (gratuito):

1. Suba esta pasta para um repositório no GitHub.
2. Na Vercel, clique em **Add New → Project**, importe o repositório.
3. Em **Environment Variables**, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Clique em **Deploy**.
5. Depois do primeiro deploy, volte no passo 4 e 5 e confirme que a
   **Redirect URL** e o `SITE_URL` da função batem com a URL final da Vercel.

---

## Como usar

**Administrador:**
- *Turmas* → cadastra as salas (ex: "Jardim de Infância", "Juniores").
- *Professores* → cadastra nome + e-mail e marca quais turmas a pessoa vai
  atender. Ao enviar, o professor recebe um e-mail com link para criar a
  senha.
- *Alunos* → cadastra os alunos e vincula cada um a uma turma.
- *Relatórios* → escolhe um período (padrão: mês atual) e vê a porcentagem
  de presença de cada turma; clicando numa turma, vê a porcentagem
  individual de cada aluno no período.

**Professor:**
- Vê apenas as turmas que o admin liberou para ele.
- Aba *Chamada* → escolhe a data (padrão: hoje) e marca presente/ausente de
  cada aluno.
- Aba *Relatório* → vê a porcentagem de presença da própria turma num
  período escolhido.

---

## Limitações a ter em mente

- O envio de e-mail depende do SMTP configurado no passo 4 — sem isso, o
  Supabase usa um serviço próprio com limite baixo de envios por hora.
- Um aluno pertence a uma turma por vez (não há matrícula em múltiplas
  turmas simultâneas).
- Cadastro de alunos pode ser feito pelo admin ou por qualquer professor que
  tenha acesso à turma; exclusão de aluno é restrita ao admin.
