Feature: Share a draft and enforce the chosen permission
  Background:
    Given Maya opens her workspace
    And I create "Team plan" with the text "Meet at noon"

  Scenario: An editor contributes and the owner sees the change
    When I give "Leo Park" editor access
    And I switch to "Leo Park"
    And I choose "Shared with me"
    Then "Team plan" is listed as owned by "Maya Chen"
    When I open "Team plan" from the list
    Then sharing controls are hidden
    When I replace the text with "Meet at two"
    And I switch to "Maya Chen"
    And I choose "My documents"
    And I open "Team plan" from the list
    Then the body contains "Meet at two"

  Scenario: A viewer sees the content without edit controls
    When I give "Sofia Reyes" viewer access
    And I switch to "Sofia Reyes"
    And I open "Team plan" from the list
    Then the body contains "Meet at noon"
    And the title and body are read only
    And the word count is "3 words"
    And sharing controls are hidden

  Scenario: Revocation removes both the listing and bookmarked access
    When I give "Leo Park" editor access
    And I switch to "Leo Park"
    And I open "Team plan" from the list
    And I bookmark this document
    And I switch to "Maya Chen"
    And I open "Team plan" from the list
    And I remove access for "Leo Park"
    And I switch to "Leo Park"
    Then "Team plan" is absent from the list
    And the bookmarked document is unavailable

  Scenario: A second reviewer cannot open a private document URL
    When I bookmark this document
    Then an independent browser cannot open the bookmark

  Scenario: The owner can downgrade an editor without removing read access
    When I give "Leo Park" editor access
    And I give "Leo Park" viewer access
    And I switch to "Leo Park"
    And I open "Team plan" from the list
    Then the body contains "Meet at noon"
    And the title and body are read only
