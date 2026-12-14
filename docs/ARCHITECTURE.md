# How Ajaia Docs saves and shares work

The priority was a reliable handoff. A teammate should be able to start a document or bring in a file, invite a colleague to edit it, then download the latest version in the chosen format. The design favors a single editing flow, server-enforced permissions and protection against lost edits.

## One app and one database

React and Tiptap run in the browser. Vite builds the client into static assets served by ASP.NET Core 10 alongside the REST API. Packaging both in a single Docker image gives reviewers one application to start and lets CI deploy the same image it tested. Nginx handles HTTPS on AWS. Entity Framework Core applies migrations at startup. PostgreSQL lives outside the app container so replacing the image preserves documents and sharing grants.

The document list includes metadata and access grants. The API loads content for previews only for the three most recently edited documents the current user can read. Each [excerpt](../Api/DocumentPreview.cs) is capped at 640 UTF-16 code units and 64 nodes. Generating previews on request avoids stale thumbnails after an edit or revocation. The client renders static text and formatting without active links, remote images or nested editors.

## Creation, upload and download

The [New document menu and Import dialog](../web/src/WorkspaceActions.tsx) support the same three formats. The limits below apply to uploaded files. Users can create a blank document in any of these formats.

| Format | Create | Upload requirements | Download |
| --- | --- | --- | --- |
| Markdown | Yes | `.md` · UTF-8 · up to 100 KB and 4,000 lines | `.md` with Markdown source |
| Word document | Yes | `.docx` · unencrypted · up to 5 MB, 4,000 paragraphs and 100,000 characters | Editable `.docx` with basic formatting |
| Plain text | Yes | `.txt` · UTF-8 · up to 100 KB and 4,000 lines | `.txt` with UTF-8 text and LF line breaks |

Selecting a format sends a blank draft to `POST /api/documents`. Dismissing the menu creates nothing. Import sends one file to `POST /api/documents/import`. The [API](../Api/Routes.cs) accepts uppercase and lowercase extensions, validates the contents and uses the filename without its extension as the initial title. The API rejects blank or binary text, Word files without editable text and unsupported extensions such as `.doc`. Both paths use the same creation logic, assign ownership to the current profile and enforce the workspace limit of 100 documents.

### Three file types, two storage representations

All three formats use the same PostgreSQL JSONB column, permissions and version checks. The API validates the document structure and rejects a mismatch between the selected file type and the body. The app keeps the editable content and discards the uploaded file.

- **Markdown** stores source in a JSON object with `type` set to `markdown` and a `text` field. The [Markdown adapter](../web/src/markdown.ts) converts source into Tiptap nodes on open. Renames preserve the source. Editing the body can normalize spacing and delimiters. Underline uses a narrowly recognized `<u>` tag. Other HTML stays inert and images appear as labels.
- **Word** stores a Tiptap tree. The [importer](../Api/WordImport.cs) reads only the package content types, main document, styles and numbering. It limits decompressed XML and formatting complexity and disables DTDs and external resolution. Headings, simple lists and basic emphasis survive. Table cells become paragraphs. Images and page layout are omitted. This keeps the editor focused on editable content.
- **Plain text** also stores a Tiptap tree. Each imported line becomes a paragraph and markup stays literal. Formatting applied in the editor survives reopening. The text download omits those styles.

The API returns the stored file type with each document. A [shared mapping](../web/src/fileFormat.ts) keeps the menu, icon, preview color and download extension consistent. Renaming or sharing never changes the format. The internal value `doc` identifies older rich-text drafts, including text imports whose original extension was lost. Those records download as Markdown.

The [download action](../web/src/download.ts) uses the current title and editor contents, including edits waiting for autosave. The original format remains a one-click download. The [Export menu](../web/src/ExportMenu.tsx) offers PDF for every format and Markdown for Word and text. Existing Markdown documents already have the same download.

