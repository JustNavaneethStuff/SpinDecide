# SpinDecide (public beta)

SpinDecide is a client-side random picker. Create lists, add options, spin the wheel, and link options to sublists.

**Beta notice:** Lists and sign-in data are stored in your browser (`localStorage`) on this device only. Accounts are local demo stubs — not real server-backed auth. Google sign-in is a placeholder.

## Try it locally

```bash
npx serve .
```

Open the URL shown (for example `http://localhost:3000`). Use extensionless routes when navigating between edit/wheel pages (for example `pages/edit?id=...`), which matches how `serve` resolves clean URLs.

## Features

- **Spin** — pick a list and spin (regular or diminished mode)
- **Edit** — create, rename, search, and delete lists and options
- **Guest mode** — use the app without signing in; lists stay on this device
- **Sign in** — optional local account; guest lists can be migrated on sign-in
- **Help** — in-app documentation

## Known limitations (beta)

- Feedback **Send** is not wired up yet
- **Continue with Google** is a stub (no real OAuth)
- Passwords for local accounts are stored in plain text in `localStorage` (dev only)
- Data does not sync across browsers or devices

## Reset auth (testing)

Visit `/?reset-auth` on the home page to clear the local session.

## GitHub Pages

After enabling Pages (Settings → Pages → branch `main`, folder `/`), the site will be at:

`https://<your-username>.github.io/<repo-name>/`

Test Spin → Edit → Wheel and guest sign-in after publishing. If edit/wheel links fail on Pages, run locally with `npx serve .` or open list pages via `.html` URLs.

## Bug log

See [BUGS.md](BUGS.md) for a history of issues found during beta development (fixed and open).

## Feedback

Open an issue on the repo **Issues** tab for bugs and ideas.

## License

All rights reserved (beta). Add a license when you are ready to open-source formally.
