Feature: Pick up saved changes without reloading the document
  Background:
    Given Maya opens her workspace

  Scenario Outline: Two editors take turns editing a shared file (<type>)
    When I choose "New document"
    And I select "<type>" from the format menu
    And I rename it to "Shared notes"
    And I give "Leo Park" editor access
    And I open Who’s here
    And "Leo Park" opens "Shared notes" using the other tab link
    Then I see "Leo Park" as "Editor" in Who’s here
    When I choose "Done"
    Then the editor header shows "Leo Park is here"
    When the other tab renames the document to "Updated plan" and writes "Lunch by the lake" in bold
    Then I see "Updated plan" and "Lunch by the lake" in bold without reloading
    And I see "Leo Park" beside "Lunch by the lake"
    When I replace the text with "My reply"
    And I apply "Underline" to the text
    Then the other tab receives "My reply" without reloading
    And the other tab displays "My reply" underlined
    And the other tab sees "Maya Chen" beside "My reply"

    Examples:
      | type          |
      | Markdown      |
      | Word document |
      | Plain text    |

  Scenario: A viewer follows saved changes and remains read only
    When I open "Product launch brief" from the list
    And I give "Sofia Reyes" viewer access
    And I open Who’s here
    And "Sofia Reyes" opens "Product launch brief" using the other tab link
    Then I see "Sofia Reyes" as "Viewer" in Who’s here
    When I choose "Done"
    And I replace the text with "Launch on Friday"
    Then the other tab receives "Launch on Friday" without reloading
    And the other tab sees "Maya Chen" beside "Launch on Friday"
    And the other tab is still read only
