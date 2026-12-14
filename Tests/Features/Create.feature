Feature: Create a document in a selected file format
  Background:
    Given Maya is in her workspace

  Scenario Outline: The selected format is visible in the library and editor
    When Maya requests a new "<format>" file with a blank <body> body
    Then the blank document is created
    And Maya can read "Untitled document"
    And the listed and opened file type is "<format>"

    Examples:
      | format | body     |
      | md     | Markdown |
      | docx   | rich     |
      | txt    | rich     |

  Scenario Outline: Reject unsupported or mismatched document types
    When Maya requests a new "<format>" file with a blank <body> body
    Then the request is rejected as invalid
    And the document list is unchanged

    Examples:
      | format | body     |
      | pdf    | rich     |
      | md     | rich     |
      | docx   | Markdown |
