# Todo App - Setup and Deployment Guide

A modern, full-stack todo application built with React, Express, MongoDB, and TailwindCSS.

## 🚀 Tech Stack

- **Frontend**: React 18, Vite, TailwindCSS, Lucide Icons
- **Backend**: Node.js, Express
- **Database**: MongoDB Atlas (cloud-hosted MongoDB)
- **Deployment**: Render (frontend and API), MongoDB Atlas (database)

---

## 📋 Prerequisites

- Node.js (v18 or higher) - [Download here](https://nodejs.org/)
- npm (comes with Node.js)
- MongoDB Atlas account (free tier available) - [Sign up here](https://www.mongodb.com/cloud/atlas)
- Git account (for deployment)

---

## 🛠️ Local Development Setup

### Start both services together

After installing dependencies in both `backend` and `frontend` and configuring
`backend/.env`, run `npm run dev` or `npm run dev:frontend` from `frontend`. This starts the backend and
waits for its listening confirmation before starting Vite. Backend startup errors
are printed directly, and a backend exit stops the frontend. Restart this command
after changing backend code. For backend automatic restart, use the separate-terminal
workflow below (`backend: npm run dev`, `frontend: npm run dev:frontend-only`). Stop any separately running
backend first to avoid a port conflict. Ctrl+C stops both services.

The API proxy uses `127.0.0.1` and the backend's configured `PORT` (5000 by
default). An explicit `API_PROXY_TARGET` overrides that address. If you prefer
separate terminals using the instructions below, start the backend there and
use `npm run dev:frontend-only` in the frontend terminal. Both `npm run dev` and `npm run dev:frontend` start the backend; do not run either alongside a separately running backend.
`ECONNREFUSED` means no backend is accepting the proxy connection; check the
backend startup output rather than changing document or folder records.

### Step 1: Clone the Repository

```bash
git clone <your-repo-url>
cd AssignmentTracker
```

### Step 2: Set Up MongoDB Atlas

1. **Create a MongoDB Atlas Account**
   - Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
   - Sign up for a free account

2. **Create a Cluster**
   - Click "Build a Database"
   - Select "Free" tier (M0)
   - Choose a cloud provider and region closest to you
   - Name your cluster (e.g., "todo-cluster")
   - Click "Create"

3. **Create Database User**
   - Go to "Database Access" in the left sidebar
   - Click "Add New Database User"
   - Choose "Password" authentication
   - Enter username and password (save these!)
   - Click "Create User"

4. **Whitelist IP Address**
   - Go to "Network Access" in the left sidebar
   - Click "Add IP Address"
   - Select "Allow Access from Anywhere" (0.0.0.0/0) for development
   - Click "Confirm"

5. **Get Connection String**
   - Go to "Database" → Click "Connect" on your cluster
   - Choose "Connect your application"
   - Select Node.js version
   - Copy the connection string (it looks like: `mongodb+srv://<username>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority`)

### Step 3: Backend Setup

```bash
cd backend
npm install
```

2. **Create Environment File**
   ```bash
   cp .env.example .env
   ```

3. **Configure .env**
   Open `.env` and replace with your MongoDB connection string:
   ```
   MONGODB_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@cluster.mongodb.net/todoapp?retryWrites=true&w=majority
   PORT=5000
   ```

4. **Start Backend Server**
   ```bash
   npm run dev
   ```
   Backend will run on `http://localhost:5000`

### Step 4: Frontend Setup

```bash
cd frontend
npm install
```

2. **Start Frontend Server**
   ```bash
   npm run dev:frontend-only
   ```
   Frontend will run on `http://localhost:3000`

### Step 5: Test the Application

1. Open `http://localhost:3000` in your browser
2. Add a new todo item
3. Toggle completion status
4. Delete a todo item
5. Refresh the page to verify data persistence

---

## 🌐 Deployment Guide

### Deploy AssignmentTracker to Render

The root `render.yaml` configures a free Node web service. Render builds the Vite frontend, generates the downloadable handbook PDF, and starts Express. The frontend and API use the same HTTPS address.

1. Create a MongoDB Atlas Free cluster and a database user with read/write access to the app database. Copy the Node driver connection string and fill in the database name and credentials.
2. Push the repository to GitHub. Keep real credentials in Render environment settings.
3. In Render, select **New → Blueprint**, connect the repository, and enter the Atlas connection string for `MONGODB_URI`. The Blueprint generates `JWT_SECRET` and `AI_KEY_ENCRYPTION_KEY` for a new deployment. If you are reusing an existing database, carry over its existing JWT_SECRET and any AI_KEY_ENCRYPTION_KEY so previously saved credentials remain decryptable.
4. In the service's **Connect → Outbound** tab, copy its outbound ranges into the Atlas project IP access list. Redeploy if the initial deployment could not connect.
5. Open the service's `onrender.com` address after Render reports a healthy deployment. Users must save their own Gemini key in Account settings to use AI features.

The repository's Markdown handbook is the source for the downloadable PDF. Render builds the PDF from that source, so it does not need to be committed. Free services can sleep when idle. Atlas stores uploaded files and their saved backups, which count against its storage limit.

### Use the workspace offline
 
New registrations require administrator approval before sign-in. Configure `ADMIN_PORTAL_EDITOR_EMAILS` with an existing administrator account, then use Admin portal → Account approvals. Pending accounts receive no sign-in token, and authenticated endpoints also reject pending accounts. Existing accounts keep their current approval status.

Open the deployed HTTPS app while online and sign in before going offline. In Documents, use **Make available offline** on an unlocked PDF or text file. The browser can then open that copy, save annotations or text edits, and queue task creation and status changes. Keep the app open after reconnecting to sync those changes. The offline status panel shows pending changes and lets you review conflicts.

Offline copies and queued changes are stored in this browser for the current sign-in session. Signing out removes them, including changes that have not synced. First-time sign-in, Gemini, collaboration, share links, and actions such as moving or merging files still require an online connection.

[Render Blueprint reference](https://render.com/docs/blueprint-spec) · [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses) · [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/add-ip-address-to-list/)

## 📱 Alternative Deployment Options

### Option 1: Railway (All-in-One)
Railway can host both frontend and backend in one project.

1. Go to [Railway.app](https://railway.app)
2. Create a new project
3. Add MongoDB service (Railway provides managed MongoDB)
4. Add backend service
5. Add frontend service
6. Configure environment variables
7. Railway will provide URLs for both services

### Option 2: Heroku (Backend) + Vercel (Frontend)
Heroku discontinued free tier, but still offers paid options.

### Option 3: DigitalOcean App Platform
DigitalOcean offers a free trial and competitive pricing for production apps.

---

## 🐛 Troubleshooting

### MongoDB Connection Issues
- **Error**: "Authentication failed"
  - Solution: Verify username/password in connection string
  - Check database user permissions in MongoDB Atlas

- **Error**: "IP whitelist"
  - Solution: Add your IP or use 0.0.0.0/0 for development

### CORS Errors
- **Error**: "CORS policy blocked"
  - Solution: Backend CORS is configured, but verify frontend URL is allowed
  - In production, update CORS origin to your Vercel domain

### Build Errors
- **Error**: "Module not found"
  - Solution: Run `npm install` in both frontend and backend directories
  - Delete `node_modules` and `package-lock.json`, then reinstall

### Deployment Issues
- **Error**: "Build failed"
  - Solution: Check Render/Vercel logs
  - Ensure all dependencies are in package.json
  - Verify environment variables are set correctly

---

## 📚 Project Structure

```
AssignmentTracker/
├── backend/
│   ├── server.js          # Express server and API routes
│   ├── package.json       # Backend dependencies
│   ├── .env.example       # Environment variables template
│   ├── .env              # Your actual environment variables (not in git)
│   ├── .gitignore        # Git ignore file
│   └── Procfile          # Render deployment config
├── frontend/
│   ├── src/
│   │   ├── App.jsx       # Main React component
│   │   ├── main.jsx      # React entry point
│   │   ├── index.css     # Global styles with Tailwind
│   │   └── lib/
│   │       └── utils.js  # Utility functions
│   ├── package.json      # Frontend dependencies
│   ├── vite.config.js    # Vite configuration
│   ├── tailwind.config.js # TailwindCSS configuration
│   ├── postcss.config.js # PostCSS configuration
│   ├── index.html        # HTML template
│   └── .gitignore        # Git ignore file
└── SETUP.md             # This file
```

---

## 🎯 Features

- ✅ Add new todos
- ✅ Mark todos as complete/incomplete
- ✅ Delete todos
- ✅ Real-time data persistence with MongoDB
- ✅ Responsive design with TailwindCSS
- ✅ Modern UI with smooth animations
- ✅ Loading states and error handling
- ✅ Progress tracking (completed/total)

---

## 🔐 Security Notes

- Never commit `.env` files to version control
- Use strong passwords for MongoDB Atlas
- In production, restrict MongoDB IP whitelist to specific IPs
- Consider adding authentication for multi-user support
- Use HTTPS in production (automatically provided by Vercel/Render)

---

## 🚀 Next Steps (Enhancements)

- Add user authentication (JWT, OAuth)
- Implement due dates and reminders
- Add categories/tags for todos
- Drag and drop reordering
- Dark/light mode toggle
- Export/import todos
- Share lists with other users
- Add mobile app (React Native)

---

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. Review deployment logs on Render/Vercel
3. Verify MongoDB Atlas cluster status
4. Check browser console for frontend errors

---

## 📄 License

This project is open source and available for personal and commercial use.


## Public site roadmap

The feature showcase is available at `/#/roadmap` and under **Tools → Site roadmap**. Visitors can read published entries without signing in. The board is global to the deployment; it is separate from private account data and is not erased by an individual workspace reset.

To manage it, set `SITE_ROADMAP_EDITOR_EMAILS` in the backend environment to a comma-separated list of registered account email addresses, then restart the backend and sign in with an allowed account. Leave it empty to disable editing. Edit access is checked on the server for every write; changing client controls does not grant access.

Editors can publish a title, description, category, status and featured flag; revise items; and remove entries after an inline confirmation. Status options are Considering, Planned, In progress and Shipped. All saved text is public immediately. Do not include secrets or private user information. Starter ideas shown to editors are unpublished form suggestions, not claims of work underway. Conflicting edits are rejected so an older copy cannot silently overwrite a newer revision.

The board starts empty. Configure an editor, click **Add feature**, or choose a starter suggestion and review it before publishing. The implementation does not expose `ideas.txt`, collect public submissions or promise feature delivery dates.


## Bug reports

Signed-in users can open **Tools → Report a bug** or use the footer link to preselect the current section. Reports are account-owned, private to the reporter and authorized reviewers, and stored in MongoDB. Each report supports a section (including Miscellaneous), severity, description, reproduction steps, expected/actual behavior and optional browser diagnostics. The form does not send email or capture screenshots/page contents. Retrying an unchanged submission reuses its submission identifier to avoid duplicate records.

Set `BUG_REPORT_EDITOR_EMAILS` to a comma-separated list of existing registered accounts that may review all reports. If unset, the roadmap editor list `SITE_ROADMAP_EDITOR_EMAILS` is used. Restart the backend after configuration. Reviewers can choose **All users’ reports**, filter the inbox, change status and leave a response visible to the reporter. Changing a client-side control cannot grant review access. Reporter identity is taken from the authenticated session, never a submitted user ID. Full workspace reset deletes that user’s reports; public roadmap items remain separate.


## Feature suggestions

Signed-in users can open **Tools → Suggest a feature**, the platform footer, or the link on the site roadmap. Suggestions are private to the submitter and configured reviewers. Sections include Miscellaneous; submissions capture a problem, proposed solution, benefits, workaround and priority. Users can track Submitted, Reviewing, Planned, In progress, Shipped and Not planned statuses and reviewer responses.

`FEATURE_SUGGESTION_EDITOR_EMAILS` optionally grants review access to existing registered accounts. If unset, the bug-report reviewer list is used, then the roadmap editor list. Restart the backend after changing environment settings. All-user access and status updates are enforced on the server.

Reviewers who also have `SITE_ROADMAP_EDITOR_EMAILS` access can prepare a separate public title and description and explicitly publish it. Private submission text and identity are not automatically copied. Publishing links the suggestion to a roadmap item and uses MongoDB transactions (Atlas or a replica set) to prevent partial publication. The public roadmap remains independent if a submitter later resets their private workspace. Private suggestions are included in account analytics and deleted by that user's full workspace reset. No email or external notification is sent by this workflow.


## Admin feedback portal

Open `/#/admin`, or press Ctrl/Cmd + Shift + K and enter `open admin`. It is unlisted in normal navigation. Sign-in and server-side review permissions are required. The portal provides bug and suggestion inboxes, status and section filters, reporter identities, submitted responses, opt-in bug diagnostics, reviewer replies and summary counts for recent and urgent submissions. Switching inboxes preserves unsaved review text; leaving the portal clears those local edits. Inbox refresh resets its local review fields. Responses are saved to the submitter’s history, not emailed.

Existing bug and feature reviewer configuration grants access only to the matching inbox. Alternatively, set `ADMIN_PORTAL_EDITOR_EMAILS` to a comma-separated list of existing registered accounts to grant both review capabilities, roadmap editing/publication, and the admin-only Advanced statistics tab. Reviewer-only lists do not grant access to platform statistics. Restart the backend after setting it. Authorization is checked on overview, inbox, review and publication requests; a direct URL or visible client control grants no privileges. No first-user or automatic administrator promotion is performed.

The summary refreshes after a saved review or roadmap publication and can also be refreshed independently. Reviewers with both suggestion and roadmap permissions can prepare a separate public-safe roadmap entry; the private submission is not automatically published. Publishing continues to require MongoDB transactions.

Both feedback forms accept an optional contact email, validated on the server and shown in the private report/suggestion history and reviewer inbox. Leaving it blank is supported, including for existing records. This field does not update the user account or trigger email delivery, and is not copied into public roadmap entries.

## Canvas credential encryption

Set `CANVAS_TOKEN_ENCRYPTION_KEYS` in the backend secret store to a JSON object
mapping key IDs to independently generated 32-byte base64 keys. Generate a
key locally with `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`.
For an initial deployment, use the shape `{"v1":"<generated base64 key>"}` and
set `CANVAS_TOKEN_ACTIVE_KEY_ID=v1`. Provide the same keyring to every backend
instance and the migration runner. Keep it separate from JWT and AI keys and
from database backups. Do not commit real key material.

### Migrate existing connections

1. Confirm the target database and rehearse on a restricted copy with
   synthetic credentials. Disable or redact database command tracing where
   migration query values could otherwise enter operational logs.
2. Stop legacy application instances before migration so they cannot write
   plaintext credentials. Deploy the updated backend.
3. Run `node backend/scripts/migrate-canvas-credentials.js` using the intended
   database and key configuration. It reports aggregate counts and verifies
   encrypt/decrypt round trips without writing database records.
4. Run `node backend/scripts/migrate-canvas-credentials.js --apply`. It
   atomically replaces each unchanged legacy record with authenticated
   ciphertext and removes its plaintext field. Rerun the dry run to confirm
   there are no pending migrations, rotations, conflicts or invalid records.
   Rerun after write conflicts. Replace invalid credentials through the Canvas
   connection form and revoke the old token at Canvas.
5. Verify a controlled account can sync and disconnect. A disconnect removes
   the credential from Assignment Tracker. Remove the corresponding access
   token in Canvas to revoke it at the provider.

### Rotate and roll back keys

To rotate, add the new key to every instance while keeping the old key
readable. Then set the new active key ID everywhere and rerun the dry run
and migration. To roll back a key change, keep both keys, restore the
prior active ID, and rerun the migration to re-encrypt under the prior key.
Keep the application on a release that reads encrypted credentials.
Rehearse the reversal in staging before production and keep old keys under
backup access controls until required encrypted backups age out.

Older snapshots, exports, database history and logs can still contain the
previous plaintext token. Restrict access to those artifacts, follow the
retention policy to purge or expire them, and revoke or replace affected tokens
in Canvas. For a restore from a legacy snapshot, migrate before exposing the
database to the application and reconnect with replacement tokens as needed.

## API resource limits and OneNote isolation

The backend applies source and account rate limits and MongoDB-backed work
leases across instances. All instances must share the same database and
synchronized clocks. Confirm the TTL indexes on the RequestBudget and
WorkBudget collections are present. The app returns 429 with Retry-After
when work capacity is full. An unreachable budget store fails closed.

- Ordinary JSON is capped at 256 KiB and sign-in JSON at 16 KiB. Explicit
  exceptions cover appearance, bookmarks, workspace layouts, recognition,
  board saves, document text and PDF edits. Individual multipart files are
  capped at 10 MiB. JSON compression is disabled. An HTTP body has 60 seconds
  to arrive. Body limits at the ingress should reject oversized requests
  before forwarding, including chunked bodies.
- The defaults allow up to 128 in-flight API requests and 24 live streams
  per instance. Across the database, up to four upload, large JSON, AI,
  or sync requests per group and six document writes can run at once.
  Sign-in is also limited by source and normalized identifier. Shared
  public IPs can hit a limit collectively.
- Document and board storage is checked per owner, including Trash, against
  512 MiB and 1,000 records with headroom for the current write. Users can
  permanently delete files from Documents → Trash to reclaim capacity.
  Storage decisions for shared edits use the owner's quota. These quotas
  cover document and board storage. Other collections have their own input
  or rate controls.
- Canvas sync is bounded by a deadline, an upstream response budget and a
  page limit. A partial sync may keep items imported before reaching a limit.
  Document indexing permits four jobs across instances and two per instance,
  with a two-minute scheduling budget and a 30-second per-file timeout.
- Set TRUST_PROXY_HOPS only after verifying the exact ingress hop count and
  that direct origin requests cannot spoof forwarded addresses. Leave it at
  zero when serving direct traffic. At a configurable ingress, strip incoming
  X-AssignmentTracker-Edge headers and inject the secret from API_EDGE_SECRET.
  Restrict direct origin connections using the host firewall or private
  networking. Leave API_EDGE_SECRET unset when the ingress cannot inject it.
  The health check remains available without this header.
- On production Linux, OneNote compatibility import is enabled only with a
  configured sandbox launcher. Install bubblewrap, cabextract, and the
  pinned requirements-onenote.txt into a system Python under /usr.
  Install backend/scripts/onenote-sandbox.sh as an executable, set
  ONENOTE_SANDBOX_LAUNCHER to its absolute path, and set ONENOTE_PYTHON to the
  chosen system Python. The launcher needs working Linux user namespaces.
  It disables network access, mounts the system runtime read-only, and allows
  writes in the disposable job directory. Use a quota-backed scratch mount or
  an isolated worker container as an additional disk bound. Native Office
  automation remains a local Windows development workflow. Export to PDF
  and upload it on hosts where the sandbox is unavailable.
- OneNote admits one active conversion across the database and gives at
  most two requests per instance a short wait before reading their files.
  Worker deadlines, process limits, response limits, page checks, and scratch
  cleanup apply independently of the HTTP limit.
- Set RESOURCE_BUDGET_LOG=1 for minute-level queue wait, max request latency,
  rate rejection, memory and event-loop delay measurements. Load-test on a
  disposable deployment with representative documents, bursts and slow
  uploads. Pick alert thresholds from that deployment's measured memory
  and latency headroom. The defaults are admission budgets, not load-test
  results.

For recoverable public shares, set SHARE_SECRET_KEYS to a JSON map of key IDs
to independently generated 32-byte base64 keys. Set SHARE_SECRET_ACTIVE_KEY_ID
to the current ID (default v1). Retain old IDs for reads until their shares and
receipts have been replaced. Existing unversioned values can be read with
LEGACY_SHARE_SECRET (defaults to the previous JWT_SECRET). New AI keys require
AI_KEY_ENCRYPTION_KEY. Keep LEGACY_AI_JWT_SECRET available for old AI records
or have their owners replace the old keys before retiring it.
