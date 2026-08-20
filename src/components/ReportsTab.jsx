import { useEffect, useState } from "react";
import {
  allClassesReport,
  listStudents,
  studentAttendanceReport,
  overallAttendanceSummary,
  overallAttendanceTimeline,
} from "../lib/api";
import { downloadCSV } from "../lib/csv";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

function firstDayOfMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
}
function formatDateShort(iso) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

export default function ReportsTab() {
  const [startDate, setStartDate] = useState(firstDayOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [rows, setRows] = useState([]);
  const [sortBy, setSortBy] = useState("nome"); // "nome" | "porcentagem"
  const [loading, setLoading] = useState(true);

  const [summary, setSummary] = useState(null);
  const [timeline, setTimeline] = useState([]);

  const [expandedClass, setExpandedClass] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentReports, setStudentReports] = useState({});
  const [expandedClassData, setExpandedClassData] = useState(null); // { byDate, timeline }

  async function refresh() {
    setLoading(true);
    const [rowsData, summaryData, timelineData] = await Promise.all([
      allClassesReport(startDate, endDate),
      overallAttendanceSummary(startDate, endDate),
      overallAttendanceTimeline(startDate, endDate),
    ]);
    setRows(rowsData);
    setSummary(summaryData);
    setTimeline(timelineData);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    setExpandedClass(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startDate, endDate]);

  async function toggleClass(classId, classReport) {
    if (expandedClass === classId) {
      setExpandedClass(null);
      return;
    }
    setExpandedClass(classId);
    setExpandedClassData(classReport);
    const list = await listStudents(classId);
    setStudents(list);
    const reports = {};
    for (const s of list) {
      reports[s.id] = await studentAttendanceReport(s.id, startDate, endDate);
    }
    setStudentReports(reports);
  }

  function exportSummaryCSV() {
    downloadCSV(
      `presenca-turmas_${startDate}_a_${endDate}.csv`,
      ["Turma", "Porcentagem de presença", "Registros no período"],
      sortedRows.map(({ class: c, percentage, totalRecords }) => [
        c.name,
        percentage === null ? "sem registros" : `${percentage}%`,
        totalRecords,
      ])
    );
  }

  function exportClassStudentsCSV(className) {
    downloadCSV(
      `presenca-alunos_${className}_${startDate}_a_${endDate}.csv`,
      ["Aluno", "Porcentagem de presença", "Registros no período"],
      students.map((s) => [
        s.full_name,
        studentReports[s.id]?.percentage === null || studentReports[s.id]?.percentage === undefined
          ? "sem registros"
          : `${studentReports[s.id].percentage}%`,
        studentReports[s.id]?.totalRecords ?? 0,
      ])
    );
  }

  const sortedRows = [...rows].sort((a, b) => {
    if (sortBy === "porcentagem") {
      return (b.percentage ?? -1) - (a.percentage ?? -1);
    }
    return a.class.name.localeCompare(b.class.name, "pt-BR");
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-sm text-ink/70 mb-1">De</label>
            <input type="date" className="input" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm text-ink/70 mb-1">Até</label>
            <input type="date" className="input" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </div>
        {rows.length > 0 && (
          <button onClick={exportSummaryCSV} className="btn-ghost text-sm px-3 py-1.5">
            ⬇ Exportar CSV
          </button>
        )}
      </div>

      {/* Resumo geral da escola dominical */}
      <div className="card p-5 mb-4 grid sm:grid-cols-[auto,1fr] gap-5 items-center">
        <div className="text-center sm:text-left sm:border-r sm:border-ink/8 sm:pr-5">
          <p className="font-display text-4xl text-navy">
            {summary?.percentage === null || summary?.percentage === undefined ? "—" : `${summary.percentage}%`}
          </p>
          <p className="text-sm text-ink/50 mt-1">presença geral · {summary?.totalRecords ?? 0} registro(s)</p>
        </div>
        <div className="h-32">
          {timeline.length > 1 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(27,36,54,0.08)" />
                <XAxis dataKey="date" tickFormatter={formatDateShort} tick={{ fontSize: 11, fill: "#1B2436aa" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#1B2436aa" }} width={32} />
                <Tooltip
                  formatter={(v) => [`${v}%`, "Presença"]}
                  labelFormatter={formatDateShort}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid rgba(27,36,54,0.1)" }}
                />
                <Line type="monotone" dataKey="percentage" stroke="#C6972E" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-ink/40">
              Poucos dados no período para mostrar um gráfico
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-2">
        <label className="text-sm text-ink/70">Ordenar por:</label>
        <select className="input w-auto" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="nome">Nome da turma</option>
          <option value="porcentagem">Porcentagem (maior primeiro)</option>
        </select>
      </div>

      <div className="card divide-y divide-ink/8">
        {loading && <p className="p-5 text-sm text-ink/50">Calculando…</p>}
        {!loading && rows.length === 0 && <p className="p-5 text-sm text-ink/50">Nenhuma turma cadastrada.</p>}
        {sortedRows.map((row) => {
          const { class: c, percentage, totalRecords } = row;
          return (
            <div key={c.id}>
              <button onClick={() => toggleClass(c.id, row)} className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-parchment/50 transition">
                <div>
                  <p className="font-semibold text-navy">{c.name}</p>
                  <p className="text-sm text-ink/50">{totalRecords} registro(s) no período</p>
                </div>
                <PercentBadge value={percentage} />
              </button>

              {expandedClass === c.id && (
                <div className="px-4 pb-4">
                  {expandedClassData?.timeline?.length > 1 && (
                    <div className="h-24 mb-3">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={expandedClassData.timeline} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                          <XAxis dataKey="date" tickFormatter={formatDateShort} tick={{ fontSize: 10, fill: "#1B2436aa" }} />
                          <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#1B2436aa" }} width={30} />
                          <Tooltip formatter={(v) => [`${v}%`, "Presença"]} labelFormatter={formatDateShort} contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                          <Line type="monotone" dataKey="percentage" stroke="#243356" strokeWidth={2} dot={{ r: 2.5 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                  <div className="flex justify-end mb-2">
                    {students.length > 0 && (
                      <button onClick={() => exportClassStudentsCSV(c.name)} className="text-xs text-navy/70 hover:text-navy underline">
                        Exportar esta turma em CSV
                      </button>
                    )}
                  </div>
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
          );
        })}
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
