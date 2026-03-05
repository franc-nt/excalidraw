import { useState } from "react";
import { apiLogin, apiRegister } from "../data/api";

import type { ApiUser } from "../data/api";

import "./DrawingsDashboard.scss";

interface AuthDialogProps {
  onAuth: (user: ApiUser) => void;
  onSkip: () => void;
}

export const AuthDialog = ({ onAuth, onSkip }: AuthDialogProps) => {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") {
        const { user } = await apiLogin(email, password);
        onAuth(user);
      } else {
        const { user } = await apiRegister(email, password, name);
        onAuth(user);
      }
    } catch (err: any) {
      setError(err.message || "Erro ao autenticar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="drawings-overlay">
      <div className="auth-dialog">
        <h2>{mode === "login" ? "Entrar" : "Criar conta"}</h2>

        <div className="auth-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => {
              setMode("login");
              setError("");
            }}
          >
            Login
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            onClick={() => {
              setMode("register");
              setError("");
            }}
          >
            Cadastro
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <input
              type="text"
              placeholder="Nome (opcional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="auth-input"
            />
          )}
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="auth-input"
          />
          <input
            type="password"
            placeholder="Senha (min. 6 caracteres)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="auth-input"
          />

          {error && <div className="auth-error">{error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading
              ? "Carregando..."
              : mode === "login"
                ? "Entrar"
                : "Criar conta"}
          </button>
        </form>

        <button className="auth-skip" onClick={onSkip}>
          Continuar sem conta (somente local)
        </button>
      </div>
    </div>
  );
};
