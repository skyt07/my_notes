import { useEffect, useRef, useState } from "react";
import { Edit2, FileText, Folder, Inbox, MoreHorizontal, Plus, Trash2, X } from "lucide-react";
import { foldersApi, notesApi, errMsg } from "../services/api";
import { NoteViewModal } from "../components/Notes";
import ConfirmDialog from "../components/Confirm";

const COLORS = ["blue", "pink", "yellow", "green", "purple"];

export default function Folders() {
  const [folders, setFolders] = useState([]);
  const [form, setForm] = useState({ name: "", color: "blue" });
  const [err, setErr] = useState("");
  const [view, setView] = useState(null); // { folder, items }
  const [readingNote, setReadingNote] = useState(null);
  const [renaming, setRenaming] = useState(null); // { id, name }
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [folderMenuOpen, setFolderMenuOpen] = useState(false);
  const [noteMenuOpen, setNoteMenuOpen] = useState(null); // note id whose menu is open
  const folderMenuRef = useRef(null);
  const folderKebabRef = useRef(null);
  const noteMenuRef = useRef(null);
  const noteKebabRef = useRef(null);

  const load = () =>
    foldersApi
      .list()
      .then((r) => setFolders(r.data))
      .catch((e) => setErr(errMsg(e)));

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (!folderMenuOpen) return undefined;
    const onPointerDown = (e) => {
      if (folderMenuRef.current?.contains(e.target)) return;
      if (folderKebabRef.current?.contains(e.target)) return;
      setFolderMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setFolderMenuOpen(false);
        folderKebabRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [folderMenuOpen]);

  useEffect(() => {
    if (noteMenuOpen === null) return undefined;
    const onPointerDown = (e) => {
      if (noteMenuRef.current?.contains(e.target)) return;
      if (noteKebabRef.current?.contains(e.target)) return;
      setNoteMenuOpen(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setNoteMenuOpen(null);
        noteKebabRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [noteMenuOpen]);

  const create = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await foldersApi.create({ name: form.name.trim(), color: form.color });
      setForm({ name: "", color: "blue" });
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const startRename = (f) => setRenaming({ id: f.id, name: f.name });

  const submitRename = async (e) => {
    e.preventDefault();
    const name = renaming.name.trim();
    if (!name) return;
    try {
      const current = folders.find((f) => f.id === renaming.id);
      await foldersApi.update(renaming.id, { name, color: current?.color || "blue" });
      setRenaming(null);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await foldersApi.remove(deleteTarget.id);
      if (view?.folder?.id === deleteTarget.id) setView(null);
      setDeleteTarget(null);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const showNotes = async (f) => {
    try {
      setView({ folder: f, items: (await foldersApi.notes(f.id)).data });
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const move = async (noteId, folderId) => {
    try {
      const n = (await notesApi.get(noteId)).data;
      await notesApi.update(noteId, {
        ...n,
        folder_id: folderId ? Number(folderId) : null,
      });
      if (view?.folder?.id) await showNotes(view.folder);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const readNote = (note) => {
    setNoteMenuOpen(null);
    setView(null);
    setReadingNote(note);
  };

  const removeFromFolder = async (noteId) => {
    setNoteMenuOpen(null);
    try {
      const n = (await notesApi.get(noteId)).data;
      await notesApi.update(noteId, { ...n, folder_id: null });
      if (view?.folder?.id) await showNotes(view.folder);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Folders</h1>
          <p className="muted">
            {folders.length} {folders.length === 1 ? "folder" : "folders"}
          </p>
        </div>
      </div>
      {err && (
        <p className="error" role="alert">{err}</p>
      )}
      <form className="panel create-form" onSubmit={create}>
        <Folder size={18} />
        <input
          className="input"
          placeholder="New folder name"
          aria-label="New folder name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <select
          className="input"
          aria-label="Folder color"
          value={form.color}
          onChange={(e) => setForm({ ...form, color: e.target.value })}
        >
          {COLORS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="btn">
          <Plus size={16} /> Create
        </button>
      </form>
      {folders.length === 0 ? (
        <div className="empty">
          <Folder size={28} />
          <strong>No folders yet</strong>
          <span>Create your first folder to keep notes organized.</span>
        </div>
      ) : (
        <div className="grid">
          {folders.map((f) => (
            <div
              key={f.id}
              className={`card ${f.color}`}
              onClick={() => showNotes(f)}
              style={{ cursor: "pointer" }}
            >
              {renaming?.id === f.id ? (
                <form
                  className="row rename-row"
                  onSubmit={(e) => {
                    e.stopPropagation();
                    submitRename(e);
                  }}
                  style={{ gap: 8 }}
                >
                  <input
                    className="input"
                    value={renaming.name}
                    autoFocus
                    aria-label="Folder name"
                    onChange={(e) =>
                      setRenaming({ ...renaming, name: e.target.value })
                    }
                    style={{ flex: 1, minWidth: 0 }}
                  />
                  <div style={{ display: "flex", gap: 8, width: "100%" }}>
                    <button className="btn" style={{ flex: 1 }}>
                      Save
                    </button>
                    <button
                      type="button"
                      className="btn secondary"
                      style={{ flex: 0, minWidth: 100 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenaming(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="card-head">
                    <h3>
                      <Folder size={16} />
                      {f.name}
                    </h3>
                    <div className="card-head-end">
                      <button
                        ref={folderKebabRef}
                        type="button"
                        className={`card-kebab ${folderMenuOpen ? "active" : ""}`}
                        aria-label="More actions"
                        aria-haspopup="menu"
                        aria-expanded={folderMenuOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderMenuOpen((o) => !o);
                        }}
                      >
                        <MoreHorizontal size={18} />
                      </button>
                    </div>
                  </div>
                  <small className="meta">
                    {f.note_count} {f.note_count === 1 ? "note" : "notes"}
                  </small>
                  {folderMenuOpen && (
                    <div
                      ref={folderMenuRef}
                      className="card-menu"
                      role="menu"
                      aria-label="Folder actions"
                    >
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderMenuOpen(false);
                          startRename(f);
                        }}
                      >
                        <Edit2 size={15} /> Rename
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        className="danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderMenuOpen(false);
                          setDeleteTarget(f);
                        }}
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFolderMenuOpen(false);
                          showNotes(f);
                        }}
                      >
                        <FileText size={15} /> View notes
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}
      {view && (
        <div className="modal-bg" onClick={() => setView(null)} role="presentation">
          <div
            className="modal"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="folder-notes-title"
          >
            <div className="modal-head">
              <h2 id="folder-notes-title">
                {view.folder?.name || "Folder notes"}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setView(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            {view.items.length === 0 ? (
              <div className="empty">
                <Inbox size={28} />
                <strong>No notes here</strong>
                <span>Notes you move into this folder will appear.</span>
              </div>
            ) : (
              <div className="folder-notes-list">
                {view.items.map((n) => {
                  const isMenuOpen = noteMenuOpen === n.id;
                  return (
                    <div
                      key={n.id}
                      className="folder-note-row"
                      onClick={() => readNote(n)}
                      style={{ cursor: "pointer" }}
                    >
                      <span
                        className="dot"
                        style={{ background: `var(--${n.color})` }}
                      />
                      <div className="folder-note-info">
                        <div className="folder-note-title">
                          {n.title || "Untitled"}
                        </div>
                        <div className="folder-note-meta">
                          {n.content
                            ? n.content.slice(0, 70) +
                              (n.content.length > 70 ? "…" : "")
                            : ""}
                        </div>
                      </div>
                      <button
                        ref={noteKebabRef}
                        type="button"
                        className={`card-kebab ${isMenuOpen ? "active" : ""}`}
                        aria-label="More actions"
                        aria-haspopup="menu"
                        aria-expanded={isMenuOpen}
                        onClick={(e) => {
                          e.stopPropagation();
                          setNoteMenuOpen(isMenuOpen ? null : n.id);
                        }}
                      >
                        <MoreHorizontal size={16} />
                      </button>
                      {isMenuOpen && (
                        <div
                          ref={noteMenuRef}
                          className="card-menu"
                          role="menu"
                          aria-label="Note actions"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={(e) => {
                              e.stopPropagation();
                              readNote(n);
                            }}
                          >
                            <FileText size={14} /> Read
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="danger"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFromFolder(n.id);
                            }}
                          >
                            <Trash2 size={14} /> Remove from folder
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
      {readingNote && (
        <NoteViewModal note={readingNote} onClose={() => setReadingNote(null)} />
      )}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete folder?"
        message={
          deleteTarget
            ? `"${deleteTarget.name}" will be deleted. Notes are kept.`
            : ""
        }
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
