# AI workflow

OpenAI Codex worked with me on scope, implementation, tests, deployment and the submission materials. I chose the existing AWS deployment pattern, requested executable Gherkin coverage at both the API and browser levels, and asked for a running local preview during development. Codex generated much of the implementation and operated the validation tools. The walkthrough uses an automated capture of the app with a synthetic Piper voice.

## Where it helped

Codex scaffolded the .NET and React projects, connected Tiptap to the API, wrote database migrations and translated user flows into feature files. It also compared the release configuration with existing deployments and supplied repeatable commands for local development. That left more time to check what happens after a refresh, a permission change or a conflicting edit.

## Decisions that changed the output

- The initial proposal used a TypeScript backend and SQLite. The chosen stack uses .NET and PostgreSQL to fit the existing infrastructure.
- A first release required a manual image transfer. I asked for the same tag-driven deployment process as my other projects. The final workflow publishes the tested image to GHCR and triggers an AWS deployment. A dedicated deployment key runs a restricted command.
- Four direct API tests became executable Reqnroll features. Browser coverage was added separately so a passing API suite alone could not mask an unusable interface.
- The first Playwright run exposed a timing issue after pressing Enter in the title. Immediate focus transfer and an assertion that the body has focus replaced the timing assumption. Search controls received distinct accessible names, and starring a file no longer changes its link name.
- The first version supported only plain text. After trying a Markdown upload, I asked for editable Markdown with the full toolbar and source downloads. The first Playwright run reproduced the disabled import button. A separate test caught a duplicated quote marker after a hard line break. Buffering that break with the inline text fixed it.
- When I opened an imported Word document, the generated interface still offered a Markdown download. I asked for the original file type on download. A Gherkin outline now covers Word, text and Markdown through shared edits and reimport. Playwright also caught a development server reload during the first Word download. Adding the Word library to Vite’s dependency list fixed it.

- I spotted a DOC badge on drafts that downloaded as Markdown. Two browser checks reproduced it on an existing draft and a new one. The badge and download now use the same format mapping.
- Codex initially proposed Markdown as the only format for **New document**. After reviewing the assignment requirements, I decided that users should be able to create a blank document in any format they could import. I asked for a dropdown with Word (`.docx`), plain text (`.txt`) and Markdown (`.md`), with downloads preserving the selected format.

## Checks

I chose Gherkin so the tests use the same language as the requirements. The Given, When and Then steps make it easy to compare each scenario with the expected user behavior. I used Playwright to check UX quality by running those scenarios in a real browser. For example, the [document creation tests](../web/e2e/features/create.feature) verify that pressing Escape returns focus to **New document**, that the menu fits on a phone screen and that the downloaded file matches the format the user selected.

Running the scenarios on AWS exposed a problem that local Docker tests missed. Three scenarios hit the Nginx request limit because scripts and fonts counted toward the API budget. The configuration now applies that limit to API requests alone. The original 30 browser scenarios passed on the live site after the change.

Codex rendered the downloaded Word file in LibreOffice to check the changed text, headings, emphasis and lists independently of the app’s own importer. The application was exercised in Chromium at desktop and phone widths, including an import containing literal tags. Separate tabs tested stale saves and copy recovery. Independent browser contexts tested workspace isolation. PostgreSQL integration tests exercise forbidden writes and revocation directly. The release workflow runs these checks with retries disabled for browser scenarios. See the [CI history](https://github.com/aboimpinto/ajaia-docs/actions) for run results.

The scope leaves real authentication, simultaneous merging and recovery after an offline refresh for future work. The review instructions describe these limits.
