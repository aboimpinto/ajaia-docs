# How Ajaia Docs saves and shares work

A teammate should be able to pick up a draft, edit it and hand it back without losing either person’s work. That goal drove three decisions.

### One app and one database

React and Tiptap run in the browser. Vite builds the client into static assets served by ASP.NET Core 10 alongside the REST API. A single Docker image keeps the browser and API on the same origin. Nginx handles HTTPS on AWS. Entity Framework Core applies migrations to PostgreSQL at startup. The database lives outside the app container.

The list fetches metadata and access grants. The same permission-filtered query selects the three newest readable documents for previews. Only these three bodies are loaded for [excerpt generation](../Api/DocumentPreview.cs). Each excerpt is capped at 640 UTF-16 code units and 64 nodes. There is no thumbnail cache to invalidate after a save or access change. The client draws static text and formatting, with no active links, remote images or nested editors.

Opening a document loads its content from PostgreSQL JSONB. Word and plain text documents store Tiptap trees, whether created from scratch or imported. The API validates the node types, nesting and marks. Each line of a text file becomes a paragraph with literal markup.

A Markdown document stores its UTF-8 source in a JSON object with `type` set to `markdown` and a `text` field. The API validates this shape and blocks format changes during saves. Both formats use the same permissions, version checks and storage column. The original upload is never served as a file.

The API includes a small file type field in both metadata and detail responses. The [format mapping](../web/src/fileFormat.ts) drives the icon, preview color and download action. Older drafts without a selected type keep their Markdown download. This works without inspecting document bodies or guessing from titles. An additive migration identifies earlier Markdown records from their JSON. Legacy plain-text imports have the same stored structure as native documents, so they also download as Markdown.

The [Markdown adapter](../web/src/markdown.ts) maps CommonMark tokens to Tiptap nodes on open. It serializes edited content back to Markdown for autosave and export. Renames reuse the existing source. Disabling raw HTML and showing image labels keeps the editor from rendering embedded HTML or fetching third-party images. The tradeoff is normalized Markdown after editing. Underline uses a narrowly recognized `<u>` tag.

The [Word importer](../Api/WordImport.cs) reads only the package type, main document, styles and numbering XML. The upload has a 5 MB cap. Each part has its own decompression limit and the parser disables external resolution and DTDs. The importer maps headings, simple lists and inline marks to editor nodes. Flattening tables and omitting images keeps the editing model small. The original Word package is discarded.

The [download action](../web/src/download.ts) uses stored file type and the current editor state, including edits still waiting for autosave. Text downloads extract plain text. Markdown downloads use the current source. Only Word downloads load the [DOCX writer](../web/src/word.ts), which builds a new editable package in the browser. This keeps Word generation out of the initial page load and avoids a second upload.

The [New document menu](../web/src/WorkspaceActions.tsx) creates a record only after a format is chosen. It sends an empty Markdown source or a blank paragraph through the same creation endpoint as other drafts. The API rejects unsupported formats and mismatches between the format and body. The file type stays fixed across edits and is independent of the title.

### Simulated people with enforced permissions

A random HTTP-only cookie selects a demo workspace so reviewers do not modify one another’s sample data. A tab selects one of three seeded profiles. The server scopes queries to that workspace and checks the selected profile on every document operation.

| Capability | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Read, download and star a document | Yes | Yes | Yes |
| Rename and edit | Yes | Yes | No |
| Grant, change or revoke access | Yes | No | No |
| Delete | Yes | No | No |

Each document has one owner. A grant pairs a document with a teammate and a role. Stars belong to individual profiles. Revocation removes the former collaborator’s star as well. Unauthorized reads return 404. A viewer who attempts to save receives 403.

The profile header is deliberately user-selectable. This is a simulation suitable for sample data. Production would require authenticated membership, invitations and a retention policy. A browser that already loaded content can retain those bytes after revocation. The server blocks subsequent reads and writes.

### Protecting a draft

1. The editor queues a snapshot after a change and waits 550 ms for a pause. It serializes writes, retaining the newest queued snapshot if the user continues typing. Leaving via the back button or switching profiles waits for the queue.
2. The API locks the document row in a short transaction, reads current grants and checks the version supplied by the browser. This orders saves against revocations. Successful edits increment the version.
3. An older snapshot receives HTTP 409. Its author can keep a separate copy or discard their draft and reload. Network failures leave the draft in memory for retry. Refreshing after ignoring an unsaved-changes warning can lose that draft.

A version check is small enough to test thoroughly in the time available. It prevents silent overwrites but cannot merge simultaneous edits. The app supports asynchronous handoff. A collaborator must reopen to see remote changes. There is no presence service, revision history or offline store.

### Verification

[Playwright scenarios](../web/e2e/features) exercise the browser through the packaged app. [Reqnroll scenarios](../Tests/Features) test the HTTP boundary, including direct requests a viewer cannot make through the UI. [Vitest](../web/src/autosave.test.ts) controls the timing of overlapping saves. [Markdown tests](../web/src/markdown.test.ts) compare the parsed document before and after serialization. The [release workflow](../.github/workflows/verify.yml) runs all three before publishing a tagged image.
