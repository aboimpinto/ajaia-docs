Feature: Preserve the file type when a document is edited and shared
  Background:
    Given Maya opens her workspace

  Scenario: An existing draft shows the same Markdown format everywhere it can be opened
    Then "Product launch brief" has the "Markdown" icon in the list and recent cards
    And "Product launch brief" has the "Markdown" icon in starred shortcuts
    When I open "Product launch brief" from the list
    Then the editor shows the "Markdown" icon
    When I download the Markdown file
    Then the download is named "Product launch brief.md"
    And the Markdown source includes "## What success looks like"

  Scenario: A new draft shows its Markdown download type before and after a rename
    When I create "Readme" with the text "Ordinary text"
    Then the editor shows the "Markdown" icon
    When I rename it to "Readme.md"
    And I refresh after saving
    Then the editor shows the "Markdown" icon
    When I download the Markdown file
    Then the download is named "Readme.md"
    And the Markdown source is exactly "Ordinary text"
    When I return to the library
    Then "Readme.md" has the "Markdown" icon in the list and recent cards

  Scenario Outline: The file icon and download type follow an import through renaming and sharing
    When I choose "Import"
    And I select the file "<file>"
    Then the file picker shows the "<type>" icon
    When I choose "Import document"
    Then the editor shows the "<type>" icon
    When I rename it to "Travel plans"
    And I replace the text with "Next weekend"
    And I refresh after saving
    Then the editor shows the "<type>" icon
    When I give "Leo Park" editor access
    And I give "Sofia Reyes" viewer access
    And I return to the library
    And I choose "Star Travel plans"
    Then "Travel plans" appears in starred shortcuts
    When I reload the workspace
    Then "Travel plans" has the "<type>" icon in the list and recent cards
    And "Travel plans" has the "<type>" icon in starred shortcuts
    When I switch to "Leo Park"
    And I choose "Shared with me" in navigation
    Then "Travel plans" has the "<type>" icon in the document list
    When I open "Travel plans" from the list
    Then the editor shows the "<type>" icon
    And the body contains "Next weekend"
    When I replace the text with "Leo booked the train"
    And I switch to "Sofia Reyes"
    And I open "Travel plans" from the list
    Then the title and body are read only
    When I download the <format> file
    Then the download is named "Travel plans.<extension>"
    When I reimport the downloaded file
    Then the editor shows the "<type>" icon
    And the body contains "Leo booked the train"

    Examples:
      | file       | type          | format     | extension |
      | Notes.MD   | Markdown      | Markdown   | md        |
      | Notes.TXT  | Plain text    | plain text | txt       |
      | Notes.DOCX | Word document | Word       | docx      |
