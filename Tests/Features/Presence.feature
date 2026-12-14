Feature: Presence is limited to profiles with access to the same document
  Background:
    Given Maya owns a document named "Field notes"

  Scenario: A read-only teammate can appear without changing the saved document
    When Maya opens the document
    And Maya joins from tab 1
    And Maya gives Leo viewer access
    And Leo joins from tab 2
    Then the active roles are "owner,viewer"
    And the last saved time and version have not changed
    And Leo is forbidden to edit

  Scenario: A private document does not reveal who is present
    When Maya joins from tab 1
    Then Leo cannot see who is present

  Scenario: Presence is isolated between workspaces
    When Maya joins from tab 1
    And Maya starts a separate browser session
    Then Maya cannot see who is present

  Scenario: Revoked profiles disappear even if the tab is still open
    When Maya gives Leo editor access
    And Leo joins from tab 1
    And Maya revokes Leo's access
    Then Leo cannot see who is present
    When Maya joins from tab 2
    Then the active roles are "owner"

  Scenario: A profile appears only once until its last tab leaves
    When Maya gives Leo editor access
    And Leo joins from tab 1
    And Leo joins from tab 2
    And Maya joins from tab 3
    Then the active roles are "owner,editor"
    When Leo leaves tab 1
    And Maya joins from tab 3
    Then the active roles are "owner,editor"
    When Leo leaves tab 2
    And Maya joins from tab 3
    Then the active roles are "owner"

  Scenario: An editor's last change is visible across check-ins until access is downgraded
    When Maya opens the document
    And Maya gives Leo editor access
    And Leo reports editing position 3 on version 1 from tab 1
    And Leo joins from tab 2
    And Maya joins from tab 3
    Then the only marker is at position 3 on version 1
    And the last saved time and version have not changed
    When Maya gives Leo viewer access
    And Maya joins from tab 3
    Then there are no edit markers

  Scenario: Viewers cannot present themselves as editing
    When Maya gives Leo viewer access
    And Leo reports editing position 0 on version 1 from tab 2
    And Maya joins from tab 1
    Then the active roles are "owner,viewer"
    And there are no edit markers

  Scenario: A marker belongs to a single revision
    When Maya reports editing position 3 on version 2 from tab 1
    Then there are no edit markers
    When Maya reports editing position 0 on version 1 from tab 1
    Then the only marker is at position 0 on version 1

  Scenario: A malformed range cannot publish a misleading highlight
    When Maya sends a marker ending before it starts
    Then the request is rejected as invalid
    When Maya joins from tab 1
    Then there are no edit markers
