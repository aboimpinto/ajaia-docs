Feature: Choose a format before creating a blank document
  Background:
    Given Maya opens her workspace

  Scenario Outline: Create, share and download a new <type>
    When I choose "New document"
    And I select "<type>" from the format menu
    Then the title is "Untitled document"
    And the editor shows the "<type>" icon
    When I rename it to "Packing list"
    And I replace the text with "Café by the lake"
    And I apply "Bold" to the text
    And I refresh after saving
    Then "Café by the lake" is displayed as "Bold"
    When I give "Leo Park" editor access
    And I return to the library
    Then "Packing list" has the "<type>" icon in the list and recent cards
    When I switch to "Leo Park"
    And I open "Packing list" from the list
    Then the editor shows the "<type>" icon
    When I download the <format> file
    Then the download is named "Packing list.<extension>"
    When I reimport the downloaded file
    Then the editor shows the "<type>" icon
    And the downloaded text "Café by the lake" is <style>

    Examples:
      | type          | format     | extension | style |
      | Markdown      | Markdown   | md        | bold  |
      | Word document | Word       | docx      | bold  |
      | Plain text    | plain text | txt       | plain |

  Scenario: Dismissing the format menu leaves the workspace unchanged
    When I choose "New document"
    Then the format menu offers Markdown, Word and plain text with their extensions
    When I dismiss the format menu with Escape
    Then the new document button has focus
    When I reload the workspace
    Then the original document count is unchanged

  Scenario: Choose a Word document using the keyboard on a small screen
    When I use a phone-sized screen
    And I open the format menu using the keyboard
    Then the page fits the viewport
    When I select Word using the arrow keys
    Then the title is "Untitled document"
    And the page fits the viewport
    When I replace the text with "Platform eight"
    And I download the Word file
    Then the download is named "Untitled document.docx"
