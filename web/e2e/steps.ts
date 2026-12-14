import { readFile } from 'node:fs/promises'
import { expect, type Page, type Locator } from '@playwright/test'
import { createBdd, test as base } from 'playwright-bdd'

type Scenario = {
  bookmark: string
  count: number
  other?: Page
  myStart?: number
  otherStart?: number
  download?: { name: string; text: string; bytes: Buffer }
}
export const test = base.extend<{ scenario: Scenario }>({
  scenario: async ({ page }, provide) => {
    const state: Scenario = { bookmark: page.url(), count: 0 }
    await provide(state)
    // A teammate with independent network state has a separate context.
    if (state.other && state.other.context() !== page.context()) await state.other.context().close()
  },
})
const { Given, When, Then } = createBdd(test)

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const title = (page: Page) => page.getByLabel('Document title', { exact: true })
const body = (page: Page) => page.getByLabel('Document body', { exact: true })
const library = (page: Page) => page.getByRole('region', { name: 'Document list' })
const row = (page: Page, name: string) => library(page).getByRole('link', { name, exact: true })
const saved = async (page: Page) => expect(page.getByRole('status')).toHaveText('Saved')
const denied = async (page: Page) => expect(page.getByRole('alert')).toContainText('access removed')
const edit = async (page: Page, value: string) => {
  await body(page).click()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.insertText(value)
}

Given('Maya opens her workspace', async ({ page, scenario }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: /Switch demo account, Maya Chen/ })).toBeVisible()
  await expect(library(page)).toBeVisible()
  scenario.count = await library(page).getByRole('link').count()
})

const formatMenu = (page: Page) => page.getByRole('menu', { name: 'New document' })
const formatOption = (page: Page, name: string) =>
  formatMenu(page).getByRole('menuitem', { name, exact: true })

When('I select {string} from the format menu', async ({ page }, name) => {
  await formatOption(page, name).click()
  await expect(body(page)).toBeEditable()
  await expect(body(page)).toHaveText('')
})
Then('the format menu offers Markdown, Word and plain text with their extensions', async ({ page }) => {
  await expect(formatMenu(page).getByRole('menuitem')).toHaveCount(3)
  for (const [name, extension] of [
    ['Markdown', '.md'],
    ['Word document', '.docx'],
    ['Plain text', '.txt'],
  ]) {
    const option = formatOption(page, name)
    await expect(option).toContainText(name)
    await expect(option.locator('small')).toHaveText(extension)
    await fileIcon(option, name)
  }
})
When('I dismiss the format menu with Escape', async ({ page }) => {
  await page.keyboard.press('Escape')
  await expect(formatMenu(page)).toBeHidden()
})
Then('the new document button has focus', async ({ page }) => {
  await expect(button(page, 'New document')).toBeFocused()
})
When('I open the format menu using the keyboard', async ({ page }) => {
  await button(page, 'New document').press('Enter')
  await expect(formatOption(page, 'Markdown')).toBeFocused()
})
When('I select Word using the arrow keys', async ({ page }) => {
  await page.keyboard.press('ArrowDown')
  await expect(formatOption(page, 'Word document')).toBeFocused()
  await page.keyboard.press('Enter')
})
Then(
  /^the downloaded text "([^"]+)" is (bold|plain)$/,
  async ({ page, scenario }, text: string, style: string) => {
    await expect(body(page)).toHaveText(text)
    if (style === 'bold') await expect(body(page).locator('strong')).toHaveText(text)
    else {
      expect(scenario.download?.text).toBe(text)
      await expect(body(page).locator('strong')).toHaveCount(0)
    }
  },
)

When('I create {string} with the text {string}', async ({ page }, name, text) => {
  await button(page, 'New document').click()
  await formatOption(page, 'Markdown').click()
  await expect(body(page)).toBeEditable()
  await title(page).fill(name)
  await title(page).press('Enter')
  await expect(body(page)).toBeFocused()
  await page.keyboard.insertText(text)
  await expect(body(page)).toHaveText(text)
  await saved(page)
})
When('I rename it to {string}', async ({ page }, name) => {
  await title(page).fill(name)
  await saved(page)
})
When('I replace the text with {string}', async ({ page }, text) => edit(page, text))
When('I return to the library', async ({ page }) => {
  await button(page, 'Back to documents').click()
  await expect(library(page)).toBeVisible()
})
When('I open {string} from the list', async ({ page }, name) => {
  await row(page, name).click()
  await expect(body(page)).toBeVisible()
})
Then('the title is {string}', async ({ page }, name) => expect(title(page)).toHaveValue(name))
Then('the body contains {string}', async ({ page }, text) => expect(body(page)).toContainText(text))

