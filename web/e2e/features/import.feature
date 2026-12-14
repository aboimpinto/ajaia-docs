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
      | a legacy Word file | .docx         |
      | an empty file      | non-empty     |
      | an oversized file  | 100 KB        |
      | a binary text file | binary data   |

  Scenario: Renamed text files download as plain UTF-8 text with the latest edits
    When I upload a valid text file named "Notes.TXT"
    And I rename it to "Journal.txt"
    And I add a line to the imported text
    And I download the plain text file
    Then the download is named "Journal.txt"
    And the plain text download preserves the lines without formatting codes
    When I refresh after saving
    And I use a phone-sized screen
    And I download the plain text file
    Then the page fits the viewport
    And the plain text download preserves the lines without formatting codes
