import { useEffect, useState } from "react";
import {
  listStudents,
  listClasses,
  createStudent,
  updateStudent,
  setStudentClasses,
  setStudentActive,
  deleteStudent,
  birthdaysThisMonth,
} from "../lib/api";

const MONTH_NAMES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

export default function StudentsTab() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterClass, setFilterClass] = useState("");
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [birthdays, setBirthdays] = useState([]);

  const [fullName, setFullName] = useState("");
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [birthDate, setBirthDate] = useState("");
  const [guardianName, setGuardianName] = useState("");
  const [guardianPhone, setGuardianPhone] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [s, c] = await Promise.all([
        listStudents(filterClass || undefined, { includeInactive: showInactive }),
        listClasses(),
      ]);
      setStudents(s);
      setClasses(c);
    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    birthdaysThisMonth().then(setBirthdays);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClass, showInactive]);

  function toggleClass(id) {
    setSelectedClasses((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await updateStudent(editingId, {
          full_name: fullName,
          birth_date: birthDate || null,
          guardian_name: guardianName || null,
          guardian_phone: guardianPhone || null,
        });
        await setStudentClasses(editingId, selectedClasses);
      } else {
        await createStudent({
          full_name: fullName,
          birth_date: birthDate,
          guardian_name: guardianName,
          guardian_phone: guardianPhone,
          class_ids: selectedClasses,
        });
      }
      resetForm();
      refresh();
      birthdaysThisMonth().then(setBirthdays);
    } catch (err) {
      setError(err.message);
    }
  }

  function resetForm() {
    setEditingId(null);
    setFullName("");
    setSelectedClasses([]);
    setBirthDate("");
    setGuardianName("");
    setGuardianPhone("");
  }

  function startEdit(s) {
    setEditingId(s.id);
    setFullName(s.full_name);
    setSelectedClasses(s.student_classes?.map((sc) => sc.class_id) || []);
    setBirthDate(s.birth_date || "");
    setGuardianName(s.guardian_name || "");
    setGuardianPhone(s.guardian_phone || "");
  }

  async function handleToggleActive(s) {
    await setStudentActive(s.id, !s.active);
    refresh();
  }

  async function handleDelete(id) {
    if (!confirm("Excluir este aluno permanentemente e todo o histórico de presença dele? Considere arquivar em vez de excluir.")) return;
    await deleteStudent(id);
    refresh();
  }

  function normalize(str) {
    return (str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  }

  const filteredStudents = students.filter((s) => normalize(s.full_name).includes(normalize(search)));

  return (
    <div className="grid md:grid-cols-[1fr,340px] gap-6">
      <div>
        {birthdays.length > 0 && (
          <div className="card p-4 mb-4 bg-goldlight/15 border-gold/30">
            <p className="text-sm font-semibold text-navy mb-2">
              🎂 Aniversariantes de {MONTH_NAMES[new Date().getMonth()]}
            </p>
            <div className="flex flex-wrap gap-2">
              {birthdays.map((b) => (
                <span key={b.id} className="text-sm bg-white rounded-lg px-2.5 py-1 border border-gold/20">
                  Dia {b._day} · {b.full_name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="text-sm text-ink/70">Filtrar por turma:</label>
          <select className="input w-auto" value={filterClass} onChange={(e) => setFilterClass(e.target.value)}>
            <option value="">Todas as turmas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <input
            className="input w-auto flex-1 min-w-[160px]"
            placeholder="🔍 Buscar por nome…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label className="flex items-center gap-1.5 text-sm text-ink/70 whitespace-nowrap">
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
            Mostrar arquivados
          </label>
        </div>

        <div className="card divide-y divide-ink/8">
          {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
          {!loading && filteredStudents.length === 0 && <p className="p-5 text-sm text-ink/50">Nenhum aluno encontrado.</p>}
          {filteredStudents.map((s) => (
            <div key={s.id} className={`p-4 flex items-center justify-between gap-3 ${!s.active ? "opacity-50" : ""}`}>
              <div>
                <p className="font-semibold text-navy">
                  {s.full_name} {!s.active && <span className="text-xs font-normal text-ink/40">(arquivado)</span>}
                </p>
                <p className="text-sm text-ink/60">
                  {s.student_classes?.length ? s.student_classes.map((sc) => sc.classes?.name).join(", ") : "Sem turma"}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button onClick={() => startEdit(s)} className="btn-ghost text-sm px-3 py-1">Editar</button>
                <button onClick={() => handleToggleActive(s)} className="btn-ghost text-sm px-3 py-1">
                  {s.active ? "Arquivar" : "Reativar"}
                </button>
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
          <label className="block text-sm text-ink/70 mb-1">Turma(s)</label>
          <div className="flex flex-wrap gap-2">
            {classes.map((c) => (
              <label key={c.id} className="flex items-center gap-1.5 text-sm bg-parchment border border-ink/10 rounded-lg px-2.5 py-1.5 cursor-pointer">
                <input type="checkbox" checked={selectedClasses.includes(c.id)} onChange={() => toggleClass(c.id)} />
                {c.name}
              </label>
            ))}
            {classes.length === 0 && <p className="text-sm text-ink/50">Cadastre uma turma primeiro.</p>}
          </div>
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Data de nascimento (opcional)</label>
          <input type="date" className="input" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Responsável (opcional)</label>
          <input className="input" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} placeholder="Nome do pai/mãe/responsável" />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Telefone do responsável (opcional)</label>
          <input className="input" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} placeholder="(00) 00000-0000" />
        </div>
        {error && <p className="text-sm text-rose">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">{editingId ? "Salvar" : "Adicionar"}</button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm}>
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
