# Cloud architecture (planned, not deployed)

Cloudflare Workers serves the game and authenticated API. D1 stores accounts, sessions, and campaign save slots. GitHub main deploys stable builds; develop is for testing with a separate database. All game assets require authentication or an outer access gate; a private GitHub repository alone does not protect deployed assets.

Passwords: use a reviewed password hashing implementation with per-user salts; never store plaintext. Sessions: unpredictable tokens, hashed at rest, Secure HttpOnly SameSite cookies, expiry, rotation, CSRF checks and rate limits. Disable public registration initially. Keep secrets out of Git.

Save API: derive owner ID from authenticated session, never trust client owner ID. Validate campaign, slot, payload size and schema. Use revisions for optimistic concurrency and prevent overwrites by stale clients. Autosave only when changed. Maintain backup and migration policy. D1 limits and quotas must be checked before enabling autosave.

Deployment: configure account and database in Cloudflare, bind DB, apply migrations, test account isolation and restore, then connect GitHub to build and deployment. No cloud resources are created by this document.
