import { useEffect, useState, useCallback } from "react";
import {
  apiListDrawings,
  apiCreateDrawing,
  apiDeleteDrawing,
  apiDuplicateDrawing,
  apiUpdateDrawing,
  apiLogout,
  isLoggedIn,
} from "../data/api";
import { DrawingCard } from "./DrawingCard";

import type { ApiUser, DrawingMetadata } from "../data/api";

import "./DrawingsDashboard.scss";

interface DrawingsDashboardProps {
  user: ApiUser | null;
  onOpenDrawing: (id: string) => void;
  onNewLocalDrawing: () => void;
  onLogout: () => void;
}

export const DrawingsDashboard = ({
  user,
  onOpenDrawing,
  onNewLocalDrawing,
  onLogout,
}: DrawingsDashboardProps) => {
  const [drawings, setDrawings] = useState<DrawingMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const loadDrawings = useCallback(async () => {
    if (!isLoggedIn()) {
      setLoading(false);
      return;
    }
    try {
      const list = await apiListDrawings();
      setDrawings(list);
    } catch (err) {
      console.error("Failed to load drawings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDrawings();
  }, [loadDrawings]);

  const handleCreate = async () => {
    if (!isLoggedIn()) {
      onNewLocalDrawing();
      return;
    }
    try {
      const drawing = await apiCreateDrawing({ name: "Novo quadro" });
      setDrawings((prev) => [drawing, ...prev]);
      onOpenDrawing(drawing.id);
    } catch (err) {
      console.error("Failed to create drawing:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este quadro?")) {
      return;
    }
    try {
      await apiDeleteDrawing(id);
      setDrawings((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      console.error("Failed to delete drawing:", err);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const drawing = await apiDuplicateDrawing(id);
      setDrawings((prev) => [drawing, ...prev]);
    } catch (err) {
      console.error("Failed to duplicate drawing:", err);
    }
  };

  const handleRename = async (id: string, newName: string) => {
    try {
      await apiUpdateDrawing(id, { name: newName });
      setDrawings((prev) =>
        prev.map((d) => (d.id === id ? { ...d, name: newName } : d)),
      );
    } catch (err) {
      console.error("Failed to rename drawing:", err);
    }
  };

  const handleLogout = () => {
    apiLogout();
    onLogout();
  };

  const filteredDrawings = search
    ? drawings.filter((d) =>
        d.name.toLowerCase().includes(search.toLowerCase()),
      )
    : drawings;

  return (
    <div className="drawings-dashboard">
      <header className="dashboard-header">
        <div className="dashboard-header__left">
          <h1>Meus Quadros</h1>
        </div>
        <div className="dashboard-header__right">
          {user && (
            <span className="dashboard-user">
              {user.name || user.email}
            </span>
          )}
          {isLoggedIn() && (
            <button className="dashboard-logout" onClick={handleLogout}>
              Sair
            </button>
          )}
        </div>
      </header>

      <div className="dashboard-toolbar">
        <button className="dashboard-new-btn" onClick={handleCreate}>
          + Novo Quadro
        </button>
        <input
          type="text"
          placeholder="Buscar quadros..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="dashboard-search"
        />
      </div>

      {loading ? (
        <div className="dashboard-loading">Carregando quadros...</div>
      ) : filteredDrawings.length === 0 ? (
        <div className="dashboard-empty">
          {search
            ? "Nenhum quadro encontrado"
            : "Nenhum quadro ainda. Crie seu primeiro!"}
        </div>
      ) : (
        <div className="dashboard-grid">
          {filteredDrawings.map((drawing) => (
            <DrawingCard
              key={drawing.id}
              id={drawing.id}
              name={drawing.name}
              thumbnail={drawing.thumbnail}
              updatedAt={drawing.updated_at}
              onOpen={onOpenDrawing}
              onDelete={handleDelete}
              onDuplicate={handleDuplicate}
              onRename={handleRename}
            />
          ))}
        </div>
      )}
    </div>
  );
};
