using System.IO.Compression;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Reqnroll;

namespace Integration;

[Binding]
public sealed class DocumentSteps : IDisposable
{
    const string Docs = "/api/documents";
    HttpClient browser = IntegrationHost.Browser();
    string path = "";
    int version = 1;
    JsonElement document;
    HttpResponseMessage response = null!;
    string[] originalIds = [];
    HttpResponseMessage[] saves = [];

    public void Dispose() => browser.Dispose();

    HttpClient As(string name)
    {
        browser.DefaultRequestHeaders.Remove("X-Profile");
        browser.DefaultRequestHeaders.Add("X-Profile", name switch
        {
            "Maya" => "1",
            "Leo" => "2",
            _ => throw new ArgumentException(name)
        });
        return browser;
    }

    object Draft(string title) => new
    {
        title,
        version,
        content = new
        {
            type = "doc",
            content = new[] { new { type = "paragraph", content = new[] {
                new { type = "text", text = "Lunch", marks = new[] { new { type = "bold" } } }
            } } }
        }
    };

    async Task<string[]> List(string name) =>
        (await As(name).GetFromJsonAsync<JsonElement>(Docs)).EnumerateArray()
            .Select(doc => Docs + "/" + doc.GetProperty("id").GetString()).ToArray();

    [Given("Maya is in her workspace")]
    [When("Maya reopens the workspace")]
    public async Task Start()
    {
        (await browser.PostAsync("/api/session", null)).EnsureSuccessStatusCode();
        originalIds = await List("Maya");
    }

    [Given("Maya owns a document named {string}")]
    public async Task Create(string title)
    {
        await Start();
        response = await As("Maya").PostAsJsonAsync(Docs, Draft(title));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        path = response.Headers.Location!.ToString();
    }

    [When("Maya requests a new {string} file with a blank {word} body")]
    public async Task NewFile(string fileType, string body)
    {
        object content = body switch
        {
            "Markdown" => new { type = "markdown", text = "" },
            "rich" => new { type = "doc", content = new[] { new { type = "paragraph" } } },
            _ => throw new ArgumentException(body)
        };
        response = await As("Maya").PostAsJsonAsync(Docs, new { title = "Untitled document", fileType, content });
    }

    [Then("the blank document is created")]
    public void BlankCreated()
    {
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        path = response.Headers.Location!.ToString();
    }

    readonly Guid[] tabs = [Guid.NewGuid(), Guid.NewGuid(), Guid.NewGuid()];
    string PresencePath(int tab) => $"{path}/presence/{tabs[tab - 1]}";

    [When("{word} joins from tab {int}")]
    public async Task Join(string name, int tab)
    {
        response = await As(name).PutAsync(PresencePath(tab), null);
        response.EnsureSuccessStatusCode();
    }

    [When("{word} leaves tab {int}")]
    public async Task Leave(string name, int tab) =>
        (await As(name).DeleteAsync(PresencePath(tab))).EnsureSuccessStatusCode();

