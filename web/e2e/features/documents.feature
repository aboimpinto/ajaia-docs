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
      | Strikethrough |
      | Block quote   |

  Scenario: Leaving immediately flushes the latest edit
    When I create "Minutes" with the text "Original"
    And I replace the text with "Final decision"
    And I return to the library
    And I open "Minutes" from the list
    Then the body contains "Final decision"

  Scenario: Recover both drafts after concurrent edits
    When I create "Trip plan" with the text "First draft"
    And I take a second tab offline with the same document open
    And I rename it to "Latest version"
    And I rename the offline draft to "Other version"
    And I reconnect the second tab and retry saving
    Then the older tab reports a conflict
    When I save the older tab as a copy
    Then the copy is named "Copy of Other version"
    And refreshing the original shows "Latest version"

  Scenario: Undo, redo and clear formatting without losing the text
    When I create "Working draft" with the text "Keep these words"
    And I apply "Bold" to the text
    And I choose "Undo"
    Then the paragraph is plain text
    When I choose "Redo"
    Then "Keep these words" is displayed as "Bold"
    When I select the document body
    And I choose "Clear formatting"
    And I refresh after saving
    Then the paragraph is plain text
    And the body contains "Keep these words"

  Scenario: Retry the latest draft after a lost connection
    When I create "Offline test" with the text "Original"
    And my browser goes offline
    And I replace the text with "Changes made offline"
    Then the save fails visibly
    And the body contains "Changes made offline"
    When my connection returns
    And I choose "Retry"
    And I refresh after saving
    Then the body contains "Changes made offline"
