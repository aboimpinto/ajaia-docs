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

## 01:12 · Grant access

The Share dialog gives Maya control over this document. She makes Leo an editor so he can change the meeting time. Sofia only needs to read the plan, so Maya gives her viewer access. Each change takes effect immediately. Only the owner can change these permissions.

## 01:31 · Edit as Leo

Switching to Leo shows a different library. Under Shared with me, there's the team hike, with Maya listed as the owner. Leo opens it and adds a note about the return train. He has the formatting toolbar, but he can't invite other people or delete Maya's document.

## 01:48 · Read as Sofia

Here's the same document from Sofia's account. The return train is already visible. The “View only” label replaces the save indicator, and there are no editing controls. The server checks permissions on every request, including when someone follows a saved bookmark after access has been removed.

## 02:08 · Import and download Word and Markdown

Back in Maya's workspace, let's import a Word document. Maya changes the platform, makes it bold, and downloads the edited Word file. Plain text also downloads in its original format. Let's try Markdown. The headings, quote and list are editable. Maya adds a deadline, underlines the task and renames the document. Changes save as Markdown, and the download button gives her an updated file.

## 02:34 · The downloaded source

Here's the downloaded file. The last bullet keeps the deadline, with underline tags around the updated text.

## 02:42 · Keep both drafts

The scope is deliberately small. Sharing works between the demo profiles. People see changes when they reopen the document. There are no live cursors or automatic merges. If two tabs edit the same version, the server rejects the stale save. The second writer can keep their draft as a separate copy.

## 03:01 · Implementation

The React client uses Tiptap for editing. An ASP.NET Core service stores structured document content, ownership, and access grants in Postgres. A single Docker image serves both the client and the API. Nginx handles HTTPS on the AWS host.

## 03:21 · Testing and delivery

The Gherkin scenarios run at two levels. The integration tests send requests through the real server code. Playwright drives the browser against the packaged application. On a release tag, GitHub Actions runs those checks, publishes the tested image, and deploys it to AWS.

## 03:41 · AI workflow

OpenAI Codex helped build the editor, write tests, and investigate failures. One useful discovery came from the browser tests. Fast typing after a title change could lose the first input. Moving focus immediately and checking it before typing fixed the problem. The source, setup instructions, and tradeoffs are in the public repository.
