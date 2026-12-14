# Ajaia Docs
## AI-Native Full Stack Developer Assignment

**Paulo Aboim Pinto**

| Review | Link |
| --- | --- |
| Live application | [ajaia.aboimpinto.cloud-ip.cc](https://ajaia.aboimpinto.cloud-ip.cc/) |
| Public source repository | [github.com/aboimpinto/ajaia-docs](https://github.com/aboimpinto/ajaia-docs) |
| Walkthrough | [Watch the 3 min 54 sec recording](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4) |
| Local setup | [README.md](README.md) |
| Browser tests | [59 Playwright Gherkin scenarios](web/e2e/features) |
| API integration tests | [21 Reqnroll Gherkin scenarios](Tests/Features) |
| CI/CD | [Release process](deploy/README.md) · [Successful AWS release](https://github.com/aboimpinto/ajaia-docs/actions/runs/49282818192) |

**Release AjaiaDocs-v1.0.7** passed 59 Playwright scenarios, 21 API scenarios and 10 unit tests. The 15 library, preview and file icon scenarios also passed on the public AWS site. The video combines a Chromium recording of the Docker build, an example download, closing slides and synthetic narration.

### Identify a document

The [three recent cards](docs/screenshots/recent.png) show the start of the saved document. Choose one to open it. Edit the text and return to the workspace to see the preview update. [Preview scenarios](web/e2e/features/previews.feature) cover editing, phone layout, plain text, deletion and access changes.

Look for the blue **DOC** icon on native documents, purple **MD** on Markdown and teal **TXT** on plain-text imports. A new workspace includes all three. The [file icon scenarios](web/e2e/features/file-types.feature) verify the icons across renames, stars and sharing. Text files uploaded before 1.0.6 have the DOC icon because the original extension was discarded.

### Try the Markdown flow

Import [Trail notes.md](docs/Trail%20notes.md). Rename the document to **Pilot notes**, add “by Friday” to the last list item, underline that item and wait for **Saved**. Refresh, then use **↓ .md** to download the result. The [example download](docs/Pilot%20notes.md) shows the updated source from the walkthrough. You can import it again to see the formatting. The [21 Markdown scenarios](web/e2e/features/markdown.feature) check this flow and the other toolbar actions.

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
| [Screenshots](docs/screenshots) | Workspace, recent previews, editor, Markdown, sharing and mobile views |
| [WALKTHROUGH.txt](WALKTHROUGH.txt) and [transcript](docs/WALKTHROUGH.md) | Video URL and narration text |

The Google Drive bundle also includes a local copy of the recording, `walkthrough.mp4`. The public repository links to the hosted video.

### Scope

The app supports rich-text creation and renaming, autosave, reopening, plain text and Markdown import, Markdown download, search, personal stars, role-based sharing, revocation and conflict recovery. The SQL database persists edits and grants across restarts.

Imported Markdown autosaves as source. Editing can normalize whitespace and syntax. Underline uses `<u>` tags. Extended syntax such as tables has no dedicated editor.

Identity is simulated. Sharing is between profiles in one browser workspace. Changes from a teammate appear on reopen. Concurrent edits prompt a choice to reload or save a copy. Live merging, production authentication, email invitations and Word import are outside this version.

**With another two to four hours**, I would cache unsaved drafts per workspace and profile, offer recovery after an offline refresh and show the differences between conflicting versions before asking the writer to choose.
