## Backend

The backend of this app is a folder of Ulabase setup files: ulabase.setup.ts at the root,
the rest in backend/, one folder for each part of the app. `ulabase setup` applies them.

- For anything about Ulabase, ask the ulabase-docs MCP server first, before reading code.
- Follow the method of the page "Build your apps with AI agents" in ulabase-docs.
- Every change: `ulabase setup --srv <dev-service-id> --dry-run`, then apply, then dry run
  again; the last dry run must report every step as done.
- Run the setup on the development service only. For production, propose the command and wait.
