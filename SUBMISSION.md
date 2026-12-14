# Ajaia Docs
## AI-Native Full Stack Developer Assignment

**Paulo Aboim Pinto**

| Review | Link |
| --- | --- |
| Live application | [ajaia.aboimpinto.cloud-ip.cc](https://ajaia.aboimpinto.cloud-ip.cc/) |
| Public source repository | [github.com/aboimpinto/ajaia-docs](https://github.com/aboimpinto/ajaia-docs) |
| Walkthrough | [Watch the 4 min 46 sec recording](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4) |
| Walkthrough chapters | [Flow and roles](docs/WALKTHROUGH.md) from 00:00 · Implementation at 03:23 · Scope at 03:43 · Testing at 04:03 · AI workflow at 04:23 |
| Local setup | [README.md](README.md) |
| Browser tests | [97 Playwright Gherkin scenarios](web/e2e/features) |
| API integration tests | [44 Reqnroll Gherkin scenarios](Tests/Features) |
| CI/CD | [Release process](deploy/README.md) · [Successful AWS release](https://github.com/aboimpinto/ajaia-docs/actions/runs/49301641989) |

**Release AjaiaDocs-v1.0.15** passed 97 Playwright scenarios, 44 API scenarios and 14 unit tests. All 97 browser scenarios also passed against the public AWS site. The video combines a Chromium recording of the Docker build, an example download, closing slides and synthetic narration.

### What the tests verify

| Requirement | Evidence |
| --- | --- |
| Edit, save and reopen | [Browser scenarios](web/e2e/features/documents.feature) verify renaming, bold, italic, underline, headings, both list types and recovery after a failed save. |
| Import and validate files | [Plain text](web/e2e/features/import.feature), [Markdown](web/e2e/features/markdown.feature) and [Word](web/e2e/features/word.feature) scenarios exercise the import dialog, editing and downloads. [API scenarios](Tests/Features/Import.feature) check invalid uploads. |
| Share and revoke access | [Browser scenarios](web/e2e/features/sharing.feature) check the owned and shared lists. [API scenarios](Tests/Features/Sharing.feature) check permissions even when a caller knows the document ID. |
| Keep saved work safe | [Database integration scenarios](Tests/Features/Editing.feature) reopen formatted text, reject invalid input and check simultaneous writes to the same version. |

### Create a document

Choose [New document](docs/screenshots/new-document.png) and select **Markdown (.md)**, **Word document (.docx)** or **Plain text (.txt)**. Type a title and press Enter to start writing. Make a line bold, wait for **Saved**, then reopen the document and download it. Word and Markdown keep the bold formatting. Plain text stores styling in the app and omits it from the download.

The [creation scenarios](web/e2e/features/create.feature) repeat this flow with a second user, download the shared draft and import the result to check the contents. Opening the menu and pressing Escape creates nothing.

### Identify a document

The [three recent cards](docs/screenshots/recent.png) show the start of each saved document. Choose one to open it. Edit the text and return to the workspace to see the preview update. [Preview scenarios](web/e2e/features/previews.feature) cover editing, phone layout, plain text, deletion and access changes.

The [file icons](docs/screenshots/formats.png) match the download button. Markdown uses **MD**, plain text uses **TXT** and Word uses **DOCX**. Older drafts created before the format menu keep their Markdown downloads. Text files uploaded before 1.0.6 download as Markdown because earlier versions discarded the original extension.

### Try the downloads

- **Word** — Import [Trip briefing.docx](docs/Trip%20briefing.docx), change “Platform seven” to “Platform eight”, make it bold and choose **↓ .docx**. Open the result in Word or LibreOffice and compare it with [Revised trip.docx](docs/Revised%20trip.docx). The [Word scenarios](web/e2e/features/word.feature) also reimport the download to verify the changed text, headings and lists.
- **Plain text** — Import [Field notes.txt](docs/Field%20notes.txt), add a line and choose **↓ .txt**. The UTF-8 download includes your edits and omits styling. The app retains the formatting when you reopen the original.
- **Markdown** — Import [Trail notes.md](docs/Trail%20notes.md). Rename the document to **Pilot notes**, add “by Friday” to the last list item, underline that item and wait for **Saved**. Refresh, then choose **↓ .md**. Compare the result with [Pilot notes.md](docs/Pilot%20notes.md). The [Markdown scenarios](web/e2e/features/markdown.feature) cover the toolbar and source.

The [file type scenarios](web/e2e/features/file-types.feature) check badges for existing and new drafts. They also take all three formats through an owner’s rename, an editor’s change and a viewer’s download. Playwright imports the actual downloaded bytes to check the final text.

### Export a copy

In the workspace, import [Trip briefing.docx](docs/Trip%20briefing.docx). In the editor, choose [Export](docs/screenshots/export.png). Compare the results with the included [PDF](docs/Trip%20briefing.pdf) and [Markdown](docs/Trip%20briefing.md) copies. The original download stays **.docx**. Plain text has the same two export options. A Markdown document offers PDF alongside its usual **.md** download.

The [export scenarios](web/e2e/features/export.feature) parse downloaded PDFs, check pagination and reimport Markdown. They also cover a read-only viewer, the phone menu and tablet layout.

### Try the sharing flow

No credentials are needed. In the same browser, create a document as **Maya Chen**, grant **Leo Park** editor access and **Sofia Reyes** viewer access. Switch profiles in the upper right. Leo can edit under **Shared with me**. Sofia can read. Maya controls sharing and deletion. Each browser profile gets its own workspace.

### Try Who’s here

Open **Product launch brief** as Maya in a fresh workspace. Click **Who’s here** beside **Saved** and choose **open another tab**. In that tab switch to Leo and open the same brief under **Shared with me**. Back in Maya’s tab, the [list of participants](docs/screenshots/presence.png) shows Leo as an editor within a few seconds. Choose **Done** to see [Leo’s name in the header](docs/screenshots/teammate.png). As Leo, make a few words in the middle of a sentence bold. After **Saved**, Maya sees the formatting automatically. A [colored name tag](docs/screenshots/edit-marker.png) appears above the highlighted words for about seven seconds.

The [presence scenarios](web/e2e/features/presence.feature) cover duplicate tabs, different documents, revoked access and a disconnected teammate returning. The [marker tests](web/e2e/features/markers.feature) check forward and backward selections, typing, expiry, phone layout and clean downloads. The [automatic update scenarios](web/e2e/features/sync.feature) cover formatted edits in both directions for all three file types and updates for a read-only viewer.

### Included materials

| Path | Contents |
| --- | --- |
| `README.md`, `SUBMISSION.md` | Setup, review steps and submission inventory |
| `Api/`, `web/` | ASP.NET Core API, database migrations, seeded data, React client, document previews, Playwright scenarios and unit tests |
| `Tests/` | Integration test host, feature files and step definitions |
| `Ajaia.slnx`, `dotnet-tools.json`, `Dockerfile`, `compose.yaml`, `.dockerignore`, `.gitignore` | Solution, local tooling and container setup |
| `.github/workflows/`, `deploy/` | GitHub Actions verification, GHCR publication and automatic AWS deployment, deployment notes, Nginx configuration and container launch script |
| [Architecture](docs/ARCHITECTURE.md) and [AI workflow](docs/AI-WORKFLOW.md) | Decisions, limitations and verification |
| [Field notes.txt](docs/Field%20notes.txt), [Trail notes.md](docs/Trail%20notes.md), [Pilot notes.md](docs/Pilot%20notes.md) | Sample uploads and Markdown download |
| [Trip briefing.docx](docs/Trip%20briefing.docx), [Revised trip.docx](docs/Revised%20trip.docx) | Word sample and edited download |
| [Trip briefing.pdf](docs/Trip%20briefing.pdf) and [Trip briefing.md](docs/Trip%20briefing.md) | Exported copies of the Word sample |
| [Screenshots](docs/screenshots) | Workspace, format menu, recent previews, file icons, editor, Markdown, Word, sharing, presence, export and mobile views |
| [WALKTHROUGH.txt](WALKTHROUGH.txt) and [transcript](docs/WALKTHROUGH.md) | Video URL and narration text |

The upload folder also includes `walkthrough.mp4` and `playwright-report.html`. Open the report in a browser to inspect the 97 scenarios run against AWS. The public repository links to the hosted video and CI results.

### Scope

Users can create, import, edit and download Word, plain text and Markdown documents. The app supports renaming, autosave, reopening, search, personal stars, role-based sharing, revocation, presence, edit markers and conflict recovery. The SQL database persists edits and grants across restarts.

Word files are rebuilt from text, headings, basic styling and simple lists. Table cells become paragraphs. Images, layout and complex styles are omitted. Legacy `.doc` and encrypted files are unsupported. PDFs use an A4 layout with bundled Roboto fonts. Some scripts and emoji may be missing.

Imported Markdown autosaves as source. Editing can normalize whitespace and syntax. Underline uses `<u>` tags. Extended syntax such as tables has no dedicated editor.

Identity is simulated. Sharing is between profiles in one browser workspace. A teammate’s saved changes appear automatically when the receiving tab has no pending edits. Concurrent edits prompt a choice to reload or save a copy. Live merging, production authentication and email invitations are outside this version.

**With another two to four hours**, I would cache unsaved drafts per workspace and profile, offer recovery after an offline refresh and show the differences between conflicting versions before asking the writer to choose.