const tags: Record<string, string> = {
  Bold: 'strong',
  Italic: 'em',
  Underline: 'u',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => ['Heading ' + n, 'h' + n])),
  'Bulleted list': 'ul li',
  'Numbered list': 'ol li',
  Strikethrough: 's',
  'Block quote': 'blockquote',
}
When('I apply {string} to the text', async ({ page }, format) => {
  await body(page).click()
  await page.keyboard.press('ControlOrMeta+a')
  if (format.startsWith('Heading ')) await page.getByLabel('Text style').selectOption({ label: format })
  else await button(page, format).click()
  await expect(body(page).locator(tags[format])).toBeVisible()
})
When('I refresh after saving', async ({ page }) => {
  await saved(page)
  await page.reload()
  await expect(body(page)).toBeVisible()
})
Then('{string} is displayed as {string}', async ({ page }, text, format) =>
  expect(body(page).locator(tags[format])).toHaveText(text),
)

When('I open the same document in a second tab', async ({ page, scenario, context }) => {
  scenario.other = await context.newPage()
  await scenario.other.goto(page.url())
  await expect(body(scenario.other)).toBeVisible()
})
When(
  'I take a second tab offline with the same document open',
  async ({ page, scenario, context, browser }) => {
    const other = await browser.newPage({ storageState: await context.storageState() })
    scenario.other = other
    await other.goto(page.url())
    await expect(body(other)).toBeEditable()
    await other.context().setOffline(true)
  },
)
When('I rename the offline draft to {string}', async ({ scenario }, name) => {
  await title(scenario.other!).fill(name)
  await expect(scenario.other!.getByRole('status')).toHaveText('Failed')
})
When('I reconnect the second tab and retry saving', async ({ scenario }) => {
  await scenario.other!.context().setOffline(false)
  await button(scenario.other!, 'Retry').click()
})
Then('the older tab reports a conflict', async ({ scenario }) =>
  expect(scenario.other!.getByRole('status')).toHaveText('Conflict'),
)
When('I save the older tab as a copy', async ({ scenario }) =>
  button(scenario.other!, 'Save a copy').click(),
)
Then('the copy is named {string}', async ({ scenario }, name) =>
  expect(title(scenario.other!)).toHaveValue(name),
)
Then('refreshing the original shows {string}', async ({ page }, name) => {
  await page.reload()
  await expect(title(page)).toHaveValue(name)
})

async function access(page: Page, member: string, role: string) {
  await button(page, 'Share').click()
  await page.getByLabel(member + ' access').selectOption(role)
  await expect(page.getByRole('dialog')).toContainText(
    role === 'none' ? 'no longer has access' : 'can now',
  )
  await button(page, 'Done').click()
}
When('I give {string} {word} access', async ({ page }, member, role) => access(page, member, role))
When('I remove access for {string}', async ({ page }, member) => access(page, member, 'none'))
When('I switch to {string}', async ({ page }, member) => {
  await page.getByRole('button', { name: /Switch demo account/ }).click()
  await page.getByRole('menuitem', { name: member }).click()
  await expect(button(page, 'Switch demo account, ' + member)).toBeVisible()
  await expect(library(page)).toBeVisible()
})
Then('sharing controls are hidden', async ({ page }) => expect(button(page, 'Share')).toHaveCount(0))
async function readOnly(page: Page) {
  await expect(title(page)).not.toBeEditable()
  await expect(body(page)).toHaveAttribute('contenteditable', 'false')
  await expect(page.getByRole('group', { name: 'Text formatting' })).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('View only')
}
Then('the title and body are read only', async ({ page }) => readOnly(page))
Then('the other tab is still read only', async ({ scenario }) => readOnly(scenario.other!))
When('I bookmark this document', async ({ page, scenario }) => {
  scenario.bookmark = page.url()
})
Then('the bookmarked document is unavailable', async ({ page, scenario }) => {
  await page.goto(scenario.bookmark)
  await denied(page)
})
Then('an independent browser cannot open the bookmark', async ({ browser, scenario }) => {
  const other = await browser.newPage()
  await other.goto(scenario.bookmark)
  await denied(other)
  await other.close()
})

When('I upload a valid text file named {string}', async ({ page }, name) => {
  await page
    .getByLabel('Import file', { exact: true })
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from('Olá\r\n<b>Lunch</b>') })
  await button(page, 'Import document').click()
})
Then('the file appears as two paragraphs with literal markup', async ({ page }) => {
  await expect(body(page).locator('p')).toHaveText(['Olá', '<b>Lunch</b>'])
  await expect(body(page).locator('b, strong')).toHaveCount(0)
})
When(/^I attempt to upload (.+)$/, async ({ page }, kind: string) => {
  const files: Record<string, [string, Buffer]> = {
    'a legacy Word file': ['Legacy.doc', Buffer.from('Wrong type')],
    'a damaged Word document': ['Wrong.docx', Buffer.from('Wrong type')],
    'an oversized Word file': ['Huge.docx', Buffer.alloc(5 * 1024 * 1024 + 1)],
    'an empty file': ['Empty.txt', Buffer.alloc(0)],
    'an oversized file': ['Big.txt', Buffer.alloc(102401, 65)],
    'a binary text file': ['Binary.txt', Buffer.from([65, 0, 66])],
  }
  const [name, buffer] = files[kind]
  await page
    .getByLabel('Import file', { exact: true })
    .setInputFiles({ name, mimeType: 'application/octet-stream', buffer })
  if (await button(page, 'Import document').isEnabled()) await button(page, 'Import document').click()
})
Then('the import error mentions {string}', async ({ page }, reason) =>
  expect(page.getByRole('alert')).toContainText(reason),
)

