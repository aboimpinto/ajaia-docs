Feature: Create and edit rich text

  Scenario: A title and formatted content survive reopening
    Given Maya owns a document named "Draft"
    When Maya renames the document to "Field notes"
    And Maya reopens the workspace
    Then Maya can read "Field notes"
    And the saved paragraph contains bold text "Lunch"

  Scenario: Two tabs submit changes based on the same version
    Given Maya owns a document named "Draft"
    When two tabs save different titles simultaneously
    Then exactly one save succeeds and the other reports a conflict
    And the winning title is persisted
    And a stale delete is rejected
    And Maya can delete the latest version

  Scenario: A blank title cannot overwrite a saved title
    Given Maya owns a document named "Draft"
    When Maya tries to save a blank title
    Then the request is rejected as invalid
    And Maya can read "Draft"

  Scenario: Unsupported rich text cannot reach the editor
    Given Maya owns a document named "Draft"
    When Maya tries to save a script node
    Then the request is rejected as invalid
    And Maya can read "Draft"
