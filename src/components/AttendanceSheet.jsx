import { useEffect, useState } from "react";
import { listStudents, getAttendanceForDate, saveAttendance, deleteAttendanceForDate, createStudent } from "../lib/api";
import { useAuth } from "../lib/AuthContext";

export default function AttendanceSheet({ classId }) {
  const { session } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [presence, setPresence] = useState({}); // student_id -> boolean
  const [hasRecords, setHasRecords] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [visitorName, setVisitorName] = useState("");
  const [addingVisitor, setAddingVisitor] = useState(false);
  const [showVisitorForm, setShowVisitorForm] = useState(false);

  useEffect(() => {
    if (!classId) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId, date]);

  async function load() {
    setLoading(true);
    setSaved(false);
    const [studentList, attendance] = await Promise.all([
      listStudents(classId),
      getAttendanceForDate(classId, date),
    ]);
    setStudents(studentList);
    const map = {};
    studentList.forEach((s) => {
      const record = attendance.find((a) => a.student_id === s.id);
      map[s.id] = record ? record.present : false;
    });
    setPresence(map);
    setHasRecords(attendance.length > 0);
    setLoading(false);
  }

  function toggle(studentId) {
    setPresence((p) => ({ ...p, [studentId]: !p[studentId] }));
    setSaved(false);
  }

  function markAll(value) {
    const map = {};
    students.forEach((s) => (map[s.id] = value));
    setPresence(map);
    setSaved(false);
  }

  async function handleSave() {
    setSaving(true);
    const records = students.map((s) => ({ student_id: s.id, present: !!presence[s.id] }));
    await saveAttendance(classId, date, records, session.user.id);
    setSaving(false);
    setSaved(true);
    setHasRecords(true);
  }

  async function handleDeleteDay() {
    if (!confirm(`Excluir a chamada do dia ${formatDate(date)}? Essa ação não pode ser desfeita.`)) return;
    setDeleting(true);
    await deleteAttendanceForDate(classId, date);
    setDeleting(false);
    load();
  }

  async function handleAddVisitor(e) {
    e.preventDefault();
    if (!visitorName.trim()) return;
    setAddingVisitor(true);
    const newStudent = await createStudent({ full_name: visitorName.trim(), class_ids: [classId] });
    setVisitorName("");
    setShowVisitorForm(false);
    await load();
    setPresence((p) => ({ ...p, [newStudent.id]: true }));
    setAddingVisitor(false);
  }

  const presentCount = Object.values(presence).filter(Boolean).length;

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <label className="block text-sm text-ink/70 mb-1">Data</label>
          <input type="date" className="input w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <p className="text-sm text-ink/60">
          {presentCount} de {students.length} presente(s)
        </p>
      </div>

      {loading && <p className="text-sm text-ink/50">Carregando alunos…</p>}

      {!loading && (
        <>
          {students.length > 0 && (
            <div className="flex gap-2 mb-3">
              <button onClick={() => markAll(true)} className="btn-ghost text-xs px-2.5 py-1">Marcar todos presentes</button>
              <button onClick={() => markAll(false)} className="btn-ghost text-xs px-2.5 py-1">Marcar todos ausentes</button>
            </div>
          )}

          {students.length === 0 && <p className="text-sm text-ink/50 mb-3">Nenhum aluno nesta turma ainda.</p>}

          {students.length > 0 && (
            <div className="divide-y divide-ink/8 border border-ink/8 rounded-lg overflow-hidden">
              {students.map((s) => (
                <label key={s.id} className="flex items-center justify-between gap-3 p-3 cursor-pointer hover:bg-parchment/50">
                  <span className="text-sm text-ink/85">{s.full_name}</span>
                  <input
                    type="checkbox"
                    className="w-5 h-5 accent-sage"
                    checked={!!presence[s.id]}
                    onChange={() => toggle(s.id)}
                  />
                </label>
              ))}
            </div>
          )}

          <div className="mt-3">
            {!showVisitorForm ? (
              <button onClick={() => setShowVisitorForm(true)} className="text-sm text-navy/70 hover:text-navy underline">
                + Adicionar visitante de hoje
              </button>
            ) : (
              <form onSubmit={handleAddVisitor} className="flex flex-wrap gap-2 items-center bg-parchment/50 rounded-lg p-3">
                <input
                  autoFocus
                  className="input flex-1 min-w-[160px]"
                  placeholder="Nome do visitante"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                />
                <button type="submit" disabled={addingVisitor} className="btn-gold text-sm px-3 py-1.5">
                  {addingVisitor ? "Adicionando…" : "Adicionar e marcar presente"}
                </button>
                <button type="button" onClick={() => { setShowVisitorForm(false); setVisitorName(""); }} className="btn-ghost text-sm px-3 py-1.5">
                  Cancelar
                </button>
              </form>
            )}
            <p className="text-xs text-ink/50 mt-1">
              Cadastra uma criança na hora, sem sair da chamada — dá pra completar os dados dela depois, na aba Alunos.
            </p>
          </div>

          <div className="mt-4 flex items-center gap-3 flex-wrap">
            <button onClick={handleSave} disabled={saving || students.length === 0} className="btn-primary">
              {saving ? "Salvando…" : "Salvar chamada"}
            </button>
            {saved && <span className="text-sm text-sage">Chamada salva ✓</span>}
            {hasRecords && (
              <button onClick={handleDeleteDay} disabled={deleting} className="text-sm text-rose ml-auto">
                {deleting ? "Excluindo…" : "Excluir chamada deste dia"}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
