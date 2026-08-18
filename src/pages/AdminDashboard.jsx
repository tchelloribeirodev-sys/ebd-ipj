import { useState } from "react";
import ClassesTab from "../components/ClassesTab.jsx";
import TeachersTab from "../components/TeachersTab.jsx";
import StudentsTab from "../components/StudentsTab.jsx";
import ReportsTab from "../components/ReportsTab.jsx";
import AdminsTab from "../components/AdminsTab.jsx";

const TABS = [
  { key: "turmas", label: "Turmas" },
  { key: "professores", label: "Professores" },
  { key: "alunos", label: "Alunos" },
  { key: "relatorios", label: "Relatórios" },
  { key: "administradores", label: "Administradores" },
];

export default function AdminDashboard() {
  const [tab, setTab] = useState("turmas");

  return (
    <div>
      <nav className="flex gap-1 mb-6 border-b border-ink/10 overflow-x-auto">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-semibold rounded-t-lg -mb-px border-b-2 transition whitespace-nowrap ${
              tab === t.key
                ? "border-gold text-navy"
                : "border-transparent text-ink/50 hover:text-ink/80"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab === "turmas" && <ClassesTab />}
      {tab === "professores" && <TeachersTab />}
      {tab === "alunos" && <StudentsTab />}
      {tab === "relatorios" && <ReportsTab />}
      {tab === "administradores" && <AdminsTab />}
    </div>
  );
}
