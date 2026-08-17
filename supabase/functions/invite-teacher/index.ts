// Edge Function: invite-teacher
//
// Chamada pelo painel do admin para cadastrar um novo professor.
// Usa a service_role key (nunca exposta ao navegador) para:
//   1. Confirmar que quem está chamando é realmente um admin
//   2. Criar o usuário no Supabase Auth e disparar o e-mail de
//      convite automático (link para definir a senha)
//   3. Vincular o professor às turmas informadas (class_teachers)
//
// Deploy: supabase functions deploy invite-teacher
// Variáveis de ambiente necessárias (configuradas no projeto Supabase):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (já vêm por padrão),
//   SITE_URL (ex: https://seusite.vercel.app)

import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SITE_URL = Deno.env.get("SITE_URL") ?? "http://localhost:5173";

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

    const { data: profile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (!profile || profile.role !== "admin") {
      return json({ error: "Apenas administradores podem convidar professores." }, 403);
    }

    const { email, full_name, class_ids } = await req.json();

    if (!email || !full_name) {
      return json({ error: "E-mail e nome são obrigatórios." }, 400);
    }

    // Cria o usuário e dispara o e-mail de convite (Supabase envia automaticamente)
    const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name, role: "teacher" },
      redirectTo: `${SITE_URL}/aceitar-convite`,
    });

    if (inviteError) {
      return json({ error: inviteError.message }, 400);
    }

    const newUserId = invited.user.id;

    // O trigger on_auth_user_created já cria a linha em profiles.
    // Vincula as turmas escolhidas, se houver.
    if (Array.isArray(class_ids) && class_ids.length > 0) {
      const rows = class_ids.map((class_id: string) => ({ class_id, teacher_id: newUserId }));
      const { error: linkError } = await admin.from("class_teachers").insert(rows);
      if (linkError) {
        return json({ error: `Professor criado, mas falhou ao vincular turmas: ${linkError.message}` }, 500);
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
