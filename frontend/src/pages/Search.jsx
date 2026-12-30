import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { X, SearchX } from "lucide-react";
import { searchApi, notesApi, foldersApi, errMsg } from "../services/api";
import { NoteCard, NoteModal, NoteViewModal } from "../components/Notes";

export default function Search() {
  const [params] = useSearchParams();
  const q = params.get("q") || "";
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  const load = () => {
    if (!q.trim()) {
      setItems([]);
      return;
    }
    searchApi
      .search(q)
      .then((r) => setItems(r.data))
      .catch((e) => setErr(errMsg(e)));
  };

  useEffect(() => {
    foldersApi
      .list()
      .then((r) => setFolders(r.data))
      .catch((e) => setErr(errMsg(e)));
  }, []);

  useEffect(() => {
    load();
  }, [q]);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Search results</h1>
          <p className="muted">
            {q
              ? `Results for “${q}”`
              : "Type a query in the top search bar to get started."}
          </p>
        </div>
        {q && (
          <Link className="btn secondary" to="/notes">
            <X size={16} /> Clear search
          </Link>
        )}
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      <div className="grid">
        {items.map((n) => (
          <NoteCard
            key={n.id}
            note={n}
            onEdit={setEditing}
            onRead={setViewing}
            onPin={async (id) => {
              await notesApi.pin(id);
              load();
            }}
            onArchive={async (id) => {
              await notesApi.archive(id);
              load();
            }}
            onTrash={async (id) => {
              await notesApi.trash(id);
              load();
            }}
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
      {items.length === 0 && (
        <div className="empty">
          <SearchX size={28} />
          <strong>{q ? "No matches" : "Search your notes"}</strong>
          <span>
            {q
              ? "Try a different keyword."
              : "Use the search bar at the top of any page."}
          </span>
        </div>
      )}
      {editing && (
        <NoteModal
          note={editing}
          folders={folders}
          onClose={() => setEditing(null)}
          onSave={async (d) => {
            await notesApi.update(editing.id, d);
            setEditing(null);
            load();
          }}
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