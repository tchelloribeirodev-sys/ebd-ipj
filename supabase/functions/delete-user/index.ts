// Edge Function: delete-user
//
// Chamada pelo painel do admin para excluir um usuário (professor ou outro
// administrador). Usa a service_role key (nunca exposta ao navegador)
// porque excluir um usuário do Supabase Auth exige privilégio de admin.
//
// Proteções:
//   - Só quem já é admin pode chamar
//   - Ninguém pode excluir a própria conta por aqui (evita se trancar fora
//     do sistema sem querer)
//   - Não deixa excluir o último administrador restante (o sistema
//     ficaria sem ninguém para gerenciar)
//
// A exclusão do usuário no Auth dispara, em cascata (definido na
// migration), a remoção da linha em profiles e dos vínculos em
// class_teachers.
//
// Deploy: supabase functions deploy delete-user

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
      return json({ error: "Apenas administradores podem excluir usuários." }, 403);
    }

    const { user_id } = await req.json();
    if (!user_id) {
      return json({ error: "user_id é obrigatório." }, 400);
    }

    if (user_id === userData.user.id) {
      return json({ error: "Você não pode excluir a própria conta por aqui." }, 400);
    }

    const { data: targetProfile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user_id)
      .single();

    if (targetProfile?.role === "admin") {
      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");

      if ((count ?? 0) <= 1) {
        return json({ error: "Não é possível excluir o último administrador do sistema." }, 400);
      }
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(user_id);
    if (deleteError) {
      return json({ error: deleteError.message }, 400);
    }

    return json({ success: true });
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
