import { useEffect, useState } from "react";
import { Plus, SearchX } from "lucide-react";
import { notesApi, foldersApi, errMsg } from "../services/api";
import { COLORS, NoteCard, NoteModal, NoteViewModal } from "../components/Notes";

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [folders, setFolders] = useState([]);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState({
    color: "",
    pinned: "",
    sort: "updated",
    folder_id: "",
  });

  const load = () =>
    notesApi
      .list({
        color: filter.color || undefined,
        pinned: filter.pinned === "" ? undefined : filter.pinned === "true",
        sort: filter.sort,
        folder_id: filter.folder_id || undefined,
      })
      .then((r) => setNotes(r.data))
      .catch((e) => setErr(errMsg(e)));

  const hasFilters = Boolean(filter.color || filter.pinned || filter.folder_id);

  useEffect(() => {
    foldersApi
      .list()
      .then((r) => setFolders(r.data))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    load();
  }, [filter]);

  const save = async (d) => {
    try {
      editing.id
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

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Notes</h1>
          <p className="muted">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </p>
        </div>
        <button className="btn" onClick={() => setEditing({})}>
          <Plus size={16} /> New note
        </button>
      </div>
      <div className="toolbar" role="group" aria-label="Filter notes">
        <span className="label">Filter</span>
        <select
          className="input"
          aria-label="Filter by color"
          value={filter.color}
          onChange={(e) => setFilter({ ...filter, color: e.target.value })}
        >
          <option value="">All colors</option>
          {COLORS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select
          className="input"
          aria-label="Filter by pinned status"
          value={filter.pinned}
          onChange={(e) => setFilter({ ...filter, pinned: e.target.value })}
        >
          <option value="">All</option>
          <option value="true">Pinned</option>
          <option value="false">Not pinned</option>
        </select>
        <select
          className="input"
          aria-label="Sort notes"
          value={filter.sort}
          onChange={(e) => setFilter({ ...filter, sort: e.target.value })}
        >
          <option value="updated">Updated</option>
          <option value="created">Created</option>
          <option value="title">A–Z</option>
        </select>
        <select
          className="input"
          aria-label="Filter by folder"
          value={filter.folder_id}
          onChange={(e) => setFilter({ ...filter, folder_id: e.target.value })}
        >
          <option value="">All folders</option>
          {folders.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      <div className="grid">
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
          <SearchX size={28} />
          <strong>{hasFilters ? "No notes match" : "No notes yet"}</strong>
          <span>
            {hasFilters
              ? "Try changing your filters or create a new note."
              : "Create your first note to get started."}
          </span>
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