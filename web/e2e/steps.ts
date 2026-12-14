import { expect, type Page } from '@playwright/test'
import { createBdd, test as base } from 'playwright-bdd'

type Scenario = { bookmark: string; count: number; other?: Page }
export const test = base.extend<{ scenario: Scenario }>({
  scenario: async ({ page }, provide) => provide({ bookmark: page.url(), count: 0 }),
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

When('I create {string} with the text {string}', async ({ page }, name, text) => {
  await button(page, 'New document').click()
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
  'Heading 2': 'h2',
  'Bulleted list': 'ul li',
  'Numbered list': 'ol li',
  Strikethrough: 's',
  'Block quote': 'blockquote',
}
When('I apply {string} to the text', async ({ page }, format) => {
  await body(page).click()
  await page.keyboard.press('ControlOrMeta+a')
  if (format === 'Heading 2') await page.getByLabel('Text style').selectOption({ label: format })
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
When("I rename the older tab's document to {string}", async ({ scenario }, name) =>
  title(scenario.other!).fill(name),
)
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
Then('the title and body are read only', async ({ page }) => {
  await expect(title(page)).not.toBeEditable()
  await expect(body(page)).toHaveAttribute('contenteditable', 'false')
  await expect(page.getByRole('group', { name: 'Text formatting' })).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('View only')
})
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
    .getByLabel('Text file', { exact: true })
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from('Olá\r\n<b>Lunch</b>') })
  await button(page, 'Import document').click()
})
Then('the file appears as two paragraphs with literal markup', async ({ page }) => {
  await expect(body(page).locator('p')).toHaveText(['Olá', '<b>Lunch</b>'])
  await expect(body(page).locator('b, strong')).toHaveCount(0)
})
When(/^I attempt to upload (.+)$/, async ({ page }, kind: string) => {
  const files: Record<string, [string, Buffer]> = {
    'a Word document': ['Wrong.docx', Buffer.from('Wrong type')],
    'an empty file': ['Empty.txt', Buffer.alloc(0)],
    'an oversized file': ['Big.txt', Buffer.alloc(102401, 65)],
    'a binary text file': ['Binary.txt', Buffer.from([65, 0, 66])],
  }
  const [name, buffer] = files[kind]
  await page
    .getByLabel('Text file', { exact: true })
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
Then('only {string} is listed', async ({ page }, name) =>
  expect(library(page).getByRole('link')).toHaveText([name]),
)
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