When('I choose {string}', async ({ page }, name) => button(page, name).click())
When('I choose {string} in navigation', async ({ page }, name) =>
  page.getByRole('navigation', { name: 'Workspace' }).getByRole('button', { name }).click(),
)
When('I reload the workspace', async ({ page }) => {
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(library(page)).toBeVisible()
})
When('I search for {string}', async ({ page }, text) => page.getByLabel('Search documents').fill(text))
Then('the library reports no matches', async ({ page }) =>
  expect(page.getByText('No matching documents')).toBeVisible(),
)
Then('the original document count is unchanged', async ({ scenario, page }) =>
  expect(library(page).getByRole('link')).toHaveCount(scenario.count),
)
Then('only {string} is listed', async ({ page }, name) => {
  const links = library(page).getByRole('link')
  await expect(links).toHaveCount(1)
  await expect(links).toHaveAccessibleName(name)
})
Then('{string} is listed as owned by {string}', async ({ page }, name, owner) => {
  const entry = library(page)
    .locator('.entry')
    .filter({ has: page.getByRole('link', { name, exact: true }) })
  await expect(entry.locator('.owner')).toContainText(owner)
})
Then('{string} is absent from the list', async ({ page }, name) => {
  await expect(library(page)).toBeVisible()
  await expect(row(page, name)).toHaveCount(0)
})
When('I use {string} for {string}', async ({ page }, action, name) => {
  await button(page, 'Actions for ' + name).click()
  await page.getByRole('menuitem', { name: action }).click()
})
When('I use a phone-sized screen', async ({ page }) => page.setViewportSize({ width: 390, height: 844 }))
Then('the page fits the viewport', async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

Then('the word count is {string}', async ({ page }, count) => {
  await expect(page.locator('footer')).toContainText(count)
})

When('I select the document body', async ({ page }) => {
  await body(page).click()
  await page.keyboard.press('ControlOrMeta+a')
})
Then('the paragraph is plain text', async ({ page }) => {
  await expect(body(page).locator('p')).toHaveCount(1)
  await expect(body(page).locator('p *')).toHaveCount(0)
})
When('my browser goes offline', async ({ context }) => context.setOffline(true))
When('my connection returns', async ({ context }) => context.setOffline(false))
Then('the save fails visibly', async ({ page }) => {
  await expect(page.getByRole('status')).toHaveText('Failed')
  await expect(button(page, 'Retry')).toBeVisible()
})
Then('the first title is {string}', async ({ page }, name) => {
  await expect(library(page).getByRole('link').first()).toHaveAccessibleName(name)
})
Then('the guide explains how to search', async ({ page }) => {
  await expect(page.getByRole('dialog')).toContainText('Search documents')
})
When('I press the search shortcut', async ({ page }) => page.keyboard.press('ControlOrMeta+k'))
Then('the search field has focus', async ({ page }) =>
  expect(page.getByLabel('Search documents')).toBeFocused(),
)

async function importMarkdown(page: Page, name: string, text: string) {
  await button(page, 'Import').click()
  await page
    .getByLabel('Import file', { exact: true })
    .setInputFiles({ name, mimeType: 'text/markdown', buffer: Buffer.from(text) })
  await expect(button(page, 'Import document')).toBeEnabled()
  await button(page, 'Import document').click()
  await expect(body(page)).toBeEditable()
}

When('I import {string} as {string}', async ({ page }, text, name) => importMarkdown(page, name, text))
When('I import a Markdown brief named {string}', async ({ page }, name) => {
  await importMarkdown(
    page,
    name,
    [
      '# Hike',
      '',
      'Meet at the lake',
      '',
      '## Equipment',
      '',
      '- **Water**',
      '- *Snacks*',
      '',
      '> Leave early',
      '',
      '```txt',
      '07:30',
      '```',
    ].join('\r\n'),
  )
})
Then('the Markdown brief has a heading, emphasis, a list, a quote and code', async ({ page }) => {
  const editor = body(page)
  await expect(editor.locator('h1')).toHaveText('Hike')
  await expect(editor.locator('h2')).toHaveText('Equipment')
  await expect(editor.locator('ul li')).toHaveCount(2)
  await expect(editor.locator('li strong')).toHaveText('Water')
  await expect(editor.locator('li em')).toHaveText('Snacks')
  await expect(editor.locator('blockquote')).toHaveText('Leave early')
  await expect(editor.locator('pre code')).toHaveText('07:30')
})
When('I edit the meeting point to {string}', async ({ page }, text) => {
  await body(page).getByText('Meet at the lake', { exact: true }).click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  await page.keyboard.insertText(text)
  await saved(page)
})
When(/^I download the (Markdown|Word|plain text) file$/, async ({ page, scenario }, kind: string) => {
  const [label, extension] =
    kind === 'Word'
      ? ['Word document', '.docx']
      : kind === 'plain text'
        ? ['plain text', '.txt']
        : ['Markdown', '.md']
  const action = button(page, 'Download ' + label)
  await expect(action).toHaveText(extension)
  await expect(action.locator('span')).toBeVisible()
  const [file] = await Promise.all([page.waitForEvent('download'), action.click()])
  const bytes = await readFile(await file.path())
  scenario.download = {
    name: file.suggestedFilename(),
    text: kind === 'Word' ? '' : bytes.toString('utf8'),
    bytes,
  }
  expect(scenario.download.name.endsWith(extension)).toBe(true)
})
Then('the download is named {string}', async ({ scenario }, name) =>
  expect(scenario.download?.name).toBe(name),
)
Then('the Markdown source includes {string}', async ({ scenario }, text) =>
  expect(scenario.download?.text).toContain(text),
)
Then('the Markdown source is exactly {string}', async ({ scenario }, text) =>
  expect(scenario.download?.text.trim()).toBe(text),
)
When('I import the downloaded Markdown again', async ({ page, scenario }) => {
  await button(page, 'Back to documents').click()
  await importMarkdown(page, scenario.download!.name, scenario.download!.text)
})
Then('there is no embedded HTML element', async ({ page }) =>
  expect(body(page).locator('b')).toHaveCount(0),
)
When('I choose the normal text style', async ({ page }) => {
  await page.getByLabel('Text style').selectOption({ label: 'Normal text' })
})
Then('the copy still offers a Markdown download', async ({ scenario }) => {
  await expect(scenario.other!.locator('footer')).toContainText('Markdown')
  await expect(body(scenario.other!).locator('h1')).toHaveText('First')
  await expect(button(scenario.other!, 'Download Markdown')).toBeVisible()
})
Then('the original is still a rich text document', async ({ page }) => {
  await expect(page.locator('footer')).not.toContainText('Markdown')
})

const fileIcon = async (container: Locator, type: string) => {
  const icon = container.getByRole('img', { name: type, exact: true })
  await expect(icon).toBeVisible()
  const label = new Map([
    ['Word document', 'DOCX'],
    ['Markdown', 'MD'],
    ['Plain text', 'TXT'],
  ])
  await expect(icon.locator('svg text')).toHaveText(label.get(type)!)
}
When('I select the file {string}', async ({ page }, name) => {
  await page.getByLabel('Import file', { exact: true }).setInputFiles({
    name,
    mimeType: name.endsWith('.DOCX') ? wordMime : 'text/plain',
    buffer: name.endsWith('.DOCX') ? await readFile(wordSample) : Buffer.from('Meeting notes'),
  })
})
Then('the file picker shows the {string} icon', async ({ page }, type) =>
  fileIcon(page.getByRole('dialog'), type),
)
Then('the editor shows the {string} icon', async ({ page }, type) =>
  fileIcon(page.getByRole('banner'), type),
)
Then('{string} has the {string} icon in the list and recent cards', async ({ page }, name, type) => {
  await fileIcon(row(page, name), type)
  await fileIcon(page.getByRole('article').filter({ hasText: name }), type)
})
Then('{string} has the {string} icon in starred shortcuts', async ({ page }, name, type) => {
  const shortcuts = page.getByRole('navigation', { name: 'Starred shortcuts' })
  await fileIcon(shortcuts.getByRole('link', { name, exact: true }), type)
})
Then('{string} has the {string} icon in the document list', async ({ page }, name, type) =>
  fileIcon(row(page, name), type),
)

const preview = (page: Page, name: string) =>
  page.getByRole('article').getByRole('link', { name, exact: true }).locator('.preview')
When('I open the preview of {string}', async ({ page }, name) => {
  await preview(page, name).click()
  await expect(title(page)).toHaveValue(name)
})
Then('the preview of {string} contains {string}', async ({ page }, name, text) => {
  await expect(preview(page, name)).toContainText(text)
})
Then('the preview of {string} shows {string} in bold', async ({ page }, name, text) => {
  await expect(preview(page, name).locator('strong')).toHaveText(text)
})
Then('the preview of {string} has a heading and a formatted list', async ({ page }, name) => {
  const card = preview(page, name)
  await expect(card.locator('h1')).toHaveText('Hike')
  await expect(card.locator('li strong')).toHaveText('Water')
  await expect(card.locator('li em')).toHaveText('Snacks')
})
Then('the recent cards do not contain {string}', async ({ page }, text) => {
  await expect(page.locator('.cards')).toBeVisible()
  await expect(page.locator('.cards')).not.toContainText(text)
})

const wordSample = '../docs/Trip briefing.docx'
const wordMime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
When('I select the Word briefing as {string}', async ({ page }, name) => {
  const file = page.getByLabel('Import file', { exact: true })
  await file.setInputFiles({ name, mimeType: wordMime, buffer: await readFile(wordSample) })
  await expect(button(page, 'Import document')).toBeEnabled()
  await expect(file).toHaveAttribute('accept', /\.docx/)
})
When('I drop the Word briefing as {string}', async ({ page }, name) => {
  const dataTransfer = await page.evaluateHandle(
    ({ name, type, bytes }) => {
      const data = new DataTransfer()
      data.items.add(new File([new Uint8Array(bytes)], name, { type }))
      return data
    },
    { name, type: wordMime, bytes: [...(await readFile(wordSample))] },
  )
  await page.locator('.dropzone').dispatchEvent('drop', { dataTransfer })
  await dataTransfer.dispose()
})
Then('the Word briefing has its headings, emphasis and lists', async ({ page }) => {
  const editor = body(page)
  await expect(editor).toBeEditable()
  await expect(editor.locator('h1')).toHaveText('Lake walk in Zürich')
  await expect(editor.locator('h2')).toHaveText(['What to bring', 'Before we leave', 'Meeting point'])
  await expect(editor.locator('strong').first()).toHaveText('main station')
  await expect(editor.locator('em')).toHaveText('Saturday morning')
  await expect(editor.locator('u')).toHaveText('by Friday')
  await expect(editor.locator('ul li')).toHaveCount(2)
  await expect(editor.locator('ol li')).toHaveCount(2)
})
When('I change the platform and make it bold', async ({ page }) => {
  await body(page).getByText('Platform seven', { exact: true }).click()
  await page.keyboard.press('Home')
  await page.keyboard.press('Shift+End')
  await page.keyboard.insertText('Platform eight')
  await page.keyboard.press('Shift+Home')
  await button(page, 'Bold').click()
  await saved(page)
})
Then('the new platform is saved in bold', async ({ page }) => {
  await expect(body(page).locator('strong').last()).toHaveText('Platform eight')
})
When('I reimport the downloaded file', async ({ page, scenario }) => {
  const { name, bytes } = scenario.download!
  const mimeType = name.endsWith('.docx')
    ? wordMime
    : name.endsWith('.md')
      ? 'text/markdown'
      : 'text/plain'
  if (mimeType === wordMime) expect(bytes.subarray(0, 2).toString()).toBe('PK')
  await button(page, 'Back to documents').click()
  await button(page, 'Import').click()
  await page.getByLabel('Import file', { exact: true }).setInputFiles({ name, mimeType, buffer: bytes })
  await button(page, 'Import document').click()
})
When('I add a line to the imported text', async ({ page }) => {
  await body(page).locator('p').last().click()
  await page.keyboard.press('End')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await page.keyboard.press('ControlOrMeta+b')
  await page.keyboard.insertText('Café in Zürich')
  await expect(body(page).locator('strong')).toHaveText('Café in Zürich')
})
Then('the plain text download preserves the lines without formatting codes', async ({ scenario }) => {
  expect(scenario.download?.text).toBe('Olá\n<b>Lunch</b>\n\nCafé in Zürich')
})

const presenceButton = (page: Page) => page.getByRole('button', { name: /^Who’s here/ })
const roster = (page: Page) => page.getByRole('dialog', { name: 'Who’s here' }).getByRole('listitem')
const onlyPerson = async (page: Page, name: string, timeout = 9000) => {
  await expect(roster(page)).toHaveCount(1, { timeout })
  await expect(roster(page)).toContainText(name + ' (you)')
}
const visitor = async (page: Page, name: string, role: string) => {
  await expect(roster(page).filter({ hasText: name })).toContainText(role, { timeout: 9000 })
}
async function openAs(page: Page, name: string, document: string) {
  await page.getByRole('button', { name: /Switch demo account/ }).click()
  await page.getByRole('menuitem', { name }).click()
  await expect(button(page, 'Switch demo account, ' + name)).toBeVisible()
  await row(page, document).click()
  await expect(title(page)).toHaveValue(document)
}
When('I open Who’s here', async ({ page }) => presenceButton(page).click())
When(
  '{string} opens {string} using the other tab link',
  async ({ page, context, scenario }, name, document) => {
    const [other] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'open another tab' }).click(),
    ])
    scenario.other = other
    await openAs(other, name, document)
    scenario.myStart = await page.evaluate(() => performance.timeOrigin)
    scenario.otherStart = await other.evaluate(() => performance.timeOrigin)
  },
)
Then('I am the only person listed', async ({ page }) => onlyPerson(page, 'Maya Chen'))
Then('I see {string} as {string} in Who’s here', async ({ page }, name, role) =>
  visitor(page, name, role),
)
Then('the other tab sees {string} as {string}', async ({ scenario }, name, role) => {
  await presenceButton(scenario.other!).click()
  await visitor(scenario.other!, name, role)
  await button(scenario.other!, 'Done').click()
})
Then('the other tab lists only {string}', async ({ scenario }, name) => {
  await presenceButton(scenario.other!).click()
  await onlyPerson(scenario.other!, name)
})
When('the teammate returns to the workspace', async ({ scenario }) => {
  await button(scenario.other!, 'Back to documents').click()
  await expect(library(scenario.other!)).toBeVisible()
})
Then('the other tab can no longer see the roster', async ({ scenario }) => {
  const other = scenario.other!
  await presenceButton(other).click()
  await expect(other.getByRole('dialog')).toContainText('Presence is unavailable', { timeout: 9000 })
  await expect(roster(other)).toHaveCount(0)
})
When(
  '{string} opens the brief from another connection',
  async ({ browser, context, page, scenario }, name) => {
    // Same workspace, independent network state so only the teammate goes offline.
    const other = await browser.newPage({ storageState: await context.storageState() })
    scenario.other = other
    await other.goto(new URL('/', page.url()).href)
    await openAs(other, name, 'Product launch brief')
  },
)
Then('the editor header shows {string}', async ({ page }, label) => {
  await expect(page.getByRole('banner')).toContainText(label, { timeout: 9000 })
})
When('the other connection goes offline', async ({ scenario }) =>
  scenario.other!.context().setOffline(true),
)
Then('the disconnected teammate expires', async ({ page }) => onlyPerson(page, 'Maya Chen', 20000))
When('the other connection comes back online', async ({ scenario }) =>
  scenario.other!.context().setOffline(false),
)

