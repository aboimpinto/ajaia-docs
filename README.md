# Ajaia Docs

A collaborative editor for small teams. Turn Markdown or plain text into a working draft, share it with a teammate and reopen their edits.

[Live demo](https://ajaia.aboimpinto.cloud-ip.cc/) · [Public GitHub repository](https://github.com/aboimpinto/ajaia-docs) · [Submission guide](SUBMISSION.md) · [Video walkthrough](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4)

![Workspace showing owned and shared documents](docs/screenshots/workspace.png)

## Review in two minutes

1. Open the demo in a normal browser window. You start as **Maya Chen**. Each browser profile gets an isolated workspace with three simulated users. No sign-up, payment or password is required.
2. Choose **New document**, type a title and press Enter. Try a heading, bold text and a numbered list. Wait for **Saved** and refresh. Click the title in the document or the header to rename it.
3. Choose **Share**. Give **Leo Park** editor access and **Sofia Reyes** viewer access. Each selection saves immediately.
4. Use the top-right account menu to switch to Leo in the same browser. Under **Shared with me**, open the document and edit it. Switch to Sofia and check the read-only view.
5. Switch back to Maya and reopen the document to see Leo’s changes. Choose **No access** for Leo, then confirm the document has disappeared from his list.
6. Choose **Import** and select [Trail notes.md](docs/Trail%20notes.md). Edit a list item, apply a toolbar style, wait for **Saved**, and refresh. Choose **↓ .md** to download your draft. Reimport it as a new document to check the result.

### Document previews

**Recently edited** shows the first part of the three most recently updated documents you can open. Select a page to continue editing or use its star to save a shortcut. [See an example](docs/screenshots/recent.png).

### File support

The blue **DOC** icon identifies a native Ajaia document, purple **MD** marks Markdown, and teal **TXT** marks a plain-text import. The icons follow the document across renames, stars, and sharing. Text files imported before version 1.0.6 show DOC because earlier versions discarded their origin.

Import one non-empty UTF-8 `.md` or `.txt` file up to 100 KB (102,400 bytes) and 4,000 lines. The filename becomes the title. Word files are unsupported.

- **Markdown** opens as [formatted, editable text](docs/screenshots/markdown.png) and autosaves as Markdown source. The editor supports headings 1–6, emphasis, lists, quotes, code, links and strikethrough. Underline uses `<u>…</u>`. Other HTML stays inert. Images appear as labels to avoid fetching remote content.
- **Plain text** opens as one paragraph per line with literal markup. Try [Field notes.txt](docs/Field%20notes.txt).
- **Download Markdown** works for either format and new drafts. It saves the current body using the title as the filename. Changing the title alone preserves the imported syntax. Editing the body can normalize spacing, delimiters and line endings. Tables, task lists and other extended syntax have no dedicated editing support.

**Use sample data only.** The account switcher simulates identity. All three profiles in your workspace are accessible to anyone using that browser profile. A 30-day HTTP-only cookie identifies the workspace. Clearing it creates a fresh workspace on your next visit. Sending a document URL to another browser does not grant access.

## Run locally

Install Docker with Docker Compose v2. From a source archive, open the directory containing `compose.yaml`. Alternatively, clone the public repository.

```sh
git clone https://github.com/aboimpinto/ajaia-docs.git
cd ajaia-docs
```

Start the app and PostgreSQL. The first build downloads dependencies. The API applies migrations automatically.

```sh
docker compose up --build -d
docker compose logs -f app
```

Open [http://127.0.0.1:3026](http://127.0.0.1:3026) once the service is listening. The [health endpoint](http://127.0.0.1:3026/api/health) checks database connectivity. Stop with `docker compose down`. The named volume retains documents. Only `docker compose down -v` removes the local database, including all edits.

Local ports 3026 and 55326 must be free. The checked-in database password is only for local development and the disposable CI database. No AWS, GitHub or other cloud credentials are needed.

## Development and tests

For a hot-reloading client and a local test run, use the .NET 10 SDK, Node.js 22.22 or 24, npm and Docker. The commands below start only the database, leaving the API and client on the host.

```sh
docker compose up -d --wait db
dotnet test -c Release
dotnet run --project Api
```

In a second terminal, run the following from the project root.

```sh
cd web
npm ci
npm test
npm run lint
npm run build
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite forwards API requests to port 5260. If using a different PostgreSQL instance, set `ConnectionStrings__Docs` for the app and `TEST_POSTGRES` for the test runner. The test account must be able to create databases.

- [21 executable Gherkin scenarios](Tests/Features) run via Reqnroll and xUnit against the ASP.NET Core HTTP pipeline and a fresh PostgreSQL database. Each run creates and drops its own randomly named test database.
- Ten Vitest tests cover [autosave](web/src/autosave.test.ts) and [Markdown parsing and serialization](web/src/markdown.test.ts).
- For a manual conflict check, open the same document in two tabs. Save a change in the first, then edit the second. **Save a copy** preserves the second draft without overwriting the first.

## Run the Playwright end-to-end scenarios

The [browser feature files](web/e2e/features) use Gherkin and [Playwright step definitions](web/e2e/steps.ts). They exercise the real client, API and PostgreSQL. No requests are mocked. From the project root, run the following commands. The first browser installation may require permission to install operating system libraries.

```sh
docker compose up --build -d
curl -fsS --retry 20 --retry-all-errors --retry-delay 1 http://127.0.0.1:3026/api/health
cd web
npm ci
npx playwright install --with-deps chromium --only-shell
npm run check:e2e
npm run e2e
```

Run `npm run e2e -- markdown` for the Markdown scenarios alone. Run `npx playwright show-report` from `web/` to inspect the HTML report. Failure traces and screenshots are available in `web/test-results/`. Each scenario gets a fresh browser context and demo workspace. Runs create test records in the target database. The default target is local. To exercise a different instance, set `E2E_URL` to its root URL.

| Executable scenarios | Coverage |
| --- | --- |
| [13 editing scenarios](web/e2e/features/documents.feature) | Creation, rename, refresh, eight formatting options, navigation, undo, offline retry and conflicting tabs |
| [5 preview scenarios](web/e2e/features/previews.feature) | Formatted excerpts, mobile Markdown, literal text, blank drafts, deletion and revocation |
| [3 file icon scenarios](web/e2e/features/file-types.feature) | Native documents and imported files across rename, refresh, starring and sharing |
| [5 import scenarios](web/e2e/features/import.feature) | UTF-8, literal markup, editing after import, invalid type, empty, oversized and binary files |
| [21 Markdown scenarios](web/e2e/features/markdown.feature) | Import, all toolbar styles, autosave, collaboration, conflict recovery, download, source checks and reimport |
| [5 sharing scenarios](web/e2e/features/sharing.feature) | Editor contributions, viewer restrictions, downgrading an editor, revocation and a second browser |
| [7 library scenarios](web/e2e/features/library.feature) | Search, keyboard shortcuts, sort order, owner filters, stars, deletion and phone layout |

## Continuous integration and delivery

[GitHub Actions](.github/workflows/verify.yml) runs 21 HTTP integration scenarios, 10 unit tests and 59 browser scenarios. Application changes on `main` and pull requests run the checks. Release tags in the form `AjaiaDocs-vX.Y.Z` additionally publish the tested Docker image to GitHub Container Registry and start a restricted SSH deployment to AWS. The [deployment guide](deploy/README.md) covers host configuration, release steps and rollback.

## Further reading

[Architecture and tradeoffs](docs/ARCHITECTURE.md) · [AI workflow](docs/AI-WORKFLOW.md) · [Deployment](deploy/README.md) · [CI runs](https://github.com/aboimpinto/ajaia-docs/actions)
