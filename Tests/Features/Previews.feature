Feature: Return bounded previews with the library
  Scenario: Only the three most recent readable documents have previews
    Given Maya is in her workspace
    When Maya imports Markdown with a long opening paragraph
    Then Maya receives previews for only the first three documents
    And the opening paragraph is shortened without splitting an emoji
    And the full document still has its complete text

  Scenario: A preview follows the same access rules as its document
    Given Maya owns a document named "Private draft"
    Then Leo cannot find the document in his list
    When Maya gives Leo viewer access
    Then Leo sees a preview with bold text "Lunch"
    When Maya revokes Leo's access
    Then Leo cannot find the document in his list
