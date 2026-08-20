// Gera um CSV com separador ";" (padrão do Excel em pt-BR, evita conflito
// com vírgula decimal) e força UTF-8 com BOM para acentos aparecerem certo.
export function downloadCSV(filename, headers, rows) {
  const escape = (val) => {
    const str = String(val ?? "");
    if (/[",;\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };

  const lines = [headers.map(escape).join(";"), ...rows.map((r) => r.map(escape).join(";"))];
  const csv = "\uFEFF" + lines.join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
