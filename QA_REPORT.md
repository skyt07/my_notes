# My Notes — QA and bug-fix report

## Additional fixes in this pass

- Fixed `/api/search` to exclude archived notes (it previously matched archived notes while `/api/notes` excluded them). Now consistent with `API_DOCUMENTATION.md` and `/api/notes`.
- Fixed Dashboard's "Create New Note" action: an empty editing object was treated as an existing note and attempted `PUT /api/notes/undefined`; it now correctly creates a note.
- Dashboard recent notes now exclude archived notes and cap the requested limit.
- Fixed reminder response timestamps: UTC values stored in the database are now serialized with a UTC offset, so browsers render the correct local time.
- Added automated backend coverage for profile/password changes, folder rename/delete and note listing, note update, reminder update/due/delete, settings, note filters, invalid folder references, and timezone conversion.
- Added guest mode: `POST /api/auth/guest` creates or resumes a per-browser anonymous account; the frontend bootstraps it automatically when no session exists. Guest notes are not transferred when an account is created.
- Fixed a concurrent-bootstrap race: two simultaneous guest requests for the same id could both insert and one returned 500 on the unique email constraint. The guest endpoint now retries and reuses the winning account; signed-in users are also redirected away from `/login` and `/register`.
- Cleanup: removed the unused `Color` enum, dead imports, and the no-op Alembic `env.py` stub; modernized Pydantic v2 configs; fixed the Dashboard heading; consolidated the registration transaction; removed the unused `pytest-asyncio` dependency; standardized the API port on 8000.

## API reference deliverable

- Added `API_REFERENCE.csv` — a spreadsheet-style endpoint inventory (columns: Sl No., Module, API Endpoint, Method, Description, Authentication, Authorization / Access Rule, Request, Response, Expected Status Code(s), Notes / behavior) covering all 38 endpoints.
- Verified all 38 endpoint/method combinations exactly match `http://127.0.0.1:8000/openapi.json` (30 paths, 38 operations): zero missing, zero extra.
- Linked `API_REFERENCE.csv` from `README.md`.
- Backend runs on port `8000` with SQLite (`backend/.env`); `/docs`, `/openapi.json`, and `/health` all return 200.

## UI/UX polish pass (frontend only)

- New design system in `frontend/src/index.css`: consistent typography/spacing, polished cards, modals and confirm dialogs, empty/loading states, focus rings, a responsive mobile navigation backdrop, and an inline SVG favicon with theme-color meta.
- `My Notes` empty state now distinguishes "No notes yet" from "No notes match" when filters are active.
- Fixed folder note counts not refreshing after moving a note in the folder "View notes" modal; the modal now refetches the folder list/count after each move (and the old stale-list bug is gone).
- Fixed a stale "Invalid time value" error lingering on Reminders after a failed submit; it now clears when a reminder is created or an action succeeds.
- Added a dedicated **Read** action to note cards on Notes, Dashboard, and Search that opens a read-only modal with the full note content; trash/archive cards keep their Restore/Delete/Move actions.
- Replaced inline note-card action buttons (Read/Edit/Pin/Archive/Trash + color swatches) with a **3-dot "More actions" kebab menu** on note cards (Notes/Dashboard/Search) and folder cards (Folders). The menu opens below the kebab and flips upward when there is no room below it, returns focus to the kebab on Escape, and closes on outside click. Colors moved into a "Color" group inside the menu. Trash/archive cards keep Restore/Delete-forever / Restore-Move-to-trash in their kebab.
- Folder card kebab moved to the top-right corner on the same row as the folder title (above the note-count meta), matching the note-card layout.
- Folder "View notes" modal: note rows are now clickable to open the note, each row has its own kebab (Read / Remove from folder), and Save/Cancel sit on the same line below the rename input.
- Card meta now shows **"Edited · [date] [time]"** when a note was modified after creation, otherwise relative time.
- Guests now see a "Guest" label and a "Create account" button in the sidebar, topbar, and Settings instead of a guest email and a misleading Logout.

## Responsive pass (this iteration)

- Added a responsive layer in `frontend/src/index.css`: base safeguards (`text-size-adjust`, media max-width, `overflow-x: hidden`), a 1024px sidebar narrowing, an 820px mobile breakpoint (fixed drawer, backdrop, hamburger, full-width search row, single-column card grid, full-width scrollable modals with wrapping actions, wrapping toolbars/forms), and a 480px breakpoint (stacked modal buttons, fluid stats, tighter padding/typography).
- Fixed a real mobile bug: the sidebar backdrop kept the base `display: none`, so clicks outside the open drawer fell through to the page. It is now displayed inside the mobile breakpoint, and Escape closes the drawer (`Layout.jsx`).
- Verified in headless Chrome via CDP at 320×568, 360×800, 390×844, 740×360 landscape, 768×1024, 834×1194, and 1280×800: zero horizontal overflow and no overflowing elements; `/notes` filters wrap (2×2 at 360/390, single row at 740+); the color swatches sit on their own row below the action buttons; the Read modal fits the viewport and closes with Escape; the drawer opens and closes via outside click and Escape; Settings is overflow-free at 360.
- Rebuilt and re-tested after the changes: `vite build` PASS, `npm test` PASS (1 passed), backend pytest 6 passed.

## Verification results

- Python application source compilation: PASS (including the updated Alembic `env.py`).
- Backend API integration tests: 6 passed, including guest mode (same guest id resumes the account, different guest ids are isolated, `/me` works with a guest token, bootstrap works without a body).
- Real `bcrypt` is installed and authentication flows pass without any shim.
- Concurrent guest bootstrap: 4 simultaneous requests for the same guest id all returned 200 for one account.
- Frontend test/build: PASS — `npm test` (1 passed) and `npm run build` succeed.
- Pydantic v2 deprecation warnings: resolved (now using `ConfigDict`).
- Browser check: the guest dashboard loads without a login wall; a note created while logged out persists after reload; `/login` redirects to the dashboard when already signed in.
- Browser check (UI polish): note edit (title change + pin + Save) persists and Escape closes the editor; folders create/inline rename/delete with confirmation (Cancel keeps the folder, Delete removes it while keeping its notes); folder "View notes" moves notes and refreshes counts; reminders create/complete/delete; Settings dark theme persists after reload; Trash empty with confirmation (Cancel keeps the item, Delete permanently empties it); logout → login lands on the dashboard; stale guest token recovers to the guest dashboard and stale real token redirects to `/login`.
- Final frontend build/test after the last edits: PASS (`npm run build`, `npm test` 1 passed); backend pytest 6 passed.
- End-to-end check: uvicorn on port 8000, guest bootstrap, `/me`, and note create/list all pass.
- Browser check (kebab menu + flip): CDP-verified at 360×800, 390×844, and 1280×800 — kebab menu opens/closes, Read opens the read-only modal, Pin/Unpin toggles the chip and `is_pinned`, color swatch changes the card color and the API `color` field, menu flips upward when there is no room below, Escape closes the menu and returns focus to the kebab, outside click closes it, and there is zero horizontal overflow.
- MySQL runtime: NOT RUN. The integration tests use the project's SQLite test database. Configure MySQL in `backend/.env` and verify with the local server.

## Start and verify locally

Backend (from `backend/`):

```bash
pip install -r requirements.txt
python -m pytest tests -v
uvicorn app.main:app --reload --port 8000
```

Frontend (from `frontend/`):

```bash
npm ci
npm test
npm run build
npm run dev
```

Open `http://localhost:5173`; API docs are at `http://127.0.0.1:8000/docs`.
