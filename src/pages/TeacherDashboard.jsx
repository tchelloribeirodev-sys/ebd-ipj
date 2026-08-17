import { useEffect, useState } from "react";
import { listClasses, classAttendanceReport } from "../lib/api";
import AttendanceSheet from "../components/AttendanceSheet.jsx";

function firstDayOfMonth() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toISOString().slice(0, 10);
}
function today() {
  return new Date().toISOString().slice(0, 10);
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
      {tab === "relatorio" && <ClassReport classId={selectedClass} />}
    </div>
  );
}

function ClassReport({ classId }) {
  const [startDate, setStartDate] = useState(firstDayOfMonth());
  const [endDate, setEndDate] = useState(today());
  const [report, setReport] = useState(null);

  useEffect(() => {
    if (!classId) return;
    classAttendanceReport(classId, startDate, endDate).then(setReport);
  }, [classId, startDate, endDate]);

  return (
    <div className="card p-5">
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

      {report && (
        <div className="text-center py-4">
          <p className="font-display text-4xl text-navy">
            {report.percentage === null ? "—" : `${report.percentage}%`}
          </p>
          <p className="text-sm text-ink/50 mt-1">
            de presença no período · {report.totalRecords} registro(s)
          </p>
        </div>
      )}
    </div>
  );
}
