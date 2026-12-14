Feature: Import plain text from a file
  Background:
    Given Maya opens her workspace
    When I choose "Import"

  Scenario: Import a UTF-8 file and edit its content
    When I upload a valid text file named "Café.txt"
    Then the title is "Café"
    And the file appears as two paragraphs with literal markup
    When I replace the text with "Updated notes"
    And I refresh after saving
    Then the body contains "Updated notes"

  Scenario Outline: Explain why a file cannot be imported
    When I attempt to upload <file>
    Then the import error mentions "<reason>"
    When I choose "Cancel"
    Then the original document count is unchanged

    Examples:
      | file               | reason        |
      | a Word document    | .txt          |
      | an empty file      | non-empty     |
      | an oversized file  | 100 KB        |
      | a binary text file | binary data   |
