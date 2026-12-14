# Ajaia Docs
## AI-Native Full Stack Developer Assignment

**Paulo Aboim Pinto**

| Review | Link |
| --- | --- |
| Live application | [ajaia.aboimpinto.cloud-ip.cc](https://ajaia.aboimpinto.cloud-ip.cc/) |
| Public source repository | [github.com/aboimpinto/ajaia-docs](https://github.com/aboimpinto/ajaia-docs) |
| Walkthrough | [Watch the 4 min 1 sec recording](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4) |
| Local setup | [README.md](README.md) |
| Browser tests | [66 Playwright Gherkin scenarios](web/e2e/features) |
| API integration tests | [29 Reqnroll Gherkin scenarios](Tests/Features) |
| CI/CD | [Release process](deploy/README.md) · [Successful AWS release](https://github.com/aboimpinto/ajaia-docs/actions/runs/49287464841) |

**Release AjaiaDocs-v1.0.9** passed 66 Playwright scenarios, 29 API scenarios and 10 unit tests. All 66 browser scenarios also passed against the public AWS site. The video combines a Chromium recording of the Docker build, an example download, closing slides and synthetic narration.

### Identify a document

The [three recent cards](docs/screenshots/recent.png) show the start of each saved document. Choose one to open it. Edit the text and return to the workspace to see the preview update. [Preview scenarios](web/e2e/features/previews.feature) cover editing, phone layout, plain text, deletion and access changes.

The [file icons](docs/screenshots/formats.png) match the download button. New and existing drafts use **MD** along with imported Markdown. Plain text uses **TXT** and Word uses **DOCX**. Text files uploaded before 1.0.6 download as Markdown because earlier versions discarded the original extension.

### Try the downloads

- **Word** — Import [Trip briefing.docx](docs/Trip%20briefing.docx), change “Platform seven” to “Platform eight”, make it bold and choose **↓ .docx**. Open the result in Word or LibreOffice and compare it with [Revised trip.docx](docs/Revised%20trip.docx). The [Word scenarios](web/e2e/features/word.feature) also reimport the download to verify the changed text, headings and lists.
- **Plain text** — Import [Field notes.txt](docs/Field%20notes.txt), add a line and choose **↓ .txt**. The UTF-8 download includes your edits and omits styling. The app retains the formatting when you reopen the original.
- **Markdown** — Import [Trail notes.md](docs/Trail%20notes.md). Rename the document to **Pilot notes**, add “by Friday” to the last list item, underline that item and wait for **Saved**. Refresh, then choose **↓ .md**. Compare the result with [Pilot notes.md](docs/Pilot%20notes.md). The [Markdown scenarios](web/e2e/features/markdown.feature) cover the toolbar and source.

The [file type scenarios](web/e2e/features/file-types.feature) check badges for existing and new drafts. They also take all three formats through an owner’s rename, an editor’s change and a viewer’s download. Playwright imports the actual downloaded bytes to check the final text.

### Try the sharing flow

No credentials are needed. In the same browser, create a document as **Maya Chen**, grant **Leo Park** editor access and **Sofia Reyes** viewer access. Switch profiles in the upper right. Leo can edit under **Shared with me**. Sofia can read. Maya controls sharing and deletion. Each browser profile gets its own workspace.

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
| [Screenshots](docs/screenshots) | Workspace, recent previews, file icons, editor, Markdown, Word, sharing and mobile views |
| [WALKTHROUGH.txt](WALKTHROUGH.txt) and [transcript](docs/WALKTHROUGH.md) | Video URL and narration text |

The upload folder also includes `walkthrough.mp4` and `playwright-report.html`. Open the report in a browser to inspect the 66 scenarios run against AWS. The public repository links to the hosted video and CI results.

### Scope

The app supports rich-text creation and renaming, autosave, reopening, Word, plain text and Markdown import and download, search, personal stars, role-based sharing, revocation and conflict recovery. The SQL database persists edits and grants across restarts.

Word files are rebuilt from text, headings, basic styling and simple lists. Table cells become paragraphs. Images, layout and complex styles are omitted. Legacy `.doc` and encrypted files are unsupported.

Imported Markdown autosaves as source. Editing can normalize whitespace and syntax. Underline uses `<u>` tags. Extended syntax such as tables has no dedicated editor.

Identity is simulated. Sharing is between profiles in one browser workspace. Changes from a teammate appear on reopen. Concurrent edits prompt a choice to reload or save a copy. Live merging, production authentication and email invitations are outside this version.

**With another two to four hours**, I would cache unsaved drafts per workspace and profile, offer recovery after an offline refresh and show the differences between conflicting versions before asking the writer to choose.
