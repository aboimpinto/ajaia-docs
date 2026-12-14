Feature: Turn a text file into a document

  Scenario: Import UTF-8 text and preserve line breaks and literal markup
    Given Maya is in her workspace
    When Maya uploads "São Paulo.txt" containing two lines
    Then Maya can read "São Paulo"
    And the two lines are preserved as plain text paragraphs
    When Maya renames the document to "Trip notes"
    Then Maya can read "Trip notes"
    And the listed and opened file type is "txt"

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

  Scenario: Shared edits persist as Markdown source
    Given Maya is in her workspace
    When Maya imports "Route.MD" with Markdown "# Zürich"
    Then Maya reads the Markdown source "# Zürich"
    When Maya gives Leo editor access
    And Leo saves Markdown "## **Zürich**"
    And Maya reopens the workspace
    Then Maya reads the Markdown source "## **Zürich**"
    And the listed and opened file type is "md"

  Scenario: A save cannot silently change the storage format
    Given Maya is in her workspace
    When Maya imports "Route.md" with Markdown "- Tickets"
    And Maya tries to replace the Markdown with a rich text document
    Then the request is rejected as invalid
    And Maya reads the Markdown source "- Tickets"

  Scenario: Markdown uploads also require valid text
    Given Maya is in her workspace
    When Maya uploads binary Markdown
    Then the request is rejected as invalid
    And the document list is unchanged
