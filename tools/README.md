# tools

Screenshot helpers used while building the UI. They are **not** needed to run the app.

Each script drives a headless Chrome through `playwright-core` (a dev dependency) and writes PNGs to `/downloads`.
They expect the server on `http://localhost:3000`, a Chrome at `/usr/bin/google-chrome`, and a Linux-style path, so
they will not run as-is on Windows or macOS. Use them as a reference for what each screen looks like, or skip them.
