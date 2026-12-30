# My Notes API — Endpoint Reference

Complete reference for the My Notes REST API (FastAPI + SQLAlchemy + Pydantic v2).

- **Base URL:** `http://localhost:8000` (the API port is fixed at `8000`)
- **Interactive docs:** `/docs` (Swagger UI), `/redoc`, and the machine-readable schema at `/openapi.json`
- **Content type:** JSON (UTF-8) for all request/response bodies
- **Stack:** FastAPI, SQLAlchemy, Pydantic v2, PyJWT, bcrypt; MySQL (default in `.env`) or SQLite (local fallback)

This document reflects the current code. All endpoints below were checked against `app.openapi()` and exercised by the backend test suite.

---

## Contents

1. [At a glance](#at-a-glance)
2. [Authentication](#authentication)
3. [Conventions and data formats](#conventions-and-data-formats)
4. [Errors](#errors)
5. [Auth endpoints](#auth-endpoints)
6. [Notes](#notes)
7. [Folders](#folders)
8. [Reminders](#reminders)
9. [Dashboard](#dashboard)
10. [Search](#search)
11. [Settings](#settings)
12. [Health](#health)
13. [Data models](#data-models)
14. [Behavior notes and caveats](#behavior-notes-and-caveats)
15. [Examples](#examples)
16. [Configuration](#configuration)
17. [Verification](#verification)

---

## At a glance

| # | Method | Path | Auth | Success |
|---|--------|------|------|---------|
| 1 | POST | `/api/auth/register` | No | 201 `TokenOut` |
| 2 | POST | `/api/auth/login` | No | 200 `TokenOut` |
| 3 | POST | `/api/auth/guest` | No | 200 `TokenOut` |
| 4 | POST | `/api/auth/logout` | No (server-side no-op) | 200 `{"detail": ...}` |
| 5 | GET | `/api/auth/me` | Yes | 200 `UserOut` |
| 6 | PUT | `/api/auth/profile` | Yes | 200 `UserOut` |
| 7 | PUT | `/api/auth/change-password` | Yes | 200 `{"detail": ...}` |
| 8 | GET | `/api/dashboard/stats` | Yes | 200 stats object |
| 9 | GET | `/api/dashboard/recent-notes` | Yes | 200 `NoteOut[]` |
| 10 | GET | `/api/dashboard/recent-folders` | Yes | 200 `FolderOut[]` |
| 11 | GET | `/api/notes/archive` | Yes | 200 `NoteOut[]` |
| 12 | GET | `/api/notes/trash` | Yes | 200 `NoteOut[]` |
| 13 | GET | `/api/notes` | Yes | 200 `NoteOut[]` |
| 14 | POST | `/api/notes` | Yes | 201 `NoteOut` |
| 15 | GET | `/api/notes/{note_id}` | Yes | 200 `NoteOut` |
| 16 | PUT | `/api/notes/{note_id}` | Yes | 200 `NoteOut` |
| 17 | DELETE | `/api/notes/{note_id}` | Yes | 200 `{"detail": "Moved to trash"}` |
| 18 | DELETE | `/api/notes/{note_id}/permanent` | Yes | 200 `{"detail": "Permanently deleted"}` |
| 19 | PATCH | `/api/notes/{note_id}/pin` | Yes | 200 `NoteOut` |
| 20 | PATCH | `/api/notes/{note_id}/archive` | Yes | 200 `NoteOut` |
| 21 | PATCH | `/api/notes/{note_id}/restore` | Yes | 200 `NoteOut` |
| 22 | PATCH | `/api/notes/{note_id}/trash` | Yes | 200 `NoteOut` |
| 23 | PATCH | `/api/notes/{note_id}/color` | Yes | 200 `NoteOut` |
| 24 | GET | `/api/folders` | Yes | 200 `FolderOut[]` |
| 25 | POST | `/api/folders` | Yes | 201 `FolderOut` |
| 26 | PUT | `/api/folders/{folder_id}` | Yes | 200 `FolderOut` |
| 27 | DELETE | `/api/folders/{folder_id}` | Yes | 200 `{"detail": ...}` |
| 28 | GET | `/api/folders/{folder_id}/notes` | Yes | 200 `NoteOut[]` |
| 29 | GET | `/api/reminders` | Yes | 200 `ReminderOut[]` |
| 30 | POST | `/api/reminders` | Yes | 201 `ReminderOut` |
| 31 | PUT | `/api/reminders/{reminder_id}` | Yes | 200 `ReminderOut` |
| 32 | DELETE | `/api/reminders/{reminder_id}` | Yes | 200 `{"detail": "Deleted"}` |
| 33 | PATCH | `/api/reminders/{reminder_id}/complete` | Yes | 200 `ReminderOut` |
| 34 | GET | `/api/reminders/due` | Yes | 200 `ReminderOut[]` |
| 35 | GET | `/api/search` | Yes | 200 `NoteOut[]` |
| 36 | GET | `/api/settings` | Yes | 200 `SettingsOut` |
| 37 | PUT | `/api/settings` | Yes | 200 `SettingsOut` |
| 38 | GET | `/health` | No | 200 `{"status": "ok"}` |

Notes:

- Creates return **201**; everything else returns **200** on success.
- Deletes return **200** with a `detail` string (there are no 204 responses).
- `Auth` = requires a valid bearer JWT. Missing/invalid tokens return **401**.
- There is no pagination on list endpoints; they return the full result set (with the exceptions noted below).

---

## Authentication

### Flow

1. Register, log in, or create a guest session to receive a token:

```json
{ "access_token": "...", "token_type": "bearer" }
```

2. Send the token on every protected request:

```
Authorization: Bearer <access_token>
```

3. Tokens are JWTs signed with HS256. The payload subject (`sub`) is the account email, and it expires after `ACCESS_TOKEN_EXPIRE_MINUTES` (default **1440** = 24 hours).

### Important auth behavior

- **No refresh tokens and no server-side revocation.** Logging out does not invalidate the token; the client must discard it. An expired or tampered token gets a 401.
- **Guests:** `POST /api/auth/guest` creates or resumes an anonymous account with email `guest+<guest_id>@guest.local` and a random password. Reusing the same `guest_id` returns the same account; different `guest_id` values are isolated. The frontend persists the guest id in `localStorage`. Guest notes are **not** transferred when the user later registers or logs in.
- **Ownership:** every resource is scoped to the authenticated user. There is no 403 — a resource owned by someone else (or nonexistent) returns **404**.
- **Password change** does not revoke existing tokens; old tokens remain valid until they expire.

### Token errors

| Situation | Status | `detail` |
|-----------|--------|----------|
| Missing `Authorization` header | 401 | `Not authenticated` (FastAPI/OAuth2 scheme) |
| Malformed/expired/invalid JWT | 401 | `Invalid or expired token` |
| Token references a deleted user | 401 | `User not found` |

---

## Conventions and data formats

- **IDs** are integers.
- **Colors** for notes and folders: `blue`, `pink`, `yellow`, `green`, or `purple` (server-enforced for notes/folders). `settings.default_note_color` is *not* server-validated (the frontend restricts it to the same palette).
- **Timestamps:**
  - Notes and folders: the app treats values as UTC, but responses are **naive ISO 8601** strings with no offset (e.g. `2026-12-28T06:09:41`). With SQLite they are UTC; with MySQL, `NOW()` follows the database server timezone. Normalize client-side if your timezone differs.
  - Reminders: send ISO 8601. Aware datetimes (with `Z` or an offset) are converted to UTC and stored naive; the response always includes a UTC designator, e.g. `2030-01-01T04:30:00Z`. A **naive** reminder time is serialized as UTC, so include an offset when the time is local.
- **Search** (`q`) is case-insensitive (`ILIKE`) across note title and content. `%` and `_` in `q` act as SQL `LIKE` wildcards.
- **Ordering:** note lists sort pinned notes first, then by the selected sort key. `/api/reminders` is ordered by `remind_at` ascending. `/api/reminders/due` has no explicit ordering. Some folder/note sublists have no explicit ordering.
- **Soft delete:** notes can be trashed (deleted flag) and archived. Trashed notes are excluded from normal lists but remain retrievable by ID and in `/api/notes/trash`.

---

## Errors

All errors use a JSON body. Business-rule errors use `{"detail": "..."}`; request-schema errors use FastAPI's standard 422 body (a list of error objects with `type`, `loc`, `msg`, etc.).

| Status | Meaning / typical `detail` |
|--------|---------------------------|
| 400 | Validation/business rule: `Email already registered`, `Folder not found`, `Note not found`, `Current password is incorrect` |
| 401 | Missing, invalid, or expired token (see above) |
| 404 | Note/folder/reminder not found **or not owned by the user** |
| 422 | Malformed JSON, missing/invalid fields, bad email, password length, invalid enum, invalid `guest_id` format, non-integer path ID, bad query params |

---

## Auth endpoints

### POST `/api/auth/register` — public

Create a user and immediately receive a token. Also creates the user's preference row (defaults: light theme, notifications on, yellow default note color).

**Body (`RegisterIn`)**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `email` | string (email) | Yes | Valid email address; must be unique |
| `password` | string | Yes | 8–128 characters |
| `full_name` | string | No | Default `""`, max 255 |

**Responses**

- `201` `TokenOut`
- `400` `Email already registered`
- `422` Invalid email/password/fields

### POST `/api/auth/login` — public

**Body (`LoginIn`)**

| Field | Type | Required |
|-------|------|----------|
| `email` | string (email) | Yes |
| `password` | string | Yes |

**Responses:** `200` `TokenOut`; `401` `Invalid email or password`; `422` invalid body.

### POST `/api/auth/guest` — public

Create or resume a guest account.

**Body (`GuestIn`, optional):**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `guest_id` | string | No | Max 64 chars, `^[A-Za-z0-9_-]+$`. If omitted, a random ID is generated for that request. |

**Responses:** `200` `TokenOut`; `422` invalid `guest_id`.

Behavior:

- With a `guest_id`, the account is reused if it exists (same notes/folders/reminders) and a new token is returned.
- Without a body, a fresh random guest ID is generated per request, so each call normally yields a new guest account.
- The guest account has a random, unknown password and is intentionally not usable with `/api/auth/login`.

### POST `/api/auth/logout` — no auth dependency

The server does not track or revoke tokens. This endpoint only returns a confirmation; the client must discard the token locally.

**Responses:** `200` `{"detail": "Logged out (client should discard token)"}`

### GET `/api/auth/me` — auth

Returns the current user.

**Response `200` (`UserOut`):**

```json
{ "id": 1, "email": "me@example.com", "full_name": "Me" }
```

Errors: `401` if the token is missing/invalid.

### PUT `/api/auth/profile` — auth

Update the display name. Unlike note/folder `PUT`, this is genuinely partial: omit `full_name` to leave it unchanged.

**Body (`ProfileUpdate`):**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `full_name` | string | No | Max 255; omitted = unchanged |

**Responses:** `200` `UserOut`; `422` invalid body.

### PUT `/api/auth/change-password` — auth

**Body (`ChangePasswordIn`)**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `current_password` | string | Yes | Must match the current password |
| `new_password` | string | Yes | 8–128 characters |

**Responses:** `200` `{"detail": "Password updated"}`; `400` `Current password is incorrect`; `422` invalid body.

Existing tokens remain valid after the password change.

---

## Notes

### GET `/api/notes` — list

Returns the user's non-archived, non-trashed notes. Pinned notes come first, then the selected sort key.

**Query parameters**

| Name | Type | Default | Notes |
|------|------|--------|-------|
| `folder_id` | integer | — | Only notes in this folder; a nonexistent ID returns an empty list (no 400) |
| `color` | string | — | Exact color filter (not server-validated as an enum) |
| `pinned` | boolean | — | `true`/`false` to filter by pin state |
| `sort` | string | `updated` | `updated` (default), `created`, or `title` (A–Z). Unknown values fall back to `updated` |
| `q` | string | — | Case-insensitive search in title and content (same semantics as `/api/search`) |

**Responses:** `200` `NoteOut[]`; `422` for invalid typed query values (e.g. non-integer `folder_id` or invalid boolean `pinned`).

### POST `/api/notes` — create

**Body (`NoteIn`)**

| Field | Type | Required | Default / rules |
|-------|------|----------|-----------------|
| `title` | string | No | Default `"Untitled"`, max 500 |
| `content` | string | No | Default `""` |
| `folder_id` | integer | No | `null`/omitted = no folder; must exist and belong to the user, otherwise `400 Folder not found` |
| `color` | string | No | Default `yellow`; one of the five colors |
| `is_pinned` | boolean | No | Default `false` |

**Responses:** `201` `NoteOut`; `400` invalid folder; `422` invalid body.

### GET `/api/notes/{note_id}` — get one

Returns any note owned by the user, including archived or trashed notes (only ownership/status is not filtered here).

**Responses:** `200` `NoteOut`; `404` if not found/not owned; `422` non-integer ID.

### PUT `/api/notes/{note_id}` — update (full replacement)

**Important:** `NoteUpdate` inherits all `NoteIn` fields, and every field has a default. Omitted fields are **reset to their defaults**, not left unchanged. To change only the title, you must send the other fields with their current values (or accept the resets).

**Body (`NoteUpdate` = `NoteIn`)**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | No (default `"Untitled"`) | Max 500 |
| `content` | string | No (default `""`) | — |
| `folder_id` | integer | No (default `null`) | `null` moves the note to no folder; invalid/foreign folder → `400` |
| `color` | string | No (default `"yellow"`) | One of the five colors |
| `is_pinned` | boolean | No (default `false`) | — |

**Responses:** `200` `NoteOut`; `400` invalid folder; `404` not found/not owned; `422` invalid body.

### DELETE `/api/notes/{note_id}` — soft delete

Moves the note to trash (`is_deleted = true`). The row is kept and the note appears in `/api/notes/trash`.

**Responses:** `200` `{"detail": "Moved to trash"}`; `404` not found/not owned.

### DELETE `/api/notes/{note_id}/permanent` — hard delete

Permanently removes the note (including from trash). Not recoverable.

**Responses:** `200` `{"detail": "Permanently deleted"}`; `404` not found/not owned.

### PATCH `/api/notes/{note_id}/pin` — toggle pin

Flips `is_pinned` (current → opposite).

**Responses:** `200` `NoteOut`; `404`.

### PATCH `/api/notes/{note_id}/archive` — archive

Sets `is_archived = true`. It does not un-trash a note.

**Responses:** `200` `NoteOut`; `404`.

### PATCH `/api/notes/{note_id}/restore` — restore

Sets `is_archived = false` **and** `is_deleted = false`, so it restores a note from either archive or trash. It is idempotent on an already-restored note.

**Responses:** `200` `NoteOut`; `404`.

### PATCH `/api/notes/{note_id}/trash` — move to trash

Sets `is_deleted = true` (same end state as `DELETE /{note_id}`).

**Responses:** `200` `NoteOut`; `404`.

### PATCH `/api/notes/{note_id}/color` — change color

**Body (`ColorIn`):**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `color` | string | Yes | One of `blue|pink|yellow|green|purple` |

**Responses:** `200` `NoteOut`; `404`; `422` invalid color.

### GET `/api/notes/archive` — archived notes

Returns non-deleted, archived notes ordered by `updated_at` descending. Note: these static paths must be matched before `/{note_id}`; they are declared that way.

**Responses:** `200` `NoteOut[]`.

### GET `/api/notes/trash` — trashed notes

Returns all notes with `is_deleted = true`, including notes that are also archived, ordered by `updated_at` descending.

**Responses:** `200` `NoteOut[]`.

---

## Folders

### GET `/api/folders` — list

Returns all folders for the user. Each folder includes a `note_count` = number of non-trashed notes in it (archived notes are still counted).

**Responses:** `200` `FolderOut[]`.

### POST `/api/folders` — create

**Body (`FolderIn`)**

| Field | Type | Required | Default / rules |
|-------|------|----------|-----------------|
| `name` | string | Yes | 1–255 characters |
| `color` | string | No | Default `blue`; one of the five colors |

**Responses:** `201` `FolderOut` (with `note_count: 0`); `422` invalid body.

### PUT `/api/folders/{folder_id}` — rename/repaint

Requires `name`; `color` is optional and defaults to `blue` if omitted. This is a full update of the two fields.

**Body (`FolderIn`):**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `name` | string | Yes | 1–255 |
| `color` | string | No | Default `blue`; one of the five colors |

**Responses:** `200` `FolderOut`; `404` not found/not owned; `422` invalid body.

### DELETE `/api/folders/{folder_id}` — delete folder

Deletes the folder and **keeps its notes** by detaching them (`folder_id = null`). Notes are not deleted.

**Responses:** `200` `{"detail": "Folder deleted; notes kept (folder cleared)"}`; `404` not found/not owned.

### GET `/api/folders/{folder_id}/notes` — list folder notes

Returns non-trashed notes in the folder, **including archived notes**. There is no explicit ordering and no pagination.

**Responses:** `200` `NoteOut[]`; `404` folder not found/not owned.

---

## Reminders

### GET `/api/reminders` — list

Returns all reminders for the user, **including completed and past-due ones**, ordered by `remind_at` ascending.

**Responses:** `200` `ReminderOut[]`.

### POST `/api/reminders` — create

**Body (`ReminderIn`)**

| Field | Type | Required | Rules |
|-------|------|----------|-------|
| `title` | string | Yes | 1–500 characters |
| `remind_at` | datetime (ISO 8601) | Yes | Time to remind; include an offset for local times |
| `note_id` | integer | No | Optional linked note; if provided it must exist and belong to the user (`400 Note not found` otherwise) |

Aware datetimes are converted to UTC before storage. The response returns UTC with `Z`/`+00:00`.

**Responses:** `201` `ReminderOut`; `400` invalid note; `422` invalid body/time.

### PUT `/api/reminders/{reminder_id}` — update (full replacement)

`title` and `remind_at` are required; `note_id` is optional and can be set to `null` to unlink the note. Same UTC conversion and note-ownership check as create.

**Body (`ReminderIn`)**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `title` | string | Yes | 1–500 |
| `remind_at` | datetime | Yes | ISO 8601 |
| `note_id` | integer | No | `null`/omitted = no linked note; invalid/foreign note → `400` |

**Responses:** `200` `ReminderOut`; `400` invalid note; `404` not found/not owned; `422` invalid body.

### DELETE `/api/reminders/{reminder_id}` — delete

Hard-deletes the reminder.

**Responses:** `200` `{"detail": "Deleted"}`; `404`.

### PATCH `/api/reminders/{reminder_id}/complete` — toggle completion

Flips `is_completed` (current → opposite).

**Responses:** `200` `ReminderOut`; `404`.

### GET `/api/reminders/due` — due/overdue reminders

Returns reminders that are not completed and whose `remind_at` is at or before the current UTC time. This is the in-app polling endpoint (the frontend polls it every ~30 seconds). There is no explicit ordering.

**Responses:** `200` `ReminderOut[]`.

---

## Dashboard

### GET `/api/dashboard/stats` — counts

Returns:

| Key | Meaning |
|-----|---------|
| `total_notes` | Non-deleted, non-archived notes |
| `total_folders` | All folders |
| `pinned_notes` | Non-deleted pinned notes (includes archived pinned notes) |
| `archived_notes` | Non-deleted archived notes |
| `trashed_notes` | All trashed notes (including archived+trashed) |
| `total_reminders` | All reminders (including completed) |
| `upcoming_reminders` | Not-completed reminders with `remind_at >= now` (includes due now) |

**Responses:** `200` object with those keys.

### GET `/api/dashboard/recent-notes` — recent notes

Query parameter: `limit` (integer, default `8`, clamped to 1–50).

Returns non-deleted, non-archived notes ordered by `updated_at` descending.

**Responses:** `200` `NoteOut[]`.

### GET `/api/dashboard/recent-folders` — recent folders

Returns the 8 most recently updated folders (by `updated_at` descending), each with `note_count` = non-trashed notes in the folder (archived included). There is no query parameter.

**Responses:** `200` `FolderOut[]`.

---

## Search

### GET `/api/search?q=` — search notes

Blank/whitespace-only `q` returns `[]`. Otherwise returns non-deleted notes whose title or content contains `q` case-insensitively, ordered by `updated_at` descending. Archived and trashed notes are excluded. `%` and `_` are treated as `LIKE` wildcards.

**Query parameter:** `q` (string, default `""`).

**Responses:** `200` `NoteOut[]`; `422` invalid query type (rare).

---

## Settings

### GET `/api/settings` — read preferences

Creates the preference row with defaults if it does not exist yet.

**Response `200` (`SettingsOut`):**

```json
{
  "theme": "light",
  "notifications_enabled": true,
  "default_note_color": "yellow"
}
```

### PUT `/api/settings` — update preferences

The request model inherits `SettingsOut`, so all three fields have defaults. **Omitted fields are reset to their defaults** — send all three to avoid surprises. There is no server-side enum validation for `theme` or `default_note_color`; any string is stored.

**Body (`SettingsUpdate`):**

| Field | Type | Required | Default if omitted |
|-------|------|----------|-------------------|
| `theme` | string | No | `"light"` |
| `notifications_enabled` | boolean | No | `true` |
| `default_note_color` | string | No | `"yellow"` |

**Responses:** `200` `SettingsOut`; `422` invalid types.

---

## Health

### GET `/health` — public

Returns `{"status": "ok"}`. Used for liveness checks; no auth or DB dependency beyond app startup.

---

## Data models

### `TokenOut`

```json
{ "access_token": "<jwt>", "token_type": "bearer" }
```

### `UserOut`

```json
{ "id": 1, "email": "me@example.com", "full_name": "Me" }
```

### `FolderOut`

```json
{
  "id": 1,
  "user_id": 1,
  "name": "Work",
  "color": "blue",
  "note_count": 2
}
```

### `NoteOut`

```json
{
  "id": 1,
  "user_id": 1,
  "folder_id": null,
  "title": "Grocery list",
  "content": "Milk, eggs, bread",
  "color": "blue",
  "is_pinned": false,
  "is_archived": false,
  "is_deleted": false,
  "created_at": "2026-12-28T06:09:41",
  "updated_at": "2026-12-28T06:09:41"
}
```

`created_at`/`updated_at` are naive UTC (see conventions).

### `ReminderOut`

```json
{
  "id": 1,
  "user_id": 1,
  "note_id": null,
  "title": "Call mom",
  "remind_at": "2030-01-01T04:30:00Z",
  "is_completed": false
}
```

`remind_at` is always serialized in UTC (with `Z`/offset).

### `SettingsOut`

```json
{
  "theme": "light",
  "notifications_enabled": true,
  "default_note_color": "yellow"
}
```

### Storage relationships

- `User` has many `Note`, `Folder`, `Reminder`, and one `UserPreference`.
- `Note.folder_id` is nullable; deleting a folder sets it to `null` (notes kept).
- `Reminder.note_id` is optional and links to a note owned by the same user (creation/update checks ownership).

---

## Behavior notes and caveats

1. **`PUT` is mostly a full replacement.** Notes, reminders, and settings reset omitted fields to defaults. Folders reset `color` to `blue` when omitted. Only `/api/auth/profile` is truly partial.
2. **Soft delete is not a delete.** `DELETE /api/notes/{id}` sets `is_deleted`; the row remains retrievable by ID and in `/api/notes/trash`. Use `/permanent` to hard-delete.
3. **Restore clears both states.** `PATCH /api/notes/{id}/restore` un-archives and un-trashes. `PATCH /archive` does not un-trash.
4. **Folder deletion keeps notes** by detaching them (`folder_id = null`).
5. **Counts include archived notes.** `FolderOut.note_count` and dashboard recent-folder counts include archived (non-trashed) notes. `GET /api/folders/{id}/notes` also includes archived notes.
6. **Dashboard stats are asymmetric.** `total_notes` excludes archived notes, while `pinned_notes` includes archived pinned notes; `trashed_notes` includes notes that are both archived and trashed.
7. **Reminder times.** Send ISO 8601 with an offset for local times. Naive values are stored and serialized as UTC. The API converts aware datetimes to UTC before storing and always returns UTC with an offset.
8. **Note/folder timestamps are naive** in JSON (no `Z`/offset), although the app intends UTC (SQLite stores UTC; MySQL `NOW()` follows the server timezone). Clients that need explicit timezones should normalize them client-side.
9. **Search/list quirks.** `%` and `_` in `q`/`search` are LIKE wildcards; `GET /api/notes` with a nonexistent `folder_id` returns an empty list rather than an error; `sort` values other than the three known ones fall back to `updated`.
10. **Guest mode is per browser/guest ID.** Guest data is isolated and is not migrated on registration/login. A guest account cannot log in with a password.
11. **No token revocation/refresh.** Tokens last 24 hours by default; logout is client-side only. Password changes do not invalidate old tokens.
12. **Password hashing.** bcrypt is used directly and truncates the password to its first 72 characters (`p[:72]`) before hashing. The schema allows up to 128 characters, so anything beyond the first 72 characters is ignored.
13. **No rate limiting, email verification, password reset, or roles/permissions** beyond per-user ownership.
14. **No pagination** on list endpoints; results are returned in full. The only bounded lists are `/dashboard/recent-notes` (`limit`, default 8, max 50) and `/dashboard/recent-folders` (max 8).

---

## Examples

### 1. Register and create a folder + note

```bash
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"me@example.com","password":"password123","full_name":"Me"}' \
  | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

curl -s -X POST http://localhost:8000/api/folders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Work","color":"blue"}'

curl -s -X POST http://localhost:8000/api/notes \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Grocery list","content":"Milk, eggs, bread","color":"blue","folder_id":1}'
```

### 2. Guest session

```bash
curl -s -X POST http://localhost:8000/api/auth/guest \
  -H "Content-Type: application/json" \
  -d '{"guest_id":"browser-abc123"}'
```

Omit the body to generate a random guest ID for that request.

### 3. Create a reminder with an explicit offset

```bash
curl -s -X POST http://localhost:8000/api/reminders \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Call mom","remind_at":"2030-01-01T10:00:00+05:30"}'
# returns remind_at: "2030-01-01T04:30:00Z"
```

### 4. Update a note (send the full object)

```bash
curl -s -X PUT http://localhost:8000/api/notes/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Grocery list v2","content":"Milk, eggs, bread, coffee","folder_id":1,"color":"green","is_pinned":true}'
```

### 5. Trash, check trash, restore, then permanently delete

```bash
curl -s -X DELETE http://localhost:8000/api/notes/1 -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:8000/api/notes/trash -H "Authorization: Bearer $TOKEN"
curl -s -X PATCH http://localhost:8000/api/notes/1/restore -H "Authorization: Bearer $TOKEN"
curl -s -X DELETE http://localhost:8000/api/notes/1/permanent -H "Authorization: Bearer $TOKEN"
```

---

## Configuration

The backend reads these from the environment or `.env` (see `backend/.env.example`):

| Variable | Default | Purpose |
|----------|---------|---------|
| `DATABASE_URL` | `sqlite:///./my_notes.db` | SQLAlchemy database URL (MySQL recommended for production) |
| `SECRET_KEY` | `dev-only-change-me` | JWT signing key; change in production |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Access-token lifetime in minutes |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed browser origins |

The API listens on port `8000`. Interactive docs are available at `/docs` when the server is running.

---

## Verification

- All 38 routes above were enumerated from the generated OpenAPI schema.
- The backend test suite passes (`6 passed`) and covers auth/isolation, notes CRUD/filters/soft delete/permanent delete, folders create/rename/delete/detach, reminders create/update/complete/due/delete, settings, dashboard, search, guest mode, and timezone serialization.
- Live checks confirmed: guest bootstrap, JWT-protected endpoints, note/folder/reminder creation and updates, reminder UTC conversion (`10:00+05:30` → `04:30Z`), and settings partial-update defaults.

For interactive exploration, use `/docs` while the server is running.