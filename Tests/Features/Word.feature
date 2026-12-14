Feature: Import Word documents through the API
  Background:
    Given Maya is in her workspace

  Scenario: Import a Word document with a large embedded file
    When Maya uploads the Word briefing with extra media
    Then Maya can read "Briefing"
    And the listed and opened file type is "docx"
    And the briefing contains editable headings, text and lists

  Scenario Outline: Reject an invalid Word file before creating a draft
    When Maya uploads a Word document with <problem>
    Then the request is rejected as invalid
    And the document list is unchanged

    Examples:
      | problem                  |
      | missing document body    |
      | malformed XML            |
      | no editable text         |
      | over 100000 characters   |
      | over 4000 paragraphs     |
      | over 5 MB                |
      | oversized document XML   |
