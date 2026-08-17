import { useEffect, useState } from "react";
import { listStudents, listClasses, createStudent, updateStudent, deleteStudent } from "../lib/api";

export default function StudentsTab() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterClass, setFilterClass] = useState("");
  const [loading, setLoading] = useState(true);

  const [fullName, setFullName] = useState("");
  const [classId, setClassId] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    const [s, c] = await Promise.all([listStudents(filterClass || undefined), listClasses()]);
    setStudents(s);
    setClasses(c);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClass]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await updateStudent(editingId, { full_name: fullName, class_id: classId || null, birth_date: birthDate || null });
      } else {
        await createStudent({ full_name: fullName, class_id: classId || null, birth_date: birthDate });
      }
      setFullName("");
      setClassId("");
      setBirthDate("");
      setEditingId(null);
      refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(s) {
    setEditingId(s.id);
    setFullName(s.full_name);
    setClassId(s.class_id || "");
    setBirthDate(s.birth_date || "");
  }

  async function handleDelete(id) {
    if (!confirm("Excluir este aluno e todo o histórico de presença dele?")) return;
    await deleteStudent(id);
    refresh();
  }

  return (
    <div className="grid md:grid-cols-[1fr,320px] gap-6">
      <div>
        <div className="mb-3 flex items-center gap-2">
          <label className="text-sm text-ink/70">Filtrar por turma:</label>
          <select className="input w-auto" value={filterClass} onChange={(e) => setFilterClass(e.target.value)}>
            <option value="">Todas as turmas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div className="card divide-y divide-ink/8">
          {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
          {!loading && students.length === 0 && <p className="p-5 text-sm text-ink/50">Nenhum aluno encontrado.</p>}
          {students.map((s) => (
            <div key={s.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-navy">{s.full_name}</p>
                <p className="text-sm text-ink/60">{s.classes?.name || "Sem turma"}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => startEdit(s)} className="btn-ghost text-sm px-3 py-1">Editar</button>
                <button onClick={() => handleDelete(s.id)} className="text-sm text-rose px-2">Excluir</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-3 h-fit">
        <p className="font-semibold text-navy">{editingId ? "Editar aluno" : "Novo aluno"}</p>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Nome completo</label>
          <input className="input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Turma</label>
          <select className="input" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Sem turma</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Data de nascimento (opcional)</label>
          <input type="date" className="input" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
        </div>
        {error && <p className="text-sm text-rose">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">{editingId ? "Salvar" : "Adicionar"}</button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setFullName(""); setClassId(""); setBirthDate(""); }}>
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
