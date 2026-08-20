import { useEffect, useState } from "react";
import { listClasses, createClass, updateClass, deleteClass } from "../lib/api";

export default function ClassesTab() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function refresh() {
    setLoading(true);
    setClasses(await listClasses());
    setLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await updateClass(editingId, { name, description });
      } else {
        await createClass({ name, description });
      }
      setName("");
      setDescription("");
      setEditingId(null);
      refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(c) {
    setEditingId(c.id);
    setName(c.name);
    setDescription(c.description || "");
  }

  async function handleDelete(id) {
    if (!confirm("Excluir esta turma? Os alunos vinculados deixarão de pertencer a ela (mas continuam cadastrados, e o histórico de presença é mantido).")) return;
    await deleteClass(id);
    refresh();
  }

  return (
    <div className="grid md:grid-cols-[1fr,320px] gap-6">
      <div className="card divide-y divide-ink/8">
        {loading && <p className="p-5 text-sm text-ink/50">Carregando…</p>}
        {!loading && classes.length === 0 && (
          <p className="p-5 text-sm text-ink/50">Nenhuma turma cadastrada ainda.</p>
        )}
        {classes.map((c) => (
          <div key={c.id} className="p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-navy">{c.name}</p>
              {c.description && <p className="text-sm text-ink/60">{c.description}</p>}
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => startEdit(c)} className="btn-ghost text-sm px-3 py-1">Editar</button>
              <button onClick={() => handleDelete(c.id)} className="text-sm text-rose px-2">Excluir</button>
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="card p-5 space-y-3 h-fit">
        <p className="font-semibold text-navy">{editingId ? "Editar turma" : "Nova turma"}</p>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Nome da turma</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ex: Jardim de Infância" />
        </div>
        <div>
          <label className="block text-sm text-ink/70 mb-1">Descrição (opcional)</label>
          <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex: 4 a 6 anos" />
        </div>
        {error && <p className="text-sm text-rose">{error}</p>}
        <div className="flex gap-2">
          <button type="submit" className="btn-primary">{editingId ? "Salvar" : "Adicionar"}</button>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setName(""); setDescription(""); }}>
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
