Feature: Export a copy without changing the original document
  Background:
    Given Maya opens her workspace

  Scenario Outline: Export an edited <type> to PDF and keep the original download
    When I choose "Import"
    And I select the file "<file>"
    And I choose "Import document"
    And I rename it to "Team trip"
    And I replace the text with "Café in Zürich"
    And I apply "Bold" to the text
    And I export a "PDF" copy
    Then the download is named "Team trip.pdf"
    And the PDF contains "Team trip" and "Café in Zürich"
    When I refresh after saving
    Then the editor shows the "<type>" icon
    And "Café in Zürich" is displayed as "Bold"
    When I download the <format> file
    Then the download is named "Team trip.<extension>"

    Examples:
      | type          | file        | format     | extension |
      | Markdown      | Notes.MD    | Markdown   | md        |
      | Word document | Notes.DOCX  | Word       | docx      |
      | Plain text    | Notes.TXT   | plain text | txt       |

  Scenario Outline: Export a new <type> to Markdown and reimport the formatted copy
    When I choose "New document"
    And I select "<type>" from the format menu
    And I rename it to "Agenda"
    And I replace the text with "First item"
    And I apply "Bold" to the text
    And I export a "Markdown" copy
    Then the download is named "Agenda.md"
    And the Markdown source is exactly "**First item**"
    And the editor shows the "<type>" icon
    When I reimport the downloaded file
    Then the editor shows the "Markdown" icon
    And "First item" is displayed as "Bold"

    Examples:
      | type          |
      | Word document |
      | Plain text    |

  Scenario: A phone user sees only PDF as an alternate format for Markdown
    When I use a phone-sized screen
    And I create "Notes" with the text "Draft"
    And I choose "Export as"
    Then the export menu offers only PDF
    And the page fits the viewport
    When I close the export menu with Escape
    And I download the Markdown file
    Then the download is named "Notes.md"

  Scenario: A viewer can export a Word briefing as readable Markdown and PDF
    When I choose "Import"
    And I select the Word briefing as "Briefing.docx"
    And I choose "Import document"
    And I give "Sofia Reyes" viewer access
    And I switch to "Sofia Reyes"
    And I open "Briefing" from the list
    Then the title and body are read only
    When I export a "Markdown" copy
    Then the Markdown source includes "# Lake walk in Zürich"
    And the Markdown source includes "**main station**"
    And the Markdown source includes "<u>by Friday</u>"
    When I export a "PDF" copy
    Then the PDF contains "Lake walk in Zürich" and "Platform seven"
    And the title and body are read only

  Scenario: A long document has multiple PDF pages and no editor controls
    When I import a long text document
    And I export a "PDF" copy
    Then the PDF spans several pages from "First stop" to "Last stop"
    And the PDF excludes editor controls and presence labels

  Scenario: The document title and export controls fit alongside a teammate on a tablet
    When I open "Product launch brief" from the list
    And I use a tablet-sized screen
    And I open Who’s here
    And "Leo Park" opens "Product launch brief" using the other tab link
    Then I see "Leo Park" as "Editor" in Who’s here
    When I choose "Done"
    Then the document name is visible in the header
    And the page fits the viewport
    When I export a "PDF" copy
    Then the PDF contains "Product launch brief" and "What success looks like"
    And the PDF excludes editor controls and presence labels
