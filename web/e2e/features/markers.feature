Feature: See where a teammate is editing
  Background:
    Given Maya opens her workspace
    And I open "Product launch brief" from the list
    And I open Who’s here
    And "Leo Park" opens "Product launch brief" using the other tab link
    And I choose "Done"
    Then the editor header shows "Leo Park is here"

  Scenario: The tag follows the writer from the title to a list item and fades after inactivity
    When the other tab changes the title to "Launch this week"
    Then I see "Leo Park" beside the title "Launch this week"
    When the other tab adds "Check the route" to the second bullet
    Then I see "Leo Park" beside the second bullet ending in "Check the route"
    And the writer does not see their own tag
    And the tag disappears while the teammate stays present

  Scenario: The tag follows the edited line when the document wraps on a phone
    When I use a phone-sized screen
    And the other tab adds "Ask Maya about the timetable" to the second bullet
    Then I see "Leo Park" beside the second bullet ending in "Ask Maya about the timetable"
    And the page fits the viewport
    When I download the Markdown file
    Then the download contains "Ask Maya about the timetable" without the tag "Leo Park"

  Scenario: A teammate can see where typing starts before the text is saved
    When Leo starts typing in the second bullet
    Then I see his tag before the unsaved words arrive
    And I see "Leo Park" beside the second bullet ending in "Review the route together"

  Scenario Outline: Formatting part of a sentence anchors the tag to the changed words
    When the other tab selects "where to meet" <direction> in the second bullet and makes it bold
    Then I see "Leo Park" above the bold phrase "where to meet"
    And only "where to meet" is highlighted

    Examples:
      | direction |
      | forwards  |
      | backwards |

  Scenario: Inserting a word in the middle keeps the tag near the caret
    When the other tab inserts "exactly " before "where to meet" in the second bullet
    Then I see "Leo Park" above the insertion before "where to meet"
