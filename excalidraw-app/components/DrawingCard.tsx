import { useState } from "react";

import "./DrawingsDashboard.scss";

interface DrawingCardProps {
  id: string;
  name: string;
  thumbnail?: string | null;
  updatedAt: string | number;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRename: (id: string, newName: string) => void;
}

export const DrawingCard = ({
  id,
  name,
  thumbnail,
  updatedAt,
  onOpen,
  onDelete,
  onDuplicate,
  onRename,
}: DrawingCardProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(name);
  const [showMenu, setShowMenu] = useState(false);

  const handleRename = () => {
    if (editName.trim() && editName !== name) {
      onRename(id, editName.trim());
    }
    setIsEditing(false);
  };

  const formattedDate =
    typeof updatedAt === "string"
      ? new Date(updatedAt).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : new Date(updatedAt).toLocaleDateString("pt-BR", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

  return (
    <div className="drawing-card" onDoubleClick={() => onOpen(id)}>
      <div className="drawing-card__thumbnail" onClick={() => onOpen(id)}>
        {thumbnail ? (
          <img src={thumbnail} alt={name} />
        ) : (
          <div className="drawing-card__placeholder">
            <svg
              width="48"
              height="48"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <path d="M9 3v18M3 9h18" />
            </svg>
          </div>
        )}
      </div>

      <div className="drawing-card__info">
        {isEditing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleRename();
              }
              if (e.key === "Escape") {
                setIsEditing(false);
                setEditName(name);
              }
            }}
            autoFocus
            className="drawing-card__name-input"
          />
        ) : (
          <span
            className="drawing-card__name"
            onDoubleClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
          >
            {name}
          </span>
        )}
        <span className="drawing-card__date">{formattedDate}</span>
      </div>

      <div className="drawing-card__actions">
        <button
          className="drawing-card__menu-btn"
          onClick={(e) => {
            e.stopPropagation();
            setShowMenu(!showMenu);
          }}
          title="Menu"
        >
          &#8942;
        </button>
        {showMenu && (
          <div
            className="drawing-card__menu"
            onMouseLeave={() => setShowMenu(false)}
          >
            <button onClick={() => { onOpen(id); setShowMenu(false); }}>
              Abrir
            </button>
            <button
              onClick={() => {
                setIsEditing(true);
                setShowMenu(false);
              }}
            >
              Renomear
            </button>
            <button onClick={() => { onDuplicate(id); setShowMenu(false); }}>
              Duplicar
            </button>
            <button
              className="danger"
              onClick={() => { onDelete(id); setShowMenu(false); }}
            >
              Excluir
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