When(
  'the other tab renames the document to {string} and writes {string} in bold',
  async ({ scenario }, name, text) => {
    const other = scenario.other!
    await title(other).fill(name)
    await edit(other, text)
    await other.keyboard.press('ControlOrMeta+a')
    await button(other, 'Bold').click()
    await expect(body(other).locator('strong')).toHaveText(text)
    await saved(other)
  },
)
Then('I see {string} and {string} in bold without reloading', async ({ page, scenario }, name, text) => {
  await expect(title(page)).toHaveValue(name, { timeout: 9000 })
  await expect(body(page).locator('strong')).toHaveText(text, { timeout: 9000 })
  await saved(page)
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(scenario.myStart)
})
Then('the other tab receives {string} without reloading', async ({ page, scenario }, text) => {
  await saved(page)
  const other = scenario.other!
  await expect(body(other)).toHaveText(text, { timeout: 9000 })
  expect(await other.evaluate(() => performance.timeOrigin)).toBe(scenario.otherStart)
})
Then('the other tab displays {string} underlined', async ({ scenario }, text) => {
  await expect(body(scenario.other!).locator('u')).toHaveText(text, { timeout: 9000 })
  await saved(scenario.other!)
})

async function expectMarker(page: Page, member: string, target: Locator, area = 'line') {
  const label = member + (area === 'title' ? ' edited the title' : ' edited this line')
  const tag = page.getByRole('img', { name: label }).locator('.edit-tag')
  await expect(tag).toBeVisible({ timeout: 6500 })
  const line = (await target.boundingBox())!
  const box = (await tag.boundingBox())!
  const above = (await tag.locator('..').getAttribute('data-placement')) !== 'beside'
  if (above) {
    expect(Math.abs(box.y + box.height - line.y)).toBeLessThan(5)
    expect(Math.abs(box.x - line.x)).toBeLessThan(5)
  } else {
    const center = box.y + box.height / 2
    expect(center).toBeGreaterThan(line.y)
    expect(center).toBeLessThan(line.y + line.height)
  }
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
}
Then('I see {string} beside {string}', async ({ page }, member, text) => {
  await expectMarker(page, member, body(page).getByText(text, { exact: true }))
})
Then('the other tab sees {string} beside {string}', async ({ scenario }, member, text) => {
  const other = scenario.other!
  await expectMarker(other, member, body(other).getByText(text, { exact: true }))
})
When('the other tab changes the title to {string}', async ({ scenario }, name) => {
  await title(scenario.other!).fill(name)
  await saved(scenario.other!)
})
Then('I see {string} beside the title {string}', async ({ page }, member, name) => {
  await expect(title(page)).toHaveValue(name, { timeout: 9000 })
  await expectMarker(page, member, title(page), 'title')
})
When('the other tab adds {string} to the second bullet', async ({ scenario }, text) => {
  const other = scenario.other!
  await body(other).locator('li').nth(1).click()
  await other.keyboard.press('End')
  await other.keyboard.insertText(' ' + text)
  await saved(other)
})
Then('I see {string} beside the second bullet ending in {string}', async ({ page }, member, text) => {
  const bullet = body(page).locator('li').nth(1)
  await expect(bullet).toContainText(text, { timeout: 9000 })
  await expectMarker(page, member, bullet)
  const tag = page.locator('.edit-tag')
  const box = (await tag.boundingBox())!
  const lastCharacter = await bullet.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const line = Array.from(range.getClientRects()).at(-1)!
    return { top: line.top, bottom: line.bottom, right: line.right }
  })
  const center = box.y + box.height / 2
  expect(center).toBeGreaterThanOrEqual(lastCharacter.top)
  expect(center).toBeLessThanOrEqual(lastCharacter.bottom)
  expect(box.x).toBeGreaterThan(lastCharacter.right)
})
Then('the writer does not see their own tag', async ({ scenario }) => {
  await expect(scenario.other!.locator('.edit-tag')).toHaveCount(0)
})
Then('the tag disappears while the teammate stays present', async ({ page }) => {
  await expect(page.locator('.edit-tag')).toBeHidden({ timeout: 11000 })
  await expect(presenceButton(page)).toContainText('Leo Park is here')
})
Then('the download contains {string} without the tag {string}', async ({ scenario }, text, member) => {
  expect(scenario.download?.text).toContain(text)
  expect(scenario.download?.text).not.toContain(member)
})

