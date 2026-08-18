import { supabase } from "./supabaseClient";

// ---------- Turmas ----------
export async function listClasses() {
  const { data, error } = await supabase.from("classes").select("*").order("name");
  if (error) throw error;
  return data;
}

export async function createClass({ name, description }) {
  const { data, error } = await supabase.from("classes").insert({ name, description }).select().single();
  if (error) throw error;
  return data;
}

export async function updateClass(id, fields) {
  const { error } = await supabase.from("classes").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteClass(id) {
  const { error } = await supabase.from("classes").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Professores ----------
export async function listTeachers() {
  const { data, error } = await supabase.from("profiles").select("*, class_teachers(class_id, classes(name))").eq("role", "teacher").order("full_name");
  if (error) throw error;
  return data;
}

export async function setTeacherClasses(teacherId, classIds) {
  const { error: delError } = await supabase.from("class_teachers").delete().eq("teacher_id", teacherId);
  if (delError) throw delError;
  if (classIds.length > 0) {
    const rows = classIds.map((class_id) => ({ class_id, teacher_id: teacherId }));
    const { error } = await supabase.from("class_teachers").insert(rows);
    if (error) throw error;
  }
}

// ---------- Administradores ----------
export async function listAdmins() {
  const { data, error } = await supabase.from("profiles").select("*").eq("role", "admin").order("full_name");
  if (error) throw error;
  return data;
}

// ---------- Criação de usuários (professor ou admin) ----------
export async function createUser({ email, full_name, password, role, class_ids }) {
  const { data: sessionData } = await supabase.auth.getSession();
  const token = sessionData.session?.access_token;
  const { data, error } = await supabase.functions.invoke("create-user", {
    body: { email, full_name, password, role, class_ids },
    headers: { Authorization: `Bearer ${token}` },
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return data;
}
// ---------- Alunos ----------
export async function listStudents(classId) {
  let query = supabase.from("students").select("*, classes(name)").order("full_name");
  if (classId) query = query.eq("class_id", classId);
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export async function createStudent({ full_name, class_id, birth_date }) {
  const { data, error } = await supabase
    .from("students")
    .insert({ full_name, class_id, birth_date: birth_date || null })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateStudent(id, fields) {
  const { error } = await supabase.from("students").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteStudent(id) {
  const { error } = await supabase.from("students").delete().eq("id", id);
  if (error) throw error;
}

// ---------- Presenças ----------
export async function getAttendanceForDate(classId, date) {
  const { data, error } = await supabase
    .from("attendance")
    .select("*")
    .eq("class_id", classId)
    .eq("date", date);
  if (error) throw error;
  return data;
}

export async function saveAttendance(classId, date, records, recordedBy) {
  // records: [{ student_id, present }]
  const rows = records.map((r) => ({
    student_id: r.student_id,
    class_id: classId,
    date,
    present: r.present,
    recorded_by: recordedBy,
  }));
  const { error } = await supabase.from("attendance").upsert(rows, { onConflict: "student_id,date" });
  if (error) throw error;
}

// ---------- Relatórios ----------
export async function classAttendanceReport(classId, startDate, endDate) {
  const { data, error } = await supabase
    .from("attendance")
    .select("date, present")
    .eq("class_id", classId)
    .gte("date", startDate)
    .lte("date", endDate);
  if (error) throw error;

  const byDate = {};
  data.forEach((r) => {
    if (!byDate[r.date]) byDate[r.date] = { present: 0, total: 0 };
    byDate[r.date].total += 1;
    if (r.present) byDate[r.date].present += 1;
  });

  const totalPresent = data.filter((r) => r.present).length;
  const total = data.length;
  const percentage = total > 0 ? Math.round((totalPresent / total) * 1000) / 10 : null;

  return { byDate, percentage, totalRecords: total };
}

export async function studentAttendanceReport(studentId, startDate, endDate) {
  const { data, error } = await supabase
    .from("attendance")
    .select("date, present")
    .eq("student_id", studentId)
    .gte("date", startDate)
    .lte("date", endDate)
    .order("date");
  if (error) throw error;

  const totalPresent = data.filter((r) => r.present).length;
  const total = data.length;
  const percentage = total > 0 ? Math.round((totalPresent / total) * 1000) / 10 : null;

  return { records: data, percentage, totalRecords: total };
}

export async function allClassesReport(startDate, endDate) {
  const classes = await listClasses();
  const results = [];
  for (const c of classes) {
    const { percentage, totalRecords } = await classAttendanceReport(c.id, startDate, endDate);
    results.push({ class: c, percentage, totalRecords });
  }
  return results;
}
