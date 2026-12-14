Feature: See who has the same document open
  Background:
    Given Maya opens her workspace
    And I open "Product launch brief" from the list

  Scenario: Two teammates see one another and the editor leaves
    When I open Who’s here
    Then I am the only person listed
    When "Leo Park" opens "Product launch brief" using the other tab link
    Then I see "Leo Park" as "Editor" in Who’s here
    And the other tab sees "Maya Chen" as "Owner"
    When the teammate returns to the workspace
    Then I am the only person listed

  Scenario: A second tab for the same profile counts once
    When I open the same document in a second tab
    And I open Who’s here
    Then I am the only person listed
    And the other tab lists only "Maya Chen"

  Scenario: Presence stays with the open document
    When I open Who’s here
    And "Leo Park" opens "Design team sync" using the other tab link
    Then the other tab lists only "Leo Park"
    And I am the only person listed

  Scenario: A viewer on the same document disappears after revocation
    When I give "Sofia Reyes" viewer access
    And I use a phone-sized screen
    And I open Who’s here
    And "Sofia Reyes" opens "Product launch brief" using the other tab link
    Then I see "Sofia Reyes" as "Viewer" in Who’s here
    And the page fits the viewport
    When I choose "Done"
    And I remove access for "Sofia Reyes"
    And I open Who’s here
    Then I am the only person listed
    And the other tab can no longer see the roster

  Scenario: A disconnected teammate expires and can rejoin without reloading the document
    When "Leo Park" opens the brief from another connection
    Then the editor header shows "Leo Park is here"
    When the other connection goes offline
    And I open Who’s here
    Then the disconnected teammate expires
    When the other connection comes back online
    Then I see "Leo Park" as "Editor" in Who’s here
