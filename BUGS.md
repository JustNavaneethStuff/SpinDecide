# SpinDecide — bug log

A running record of bugs hit during development. Use this when triaging regressions or planning fixes.

**Legend:** ✅ fixed · ⚠️ partial / workaround · ❌ open

---

## Fixed

### 1. Edit page bounce (could not open list editor) ✅
**When:** After auth + storage refactor; clicking **Options** or **Add list** immediately returned to edit-lists.

**Symptom:** Landed on edit-lists again; empty unnamed lists never auto-deleted; looked like lists weren’t saving.

**Cause:** `npx serve` rewrites `edit.html?id=…` → `/pages/edit` and **drops the query string**. `edit.js` saw no `id`, redirected to edit-lists.

**Fix:** Use extensionless URLs with query params: `edit?id=…`, `wheel?id=…&mode=…` (in `edit-lists.js`, `edit.js`, `spin-lists.js`, `wheel.js`).

**Note:** Confirmed with Playwright — lists were in `localStorage`; navigation was the failure.

---

### 2. Blurry wheel labels on high-DPI displays ✅
**When:** Early wheel build.

**Symptom:** Segment text looked soft/blurry on Windows at 125–150% scaling.

**Cause:** Canvas drew at 1× resolution while CSS displayed at 320px.

**Fix:** Scale canvas backing store by `devicePixelRatio`; improve label placement and font sizing (`wheel.js`).

---

### 3. `addOption` naming conflict in `edit.js` ✅
**When:** First multi-page refactor.

**Symptom:** Adding options could fail silently or call the wrong function.

**Cause:** Local handler `addOption()` shadowed `storage.js` `addOption(listId, value)`.

**Fix:** Renamed page handler to `handleAddOption()`.

---

### 4. Add list appeared broken on `file://` ✅
**When:** Opening HTML by double-click instead of a local server.

**Symptom:** **Add list** did nothing (no navigation, no list).

**Cause:** `crypto.randomUUID()` throws outside a secure context (`http`/`https`).

**Fix:** Fallback ID generator in `storage.js` when `randomUUID` is unavailable.

---

### 5. Add list with empty name — no feedback ✅
**When:** Before optional naming flow.

**Symptom:** Clicking **Add list** with an empty field did nothing; user thought the app was broken.

**Fix:** Red shake on empty submit; later changed flow so lists can be created unnamed and named on `edit.html` (placeholder **List name**).

---

### 6. Browser back did not flash list-name error ✅ → ⚠️
**When:** Exit guards on edit page (options but no name).

**Symptom:** **← Lists** blocked leave and flashed red; **browser Back** only showed generic “leave site?” dialog.

**Fix (at the time):** `history.pushState` + `popstate` trap in `edit.js`.

**Later:** History trap removed during navigation/storage handoff work. In-page **← Lists** still flashes red; browser back may only get `beforeunload` again. **Re-verify if this regressed.**

---

### 7. Guest had no sign-in entry point ✅
**When:** After sign-out FAB was added.

**Symptom:** Signed-in users could sign out; guests on Spin/Edit/Wheel had no way to sign in except home auto-modal.

**Fix:** Global `auth-ui.js` — green **Sign in** / red **Sign out** power FAB on app pages.

---

### 8. `.hidden` CSS specificity ✅
**When:** Wheel sublist button / empty states.

**Symptom:** Elements with both `empty-state` and `hidden` classes still displayed.

**Cause:** `.empty-state.hidden` was less reliable than a global utility.

**Fix:** Global `.hidden { display: none !important; }`.

---

### 9. Storage felt sluggish (full JSON reread every edit) ✅
**When:** Before Phase 1 performance pass.

**Symptom:** Renaming lists / editing options could feel laggy.

**Cause:** Every CRUD op parsed and stringified the entire `spindecide-lists` blob.

**Fix:** In-memory cache, `listsById` Map, `sublistIds` Set, debounced writes (`storage.js`, `spin-session.js`).

---

### 10. Per-user lists after sign-in ✅
**When:** Auth + migration work.

**Symptom:** Guest and signed-in data could collide; legacy `spindecide-lists` key needed migration.

**Fix:** Keys like `spindecide-lists:device`, `spindecide-lists:email:…`; guest→account migration modal (`migrate-lists.js`).

---

## Open / known issues

### 11. GitHub Pages vs `serve` URL mismatch ❌
**Symptom:** `edit?id=…` / `wheel?id=…` work with `npx serve` but may **404 on GitHub Pages** (no clean-URL rewrite).

**Workaround:** Run locally with `npx serve .` for full flow; or use `.html` query URLs on static hosts.

**Proper fix:** Host-aware link builder, `404.html` SPA redirect for Pages, or unified `.html?id=` everywhere with server config that preserves query strings.

**Live demo:** https://justnavaneethstuff.github.io/SpinDecide/ — test Edit → Options → Wheel after any URL change.

---

### 12. Feedback Send not implemented ❌
**Page:** `pages/feedback.html` — button disabled; copy says not wired up.

---

### 13. Auth is demo-only (not a bug, but confuses users) ⚠️
- Google sign-in is a stub (hardcoded user).
- Passwords in plain `localStorage`.
- No cross-device sync.

Label clearly in UI/README (partially done in README beta notice).

---

### 14. `/?reset-auth` dev helper in production ⚠️
**File:** `js/index-page.js` — clears session for testing. Harmless but odd on public site; consider gating to localhost.

---

### 15. Help search UI only ⚠️
Search input on `pages/help.html` has no filter logic yet.

---

### 16. `auth-ui.js` not on signup/login pages ⚠️
Dedicated auth pages may lack the global sign-in FAB (minor).

---

### 17. Stale `npx serve` processes lock project folder ⚠️
**When:** Local dev on Windows.

**Symptom:** Cannot rename/delete project folder; “in use by another program.”

**Cause:** Multiple background `npx serve . -l 3456` + Cursor holding the workspace.

**Fix:** End Cursor fully (Task Manager) and stop node serve processes.

---

## How to add new entries

```markdown
### N. Short title ✅/⚠️/❌
**When:** …
**Symptom:** …
**Cause:** …
**Fix:** … (or **Workaround:** / **Proper fix:**)
```

Keep fixed bugs for context; move resolved open items to **Fixed** with the commit or release that closed them.
