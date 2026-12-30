import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  StickyNote,
  Folder,
  Pin,
  Bell,
  Plus,
  FolderOpen,
  Inbox,
} from "lucide-react";
import { dashboardApi, notesApi, errMsg } from "../services/api";
import { NoteCard, NoteModal, NoteViewModal } from "../components/Notes";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [err, setErr] = useState("");

  const load = () =>
    Promise.all([
      dashboardApi.stats(),
      dashboardApi.recentNotes(),
      dashboardApi.recentFolders(),
    ])
      .then(([s, n, f]) => {
        setStats(s.data);
        setNotes(n.data);
        setFolders(f.data);
      })
      .catch((e) => setErr(errMsg(e)));

  useEffect(() => {
    load();
  }, []);

  const save = async (d) => {
    try {
      editing?.id
        ? await notesApi.update(editing.id, d)
        : await notesApi.create(d);
      setEditing(null);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const act = (fn) => async (id) => {
    try {
      await fn(id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  if (!stats) {
    return (
      <div className="page-loading">
        {err ? (
          <p className="error" role="alert">
            {err}
          </p>
        ) : (
          <span className="spinner" role="status" aria-label="Loading" />
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{greeting()}</h1>
          <p className="muted">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      <div className="stats">
        {[
          ["Total notes", stats.total_notes, StickyNote],
          ["Folders", stats.total_folders, Folder],
          ["Pinned", stats.pinned_notes, Pin],
          ["Upcoming reminders", stats.upcoming_reminders, Bell],
        ].map(([k, v, Icon]) => (
          <div className="stat" key={k}>
            <span className="stat-icon">
              <Icon size={18} />
            </span>
            <small>{k}</small>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <h2>Recent Folders</h2>
      {folders.length === 0 ? (
        <div className="empty">
          <FolderOpen size={28} />
          <strong>No folders yet</strong>
          <span>Create a folder to organize your notes.</span>
        </div>
      ) : (
        <div className="grid">
          {folders.map((f) => (
            <Link key={f.id} to="/folders" className={`card ${f.color}`}>
              <h3>
                <Folder size={16} />
                {f.name}
              </h3>
              <small className="meta">
                {f.note_count} {f.note_count === 1 ? "note" : "notes"}
              </small>
            </Link>
          ))}
        </div>
      )}
      <h2>My Notes</h2>
      <div className="grid">
        <button className="card new" onClick={() => setEditing({})}>
          <Plus size={22} />
          <span>Create new note</span>
        </button>
        {notes.map((n) => (
          <NoteCard
            key={n.id}
            note={n}
            onEdit={setEditing}
            onRead={setViewing}
            onPin={act(notesApi.pin)}
            onArchive={act(notesApi.archive)}
            onTrash={act(notesApi.trash)}
            onColor={async (id, c) => {
              try {
                await notesApi.color(id, c);
                load();
              } catch (e) {
                setErr(errMsg(e));
              }
            }}
          />
        ))}
      </div>
      {notes.length === 0 && (
        <div className="empty">
          <Inbox size={28} />
          <strong>No notes yet</strong>
          <span>Create your first note to get started.</span>
        </div>
      )}
      {editing && (
        <NoteModal
          note={editing.id ? editing : null}
          folders={folders}
          onClose={() => setEditing(null)}
          onSave={save}
        />
      )}
      {viewing && (
        <NoteViewModal
          note={viewing}
          onClose={() => setViewing(null)}
        />
      )}
    </div>
  );
}