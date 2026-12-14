Feature: Preview the most recently edited documents
  Background:
    Given Maya opens her workspace

  Scenario: A saved change updates the formatted preview and opens the same document
    When I create "Lunch plans" with the text "Meet at noon"
    And I apply "Bold" to the text
    And I return to the library
    Then the preview of "Lunch plans" shows "Meet at noon" in bold
    When I open the preview of "Lunch plans"
    And I replace the text with "Meet at two"
    And I return to the library
    And I reload the workspace
    Then the preview of "Lunch plans" contains "Meet at two"
    And the recent cards do not contain "Meet at noon"

  Scenario: Markdown structure survives in a phone-sized preview
    When I use a phone-sized screen
    And I import a Markdown brief named "Trail.md"
    And I return to the library
    Then the preview of "Trail" has a heading and a formatted list
    And the page fits the viewport

  Scenario: Text uploads display literal markup
    When I choose "Import"
    And I upload a valid text file named "Literal.txt"
    And I return to the library
    Then the preview of "Literal" contains "<b>Lunch</b>"

  Scenario: A blank draft is recognizable and the next card replaces it on deletion
    When I choose "New document"
    And I select "Markdown" from the format menu
    And I rename it to "Empty draft"
    And I return to the library
    Then the preview of "Empty draft" contains "Blank document"
    When I use "Delete" for "Empty draft"
    And I choose "Delete"
    Then the preview of "Research insights" contains "eight trip organizers"

  Scenario: Revoked access removes the shared preview
    When I create "Private trip" with the text "Secret destination"
    And I give "Leo Park" viewer access
    And I switch to "Leo Park"
    Then the preview of "Private trip" contains "Secret destination"
    When I switch to "Maya Chen"
    And I open "Private trip" from the list
    And I remove access for "Leo Park"
    And I switch to "Leo Park"
    Then the recent cards do not contain "Secret destination"