The browser loads the [DOCX writer](../web/src/word.ts) or [PDF writer](../web/src/pdf.ts) only on demand. Both walk the document tree, which excludes the toolbar, names and selection highlights. PDF generation uses pdfmake with bundled Roboto fonts. This keeps the initial page smaller and avoids sending content to a conversion service. The tradeoffs are an extra chunk on first export, limited font coverage and client-side work for large files. [Playwright](../web/e2e/features/export.feature) reads the actual PDFs with an independent parser and reimports Markdown copies.

## Simulated people with enforced permissions

A random HTTP-only cookie selects an isolated demo workspace. Each tab selects one of three seeded profiles. The server validates the workspace cookie and profile ID, then checks access to the requested document.

| Capability | Owner | Editor | Viewer |
| --- | --- | --- | --- |
| Read, download and star a document | Yes | Yes | Yes |
| Rename and edit | Yes | Yes | No |
| Grant, change or revoke access | Yes | No | No |
| Delete | Yes | No | No |

Each document has one owner. A grant pairs a document with a teammate and a role. Stars belong to individual profiles. Revocation removes the former collaborator’s star and blocks subsequent reads and writes. A profile without access receives HTTP 404 on read. A viewer who attempts to save receives HTTP 403.

The selectable profiles let reviewers try every role without registering. Use sample data only. Production would require authenticated membership, invitations and a retention policy. Revocation cannot recall content already downloaded.

## Who’s here

The [editor](../web/src/usePresence.ts) checks in every four seconds with a random ID for each open tab. The API checks the workspace and current grants, then returns the profiles with this document open and their roles. It includes the saved version in the `X-Document-Version` response header without reading the body. A visit never updates the saved content, version or position in the recent list.

The [presence service](../Api/DocumentPresence.cs) tracks tabs in memory on the single AWS app instance. Leaving sends a best-effort removal request. A missed disconnect expires after 12 seconds. Background tabs that browsers suspend can disappear until they resume. A restart clears the list and open tabs repopulate it on their next check. This kept the feature independent of autosave and avoided a new service. Multiple instances would need shared presence storage.

An editor can include the saved version and a position or selection range in a check-in. During typing, the marker starts at the change in the last shared version. After autosave, it moves to the saved position. The server drops markers after seven seconds, on version mismatch or when the writer loses edit access. These signals contain no draft text.

The [marker](../web/src/EditMarkers.tsx) uses ProseMirror positions so each browser can measure the text in its own layout, including [wrapped lines on phones](screenshots/edit-marker-mobile.png). For Markdown, a [paragraph index and offset](../web/src/editRange.ts) also keep markers on the right line when parsing removes trailing spaces or empty paragraphs. A temporary CSS highlight marks the formatted words in supporting browsers. The name stays outside the editable content and disappears while the receiving tab has unsaved work.

## Protecting a draft

1. The editor waits 550 ms after a change before saving. It sends one write at a time and retains the newest queued snapshot. Using **Back to documents** or switching profiles waits for pending saves.
2. The API locks the document row in a short transaction, reads current grants and checks the version supplied by the browser. This orders saves against revocations. A successful edit increments the version.
3. A stale save receives HTTP 409. Its author can keep a separate copy or reload the saved version. Network failures leave the draft in memory for retry. Refreshing despite an unsaved-changes warning can lose that draft.

When another tab joins, edits or saves, it sends a signal through `BroadcastChannel` to trigger an early check. The signal carries no names or document content. The periodic check also works if the browser misses a signal.

The [editor](../web/src/Editor.tsx) fetches a newer version only when it has no pending edits. It checks again after the request in case the writer started typing. Applying remote content skips undo history and autosave so the receiving tab does not write it back. [Two-tab scenarios](../web/e2e/features/sync.feature) check changes in both directions and read-only access.

Simultaneous merging, revision history and offline storage remain outside this version.

## Verification

Playwright exercises [new documents](../web/e2e/features/create.feature) and [imported files](../web/e2e/features/file-types.feature) through sharing, download and reimport. [Reqnroll scenarios](../Tests/Features) test API validation and permissions directly. Vitest covers [autosave timing](../web/src/autosave.test.ts) and [Markdown conversion](../web/src/markdown.test.ts). The [release workflow](../.github/workflows/verify.yml) runs all three suites before publishing a tagged image.
