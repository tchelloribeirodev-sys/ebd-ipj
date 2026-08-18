import { useState } from "react";
import { useAuth } from "../lib/AuthContext";
import ChangePasswordModal from "./ChangePasswordModal.jsx";

export default function Layout({ children }) {
  const { profile, signOut, isAdmin } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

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

          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="flex items-center gap-2 text-sm bg-white/10 hover:bg-white/20 rounded-lg px-3 py-1.5 transition"
            >
              {profile?.full_name}
              <span className="text-white/60">▾</span>
            </button>

            {menuOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-white text-ink rounded-lg shadow-lg border border-ink/10 py-1 z-20">
                  <button
                    onClick={() => { setShowPasswordModal(true); setMenuOpen(false); }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-parchment"
                  >
                    Alterar senha
                  </button>
                  <button
                    onClick={signOut}
                    className="w-full text-left px-4 py-2 text-sm text-rose hover:bg-parchment"
                  >
                    Sair
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-5 py-6">{children}</main>

      {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />}
    </div>
  );
}
