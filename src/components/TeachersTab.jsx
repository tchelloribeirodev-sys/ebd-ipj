import { useEffect, useState } from "react";
import { listTeachers, listClasses, inviteTeacher, setTeacherClasses } from "../lib/api";

export default function TeachersTab() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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

  async function handleInvite(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSending(true);
    try {
      await inviteTeacher({ email, full_name: fullName, class_ids: selectedClasses });
      setSuccess(`Convite enviado para ${email}. Ele(a) vai receber um e-mail para definir a senha.`);
      setEmail("");
      setFullName("");
      setSelectedClasses([]);
      refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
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

  return (
    <div className="grid md:grid-cols-[1fr,340px] gap-6">
      <div className="card divide-y divide-ink/8">
        {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
        {!loading && teachers.length === 0 && (
          <p className="p-5 text-sm text-ink/50">Nenhum professor cadastrado ainda.</p>
        )}
        {teachers.map((t) => (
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
              <button onClick={() => startEditPermissions(t)} className="btn-ghost text-sm px-3 py-1">
                Permissões
              </button>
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

      <form onSubmit={handleInvite} className="card p-5 space-y-3 h-fit">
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
        {success && <p className="text-sm text-sage">{success}</p>}
        <button type="submit" disabled={sending} className="btn-gold w-full">
          {sending ? "Enviando convite…" : "Enviar convite por e-mail"}
        </button>
        <p className="text-xs text-ink/50">
          O professor recebe um e-mail com um link para definir a própria senha.
        </p>
      </form>
    </div>
  );
}
