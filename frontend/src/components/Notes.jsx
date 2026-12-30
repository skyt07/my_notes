import { useEffect, useRef, useState } from "react";
import {
  Archive,
  BookOpen,
  MoreHorizontal,
  Pin,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import ConfirmDialog from "./Confirm";

export const COLORS = ["blue", "pink", "yellow", "green", "purple"];

export function timeAgo(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString();
}

export function editedAt(note) {
  if (!note) return "";
  const created = new Date(note.created_at || 0).getTime();
  const updated = new Date(note.updated_at || 0).getTime();
  if (created === updated) return "";
  return new Date(updated).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NoteCard({
  note,
  onEdit,
  onPin,
  onArchive,
  onTrash,
  onColor,
  onRead,
  onRestore,
  onDelete,
  mode,
}) {
  const [confirm, setConfirm] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const kebabRef = useRef(null);
  const cardRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointerDown = (e) => {
      if (menuRef.current?.contains(e.target)) return;
      if (kebabRef.current?.contains(e.target)) return;
      setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        kebabRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    menuRef.current?.querySelector('[role="menuitem"]')?.focus();
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const menu = menuRef.current;
    const card = cardRef.current;
    if (!menu || !card) return;
    const cardRect = card.getBoundingClientRect();
    const kebabRect = kebabRef.current?.getBoundingClientRect();
    const menuH = menu.offsetHeight || 260;
    const spaceBelow = window.innerHeight - cardRect.bottom;
    const spaceAbove = kebabRect ? kebabRect.top : cardRect.top;
    if (spaceBelow < menuH + 12 && spaceAbove >= menuH + 12) {
      menu.style.top = "auto";
      const gap = kebabRect ? kebabRect.top - cardRect.top : 12;
      menu.style.bottom = `${card.offsetHeight - gap + 6}px`;
    } else {
      menu.style.top = "";
      menu.style.bottom = "";
    }
  }, [menuOpen]);

  const choose = (action) => () => {
    setMenuOpen(false);
    action();
  };

  const askDelete = () => {
    setMenuOpen(false);
    setConfirm(true);
  };

  const renderItems = () => {
    if (mode === "trash") {
      return (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={choose(() => onRestore(note.id))}
          >
            <RotateCcw size={15} /> Restore
          </button>
          <button
            type="button"
            role="menuitem"
            className="danger"
            onClick={askDelete}
          >
            <Trash2 size={15} /> Delete forever
          </button>
        </>
      );
    }
    if (mode === "archive") {
      return (
        <>
          <button
            type="button"
            role="menuitem"
            onClick={choose(() => onRestore(note.id))}
          >
            <RotateCcw size={15} /> Restore to notes
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={choose(() => onTrash(note.id))}
          >
            <Archive size={15} /> Move to trash
          </button>
        </>
      );
    }
    return (
      <>
        {onRead && (
          <button
            type="button"
            role="menuitem"
            onClick={choose(() => onRead(note))}
          >
            <BookOpen size={15} /> Read
          </button>
        )}
        <button
          type="button"
          role="menuitem"
          onClick={choose(() => onEdit(note))}
        >
          <Pencil size={15} /> Edit
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={choose(() => onPin(note.id))}
        >
          <Pin size={15} /> {note.is_pinned ? "Unpin" : "Pin"}
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={choose(() => onArchive(note.id))}
        >
          <Archive size={15} /> Archive
        </button>
        <button
          type="button"
          role="menuitem"
          className="danger"
          onClick={choose(() => onTrash(note.id))}
        >
          <Trash2 size={15} /> Trash
        </button>
        <div className="menu-divider" role="separator" />
        <div className="menu-label" id={`color-label-${note.id}`}>
          Color
        </div>
        <div
          className="menu-colors"
          role="group"
          aria-labelledby={`color-label-${note.id}`}
        >
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch ${note.color === c ? "active" : ""}`}
              aria-label={`Color: ${c}`}
              aria-pressed={note.color === c}
              onClick={choose(() => onColor?.(note.id, c))}
              style={{ background: `var(--${c})` }}
            />
          ))}
        </div>
      </>
    );
  };

  return (
    <div ref={cardRef} className={`card ${note.color}`}>
      <div className="card-head">
        <h3>{note.title || "Untitled"}</h3>
        <div className="card-head-end">
          {note.is_pinned && (
            <span className="pin-chip" title="Pinned">
              <Pin size={12} /> Pinned
            </span>
          )}
          <button
            ref={kebabRef}
            type="button"
            className={`card-kebab ${menuOpen ? "active" : ""}`}
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((o) => !o);
            }}
          >
            <MoreHorizontal size={18} />
          </button>
        </div>
      </div>
      <p>{note.content || "No content"}</p>
      <div className="meta">
        {editedAt(note) ? (
          <>
            <span style={{ color: "var(--accent)" }}>{"Edited · "}</span>
            {editedAt(note)}
          </>
        ) : (
          timeAgo(note.created_at)
        )}
      </div>
      {menuOpen && (
        <div
          className="card-menu"
          ref={menuRef}
          role="menu"
          aria-label="Note actions"
        >
          {renderItems()}
        </div>
      )}
      {confirm && (
        <ConfirmDialog
          open
          title="Delete note?"
          message="This will permanently delete the note. This cannot be undone."
          confirmLabel="Delete permanently"
          danger
          onConfirm={() => {
            setConfirm(false);
            onDelete(note.id);
          }}
          onClose={() => setConfirm(false)}
        />
      )}
    </div>
  );
}

export function NoteModal({ note, folders, onClose, onSave }) {
  const isEdit = Boolean(note?.id);
  const [form, setForm] = useState(() =>
    isEdit
      ? {
          title: note.title || "",
          content: note.content || "",
          folder_id: note.folder_id ?? "",
          color: note.color || "yellow",
          is_pinned: !!note.is_pinned,
        }
      : {
          title: "",
          content: "",
          folder_id: "",
          color: "yellow",
          is_pinned: false,
        },
  );

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      folder_id: form.folder_id ? Number(form.folder_id) : null,
    });
  };

  return (
    <div className="modal-bg" onClick={onClose} role="presentation">
      <form
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-modal-title"
      >
        <div className="modal-head">
          <h2 id="note-modal-title">{isEdit ? "Edit note" : "New note"}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <label className="field">
          <span>Title</span>
          <input
            className="input"
            placeholder="Title"
            autoFocus
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Content</span>
          <textarea
            className="input"
            rows="8"
            placeholder="Write…"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
          />
        </label>
        <div className="form-grid">
          <label className="field">
            <span>Folder</span>
            <select
              className="input"
              value={form.folder_id || ""}
              onChange={(e) => setForm({ ...form, folder_id: e.target.value })}
            >
              <option value="">No folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            <span>Color</span>
            <div className="swatch-row">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`swatch-btn ${form.color === c ? "active" : ""}`}
                  style={{ background: `var(--${c})` }}
                  onClick={() => setForm({ ...form, color: c })}
                  aria-label={`Color: ${c}`}
                  aria-pressed={form.color === c}
                  title={c}
                />
              ))}
            </div>
          </div>
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={form.is_pinned}
            onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
          />
          Pin this note
        </label>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn">{isEdit ? "Save changes" : "Create note"}</button>
        </div>
      </form>
    </div>
  );
}

export function NoteViewModal({ note, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="modal-bg" onClick={onClose} role="presentation">
      <div
        className="modal modal-read"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-view-title"
      >
        <div className="modal-head">
          <h2 id="note-view-title">{note.title || "Untitled"}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        <div className="note-view-content">{note.content || "No content"}</div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}