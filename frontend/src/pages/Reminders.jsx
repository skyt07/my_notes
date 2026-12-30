import { useEffect, useState } from "react";
import { Bell, Plus, Trash2, Inbox } from "lucide-react";
import { remindersApi, notesApi, errMsg } from "../services/api";

export default function Reminders() {
  const [items, setItems] = useState([]);
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState({ title: "", remind_at: "", note_id: "" });
  const [err, setErr] = useState("");
  const now = new Date();

  const load = () => {
    remindersApi
      .list()
      .then((r) => setItems(r.data))
      .catch((e) => setErr(errMsg(e)));
    notesApi.list().then((r) => setNotes(r.data));
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await remindersApi.create({
        title: form.title,
        remind_at: new Date(form.remind_at).toISOString(),
        note_id: form.note_id ? Number(form.note_id) : null,
      });
      setForm({ title: "", remind_at: "", note_id: "" });
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  const act = (fn) => async (id) => {
    try {
      await fn(id);
      setErr("");
      load();
    } catch (e) {
      setErr(errMsg(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Reminders</h1>
          <p className="muted">
            {items.length} {items.length === 1 ? "reminder" : "reminders"}
          </p>
        </div>
      </div>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      <form className="panel create-form" onSubmit={create}>
        <Bell size={18} />
        <input
          className="input"
          placeholder="Title"
          aria-label="Reminder title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          className="input"
          type="datetime-local"
          aria-label="Reminder date and time"
          value={form.remind_at}
          onChange={(e) => setForm({ ...form, remind_at: e.target.value })}
          required
        />
        <select
          className="input"
          aria-label="Link reminder to a note"
          value={form.note_id}
          onChange={(e) => setForm({ ...form, note_id: e.target.value })}
        >
          <option value="">No note</option>
          {notes.map((n) => (
            <option key={n.id} value={n.id}>
              {n.title}
            </option>
          ))}
        </select>
        <button className="btn">
          <Plus size={16} /> Create
        </button>
      </form>
      {items.length === 0 ? (
        <div className="empty">
          <Bell size={28} />
          <strong>No reminders</strong>
          <span>Create a reminder to keep track of what's next.</span>
        </div>
      ) : (
        <div className="stack">
          {items.map((r) => {
            const overdue = !r.is_completed && new Date(r.remind_at) < now;
            return (
              <div className="list-row" key={r.id}>
                <span className={`list-icon ${overdue ? "danger" : ""}`}>
                  <Bell size={18} />
                </span>
                <div className="list-main">
                  <div className="list-title">
                    {r.title}
                    {r.is_completed && <span className="pill done">Done</span>}
                    {overdue && <span className="pill danger">Overdue</span>}
                  </div>
                  <div className="muted">
                    {new Date(r.remind_at).toLocaleString()}
                  </div>
                </div>
                <div className="actions">
                  <button
                    className="btn secondary"
                    onClick={() => act(remindersApi.complete)(r.id)}
                  >
                    {r.is_completed ? "Reopen" : "Complete"}
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => act(remindersApi.remove)(r.id)}
                    aria-label={`Delete reminder ${r.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}