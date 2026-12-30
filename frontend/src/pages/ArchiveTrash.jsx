import { useEffect, useState } from "react";
import { Archive, Trash2, Inbox } from "lucide-react";
import { notesApi, errMsg } from "../services/api";
import { NoteCard } from "../components/Notes";
import ConfirmDialog from "../components/Confirm";

export default function ArchiveTrash({ mode }) {
  const isTrash = mode === "trash";
  const [items, setItems] = useState([]);
  const [err, setErr] = useState("");
  const [confirmEmpty, setConfirmEmpty] = useState(false);

  const load = () =>
    (isTrash ? notesApi.trashed() : notesApi.archived())
      .then((r) => setItems(r.data))
      .catch((e) => setErr(errMsg(e)));

  useEffect(() => {
    load();
  }, [mode]);

  const act = (fn) => async (id) => {
    try {
      await fn(id);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const emptyTrash = async () => {
    try {
      for (const n of items) await notesApi.permanent(n.id);
      setConfirmEmpty(false);
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{isTrash ? "Trash" : "Archive"}</h1>
          <p className="muted">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        {isTrash && items.length > 0 && (
          <button
            className="btn secondary"
            onClick={() => setConfirmEmpty(true)}
          >
            <Trash2 size={16} /> Empty trash
          </button>
        )}
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      {items.length === 0 ? (
        <div className="empty">
          {isTrash ? <Inbox size={28} /> : <Archive size={28} />}
          <strong>{isTrash ? "Trash is empty" : "Archive is empty"}</strong>
          <span>
            {isTrash
              ? "Deleted notes will appear here."
              : "Archived notes will appear here."}
          </span>
        </div>
      ) : (
        <div className="grid">
          {items.map((n) => (
            <NoteCard
              key={n.id}
              note={n}
              mode={isTrash ? "trash" : "archive"}
              onRestore={act(notesApi.restore)}
              onDelete={act(notesApi.permanent)}
              onTrash={act(notesApi.trash)}
            />
          ))}
        </div>
      )}
      <ConfirmDialog
        open={confirmEmpty}
        title="Empty trash?"
        message={`This will permanently delete all ${items.length} trashed note${
          items.length === 1 ? "" : "s"
        }. This cannot be undone.`}
        confirmLabel="Delete permanently"
        danger
        onConfirm={emptyTrash}
        onClose={() => setConfirmEmpty(false)}
      />
    </div>
  );
}