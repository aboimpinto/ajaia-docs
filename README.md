# Ajaia Docs

A collaborative editor for small teams. Turn Word, Markdown or plain text into a working draft, share it with a teammate and follow their saved edits.

[Live demo](https://ajaia.aboimpinto.cloud-ip.cc/) · [Public GitHub repository](https://github.com/aboimpinto/ajaia-docs) · [Submission guide](SUBMISSION.md) · [Video walkthrough](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4)

![Workspace showing owned and shared documents](docs/screenshots/workspace.png)

## Review in two minutes

1. Open the demo in a normal browser window. You start as **Maya Chen**. Each browser profile gets an isolated workspace with three simulated users. No sign-up, payment or password is required.
2. Choose **New document** and select **Word document**. Type a title and press Enter. Try a heading, bold text and a numbered list. Wait for **Saved** and refresh. Click the title in the document or the header to rename it.
3. Choose **Share**. Give **Leo Park** editor access and **Sofia Reyes** viewer access. Each selection saves immediately.
4. Use the top-right account menu to switch to Leo in the same browser. Under **Shared with me**, open the document and edit it. Switch to Sofia and check the read-only view.
5. Switch back to Maya and reopen the document to see Leo’s changes. Choose **No access** for Leo, then confirm the document has disappeared from his list.
6. Choose **Import** and select [Trail notes.md](docs/Trail%20notes.md). Edit a list item, apply a toolbar style, wait for **Saved**, and refresh. Choose **↓ .md** to download your draft. Reimport it as a new document to check the result.

### Try Who’s here in two tabs

1. As **Maya Chen**, open **Product launch brief**. Choose **Who’s here** beside **Saved** and follow **open another tab**.
2. In the new tab, switch to **Leo Park** and open **Product launch brief** under **Shared with me**. Leo already has editor access in a fresh workspace.
3. Return to Maya’s tab. Within a few seconds, the [list of people](docs/screenshots/presence.png) shows Leo and his role. Choose **Done** to see [Leo’s name in the header](docs/screenshots/teammate.png). Tap the green badge to see roles on [small screens](docs/screenshots/presence-mobile.png).
4. As Leo, select a few words in the middle of a sentence and choose **Bold**. Maya sees [Leo’s name above the words](docs/screenshots/edit-marker.png). The highlight fades after about seven seconds. Try an underlined reply as Maya.
5. Type in a list item. The marker shows where typing starts. The new text appears in the other tab after autosave. Neither the tag nor its highlight becomes part of a download.

Each profile appears once, even with several tabs open. A tab with unsaved edits keeps its local draft. If a tab loses its connection, it drops off the list after about 12–16 seconds.

### Document previews

**Recently edited** shows the first part of the three most recently updated documents you can open. Select a page to continue editing or use its star to save a shortcut. [See an example](docs/screenshots/recent.png).

### File support

Use the [New document menu](docs/screenshots/new-document.png) to create a blank Markdown, Word or plain text document. You can also choose **Import** to open one file. An imported filename becomes the title. The download button shows the selected file extension and exports the latest edits under the current title. Renaming or sharing a document preserves its type.

| Import | Limits | Download |
| --- | --- | --- |
| [Trip briefing.docx](docs/Trip%20briefing.docx) | Unencrypted Word, 5 MB, 4,000 paragraphs, 100,000 characters | Editable `.docx` with headings, bold, italic, underline, strikethrough and simple lists |
| [Trail notes.md](docs/Trail%20notes.md) | UTF-8, 100 KB, 4,000 lines | Markdown source in `.md` |
| [Field notes.txt](docs/Field%20notes.txt) | UTF-8, 100 KB, 4,000 lines | Plain UTF-8 `.txt` with LF line breaks and no styling |

- **Word** opens in the [rich-text editor](docs/screenshots/word.png). Compare the sample with [Revised trip.docx](docs/Revised%20trip.docx) to see the new meeting platform in bold. The app rebuilds the file from the editable text. Table cells become paragraphs. Images, page layout, headers, footers and complex styles are omitted. Very complex files and legacy `.doc` files are unsupported.
- **Markdown** opens as [formatted, editable text](docs/screenshots/markdown.png) and autosaves as Markdown source. Renaming preserves the original syntax. Body edits can normalize whitespace and delimiters. Underline uses `<u>…</u>`. Other HTML stays inert. Images appear as labels. Tables and task lists have no dedicated editor.
- **Plain text** opens with one paragraph per line. Markup stays literal. Styles applied in the app persist there, even though a text file cannot store them.
- **Older drafts** created before the format menu was available keep their Markdown downloads. Text files imported before version 1.0.6 also have this behavior because earlier releases discarded their origin.

### Export a copy

Choose [Export](docs/screenshots/export.png) beside the original download button. On narrow screens, use the chevron. Exporting leaves the saved file type and permissions unchanged. Viewers can download and export the document they can read.

| Document | Original download | Export a copy |
| --- | --- | --- |
| Word | .docx | PDF or Markdown |
| Plain text | .txt | PDF or Markdown |
| Markdown | .md | PDF |

Compare the sample Word file with its [PDF](docs/Trip%20briefing.pdf) and [Markdown](docs/Trip%20briefing.md) exports. The PDF uses selectable text, A4 pages and page numbers. It follows the editor’s content and styles. Word layouts and embedded images are outside the import scope. Some scripts and emoji fall outside the embedded Roboto font. Markdown exports preserve supported formatting, including styles added to plain text in the app.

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

- [44 executable Gherkin scenarios](Tests/Features) run via Reqnroll and xUnit against the ASP.NET Core HTTP pipeline and a fresh PostgreSQL database. Each run creates and drops its own randomly named test database.
- Fourteen Vitest tests cover [autosave](web/src/autosave.test.ts), [marker placement](web/src/editRange.test.ts) and [Markdown parsing and serialization](web/src/markdown.test.ts).
- For a manual conflict check, open a document in two tabs. Set the second tab offline in browser developer tools and edit it. Save a change in the first tab. Bring the second tab online and choose **Retry**. **Save a copy** preserves the second draft without overwriting the first.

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

Run `npm run e2e -- create.feature word.feature import.feature markdown.feature file-types.feature export.feature` to check file handling alone. The [shared download scenario](web/e2e/features/file-types.feature) runs once per format. Maya imports and renames a file, Leo edits it, then Sofia downloads it as a viewer. Playwright checks the visible extension, filename and contents by uploading the downloaded bytes as a new document.

Run `npx playwright show-report` from `web/` to inspect the HTML report. Failure traces and screenshots are available in `web/test-results/`. Each scenario gets a fresh browser context and demo workspace. Runs create test records in the target database. The default target is local. To exercise a different instance, set `E2E_URL` to its root URL.

| Executable scenarios | Coverage |
| --- | --- |
| [5 creation scenarios](web/e2e/features/create.feature) | Choose a format, cancel, navigate by keyboard, share a new draft and verify a downloaded copy in all three formats |
| [13 editing scenarios](web/e2e/features/documents.feature) | Creation, rename, refresh, eight formatting options, navigation, undo, offline retry and conflicting tabs |
| [5 preview scenarios](web/e2e/features/previews.feature) | Formatted excerpts, mobile Markdown, literal text, blank drafts, deletion and revocation |
| [5 file type scenarios](web/e2e/features/file-types.feature) | Icons, rename, refresh, starring, shared edits and viewer downloads |
| [9 export scenarios](web/e2e/features/export.feature) | All source formats, original downloads, PDF text extraction and pagination, Markdown reimport, viewer access, keyboard and responsive layouts |
| [6 import scenarios](web/e2e/features/import.feature) | UTF-8, literal markup, phone downloads, invalid type, empty, oversized and binary files |
| [4 Word scenarios](web/e2e/features/word.feature) | Upload, drop, formatting, reopen, download, reimport, sharing, damaged and oversized files |
| [23 Markdown scenarios](web/e2e/features/markdown.feature) | Import, all toolbar styles, autosave, collaboration, trailing spaces and marker placement, conflict recovery, download, source checks and reimport |
| [5 presence scenarios](web/e2e/features/presence.feature) | Two profiles, duplicate tabs, document isolation, revocation and offline expiry with rejoining |
| [6 edit marker scenarios](web/e2e/features/markers.feature) | Typing, title changes, forward and backward selections, mid-sentence insertion, expiry, phone layout and downloads |
| [4 automatic update scenarios](web/e2e/features/sync.feature) | Two editors exchanging formatted changes in all three formats and a viewer following edits without a reload |
| [5 sharing scenarios](web/e2e/features/sharing.feature) | Editor contributions, viewer restrictions, downgrading an editor, revocation and a second browser |
| [7 library scenarios](web/e2e/features/library.feature) | Search, keyboard shortcuts, sort order, owner filters, stars, deletion and phone layout |

## Continuous integration and delivery

[GitHub Actions](.github/workflows/verify.yml) runs 44 HTTP integration scenarios, 14 unit tests and 97 browser scenarios. Application changes on `main` and pull requests run the checks. Release tags in the form `AjaiaDocs-vX.Y.Z` additionally publish the tested Docker image to GitHub Container Registry and start a restricted SSH deployment to AWS. The [deployment guide](deploy/README.md) covers host configuration, release steps and rollback.

## Further reading

[Architecture and tradeoffs](docs/ARCHITECTURE.md) · [AI workflow](docs/AI-WORKFLOW.md) · [Deployment](deploy/README.md) · [CI runs](https://github.com/aboimpinto/ajaia-docs/actions)
