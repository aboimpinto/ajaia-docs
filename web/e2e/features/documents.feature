Feature: Create and reopen a rich text document
  Background:
    Given Maya opens her workspace

  Scenario: Rename and reopen a document from the list
    When I create "Rough draft" with the text "Meeting at noon"
    And I rename it to "Team plan"
    And I return to the library
    Then "Team plan" is listed as owned by "You"
    When I open "Team plan" from the list
    Then the title is "Team plan"
    And the body contains "Meeting at noon"

  Scenario Outline: Rich text survives a browser refresh
    When I create "Formatting" with the text "Meeting at noon"
    And I apply "<format>" to the text
    And I refresh after saving
    Then "Meeting at noon" is displayed as "<format>"

    Examples:
      | format        |
      | Bold          |
      | Italic        |
      | Underline     |
      | Heading 2     |
      | Bulleted list |
      | Numbered list |

  Scenario: Leaving immediately flushes the latest edit
    When I create "Minutes" with the text "Original"
    And I replace the text with "Final decision"
    And I return to the library
    And I open "Minutes" from the list
    Then the body contains "Final decision"

  Scenario: Recover both drafts after concurrent edits
    When I create "Trip plan" with the text "First draft"
    And I open the same document in a second tab
    And I rename it to "Latest version"
    And I rename the older tab's document to "Other version"
    Then the older tab reports a conflict
    When I save the older tab as a copy
    Then the copy is named "Copy of Other version"
    And refreshing the original shows "Latest version"
