import { useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function ChangePasswordModal({ onClose }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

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
      setSuccess(true);
    }
  }

  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center px-5 z-50">
      <div className="card w-full max-w-sm p-6">
        {success ? (
          <>
            <p className="font-display text-xl text-navy mb-2">Senha alterada!</p>
            <p className="text-sm text-ink/70 mb-4">Use a nova senha no seu próximo login.</p>
            <button onClick={onClose} className="btn-primary w-full">Fechar</button>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="font-display text-xl text-navy">Alterar senha</p>
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1">Nova senha</label>
              <input type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink/80 mb-1">Confirmar senha</label>
              <input type="password" required className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
            {error && <p className="text-sm text-rose">{error}</p>}
            <div className="flex gap-2">
              <button type="submit" disabled={loading} className="btn-primary flex-1">
                {loading ? "Salvando…" : "Salvar nova senha"}
              </button>
              <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
