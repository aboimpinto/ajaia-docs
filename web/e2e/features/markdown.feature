Feature: Keep Markdown editable from import to download
  Background:
    Given Maya opens her workspace

  Scenario: Import structured Markdown, update one paragraph and reopen the saved file
    When I import a Markdown brief named "Trail notes.md"
    Then the title is "Trail notes"
    And the Markdown brief has a heading, emphasis, a list, a quote and code
    When I edit the meeting point to "Zürich station"
    And I rename it to "Final route"
    And I return to the library
    And I open "Final route" from the list
    Then the body contains "Zürich station"
    And the Markdown brief has a heading, emphasis, a list, a quote and code
    When I download the Markdown file
    Then the download is named "Final route.md"
    And the Markdown source includes "Zürich station"
    And the Markdown source includes "## Equipment"
    And the Markdown source includes "**Water**"
    When I import the downloaded Markdown again
    Then the Markdown brief has a heading, emphasis, a list, a quote and code
    And the body contains "Zürich station"

  Scenario Outline: The formatting toolbar writes Markdown that can be reopened
    When I import "Meeting at noon" as "Schedule.MD"
    And I apply "<format>" to the text
    And I refresh after saving
    Then "Meeting at noon" is displayed as "<format>"
    When I download the Markdown file
    Then the Markdown source includes "<source>"

    Examples:
      | format        | source                   |
      | Heading 1     | # Meeting at noon        |
      | Heading 2     | ## Meeting at noon       |
      | Heading 3     | ### Meeting at noon      |
      | Heading 4     | #### Meeting at noon     |
      | Heading 5     | ##### Meeting at noon    |
      | Heading 6     | ###### Meeting at noon   |
      | Bold          | **Meeting at noon**      |
      | Italic        | *Meeting at noon*        |
      | Underline     | <u>Meeting at noon</u>   |
      | Strikethrough | ~~Meeting at noon~~      |
      | Bulleted list | - Meeting at noon        |
      | Numbered list | 1. Meeting at noon       |
      | Block quote   | > Meeting at noon        |

  Scenario: Undo, redo and clear marks on an imported paragraph
    When I import "Pack lunch" as "Memo.md"
    And I apply "Bold" to the text
    And I choose "Undo"
    Then the paragraph is plain text
    When I choose "Redo"
    Then "Pack lunch" is displayed as "Bold"
    When I select the document body
    And I choose "Clear formatting"
    And I refresh after saving
    Then the paragraph is plain text
    When I download the Markdown file
    Then the Markdown source is exactly "Pack lunch"

  Scenario: A teammate can edit Markdown and the owner can export the change
    When I import "First draft" as "Plan.md"
    And I give "Leo Park" editor access
    And I switch to "Leo Park"
    And I open "Plan" from the list
    And I replace the text with "New time"
    And I apply "Underline" to the text
    And I switch to "Maya Chen"
    And I open "Plan" from the list
    Then "New time" is displayed as "Underline"
    When I download the Markdown file
    Then the Markdown source includes "<u>New time</u>"

  Scenario: Raw HTML stays inert alongside Markdown formatting
    When I import "<b>Lunch</b> **outside**" as "Literal.md"
    Then the body contains "<b>Lunch</b>"
    And "outside" is displayed as "Bold"
    And there is no embedded HTML element

  Scenario: A phone user can change a heading back to a normal paragraph
    When I use a phone-sized screen
    And I import "## Read this" as "Pocket guide.md"
    Then the page fits the viewport
    When I select the document body
    And I choose the normal text style
    And I refresh after saving
    Then the paragraph is plain text
    When I download the Markdown file
    Then the Markdown source is exactly "Read this"

  Scenario: Renaming alone keeps the writer's choice of Markdown syntax
    When I import "__Lunch__ at noon" as "Schedule.md"
    And I rename it to "Itinerary"
    And I refresh after saving
    And I download the Markdown file
    Then the download is named "Itinerary.md"
    And the Markdown source is exactly "__Lunch__ at noon"

  Scenario: A stale tab can save a Markdown copy
    When I import "# First" as "Plan.md"
    And I take a second tab offline with the same document open
    And I rename it to "Owner draft"
    And I rename the offline draft to "Alternate"
    And I reconnect the second tab and retry saving
    Then the older tab reports a conflict
    When I save the older tab as a copy
    Then the copy is named "Copy of Alternate"
    And the copy still offers a Markdown download
    And refreshing the original shows "Owner draft"

  Scenario: Export an existing rich text document without changing its saved format
    When I open "Product launch brief" from the list
    And I rename it to "Welcome"
    And I replace the text with "Start here"
    And I apply "Bold" to the text
    And I download the Markdown file
    Then the download is named "Welcome.md"
    And the Markdown source is exactly "**Start here**"
    When I refresh after saving
    Then "Start here" is displayed as "Bold"
    And the original is still a rich text document

  Scenario Outline: A Markdown marker stays at the end of a bold paragraph after spaces are normalized
    When I import a roadmap with a bold paragraph followed by an underlined paragraph
    And I give "Leo Park" editor access
    And I open Who’s here
    And "Leo Park" opens "Roadmap" using the other tab link
    And I choose "Done"
    Then the editor header shows "Leo Park is here"
    When I append " is ready" and <spaces> trailing spaces to the bold paragraph
    Then Leo sees Maya’s marker just after "The draft is ready" on the bold line
    And the next paragraph is still underlined in Leo’s tab

    Examples:
      | spaces |
      | 1      |
      | 2      |
