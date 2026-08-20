import { useEffect, useState } from "react";
import { listTeachers, listClasses, createUser, setTeacherClasses, deleteUser } from "../lib/api";
import { generatePassword } from "../lib/generatePassword";
import PasswordInput from "./PasswordInput.jsx";

export default function TeachersTab() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState(generatePassword());
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [createdTeacher, setCreatedTeacher] = useState(null); // { email, password, full_name }
  const [copied, setCopied] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const [editingTeacher, setEditingTeacher] = useState(null);
  const [editingClasses, setEditingClasses] = useState([]);

  async function refresh() {
    setLoading(true);
    const [t, c] = await Promise.all([listTeachers(), listClasses()]);
    setTeachers(t);
    setClasses(c);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  function toggleClass(list, setList, id) {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setCreatedTeacher(null);
    setSending(true);
    try {
      await createUser({ email, full_name: fullName, password, role: "teacher", class_ids: selectedClasses });
      setCreatedTeacher({ email, password, full_name: fullName });
      setEmail("");
      setFullName("");
      setPassword(generatePassword());
      setSelectedClasses([]);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function copyCredentials(cred) {
    const text = `Acesso ao sistema da Escola Dominical\nE-mail: ${cred.email}\nSenha: ${cred.password}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function mailtoLink(cred) {
    const subject = encodeURIComponent("Seu acesso ao sistema da Escola Dominical");
    const body = encodeURIComponent(
      `Olá, ${cred.full_name}!\n\nSeu acesso ao sistema de presença da Escola Dominical foi criado.\n\nE-mail: ${cred.email}\nSenha: ${cred.password}\n\nVocê pode alterar a senha depois de entrar, no menu do seu nome.`
    );
    return `mailto:${cred.email}?subject=${subject}&body=${body}`;
  }

  function whatsappLink(cred) {
    const text = encodeURIComponent(
      `Olá, ${cred.full_name}! Seu acesso ao sistema da Escola Dominical:\nE-mail: ${cred.email}\nSenha: ${cred.password}`
    );
    return `https://wa.me/?text=${text}`;
  }

  async function handleDelete(teacher) {
    setDeleteError("");
    if (!confirm(`Excluir o professor ${teacher.full_name}? O histórico de presença que ele registrou é mantido.`)) return;
    try {
      await deleteUser(teacher.id);
      refresh();
    } catch (err) {
      setDeleteError(err.message);
    }
  }

  function startEditPermissions(t) {
    setEditingTeacher(t.id);
    setEditingClasses(t.class_teachers?.map((ct) => ct.class_id) || []);
  }

  async function savePermissions() {
    await setTeacherClasses(editingTeacher, editingClasses);
    setEditingTeacher(null);
    refresh();
  }

  function normalize(str) {
    return (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  const filteredTeachers = teachers.filter((t) => normalize(t.full_name).includes(normalize(search)));

  return (
    <div className="grid md:grid-cols-[1fr,360px] gap-6">
      <div className="space-y-3">
        <input
          className="input"
          placeholder="🔍 Buscar professor por nome…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="card divide-y divide-ink/8">
          {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
          {!loading && filteredTeachers.length === 0 && (
            <p className="p-5 text-sm text-ink/50">Nenhum professor encontrado.</p>
          )}
          {deleteError && <p className="p-4 text-sm text-rose">{deleteError}</p>}
          {filteredTeachers.map((t) => (
          <div key={t.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{t.full_name}</p>
                <p className="text-sm text-ink/60">
                  {t.class_teachers?.length
                    ? t.class_teachers.map((ct) => ct.classes?.name).join(", ")
                    : "Sem turma vinculada"}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => startEditPermissions(t)} className="btn-ghost text-sm px-3 py-1">
                  Permissões
                </button>
                <button onClick={() => handleDelete(t)} className="text-sm text-rose px-2">
                  Excluir
                </button>
              </div>
            </div>

            {editingTeacher === t.id && (
              <div className="mt-3 bg-parchment/60 rounded-lg p-3 space-y-2">
                <p className="text-sm font-medium text-ink/70">Turmas que {t.full_name.split(" ")[0]} pode acessar:</p>
                <div className="flex flex-wrap gap-2">
                  {classes.map((c) => (
                    <label key={c.id} className="flex items-center gap-1.5 text-sm bg-white border border-ink/10 rounded-lg px-2.5 py-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingClasses.includes(c.id)}
                        onChange={() => toggleClass(editingClasses, setEditingClasses, c.id)}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={savePermissions} className="btn-primary text-sm px-3 py-1.5">Salvar</button>
                  <button onClick={() => setEditingTeacher(null)} className="btn-ghost text-sm px-3 py-1.5">Cancelar</button>
                </div>
              </div>
            )}
          </div>
        ))}
        </div>
      </div>

      <div className="space-y-4">
        {createdTeacher && (
          <div className="card p-5 space-y-3 border-sage/40">
            <p className="font-semibold text-navy">Professor cadastrado!</p>
            <p className="text-sm text-ink/70">
              Envie o acesso para {createdTeacher.full_name.split(" ")[0]} por um destes meios:
            </p>
            <div className="bg-parchment/60 rounded-lg p-3 text-sm space-y-1">
              <p><span className="text-ink/60">E-mail:</span> {createdTeacher.email}</p>
              <p><span className="text-ink/60">Senha:</span> {createdTeacher.password}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => copyCredentials(createdTeacher)} className="btn-ghost text-sm px-3 py-1.5">
                {copied ? "Copiado ✓" : "Copiar dados"}
              </button>
              <a href={mailtoLink(createdTeacher)} className="btn-ghost text-sm px-3 py-1.5">Enviar por e-mail</a>
              <a href={whatsappLink(createdTeacher)} target="_blank" rel="noreferrer" className="btn-ghost text-sm px-3 py-1.5">Enviar por WhatsApp</a>
            </div>
            <button onClick={() => setCreatedTeacher(null)} className="text-xs text-ink/50 underline">
              Fechar
            </button>
          </div>
        )}

        <form onSubmit={handleCreate} className="card p-5 space-y-3 h-fit">
          <p className="font-semibold text-navy">Cadastrar professor</p>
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
          <div>
            <label className="block text-sm text-ink/70 mb-1">Turmas que vai atender</label>
            <div className="flex flex-wrap gap-2">
              {classes.map((c) => (
                <label key={c.id} className="flex items-center gap-1.5 text-sm bg-parchment border border-ink/10 rounded-lg px-2.5 py-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedClasses.includes(c.id)}
                    onChange={() => toggleClass(selectedClasses, setSelectedClasses, c.id)}
                  />
                  {c.name}
                </label>
              ))}
              {classes.length === 0 && <p className="text-sm text-ink/50">Cadastre uma turma primeiro.</p>}
            </div>
          </div>
          {error && <p className="text-sm text-rose">{error}</p>}
          <button type="submit" disabled={sending} className="btn-gold w-full">
            {sending ? "Cadastrando…" : "Cadastrar professor"}
          </button>
          <p className="text-xs text-ink/50">
            Depois de cadastrar, você pode copiar o e-mail e a senha ou enviar direto por e-mail/WhatsApp.
          </p>
        </form>
      </div>
    </div>
  );
}
