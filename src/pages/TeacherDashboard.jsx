import { useEffect, useState } from "react";
import { listClasses, listStudents, classAttendanceReport, studentAttendanceReport } from "../lib/api";
import AttendanceSheet from "../components/AttendanceSheet.jsx";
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

export default function TeacherDashboard() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("chamada");

  useEffect(() => {
    listClasses().then((data) => {
      setClasses(data);
      if (data.length > 0) setSelectedClass(data[0].id);
      setLoading(false);
    });
  }, []);

  if (loading) return <p className="text-sm text-ink/50">Carregando…</p>;

  if (classes.length === 0) {
    return (
      <div className="card p-6 text-center text-ink/60">
        Você ainda não tem nenhuma turma vinculada. Peça para o administrador
        liberar o acesso à sua sala.
      </div>
    );
  }

  const currentClass = classes.find((c) => c.id === selectedClass);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        {classes.length > 1 ? (
          <select className="input w-auto" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        ) : (
          <p className="font-display text-xl text-navy">{classes[0].name}</p>
        )}

        <div className="flex gap-1">
          <button
            onClick={() => setTab("chamada")}
            className={`text-sm font-semibold px-3 py-1.5 rounded-lg ${tab === "chamada" ? "bg-navy text-white" : "text-ink/60 hover:bg-ink/5"}`}
          >
            Chamada
          </button>
          <button
            onClick={() => setTab("relatorio")}
            className={`text-sm font-semibold px-3 py-1.5 rounded-lg ${tab === "relatorio" ? "bg-navy text-white" : "text-ink/60 hover:bg-ink/5"}`}
          >
            Relatório
          </button>
        </div>
      </div>

      {tab === "chamada" && <AttendanceSheet classId={selectedClass} />}
      {tab === "relatorio" && <ClassReport classId={selectedClass} className={currentClass?.name} />}
    </div>
  );
}

function ClassReport({ classId, className }) {
  const [startDate, setStartDate] = useState(firstDayOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [report, setReport] = useState(null);
  const [students, setStudents] = useState([]);
  const [studentReports, setStudentReports] = useState({});
  const [loadingStudents, setLoadingStudents] = useState(true);

  useEffect(() => {
    if (!classId) return;
    setLoadingStudents(true);
    classAttendanceReport(classId, startDate, endDate).then(setReport);
    listStudents(classId).then(async (list) => {
      setStudents(list);
      const reports = {};
      for (const s of list) {
        reports[s.id] = await studentAttendanceReport(s.id, startDate, endDate);
      }
      setStudentReports(reports);
      setLoadingStudents(false);
    });
  }, [classId, startDate, endDate]);

  function exportCSV() {
    downloadCSV(
      `presenca-${className || "turma"}_${startDate}_a_${endDate}.csv`,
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

  return (
    <div className="card p-5">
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
        {students.length > 0 && (
          <button onClick={exportCSV} className="btn-ghost text-sm px-3 py-1.5">
            ⬇ Exportar CSV
          </button>
        )}
      </div>

      {report && (
        <div className="text-center py-4 border-b border-ink/8 mb-3">
          <p className="font-display text-4xl text-navy">
            {report.percentage === null ? "—" : `${report.percentage}%`}
          </p>
          <p className="text-sm text-ink/50 mt-1">
            de presença no período · {report.totalRecords} registro(s)
          </p>
        </div>
      )}

      {report?.timeline?.length > 1 && (
        <div className="h-28 mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={report.timeline} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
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
        </div>
      )}

      {loadingStudents && <p className="text-sm text-ink/50">Carregando alunos…</p>}
      {!loadingStudents && students.length > 0 && (
        <div className="divide-y divide-ink/8">
          {students.map((s) => (
            <div key={s.id} className="p-2.5 flex items-center justify-between gap-3">
              <p className="text-sm text-ink/80">{s.full_name}</p>
              <PercentBadge value={studentReports[s.id]?.percentage ?? null} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PercentBadge({ value }) {
  if (value === null || value === undefined) {
    return <span className="text-xs text-ink/40">sem registros</span>;
  }
  const color = value >= 75 ? "text-sage" : value >= 50 ? "text-gold" : "text-rose";
  return <span className={`font-display font-semibold text-sm ${color}`}>{value}%</span>;
}
