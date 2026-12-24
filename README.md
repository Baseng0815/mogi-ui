# MOGI web workspace

The web workspace saves your panel layout in the browser. The panels are
empty, and the backend currently serves only a health check.

The UI uses nightly Rust, Node.js 22.18 or later, and npm. It runs without
Docker or guest images.

With Nix and the direnv shell hook enabled, run `direnv allow` once at the
repository root. direnv then loads the development tools when you enter
the workspace and unloads them when you leave. You can also run
`nix develop` to open an interactive zsh with the same tools.

Start both terminals at the repository root. In the first terminal, start
the Axum backend.

```sh
cargo run -p mogi-backend
```

In the second terminal, install the frontend dependencies and start Vite.

```sh
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints, usually <http://localhost:5173>. Vite forwards
`/api` to <http://127.0.0.1:3000>. Visit `/api/health` through Vite to
check that the backend returns `ok`.

To use port 3100, set `MOGI_LISTEN_ADDRESS=127.0.0.1:3100` before you start
the backend. Set `MOGI_BACKEND_URL=http://127.0.0.1:3100` before you start Vite.

Drag tabs to rearrange the panels. Double-click a tab to maximize or
restore its group. Use **Views** to reopen a panel or **Reset layout** to
restore the four default panels.

## Open the debugger mockup

The mockup shows the debugger components in their planned layout. It plays a
recorded run of a small program, so it needs no backend. The workspace does not
use these components yet.

```sh
cd frontend
npm ci
npm run mockup
```

Open <http://localhost:5174>. Select **Send and continue** and then **Continue**
to reach the crash. The bar at the bottom jumps to the main states and shows
others, such as a lost connection.

## Verify the UI

From the repository root, run the backend test and check the frontend.

```sh
cargo test --locked -p mogi-backend
cd frontend
npm ci
npm run lint
npm test
npm run build
```
