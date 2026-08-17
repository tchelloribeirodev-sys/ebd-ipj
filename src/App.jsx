import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./lib/AuthContext";
import Login from "./pages/Login.jsx";
import AcceptInvite from "./pages/AcceptInvite.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import TeacherDashboard from "./pages/TeacherDashboard.jsx";
import Layout from "./components/Layout.jsx";

function Gate() {
  const { session, profile, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-navy/60">
        Carregando…
      </div>
    );
  }

  if (!session) {
    return (
      <Routes>
        <Route path="/aceitar-convite" element={<AcceptInvite />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center text-navy/60 text-center px-6">
        Sua conta ainda não tem um perfil configurado. Peça para o administrador
        verificar seu cadastro.
      </div>
    );
  }

  return (
    <Layout>
      <Routes>
        <Route path="/aceitar-convite" element={<Navigate to="/" replace />} />
        {isAdmin ? (
          <Route path="*" element={<AdminDashboard />} />
        ) : (
          <Route path="*" element={<TeacherDashboard />} />
        )}
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  );
}
