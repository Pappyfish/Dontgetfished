# Don'tGetFished

An 8-bit ice cabin survival game for the browser. Open `index.html` to play locally.

## Files

- `index.html`, `css/`, and `js/` contain the web game.
- `DontGetFished_Mobile.html` is a self-contained version generated from the web game.
- `GAME_DESIGN.md` describes the game systems.

After changing the web game, regenerate the standalone file on Windows with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build_mobile_html.ps1
```

## Deployment

The `main` branch is connected to the existing Cloudflare Worker `dgf`. Push a commit to `main` to deploy the site to <https://dgf.echoy.workers.dev/>. `wrangler.jsonc` selects the static assets; `.assetsignore` excludes repository and project files from the public site.

Cloudflare's build command is empty because the site is already static. Its deploy command is `npx wrangler deploy` from the repository root.
