# 📌 My Notes — Full-Stack Notes Management

> A modern, self-hosted notes app with authentication, folders, reminders,
> dark-theme support, and guest mode — built with React + FastAPI.

**Stack:** React (Vite) + FastAPI + SQLAlchemy + MySQL (SQLite fallback for local dev/tests)

---

## ✨ Features

- 📝 Create, edit, pin, archive, restore, and soft/hard-delete notes
- 📁 Organized folders with color coding and per-folder note counts
- ⏰ Reminders with in-app polling (no OS push) and UTC timezone conversion
- 🌙 Light/dark theme with persistent preferences
- 👤 Register / login / **guest mode** (no account required)
- 🗑️ Trash with soft delete and permanent delete
- 🔍 Case-insensitive search across note titles and content
- 📊 Dashboard with recent notes/folders and aggregate stats

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+ (and `pip`)
- Node.js 18+ and `npm`

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

pip install -r requirements.txt
copy .env.example .env          # then edit SECRET_KEY and DATABASE_URL (see below)

# Development (SQLite fallback, no MySQL required)
uvicorn app.main:app --reload --port 8000
```

The API listens on **port 8000**.

**Database options**

- **SQLite (default for local dev/tests):** works out of the box — `DATABASE_URL=sqlite:///./my_notes.db` in `.env`.
- **MySQL:** run the schema and point the app at your database:
  ```bash
  mysql -u root -p < ..\database\schema.sql
  ```
  Then set in `.env`:
  ```
  DATABASE_URL=mysql+pymysql://root:PASSWORD@localhost:3306/my_notes_db
  ```
  (remove any `my_notes.db` / `test_*.db` when switching to MySQL).
  Without MySQL, the app runs identically on SQLite — the test suite uses SQLite.

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev        # → http://localhost:5173
```

Open `http://localhost:5173`; the API docs are at `http://127.0.0.1:8000/docs`.

---

## 🧪 Tests

```bash
cd backend
python -m pytest tests -v

cd frontend
npm test        # vitest smoke test
```

---

## 📚 API Documentation

| Resource | Link |
|----------|------|
| Interactive docs (Swagger UI) | http://127.0.0.1:8000/docs |
| OpenAPI schema | http://127.0.0.1:8000/openapi.json |
| Full endpoint reference | [API_DOCUMENTATION.md](API_DOCUMENTATION.md) |
| Spreadsheet-style endpoint inventory | [API_REFERENCE.xlsx](API_REFERENCE.xlsx) (Google Sheets layout) · [API_REFERENCE.csv](API_REFERENCE.csv) |
| Full documentation workbook | [My_Notes_API_Documentation.xlsx](My_Notes_API_Documentation.xlsx) (6 sheets: overview, reference, data models, auth/security, status codes, examples) |

---

## 🔑 Authentication & Security

- Tokens are **JWT (HS256)** signed with `SECRET_KEY`, valid for **24 hours** (`ACCESS_TOKEN_EXPIRE_MINUTES=1440`).
- **No refresh tokens and no server-side revocation** — logging out does not invalidate a token; the client must discard it.
- **Guest mode:** works without an account. Guests get an anonymous account tied to this browser (`guest_id` in `localStorage`); notes are per browser. Signing up or logging in starts a fresh guest session and does **not** transfer guest notes.
- Every resource is scoped to the authenticated user. A missing/invalid token returns **401**; a resource owned by another user (or nonexistent) returns **404** (no 403).

---

## ⚠️ Notes & Limitations

- **Reminders:** in-app polling of `GET /api/reminders/due` every ~30s (banner + badge); no OS push notifications.
- **Alembic:** `backend/migrations/` + `alembic.ini` are provided; initial autogenerate needs MySQL `DATABASE_URL`. Development uses `create_all`.
- **Auth:** uses the direct `bcrypt` library (not passlib — passlib 1.7.4 is incompatible with bcrypt >= 4.1/5.x) plus PyJWT. bcrypt truncates passwords to their first 72 characters.
- **Full replacement semantics:** `PUT` on notes, reminders, and settings resets omitted fields to defaults; only `/api/auth/profile` is truly partial. Folders reset `color` to blue when omitted.
- **No pagination** on list endpoints (only `/dashboard/recent-notes` `limit` max 50 and `/dashboard/recent-folders` max 8).

---

## 🗂️ Project Layout

```
backend/      # FastAPI app: routes, models, schemas, tests (pytest)
frontend/     # React (Vite) UI (npm, vitest)
database/     # MySQL schema.sql
```

---

## 📄 License

Use and modify freely as your own project.
