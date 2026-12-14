Feature: Identify a document by its file icon
  Background:
    Given Maya opens her workspace

  Scenario: A title ending in .md does not convert a native document
    When I create "Readme.md" with the text "Ordinary text"
    Then the editor shows the "Document" icon
    When I return to the library
    Then "Readme.md" has the "Document" icon in the list and recent cards

  Scenario Outline: File icons follow an imported document through edits and sharing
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
    And I return to the library
    And I choose "Star Travel plans"
    And I reload the workspace
    Then "Travel plans" has the "<type>" icon in the list and recent cards
    And "Travel plans" has the "<type>" icon in starred shortcuts
    When I switch to "Leo Park"
    And I choose "Shared with me" in navigation
    Then "Travel plans" has the "<type>" icon in the document list
    When I open "Travel plans" from the list
    Then the editor shows the "<type>" icon

    Examples:
      | file       | type       |
      | Notes.MD   | Markdown   |
      | Notes.TXT  | Plain text |
