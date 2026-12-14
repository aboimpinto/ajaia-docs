Feature: Share a document with a teammate
  As a document owner I can decide who sees my work and who can edit it.

  Background:
    Given Maya owns a document named "Field notes"

  Scenario: A private document is hidden even when the URL is known
    Then Leo cannot find the document in his list
    And Leo cannot open the document directly
    And Leo cannot save changes directly

  Scenario: A viewer can read but cannot promote himself
    When Maya gives Leo viewer access
    Then Leo can find the document in his list
    And Leo can read "Field notes"
    But Leo is forbidden to edit
    And Leo is forbidden to change sharing
    And Leo is forbidden to delete

  Scenario: Promote a viewer to editor without giving away ownership
    When Maya gives Leo viewer access
    And Maya gives Leo editor access
    And Leo renames the document to "Lakeside meeting"
    Then Maya can read "Lakeside meeting"
    And Leo is forbidden to change sharing
    And Leo is forbidden to delete

  Scenario: Revoking an editor also blocks writes from an open tab
    When Maya gives Leo editor access
    And Leo opens the document
    And Maya revokes Leo's access
    Then Leo cannot find the document in his list
    And Leo cannot open the document directly
    And Leo cannot save changes directly

  Scenario: Separate reviewers get private demo workspaces
    When Maya starts a separate browser session
    Then Maya cannot open the document directly
    And Maya cannot save changes directly
