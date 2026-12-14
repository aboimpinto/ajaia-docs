Feature: Turn a text file into a document

  Scenario: Import UTF-8 text and preserve line breaks and literal markup
    Given Maya is in her workspace
    When Maya uploads "São Paulo.txt" containing two lines
    Then Maya can read "São Paulo"
    And the two lines are preserved as plain text paragraphs
    When Maya renames the document to "Trip notes"
    Then Maya can read "Trip notes"

  Scenario Outline: Reject an unsupported file without creating a draft
    Given Maya is in her workspace
    When Maya uploads a file with <problem>
    Then the request is rejected as invalid
    And the document list is unchanged

    Examples:
      | problem             |
      | a .docx extension   |
      | no content          |
      | invalid UTF-8       |
      | embedded null bytes |
      | over 100 KB         |
      | over 4000 lines     |
