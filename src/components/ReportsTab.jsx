import { useEffect, useState } from "react";
import { allClassesReport, listStudents, studentAttendanceReport } from "../lib/api";

function firstDayOfMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function ReportsTab() {
  const [startDate, setStartDate] = useState(firstDayOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  const [expandedClass, setExpandedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentReports, setStudentReports] = useState({});

  async function refresh() {
    setLoading(true);
    setRows(await allClassesReport(startDate, endDate));
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  async function toggleClass(classId) {
    if (expandedClass === classId) {
      setExpandedClass(null);
      return;
    }
    setExpandedClass(classId);
    const list = await listStudents(classId);
    setStudents(list);
    const reports = {};
    for (const s of list) {
      reports[s.id] = await studentAttendanceReport(s.id, startDate, endDate);
    }
    setStudentReports(reports);
  }

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 mb-5">
        <div>
          <label className="block text-sm text-ink/70 mb-1">De</label>
          <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Até</label>
          <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      <div className="card divide-y divide-ink/8">
        {loading && <p className="p-5 text-sm text-ink/50">Calculando…</p>}
        {!loading && rows.length === 0 && <p className="p-5 text-sm text-ink/50">Nenhuma turma cadastrada.</p>}
        {rows.map(({ class: c, percentage, totalRecords }) => (
          <div key={c.id}>
            <button onClick={() => toggleClass(c.id)} className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-parchment/50 transition">
              <div>
                <p className="font-semibold text-navy">{c.name}</p>
                <p className="text-sm text-ink/50">{totalRecords} registro(s) no período</p>
              </div>
              <PercentBadge value={percentage} />
            </button>

            {expandedClass === c.id && (
              <div className="px-4 pb-4">
                <div className="bg-parchment/50 rounded-lg divide-y divide-ink/8">
                  {students.length === 0 && <p className="p-3 text-sm text-ink/50">Nenhum aluno nesta turma.</p>}
                  {students.map((s) => (
                    <div key={s.id} className="p-3 flex items-center justify-between gap-3">
                      <p className="text-sm text-ink/80">{s.full_name}</p>
                      <PercentBadge value={studentReports[s.id]?.percentage ?? null} small />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PercentBadge({ value, small }) {
  if (value === null || value === undefined) {
    return <span className="text-xs text-ink/40">sem registros</span>;
  }
  const color = value >= 75 ? "text-sage" : value >= 50 ? "text-gold" : "text-rose";
  return (
    <span className={`font-display font-semibold ${small ? "text-sm" : "text-lg"} ${color}`}>
      {value}%
    </span>
  );
}
