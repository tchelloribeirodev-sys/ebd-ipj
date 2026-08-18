// Edge Function: create-user
//
// Chamada pelo painel do admin para cadastrar um novo usuário — professor
// ou outro administrador — já com e-mail e senha definidos (o admin
// gera/digita a senha e repassa manualmente por e-mail, WhatsApp etc.).
//
// Usa a service_role key (nunca exposta ao navegador) para:
//   1. Confirmar que quem está chamando é realmente um admin
//   2. Criar o usuário no Supabase Auth já com a senha e o papel (role)
//      informados
//   3. Se for professor, vincular às turmas informadas (class_teachers)
//
// Deploy: supabase functions deploy create-user
// Variáveis de ambiente necessárias: SUPABASE_URL e
// SUPABASE_SERVICE_ROLE_KEY (o Supabase já injeta essas duas automaticamente
// em toda Edge Function — não precisa configurar nada a mais).

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const callerToken = authHeader.replace("Bearer ", "");

    // Cliente "como o chamador", só para descobrir quem é e checar o papel
    const callerClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      global: { headers: { Authorization: `Bearer ${callerToken}` } },
    });

    const { data: userData, error: userError } = await callerClient.auth.getUser(callerToken);
    if (userError || !userData?.user) {
      return json({ error: "Não autenticado." }, 401);
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const { data: callerProfile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (!callerProfile || callerProfile.role !== "admin") {
      return json({ error: "Apenas administradores podem cadastrar novos usuários." }, 403);
    }

    const { email, full_name, password, role, class_ids } = await req.json();

    if (!email || !full_name || !password) {
      return json({ error: "E-mail, nome e senha são obrigatórios." }, 400);
    }
    if (password.length < 8) {
      return json({ error: "A senha precisa ter pelo menos 8 caracteres." }, 400);
    }
    const finalRole = role === "admin" ? "admin" : "teacher";

    // Cria o usuário já com e-mail confirmado, senha e papel definidos
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role: finalRole },
    });

    if (createError) {
      return json({ error: createError.message }, 400);
    }

    const newUserId = created.user.id;

    // O trigger on_auth_user_created já cria a linha em profiles com o role certo.
    // Se for professor, vincula as turmas escolhidas.
    if (finalRole === "teacher" && Array.isArray(class_ids) && class_ids.length > 0) {
      const rows = class_ids.map((class_id: string) => ({ class_id, teacher_id: newUserId }));
      const { error: linkError } = await admin.from("class_teachers").insert(rows);
      if (linkError) {
        return json({ error: `Usuário criado, mas falhou ao vincular turmas: ${linkError.message}` }, 500);
      }
    }

    return json({ success: true, user_id: newUserId });
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
});

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
