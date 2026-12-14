# Ajaia Docs walkthrough

[Watch the recording](https://ajaia.aboimpinto.cloud-ip.cc/walkthrough.mp4)

The video uses a screen recording of the Docker build in Chromium with synthetic narration.

## 00:00 · The live workspace

Welcome to Ajaia Docs. These cards preview the three most recent documents. Each file icon shows the download format. You can start from a blank page or import a file. Let's follow Maya as she plans a team trip and gets feedback from Leo.

## 00:17 · Demo accounts

Each browser gets a separate demo workspace. The account menu lets you try three different people without registering. Here, Maya owns the product launch brief. Leo owns the design notes. The access column shows which documents Maya can edit and which ones she can only read.

## 00:36 · Choose a format and create a Word document

Maya can choose Markdown, Word, or plain text. She selects Word and names the new document Team hike. Pressing Enter takes her into the editor. She types a meeting point and two things to bring. Her progress saves automatically. This document will download as an editable Word file.

## 00:55 · Format and refresh

Let's make the first line a heading, emphasize the meeting time, and turn those last two lines into a list. The toolbar follows the current selection. Once the cloud icon says saved, it's safe to refresh. The heading, emphasis, and list all come back.

## 01:12 · Grant access and see who’s here

The Share dialog gives Maya control over this document. She makes Leo an editor so he can change the meeting time. Sofia only needs to read the plan, so Maya gives her viewer access. Each change takes effect immediately. Only the owner can change these permissions. Now Leo opens the same plan in another tab. His name appears beside the save indicator. Who's here shows both people and their roles. Watch the packing list as Leo adds boots. His edit appears automatically. Now he makes the word jacket bold. The orange name tag moves above that word, and the highlight fades after a few seconds.

## 01:51 · Edit as Leo

Switching to Leo shows a different library. Under Shared with me, there's the team hike, with Maya listed as the owner. Leo opens it and adds a note about the return train. He has the formatting toolbar, but he can't invite other people or delete Maya's document.

## 02:08 · Read and export as Sofia

Here's the same document from Sofia's account. The return train is already visible. She has view only access. The server checks permissions on each request. Sofia can download the original Word format, or export a copy as PDF or Markdown. Every document can be exported as a PDF. The original stays unchanged.

## 02:30 · Import and download Word and Markdown

Back in Maya's workspace, let's import a Word document. Maya changes the platform, makes it bold, and downloads the edited Word file. Plain text also downloads in its original format. Let's try Markdown. The headings, quote and list are editable. Maya adds a deadline, underlines the task and renames the document. Changes save as Markdown, and the download button gives her an updated file.

## 02:57 · The downloaded source

Here's the downloaded file. The last bullet keeps the deadline, with underline tags around the updated text.

## 03:05 · Keep both drafts

Saved changes appear when the other tab has no unsaved work. The app keeps conflicting drafts separate. Here Maya goes offline and another writer renames the file. On reconnect, the server rejects her stale save. She can keep a separate copy without overwriting their work.

## 03:23 · Implementation

The React client uses Tiptap for editing. An ASP.NET Core service stores structured document content, ownership, and access grants in Postgres. A single Docker image serves both the client and the API. Nginx handles HTTPS on the AWS host.

## 03:43 · Scope and next steps

I prioritized keeping both drafts safe when people edit at the same time. Automatic merging would need more testing, so writers can save a separate copy. I also used demo profiles to make sharing easy to try. With another few hours, I’d add offline draft recovery and a way to compare changes.

## 04:03 · Testing and delivery

The Gherkin scenarios run at two levels. The integration tests send requests through the real server code. Playwright drives the browser against the packaged application. On a release tag, GitHub Actions runs those checks, publishes the tested image, and deploys it to AWS.

## 04:23 · AI workflow

OpenAI Codex helped build the editor, write tests, and investigate failures. One useful discovery came from the browser tests. Fast typing after a title change could lose the first input. Moving focus immediately and checking it before typing fixed the problem. The source, setup instructions, and tradeoffs are in the public repository.