    [Then("the active roles are {string}")]
    public async Task ActiveRoles(string expected)
    {
        Assert.Equal(version.ToString(), response.Headers.GetValues("X-Document-Version").Single());
        var active = JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsStringAsync());
        Assert.Equal(expected.Split(','), active.EnumerateArray().Select(p => p.GetProperty("role").GetString()));
    }

    [When("{word} reports editing position {int} on version {int} from tab {int}")]
    public async Task Editing(string name, int position, int revision, int tab)
    {
        response = await As(name).PutAsJsonAsync(PresencePath(tab), new { version = revision, position });
        response.EnsureSuccessStatusCode();
    }

    [When("Maya sends a marker ending before it starts")]
    public async Task InvalidRange() =>
        response = await As("Maya").PutAsJsonAsync(PresencePath(1), new { version, position = 4, end = 2 });

    [Then("the only marker is at position {int} on version {int}")]
    public async Task EditAt(int position, int revision)
    {
        var active = JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsStringAsync());
        var person = Assert.Single(active.EnumerateArray(), v => v.GetProperty("edit").ValueKind != JsonValueKind.Null);
        var edit = person.GetProperty("edit");
        Assert.Equal(position, edit.GetProperty("position").GetInt32());
        Assert.Equal(revision, edit.GetProperty("version").GetInt32());
        Assert.InRange(person.GetProperty("remainingMs").GetInt32(), 1, 7000);
    }

    [Then("there are no edit markers")]
    public async Task NoEditMarkers()
    {
        var active = JsonSerializer.Deserialize<JsonElement>(await response.Content.ReadAsStringAsync());
        Assert.All(active.EnumerateArray(), person => Assert.Equal(JsonValueKind.Null, person.GetProperty("edit").ValueKind));
    }

    [Then("{word} cannot see who is present")]
    public async Task NoPresence(string name) =>
        Assert.Equal(HttpStatusCode.NotFound, (await As(name).PutAsync(PresencePath(1), null)).StatusCode);

    [Then("the last saved time and version have not changed")]
    public async Task UnchangedVersion()
    {
        var before = document;
        await Open("Maya");
        Assert.Equal(before.GetProperty("updatedAt").GetDateTime(), document.GetProperty("updatedAt").GetDateTime());
        Assert.Equal(before.GetProperty("version").GetInt32(), version);
    }

    [When("Maya starts a separate browser session")]
    public async Task Separate()
    {
        browser.Dispose();
        browser = IntegrationHost.Browser();
        await Start();
    }

    [When("Maya gives Leo {word} access")]
    public async Task Grant(string role) =>
        (await As("Maya").PutAsJsonAsync(path + "/access/2", new { role })).EnsureSuccessStatusCode();

    [When("Maya revokes Leo's access")]
    public Task Revoke() => Grant("none");

    [Then("Leo can find the document in his list")]
    public async Task Visible() => Assert.Contains(path, await List("Leo"));

    [Then("Leo cannot find the document in his list")]
    public async Task Hidden() => Assert.DoesNotContain(path, await List("Leo"));

    [Then("{word} cannot open the document directly")]
    public async Task CannotRead(string name) =>
        Assert.Equal(HttpStatusCode.NotFound, (await As(name).GetAsync(path)).StatusCode);

    [Then("{word} cannot save changes directly")]
    public async Task CannotSave(string name) =>
        Assert.Equal(HttpStatusCode.NotFound, (await As(name).PutAsJsonAsync(path, Draft("Overwrite"))).StatusCode);

    [Then("Leo is forbidden to edit")]
    public async Task NoEdit() =>
        Assert.Equal(HttpStatusCode.Forbidden, (await As("Leo").PutAsJsonAsync(path, Draft("Edit"))).StatusCode);

    [Then("Leo is forbidden to change sharing")]
    public async Task NoGrant() => Assert.Equal(HttpStatusCode.Forbidden,
        (await As("Leo").PutAsJsonAsync(path + "/access/2", new { role = "editor" })).StatusCode);

    [Then("Leo is forbidden to delete")]
    public async Task NoDelete() => Assert.Equal(HttpStatusCode.Forbidden,
        (await As("Leo").DeleteAsync(path + "?version=" + version)).StatusCode);

    [When("{word} opens the document")]
    public async Task Open(string name)
    {
        document = await As(name).GetFromJsonAsync<JsonElement>(path);
        version = document.GetProperty("version").GetInt32();
    }

    [Then("{word} can read {string}")]
    public async Task Read(string name, string title)
    {
        await Open(name);
        Assert.Equal(title, document.GetProperty("title").GetString());
    }

    [When("{word} renames the document to {string}")]
    public async Task Rename(string name, string title)
    {
        (await As(name).PutAsJsonAsync(path, Draft(title))).EnsureSuccessStatusCode();
        version++;
    }

    JsonElement Paragraph(int i) => document.GetProperty("content").GetProperty("content")[i].GetProperty("content")[0];

    [Then("the saved paragraph contains bold text {string}")]
    public void Bold(string value)
    {
        Assert.Equal(value, Paragraph(0).GetProperty("text").GetString());
        Assert.Equal("bold", Paragraph(0).GetProperty("marks")[0].GetProperty("type").GetString());
    }

    [When("two tabs save different titles simultaneously")]
    public async Task ConcurrentSaves()
    {
        var client = As("Maya");
        saves = await Task.WhenAll(client.PutAsJsonAsync(path, Draft("First")), client.PutAsJsonAsync(path, Draft("Second")));
    }

    [Then("exactly one save succeeds and the other reports a conflict")]
    public void OneWinner()
    {
        Assert.Single(saves, r => r.StatusCode == HttpStatusCode.OK);
        Assert.Single(saves, r => r.StatusCode == HttpStatusCode.Conflict);
    }

    [Then("the winning title is persisted")]
    public Task Winner() => Read("Maya", saves[0].IsSuccessStatusCode ? "First" : "Second");

    [Then("a stale delete is rejected")]
    public async Task StaleDelete() => Assert.Equal(HttpStatusCode.Conflict,
        (await As("Maya").DeleteAsync(path + "?version=1")).StatusCode);

    [Then("Maya can delete the latest version")]
    public async Task Delete()
    {
        Assert.Equal(HttpStatusCode.NoContent, (await As("Maya").DeleteAsync(path + "?version=" + version)).StatusCode);
        await CannotRead("Maya");
    }

    [When("Maya tries to save a blank title")]
    public async Task Blank() => response = await As("Maya").PutAsJsonAsync(path, Draft("  "));

    [When("Maya tries to save a script node")]
    public async Task InvalidNode() => response = await As("Maya").PutAsJsonAsync(path, new
    {
        version,
        title = "Unsafe",
        content = new { type = "doc", content = new[] { new { type = "script" } } }
    });

    [Then("the request is rejected as invalid")]
    public void Rejected() => Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

    async Task Upload(string filename, byte[] bytes)
    {
        using var form = new MultipartFormDataContent();
        form.Add(new ByteArrayContent(bytes), "file", filename);
        response = await As("Maya").PostAsync(Docs + "/import", form);
    }

    [When("Maya uploads {string} containing two lines")]
    public async Task Text(string filename)
    {
        await Upload(filename, Encoding.UTF8.GetBytes("Olá\r\n<strong>text</strong>"));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        path = response.Headers.Location!.ToString();
    }

    [When("Maya imports {string} with Markdown {string}")]
    public async Task Markdown(string filename, string text)
    {
        await Upload(filename, Encoding.UTF8.GetBytes(text));
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        path = response.Headers.Location!.ToString();
    }

    [When("{word} saves Markdown {string}")]
    public async Task SaveMarkdown(string name, string text)
    {
        response = await As(name).PutAsJsonAsync(path, new {
            version, title = "Route", content = new { type = "markdown", text }
        });
        response.EnsureSuccessStatusCode();
    }

    [When("Maya tries to replace the Markdown with a rich text document")]
    public async Task ReplaceFormat() => response = await As("Maya").PutAsJsonAsync(path, Draft("Route"));

    [Then("{word} reads the Markdown source {string}")]
    public async Task Source(string name, string source)
    {
        await Open(name);
        var content = document.GetProperty("content");
        Assert.Equal("markdown", content.GetProperty("type").GetString());
        Assert.Equal(source, content.GetProperty("text").GetString());
    }

    [When("Maya uploads binary Markdown")]
    public Task BinaryMarkdown() => Upload("trip.md", [65, 0, 66]);

    [Then("the listed and opened file type is {string}")]
    public async Task FileType(string expected)
    {
        Assert.Equal(expected, document.GetProperty("fileType").GetString());
        var list = await As("Maya").GetFromJsonAsync<JsonElement>(Docs);
        var entry = list.EnumerateArray().Single(d => Docs + "/" + d.GetProperty("id").GetString() == path);
        Assert.Equal(expected, entry.GetProperty("fileType").GetString());
    }

    [Then("the two lines are preserved as plain text paragraphs")]
    public void Lines()
    {
        Assert.Equal("Olá", Paragraph(0).GetProperty("text").GetString());
        Assert.Equal("<strong>text</strong>", Paragraph(1).GetProperty("text").GetString());
        Assert.False(Paragraph(1).TryGetProperty("marks", out _));
    }

    [When(@"^Maya uploads a file with (.*)$")]
    public Task BadFile(string problem) => Upload(problem == "a .doc extension" ? "A.doc" : "A.txt", problem switch
    {
        "no content" => [],
        "invalid UTF-8" => [255, 255],
        "embedded null bytes" => [65, 0, 66],
        "over 100 KB" => Encoding.UTF8.GetBytes(new string('a', 102401)),
        "over 4000 lines" => Encoding.UTF8.GetBytes("a" + new string('\n', 4000)),
        "a .doc extension" => [65],
        _ => throw new ArgumentException(problem)
    });

    static byte[] WordFile(Action<ZipArchive> update)
    {
        using var bytes = new MemoryStream();
        bytes.Write(File.ReadAllBytes(Path.Combine(AppContext.BaseDirectory, "Trip briefing.docx")));
        using (var zip = new ZipArchive(bytes, ZipArchiveMode.Update, leaveOpen: true)) update(zip);
        return bytes.ToArray();
    }

    [When("Maya uploads the Word briefing with extra media")]
    public async Task ImportWord()
    {
        var file = WordFile(zip =>
        {
            using var media = zip.CreateEntry("word/media/sample.bin", CompressionLevel.NoCompression).Open();
            media.Write(new byte[1_200_000]);
        });
        Assert.True(file.Length > 1024 * 1024);
        await Upload("Briefing.DOCX", file);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        path = response.Headers.Location!.ToString();
    }

    [Then("the briefing contains editable headings, text and lists")]
    public void CheckWord()
    {
        var tree = document.GetProperty("content");
        Assert.Equal("doc", tree.GetProperty("type").GetString());
        var types = tree.GetProperty("content").EnumerateArray().Select(x => x.GetProperty("type").GetString());
        Assert.Contains("heading", types);
        Assert.Contains("bulletList", types);
        Assert.Contains("orderedList", types);
        Assert.Equal("Lake walk in Zürich", Paragraph(0).GetProperty("text").GetString());
    }

    [When(@"^Maya uploads a Word document with (.*)$")]
    public Task BadWord(string problem)
    {
        if (problem == "over 5 MB") return Upload("Plan.docx", new byte[5 * 1024 * 1024 + 1]);
        return Upload("Plan.docx", WordFile(zip =>
        {
            zip.GetEntry("word/document.xml")!.Delete();
            if (problem == "missing document body") return;
            using var writer = new StreamWriter(zip.CreateEntry("word/document.xml").Open());
            writer.Write("""<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>""");
            writer.Write(problem switch
            {
                "malformed XML" => "<w:p>",
                "no editable text" => "<w:p/>",
                "over 100000 characters" => $"<w:p><w:r><w:t>{new string('x', 100001)}</w:t></w:r></w:p>",
                "over 4000 paragraphs" => string.Concat(Enumerable.Repeat("<w:p/>", 4001)),
                "oversized document XML" => new string(' ', 4_000_001),
                _ => throw new ArgumentException(problem)
            });
            writer.Write("</w:body></w:document>");
        }));
    }

    static readonly string LongText = new string('a', 639) + "🚂 end of the document";

    [When("Maya imports Markdown with a long opening paragraph")]
    public Task LongMarkdown() => Markdown("Journey.md", LongText);

    [Then("Maya receives previews for only the first three documents")]
    public async Task Recent()
    {
        var list = await As("Maya").GetFromJsonAsync<JsonElement>(Docs);
        Assert.True(list.GetArrayLength() > 3);
        document = list[0];
        Assert.Equal("Journey", document.GetProperty("title").GetString());
        int index = 0;
        foreach (var item in list.EnumerateArray())
        {
            Assert.Equal(index++ < 3, item.GetProperty("preview").ValueKind == JsonValueKind.Object);
            Assert.False(item.TryGetProperty("content", out _));
        }
    }

    [Then("the opening paragraph is shortened without splitting an emoji")]
    public void Shortened() =>
        Assert.Equal(new string('a', 639), document.GetProperty("preview").GetProperty("text").GetString());

    [Then("the full document still has its complete text")]
    public Task FullText() => Source("Maya", LongText);

    [Then("Leo sees a preview with bold text {string}")]
    public async Task FormattedPreview(string expected)
    {
        var list = await As("Leo").GetFromJsonAsync<JsonElement>(Docs);
        var entry = list.EnumerateArray().Single(d => Docs + "/" + d.GetProperty("id").GetString() == path);
        var text = entry.GetProperty("preview").GetProperty("content")[0].GetProperty("content")[0];
        Assert.Equal(expected, text.GetProperty("text").GetString());
        Assert.Equal("bold", text.GetProperty("marks")[0].GetProperty("type").GetString());
    }

    [Then("the document list is unchanged")]
    public async Task Unchanged() => Assert.Equal(originalIds, await List("Maya"));
}