When('Leo starts typing in the second bullet', async ({ scenario }) => {
  const other = scenario.other!
  await expect(presenceButton(other)).toContainText('Maya Chen is here')
  await body(other).locator('li').nth(1).click()
  await other.keyboard.press('End')
})
Then('I see his tag before the unsaved words arrive', async ({ page, scenario }) => {
  const other = scenario.other!
  const bullet = body(page).locator('li').nth(1)
  const original = await bullet.innerText()
  await Promise.all([
    other.keyboard.type(' Review the route together', { delay: 110 }),
    (async () => {
      await expectMarker(page, 'Leo Park', bullet)
      await expect(other.getByRole('status')).toHaveText('Unsaved')
      await expect(bullet).toHaveText(original)
    })(),
  ])
  await saved(other)
})

async function goToPhrase(page: Page, phrase: string, backwards: boolean) {
  const listItem = body(page).locator('li').nth(1)
  const index = (await listItem.innerText()).indexOf(phrase)
  expect(index).toBeGreaterThan(0)
  await listItem.click()
  await page.keyboard.press('Home')
  const start = backwards ? index + phrase.length : index
  for (let n = 0; n < start; n++) await page.keyboard.press('ArrowRight')
}
When(
  'the other tab selects {string} {word} in the second bullet and makes it bold',
  async ({ scenario }, phrase, direction) => {
    const other = scenario.other!
    const backwards = direction === 'backwards'
    await goToPhrase(other, phrase, backwards)
    for (let n = 0; n < phrase.length; n++)
      await other.keyboard.press(backwards ? 'Shift+ArrowLeft' : 'Shift+ArrowRight')
    await button(other, 'Bold').click()
    await expect(body(other).locator('li strong')).toHaveText(phrase)
    await saved(other)
  },
)
Then('I see {string} above the bold phrase {string}', async ({ page }, member, phrase) => {
  const bold = body(page).locator('li strong')
  await expect(bold).toHaveText(phrase, { timeout: 9000 })
  await expectMarker(page, member, bold)
  await expect(page.locator('.edit-marker')).toHaveAttribute('data-placement', 'above')
})
Then('only {string} is highlighted', async ({ page }, phrase) => {
  const highlighted = await page.evaluate(() =>
    Array.from(CSS.highlights.values()).flatMap((h) => Array.from(h, (range) => range.toString())),
  )
  expect(highlighted).toEqual([phrase])
})
When(
  'the other tab inserts {string} before {string} in the second bullet',
  async ({ scenario }, text, phrase) => {
    const other = scenario.other!
    await goToPhrase(other, phrase, false)
    await other.keyboard.insertText(text)
    await saved(other)
  },
)
Then('I see {string} above the insertion before {string}', async ({ page }, member, phrase) => {
  const bullet = body(page).locator('li p').nth(1)
  await expect(bullet).toContainText('exactly ' + phrase, { timeout: 9000 })
  const caret = await bullet.evaluate((p, value) => {
    const range = document.createRange()
    range.setStart(p.firstChild!, p.textContent!.indexOf(value))
    range.collapse(true)
    return range.getBoundingClientRect().toJSON()
  }, phrase)
  const tag = page.getByRole('img', { name: member + ' edited this line' }).locator('.edit-tag')
  await expect(tag).toBeVisible()
  const box = (await tag.boundingBox())!
  expect(Math.abs(box.x - caret.x)).toBeLessThan(4)
  expect(Math.abs(box.y + box.height - caret.y)).toBeLessThan(4)
})

