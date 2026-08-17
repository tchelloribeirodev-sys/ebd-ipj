import { useAuth } from "../lib/AuthContext";

export default function Layout({ children }) {
  const { profile, signOut, isAdmin } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="bg-navy text-white">
        <div className="max-w-5xl mx-auto px-5 py-4 flex items-center justify-between">
          <div>
            <p className="font-display text-lg leading-none tracking-wide">Escola Dominical</p>
            <p className="text-xs text-goldlight/90 mt-1">
              {isAdmin ? "Painel do administrador" : "Painel do professor"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:block text-sm text-white/80">{profile?.full_name}</span>
            <button onClick={signOut} className="text-sm bg-white/10 hover:bg-white/20 rounded-lg px-3 py-1.5 transition">
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-5 py-6">{children}</main>
    </div>
  );
}
