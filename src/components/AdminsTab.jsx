import { useEffect, useState } from "react";
import { listAdmins, createUser, deleteUser } from "../lib/api";
import { generatePassword } from "../lib/generatePassword";
import { useAuth } from "../lib/AuthContext";
import PasswordInput from "./PasswordInput.jsx";

export default function AdminsTab() {
  const { profile } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState(generatePassword());
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [createdAdmin, setCreatedAdmin] = useState(null); // { email, password, full_name }
  const [copied, setCopied] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [search, setSearch] = useState("");

  async function refresh() {
    setLoading(true);
    setAdmins(await listAdmins());
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setCreatedAdmin(null);
    setSending(true);
    try {
      await createUser({ email, full_name: fullName, password, role: "admin" });
      setCreatedAdmin({ email, password, full_name: fullName });
      setEmail("");
      setFullName("");
      setPassword(generatePassword());
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function handleDelete(admin) {
    setDeleteError("");
    if (!confirm(`Excluir o administrador ${admin.full_name}? Essa ação não pode ser desfeita.`)) return;
    try {
      await deleteUser(admin.id);
      refresh();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  function copyCredentials(cred) {
    const text = `Acesso de administrador ao sistema da Escola Dominical\nE-mail: ${cred.email}\nSenha: ${cred.password}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function mailtoLink(cred) {
    const subject = encodeURIComponent("Seu acesso de administrador · Escola Dominical");
    const body = encodeURIComponent(
      `Olá, ${cred.full_name}!\n\nVocê agora é administrador(a) do sistema de presença da Escola Dominical.\n\nE-mail: ${cred.email}\nSenha: ${cred.password}\n\nVocê pode alterar a senha depois de entrar, no menu do seu nome.`
    );
    return `mailto:${cred.email}?subject=${subject}&body=${body}`;
  }

  function whatsappLink(cred) {
    const text = encodeURIComponent(
      `Olá, ${cred.full_name}! Seu acesso de administrador ao sistema da Escola Dominical:\nE-mail: ${cred.email}\nSenha: ${cred.password}`
    );
    return `https://wa.me/?text=${text}`;
  }

  function normalize(str) {
    return (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  const filteredAdmins = admins.filter((a) => normalize(a.full_name).includes(normalize(search)));

  return (
    <div className="grid md:grid-cols-[1fr,360px] gap-6">
      <div className="space-y-3">
        <input
          className="input"
          placeholder="🔍 Buscar administrador por nome…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="card divide-y divide-ink/8">
          {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
          {!loading && filteredAdmins.length === 0 && (
            <p className="p-5 text-sm text-ink/50">Nenhum administrador encontrado.</p>
          )}
          {deleteError && <p className="p-4 text-sm text-rose">{deleteError}</p>}
          {filteredAdmins.map((a) => (
            <div key={a.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">
                  {a.full_name} {a.id === profile?.id && <span className="text-xs text-ink/40 font-normal">(você)</span>}
                </p>
                <p className="text-sm text-ink/60">Administrador</p>
              </div>
              {a.id !== profile?.id && (
                <button onClick={() => handleDelete(a)} className="text-sm text-rose px-2 shrink-0">
                  Excluir
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {createdAdmin && (
          <div className="card p-5 space-y-3 border-sage/40">
            <p className="font-semibold text-navy">Administrador cadastrado!</p>
            <p className="text-sm text-ink/70">
              Envie o acesso para {createdAdmin.full_name.split(" ")[0]} por um destes meios:
            </p>
            <div className="bg-parchment/60 rounded-lg p-3 text-sm space-y-1">
              <p><span className="text-ink/60">E-mail:</span> {createdAdmin.email}</p>
              <p><span className="text-ink/60">Senha:</span> {createdAdmin.password}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => copyCredentials(createdAdmin)} className="btn-ghost text-sm px-3 py-1.5">
                {copied ? "Copiado ✓" : "Copiar dados"}
              </button>
              <a href={mailtoLink(createdAdmin)} className="btn-ghost text-sm px-3 py-1.5">Enviar por e-mail</a>
              <a href={whatsappLink(createdAdmin)} target="_blank" rel="noreferrer" className="btn-ghost text-sm px-3 py-1.5">Enviar por WhatsApp</a>
            </div>
            <button onClick={() => setCreatedAdmin(null)} className="text-xs text-ink/50 underline">
              Fechar
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="card p-5 space-y-3 h-fit">
          <p className="font-semibold text-navy">Cadastrar administrador</p>
          <p className="text-xs text-ink/50 -mt-1">
            Um administrador enxerga e gerencia tudo: turmas, alunos, professores e relatórios de todas as salas.
          </p>
          <div>
            <label className="block text-sm text-ink/70 mb-1">Nome completo</label>
            <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-ink/70 mb-1">E-mail</label>
            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm text-ink/70 mb-1">Senha</label>
            <PasswordInput
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => setPassword(generatePassword())} className="btn-ghost text-xs px-2.5 py-1">
                🔄 Gerar senha
              </button>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(password); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                className="btn-ghost text-xs px-2.5 py-1"
              >
                {copied ? "Copiado ✓" : "📋 Copiar senha"}
              </button>
            </div>
          </div>
          {error && <p className="text-sm text-rose">{error}</p>}
          <button type="submit" disabled={sending} className="btn-gold w-full">
            {sending ? "Cadastrando…" : "Cadastrar administrador"}
          </button>
        </form>
      </div>
    </div>
  );
}