When(
  'I import a roadmap with a bold paragraph followed by an underlined paragraph',
  async ({ page }) => {
    await importMarkdown(
      page,
      'Roadmap.md',
      '# Roadmap\n\n- Review the route\n\n**The draft**\n\n<u>Next steps</u>',
    )
  },
)
When(
  'I append {string} and {int} trailing spaces to the bold paragraph',
  async ({ page }, suffix, count) => {
    await body(page).locator('strong').click()
    await page.keyboard.press('End')
    await page.keyboard.insertText(suffix + ' '.repeat(count))
    await saved(page)
  },
)
Then('Leo sees Maya’s marker just after {string} on the bold line', async ({ scenario }, text) => {
  const other = scenario.other!
  const bold = body(other).locator('strong')
  await expect(bold).toHaveText(text, { timeout: 9000 })
  await expectMarker(other, 'Maya Chen', bold)
  const line = (await bold.boundingBox())!
  const name = (await other.locator('.edit-tag').boundingBox())!
  expect(name.x - (line.x + line.width)).toBeGreaterThan(0)
  expect(name.x - (line.x + line.width)).toBeLessThan(15)
})
Then('the next paragraph is still underlined in Leo’s tab', async ({ scenario }) => {
  await expect(body(scenario.other!).locator('u')).toHaveText('Next steps')
})

