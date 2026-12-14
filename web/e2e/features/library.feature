Feature: Organize documents
  Background:
    Given Maya opens her workspace

  Scenario: Find a document and clear a search with no results
    When I search for "launch"
    Then only "Product launch brief" is listed
    When I search for "no such title"
    Then the library reports no matches
    When I choose "Clear search"
    Then the original document count is unchanged

  Scenario: Owned and shared filters show different documents
    When I choose "My documents"
    Then "Product launch brief" is listed as owned by "You"
    And "Design team sync" is absent from the list
    When I choose "Shared with me"
    Then "Design team sync" is listed as owned by "Leo Park"
    And "Product launch brief" is absent from the list

  Scenario: A personal star persists and can be removed
    When I choose "Star Design team sync"
    Then "Design team sync" appears in starred shortcuts
    When I reload the workspace
    And I choose "Starred" in navigation
    Then "Design team sync" is listed as owned by "Leo Park"
    When I use "Remove star" for "Design team sync"
    Then "Design team sync" is absent from the list

  Scenario: Deletion requires confirmation
    When I use "Delete" for "Team offsite ideas"
    And I choose "Cancel"
    Then "Team offsite ideas" is listed as owned by "You"
    When I use "Delete" for "Team offsite ideas"
    And I choose "Delete"
    And I reload the workspace
    Then "Team offsite ideas" is absent from the list

  Scenario: Edit on a phone-sized viewport
    When I use a phone-sized screen
    And I create "Mobile notes" with the text "Hello from a phone"
    And I refresh after saving
    Then the body contains "Hello from a phone"
    And the page fits the viewport

  Scenario: Sort the document list in either direction
    When I choose "Name"
    Then the first title is "Brand guidelines"
    When I choose "Name"
    Then the first title is "Team offsite ideas"

  Scenario: Find and use the search shortcut
    When I choose "Help and shortcuts"
    Then the guide explains how to search
    When I choose "Got it"
    And I press the search shortcut
    Then the search field has focus
