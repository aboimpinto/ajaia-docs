using System.Text.Json;

namespace Ajaia;

static class Samples
{
    static object Text(string value) => new { type = "text", text = value };
    static object P(string value) => new { type = "paragraph", content = new[] { Text(value) } };
    static object H(string value) => new { type = "heading", attrs = new { level = 2 }, content = new[] { Text(value) } };
    static object List(params string[] items) => new
    {
        type = "bulletList",
        content = items.Select(item => new { type = "listItem", content = new[] { P(item) } })
    };

    public static IEnumerable<Document> Create(Guid workspace)
    {
        Document Sample(int owner, string title, int cover, int minutes, params object[] content) => new()
        {
            WorkspaceId = workspace,
            Title = title,
            OwnerId = owner,
            Cover = cover,
            UpdatedAt = DateTime.UtcNow.AddMinutes(-minutes),
            Content = JsonSerializer.Serialize(new { type = "doc", content })
        };

        var launch = Sample(1, "Product launch brief", 0, 8,
            P("This spring we’re opening the field guide to small teams. Our first release should help a group plan a trip together in a single afternoon."),
            H("What success looks like"),
            List("A new group can create an itinerary in under five minutes.", "Every traveler knows where to meet, even without a signal.", "Trip leaders spend less time answering repeat questions."),
            H("Launch sequence"),
            P("Start with the hiking clubs in our pilot. Leo will collect feedback after their first weekend away. We’ll use their notes to refine the public release."),
            H("Open question"), P("Should the printable itinerary include elevation profiles by default?"));
        launch.Grants.Add(new Grant { MemberId = 2, Role = "editor" });
        launch.Stars.Add(new Star { MemberId = 1 });
        yield return launch;

        var notes = Sample(2, "Design team sync", 1, 76);
        notes.FileType = "md";
        notes.Content = JsonSerializer.Serialize(new
        {
            type = "markdown",
            text = """
                Weekly review of the route builder and the new offline experience.

                ## Decisions

                - Keep distance and elevation visible on the map.
                - Use a single action to save a route offline.

                ## Follow-up

                Maya will test the prototype with three first-time hikers on Friday.
                """
        });
        notes.Grants.Add(new Grant { MemberId = 1, Role = "editor" });
        notes.Grants.Add(new Grant { MemberId = 3, Role = "viewer" });
        yield return notes;

        var research = Sample(1, "Research insights", 2, 189,
            P("We spoke to eight trip organizers about how they plan a weekend in the mountains."),
            P("Finding a meeting point"), P("Most groups start with a train station. The trailhead comes second."),
            P("Ideas to test"), P("Show the last train home."), P("Add a meeting point to the invitation."), P("Offer a printable route card."));
        research.FileType = "txt";
        research.Stars.Add(new Star { MemberId = 1 });
        yield return research;

        var guide = Sample(3, "Brand guidelines", 3, 1530,
            P("Our voice should feel like a friend who knows the trail. Use clear, concrete words and leave room for discovery."),
            H("Writing principles"), List("Lead with the next useful step.", "Pair distances with walking times.", "Check place names with local guides."));
        guide.Grants.Add(new Grant { MemberId = 1, Role = "viewer" });
        yield return guide;
        yield return Sample(1, "Quarterly roadmap", 4, 2950,
            H("April"), P("Launch the route builder with our pilot clubs."), H("May"), P("Test offline maps in the field."),
            H("June"), P("Release the public field guide."));
        yield return Sample(1, "Team offsite ideas", 5, 7300, P("A day out by the lake, with time to draw, walk and cook together."),
            H("Shortlist"), List("Morning ferry from Lucerne", "Sketch walk in Weggis", "Picnic beside the water"));
    }
}