Then('{string} appears in starred shortcuts', async ({ page }, name) => {
  const shortcuts = page.getByRole('navigation', { name: 'Starred shortcuts' })
  await expect(shortcuts.getByRole('link', { name, exact: true })).toBeVisible()
})

When('I export a {string} copy', async ({ page, scenario }, format) => {
  const before = await page.evaluate(() => performance.timeOrigin)
  await button(page, 'Export as').click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('menuitem', { name: format, exact: true }).click(),
  ])
  const bytes = await readFile(await download.path())
  scenario.download = {
    name: download.suggestedFilename(),
    bytes,
    text: format === 'Markdown' ? bytes.toString('utf8') : '',
  }
  expect(await page.evaluate(() => performance.timeOrigin)).toBe(before)
})
async function pdfText(scenario: Scenario) {
  const { bytes, name } = scenario.download!
  expect(name).toMatch(/\.pdf$/)
  expect(bytes.subarray(0, 5).toString()).toBe('%PDF-')
  const { extractText } = await import('unpdf')
  return extractText(new Uint8Array(bytes), { mergePages: false })
}
Then('the PDF contains {string} and {string}', async ({ scenario }, first, second) => {
  const { text } = await pdfText(scenario)
  expect(text.join(' ')).toContain(first)
  expect(text.join(' ')).toContain(second)
})
Then('the export menu offers only PDF', async ({ page }) => {
  const menu = page.getByRole('menu', { name: 'Export as' })
  await expect(menu.getByRole('menuitem')).toHaveCount(1)
  await expect(menu.getByRole('menuitem', { name: 'PDF' })).toBeVisible()
})
When('I close the export menu with Escape', async ({ page }) => {
  await page.keyboard.press('Escape')
  await expect(button(page, 'Export as')).toBeFocused()
})
When('I import a long text document', async ({ page }) => {
  const lines = Array.from({ length: 120 }, (_, n) => 'Travel notes for day ' + (n + 1))
  await button(page, 'Import').click()
  await page.getByLabel('Import file', { exact: true }).setInputFiles({
    name: 'Itinerary.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(['First stop', ...lines, 'Last stop'].join('\n')),
  })
  await button(page, 'Import document').click()
  await expect(body(page)).toContainText('Last stop')
})
Then('the PDF spans several pages from {string} to {string}', async ({ scenario }, start, end) => {
  const { text, totalPages } = await pdfText(scenario)
  expect(totalPages).toBeGreaterThan(1)
  expect(text[0]).toContain(start)
  expect(text.at(-1)).toContain(end)
})
Then('the PDF excludes editor controls and presence labels', async ({ scenario }) => {
  const { text } = await pdfText(scenario)
  expect(text.join(' ')).not.toMatch(/Who’s here|Maya Chen|Leo Park is here|Saved|Export as|Share/)
})

When('I use a tablet-sized screen', async ({ page }) =>
  page.setViewportSize({ width: 768, height: 960 }),
)
Then('the document name is visible in the header', async ({ page }) => {
  const name = page.getByRole('banner').getByRole('button', { name: 'Product launch brief' })
  await expect(name).toBeVisible()
  expect((await name.boundingBox())!.width).toBeGreaterThan(75)
})
