# Ajaia Docs
## AI-Native Full Stack Developer Assignment

**Paulo Aboim Pinto**

| Review | Link |
| --- | --- |
| Live application | [ajaia.aboimpinto.cloud-ip.cc](https://ajaia.aboimpinto.cloud-ip.cc/) |
| Public source repository | [github.com/aboimpinto/ajaia-docs](https://github.com/aboimpinto/ajaia-docs) |
| Walkthrough | [Watch the 3 min 48 sec recording](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4) |
| Local setup | [README.md](README.md) |
| Browser tests | [30 Playwright Gherkin scenarios](web/e2e/features) |
| API integration tests | [16 Reqnroll Gherkin scenarios](Tests/Features) |
| CI/CD | [Release process](deploy/README.md) · [Successful AWS release](https://github.com/aboimpinto/ajaia-docs/actions/runs/49275693479) |

**Release AjaiaDocs-v1.0.4** passed 30 Playwright scenarios, 16 API scenarios and 3 autosave tests. The video combines a recording of the deployed application with closing slides and synthetic narration.

### Try the sharing flow

No credentials are needed. In the same browser, create a document as **Maya Chen**, grant **Leo Park** editor access and **Sofia Reyes** viewer access. Switch profiles in the upper right. Leo can edit under **Shared with me**. Sofia can read. Maya controls sharing and deletion. Each browser profile gets its own workspace.

### Included materials

| Path | Contents |
| --- | --- |
| `README.md`, `SUBMISSION.md` | Setup, review steps and submission inventory |
| `Api/`, `web/` | ASP.NET Core API, database migrations, seeded data, React client, artwork, Playwright scenarios and autosave tests |
| `Tests/` | Integration test host, feature files and step definitions |
| `Ajaia.slnx`, `dotnet-tools.json`, `Dockerfile`, `compose.yaml`, `.dockerignore`, `.gitignore` | Solution, local tooling and container setup |
| `.github/workflows/`, `deploy/` | GitHub Actions verification, GHCR publication and automatic AWS deployment, deployment notes, Nginx configuration and container launch script |
| [Architecture](docs/ARCHITECTURE.md) and [AI workflow](docs/AI-WORKFLOW.md) | Decisions, limitations and verification |
| [Field notes.txt](docs/Field%20notes.txt) | Sample import file |
| [Screenshots](docs/screenshots) | Workspace, editor, sharing and mobile views |
| [WALKTHROUGH.txt](WALKTHROUGH.txt) and [transcript](docs/WALKTHROUGH.md) | Video URL and narration text |

The Google Drive bundle also includes a local copy of the recording, `walkthrough.mp4`. The public repository links to the hosted video.

### Scope

The app supports rich-text creation and renaming, autosave, reopening, text import, search, personal stars, role-based sharing, revocation and conflict recovery. The SQL database persists edits and grants across restarts.

Identity is simulated. Sharing is between profiles in one browser workspace. Changes from a teammate appear on reopen. Concurrent edits prompt a choice to reload or save a copy. Live merging, production authentication, email invitations and Word import are outside this version.

**With another two to four hours**, I would cache unsaved drafts per workspace and profile, offer recovery after an offline refresh and show the differences between conflicting versions before asking the writer to choose.
