import { useEffect, useState } from "react";
import { listStudents, getAttendanceForDate, saveAttendance } from "../lib/api";
import { useAuth } from "../lib/AuthContext";

export default function AttendanceSheet({ classId }) {
  const { session } = useAuth();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState([]);
  const [presence, setPresence] = useState({}); // student_id -> boolean
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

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
      {!loading && students.length === 0 && <p className="text-sm text-ink/50">Nenhum aluno nesta turma.</p>}

      {!loading && students.length > 0 && (
        <>
          <div className="flex gap-2 mb-3">
            <button onClick={() => markAll(true)} className="btn-ghost text-xs px-2.5 py-1">Marcar todos presentes</button>
            <button onClick={() => markAll(false)} className="btn-ghost text-xs px-2.5 py-1">Marcar todos ausentes</button>
          </div>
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
          <div className="mt-4 flex items-center gap-3">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? "Salvando…" : "Salvar chamada"}
            </button>
            {saved && <span className="text-sm text-sage">Chamada salva ✓</span>}
          </div>
        </>
      )}
    </div>
  );
}
