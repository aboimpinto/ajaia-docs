Feature: Import a Word document as an editable draft
  Background:
    Given Maya opens her workspace
    And I choose "Import"

  Scenario: Edit, format and reopen the Word briefing
    When I select the Word briefing as "Trip briefing.docx"
    Then the file picker shows the "Word document" icon
    When I choose "Import document"
    Then the title is "Trip briefing"
    And the Word briefing has its headings, emphasis and lists
    When I change the platform and make it bold
    And I rename it to "Updated itinerary"
    And I return to the library
    Then "Updated itinerary" has the "Word document" icon in the list and recent cards
    And the preview of "Updated itinerary" contains "Lake walk in Zürich"
    When I open the preview of "Updated itinerary"
    Then the Word briefing has its headings, emphasis and lists
    And the new platform is saved in bold
    When I download the Word file
    Then the download is named "Updated itinerary.docx"
    When I reimport the downloaded file
    Then the Word briefing has its headings, emphasis and lists
    And the new platform is saved in bold

  Scenario: Share a dropped Word file with an editor
    When I drop the Word briefing as "Team.DOCX"
    And I choose "Import document"
    Then the title is "Team"
    When I give "Leo Park" editor access
    And I switch to "Leo Park"
    And I open "Team" from the list
    Then the editor shows the "Word document" icon
    When I replace the text with "Leo confirmed the train"
    And I switch to "Maya Chen"
    And I open "Team" from the list
    Then the body contains "Leo confirmed the train"
    When I download the Word file
    Then the download is named "Team.docx"

  Scenario Outline: Decline an unreadable Word file without creating a document
    When I attempt to upload <file>
    Then the import error mentions "<message>"
    When I choose "Cancel"
    Then the original document count is unchanged

    Examples:
      | file                     | message |
      | a damaged Word document  | .docx   |
      | an oversized Word file   | 5 MB    |
