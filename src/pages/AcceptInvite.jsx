import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function AcceptInvite() {
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // O link do convite já autentica a sessão automaticamente
    // (o supabase-js detecta o token na URL). Só precisamos confirmar
    // que a sessão existe antes de liberar o formulário de senha.
    supabase.auth.getSession().then(({ data }) => {
      setReady(!!data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setReady(true);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("As senhas não coincidem.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setDone(true);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen flex items-center justify-center px-5">
        <div className="card p-6 max-w-sm w-full text-center">
          <p className="font-display text-xl text-navy mb-2">Senha definida!</p>
          <p className="text-sm text-ink/70 mb-4">Sua conta está pronta. Você já pode acessar o sistema.</p>
          <a href="/" className="btn-primary inline-block">Ir para o login</a>
        </div>
      </div>
    );
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center text-navy/60 px-5 text-center">
        Validando seu link de convite…
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <p className="font-display text-2xl text-navy">Bem-vindo(a)!</p>
          <p className="text-sm text-ink/60 mt-1">Defina sua senha para acessar a Escola Dominical</p>
        </div>
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1">Nova senha</label>
            <input type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink/80 mb-1">Confirmar senha</label>
            <input type="password" required className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          {error && <p className="text-sm text-rose">{error}</p>}
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Salvando…" : "Definir senha e entrar"}
          </button>
        </form>
      </div>
    </div>
  );
}
