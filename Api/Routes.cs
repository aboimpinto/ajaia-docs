using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Http.Features;

namespace Ajaia;

record Draft(string? Title, JsonElement Content, int Version = 0, string? FileType = null);
record Permission(string? Role);
record Favorite(bool Starred);

static class Routes
{
    const string Cookie = "ajaia-demo";
    static async Task<IResult> Import(HttpContext http, DocsDb db)
    {
        const string choose = "Choose one .txt, .md or .docx file.";
        if (!http.Request.HasFormContentType) return Error(choose);
        // Leave the smaller global request limit in place for ordinary saves.
        var limit = http.Features.Get<IHttpMaxRequestBodySizeFeature>();
        if (limit is { IsReadOnly: false }) limit.MaxRequestBodySize = 6 * 1024 * 1024;
        IFormCollection form;
        try { form = await http.Request.ReadFormAsync(); }
        catch (InvalidDataException) { return Error(choose); }
        var file = form.Files.GetFile("file");
        var extension = Path.GetExtension(file?.FileName)?.ToLowerInvariant();
        if (file == null || form.Files.Count != 1 || extension is not (".txt" or ".md" or ".docx"))
            return Error(choose);
        if (file.Length == 0) return Error("Choose a non-empty file.");
        var title = Path.GetFileNameWithoutExtension(file.FileName);
        if (extension == ".docx")
        {
            if (file.Length > 5 * 1024 * 1024) return Error("Choose a Word file up to 5 MB.");
            using var input = new MemoryStream();
            await file.CopyToAsync(input);
            input.Position = 0;
            JsonElement body;
            try { body = WordImport.Read(input); }
            catch (WordImport.ImportException e) { return Error(e.Message); }
            catch (Exception e) when (e is InvalidDataException or IOException or System.Xml.XmlException)
            {
                return Error("Cannot read this .docx file. Save an unencrypted Word document and try again.");
            }
            return await Create(http, db, new Draft(title, body, FileType: "docx"));
        }
        if (file.Length > 102400) return Error("Choose a text or Markdown file up to 100 KB.");
        using var buffer = new MemoryStream();
        await file.CopyToAsync(buffer);
        string text;
        try { text = new System.Text.UTF8Encoding(false, true).GetString(buffer.ToArray()).TrimStart('\uFEFF'); }
        catch (System.Text.DecoderFallbackException) { return Error("Save the file as UTF-8 text, then try again."); }
        if (string.IsNullOrWhiteSpace(text) || HasBinaryData(text))
            return Error("This file appears empty or contains binary data.");
        var lines = text.ReplaceLineEndings("\n").Split('\n');
        if (lines.Length > 4000) return Error("Choose a file with at most 4,000 lines.");
        if (extension == ".md")
        {
            var markdown = JsonSerializer.SerializeToElement(new { type = "markdown", text });
            return await Create(http, db, new Draft(title, markdown));
        }
        var content = JsonSerializer.SerializeToElement(new
        {
            type = "doc",
            content = lines.Select(line => new
            {
                type = "paragraph",
                content = line.Length == 0 ? [] : new[] { new { type = "text", text = line } }
            })
        });
        return await Create(http, db, new Draft(title, content, FileType: "txt"));
    }
    static IResult Error(string message, int status = 400) => Results.Json(new { message }, statusCode: status);
    static IResult Denied() => Error("You don’t have permission to make that change.", 403);
    static IResult Missing() => Error("Document not found or access removed.", 404);
    static IResult Conflict() => Error("There’s a newer version of this document.", 409);

    public static void MapDocs(this WebApplication app)
    {
        app.Use(async (context, next) =>
        {
            context.Response.Headers.CacheControl = "no-store";
            await next();
        });
        app.MapPost("/api/session", StartSession);
        var docs = app.MapGroup("/api/documents");
        docs.AddEndpointFilter(async (ctx, next) =>
        {
            var http = ctx.HttpContext;
            if (!Guid.TryParse(http.Request.Cookies[Cookie], out var workspace) ||
                !int.TryParse(http.Request.Headers["X-Profile"], out var user) || user is < 1 or > 3)
                return Error("Reopen the workspace to continue.", 401);
            var db = http.RequestServices.GetRequiredService<DocsDb>();
            if (!await db.Workspaces.AnyAsync(w => w.Id == workspace)) return Error("Workspace expired.", 401);
            http.Items["actor"] = new Actor(workspace, user);
            try { return await next(ctx); }
            catch (DbUpdateConcurrencyException) { return Conflict(); }
        });
        docs.MapGet("/", List);
        docs.MapPost("/", Create);
        docs.MapPost("/import", Import);
        docs.MapGet("/{id:guid}", Read);
        docs.MapPut("/{id:guid}/presence/{tab:guid}", Visit);
        docs.MapDelete("/{id:guid}/presence/{tab:guid}", Leave);
        docs.MapPut("/{id:guid}", Save);
        docs.MapPut("/{id:guid}/access/{member:int}", Share);
        docs.MapPut("/{id:guid}/star", StarDocument);
        docs.MapDelete("/{id:guid}", Delete);
    }

    record Actor(Guid Workspace, int User);
    static Actor Current(HttpContext context) => (Actor)context.Items["actor"]!;

    static async Task<IResult> StartSession(HttpContext http, DocsDb db)
    {
        if (http.Request.Headers["X-Demo"] != "start") return Denied();
        if (!Guid.TryParse(http.Request.Cookies[Cookie], out var id) ||
            !await db.Workspaces.AnyAsync(w => w.Id == id))
        {
            var workspace = new Workspace();
            db.Workspaces.Add(workspace);
            db.Documents.AddRange(Samples.Create(workspace.Id));
            await db.SaveChangesAsync();
            http.Response.Cookies.Append(Cookie, workspace.Id.ToString(), new CookieOptions
            {
                HttpOnly = true,
                SameSite = SameSiteMode.Strict,
                Path = "/",
                Secure = http.Request.IsHttps || http.Request.Headers["X-Forwarded-Proto"] == "https",
                MaxAge = TimeSpan.FromDays(30)
            });
        }
        return Results.Ok(await db.Members.OrderBy(m => m.Id).ToListAsync());
    }

    static async Task<IResult> List(HttpContext http, DocsDb db)
    {
        var actor = Current(http);
        var readable = db.Documents.AsNoTracking()
            .Where(d => d.WorkspaceId == actor.Workspace &&
                (d.OwnerId == actor.User || d.Grants.Any(g => g.MemberId == actor.User)))
            .OrderByDescending(d => d.UpdatedAt).ThenBy(d => d.Id);
        var recent = readable.Take(3).Select(d => d.Id);
        return Results.Ok(await readable.Select(d => new
            {
                d.Id,
                d.Title,
                Preview = DocumentPreview.Extract(recent.Contains(d.Id) ? d.Content : null),
                d.FileType,
                d.OwnerId,
                d.UpdatedAt,
                d.Version,
                Starred = d.Stars.Any(s => s.MemberId == actor.User),
                Grants = d.Grants.Select(g => new { g.MemberId, g.Role })
            }).ToListAsync());
    }

    static bool HasBinaryData(string text) =>
        text.Any(c => char.IsControl(c) && c is not ('\t' or '\r' or '\n'));

    static bool IsMarkdown(JsonElement content) =>
        content.ValueKind == JsonValueKind.Object &&
        content.TryGetProperty("type", out var type) && type.ValueKind == JsonValueKind.String &&
        type.ValueEquals("markdown");

    static IResult? Validate(Draft draft)
    {
        if (string.IsNullOrWhiteSpace(draft.Title) || draft.Title.Length > 120 || draft.Title.Any(char.IsControl))
            return Error("Enter a title between 1 and 120 characters.");
        if (IsMarkdown(draft.Content))
        {
            if (draft.Content.EnumerateObject().Count() != 2 ||
                !draft.Content.TryGetProperty("text", out var text) || text.ValueKind != JsonValueKind.String ||
                HasBinaryData(text.GetString()!))
                return Error("Invalid Markdown content.");
            return null;
        }
        if (!RichText.Valid(draft.Content)) return Error("Unsupported or very complex document formatting.");
        return null;
    }

    static async Task<IResult> Create(HttpContext http, DocsDb db, Draft draft)
    {
        if (Validate(draft) is { } error) return error;
        var fileType = draft.FileType ?? (IsMarkdown(draft.Content) ? "md" : "doc");
        if (fileType is not ("md" or "txt" or "docx" or "doc") ||
            (fileType == "md") != IsMarkdown(draft.Content))
            return Error("Choose a supported file type that matches the document content.");
        var actor = Current(http);
        var count = await db.Documents.CountAsync(d => d.WorkspaceId == actor.Workspace);
        if (count >= 100) return Error("This demo holds up to 100 documents. Delete one to make room.");
        var doc = new Document
        {
            OwnerId = actor.User,
            WorkspaceId = actor.Workspace,
            Cover = count % 6,
            FileType = fileType,
            Title = draft.Title!.Trim(),
            Content = draft.Content.GetRawText()
        };
        db.Documents.Add(doc);
        await db.SaveChangesAsync();
        return Results.Created($"/api/documents/{doc.Id}", new { doc.Id });
    }

    static async Task<IResult> Read(HttpContext http, DocsDb db, Guid id)
    {
        var actor = Current(http);
        var doc = await db.Documents.AsNoTracking().Include(d => d.Grants).Include(d => d.Stars)
            .AsSplitQuery().SingleOrDefaultAsync(d => d.Id == id && d.WorkspaceId == actor.Workspace);
        if (doc?.Role(actor.User) == null) return Missing();
        return Results.Ok(new
        {
            doc.Id,
            doc.Title,
            doc.OwnerId,
            doc.FileType,
            doc.Version,
            doc.UpdatedAt,
            Content = JsonSerializer.Deserialize<JsonElement>(doc.Content),
            Starred = doc.Stars.Any(s => s.MemberId == actor.User),
            Grants = doc.Grants.Select(g => new { g.MemberId, g.Role })
        });
    }

    static async Task<IResult> Visit(HttpContext http, DocsDb db, DocumentPresence presence, Guid id, Guid tab, EditLocation? edit)
    {
        var actor = Current(http);
        if (edit is { Position: < 0 or > 1000000 } or { Version: < 1 } or { End: > 1000000 } ||
            (edit?.End is int end && (edit.Position == 0 || end <= edit.Position)) ||
            edit?.StartAnchor?.Valid() == false || edit?.EndAnchor?.Valid() == false)
            return Error("Invalid edit location.");
        // Read the current grants and version without fetching or modifying the document body.
        var doc = await db.Documents.AsNoTracking()
            .Where(d => d.Id == id && d.WorkspaceId == actor.Workspace)
            .Select(d => new { d.OwnerId, d.Version, Grants = d.Grants.Select(g => new { g.MemberId, g.Role }).ToArray() })
            .SingleOrDefaultAsync();
        if (doc == null) return Missing();
        var roles = doc.Grants.ToDictionary(g => g.MemberId, g => g.Role);
        roles[doc.OwnerId] = "owner";
        if (!roles.ContainsKey(actor.User)) return Missing();
        http.Response.Headers["X-Document-Version"] = doc.Version.ToString();
        var active = presence.Visit(actor.Workspace, id, actor.User, tab, roles, doc.Version, edit);
        return Results.Ok(active);
    }

    static IResult Leave(HttpContext http, DocumentPresence presence, Guid id, Guid tab)
    {
        // Only this profile's own tab can be removed. Never expose whether a document exists.
        var actor = Current(http);
        presence.Leave(actor.Workspace, id, actor.User, tab);
        return Results.NoContent();
    }

    // Lock this document before reading grants so a revoke and a save have a definite order.
    // The version also protects against stale tabs after an earlier lock was released.
    static async Task<IResult> Change(HttpContext http, DocsDb db, Guid id,
        Func<Document, int, string, IResult> change)
    {
        var actor = Current(http);
        await using var tx = await db.Database.BeginTransactionAsync();
        var doc = await db.Documents.FromSql($"""
            SELECT * FROM "Documents" WHERE "Id" = {id} AND "WorkspaceId" = {actor.Workspace} FOR UPDATE
            """).SingleOrDefaultAsync();
        if (doc == null) return Missing();
        await db.Entry(doc).Collection(d => d.Grants).LoadAsync();
        if (doc.Role(actor.User) is not string role) return Missing();
        await db.Entry(doc).Collection(d => d.Stars).LoadAsync();
        var result = change(doc, actor.User, role);
        await db.SaveChangesAsync();
        await tx.CommitAsync();
        return result;
    }

    static Task<IResult> Save(HttpContext http, DocsDb db, Guid id, Draft draft) =>
        Change(http, db, id, (doc, _, role) =>
        {
            if (role is not ("editor" or "owner")) return Denied();
            if (draft.Version != doc.Version) return Conflict();
            if (Validate(draft) is { } error) return error;
            if ((doc.FileType == "md") != IsMarkdown(draft.Content))
                return Error("A save must keep the original document format.");
            doc.Title = draft.Title!.Trim();
            doc.Content = draft.Content.GetRawText();
            doc.UpdatedAt = DateTime.UtcNow;
            doc.Version++;
            return Results.Ok(new { doc.Version, doc.UpdatedAt });
        });

    static Task<IResult> Share(HttpContext http, DocsDb db, Guid id, int member, Permission permission) =>
        Change(http, db, id, (doc, _, role) =>
        {
            if (role != "owner") return Denied();
            if (member is < 1 or > 3 || member == doc.OwnerId ||
                permission.Role is not ("editor" or "viewer" or "none")) return Error("Invalid member or role.");
            var grant = doc.Grants.SingleOrDefault(g => g.MemberId == member);
            if (permission.Role == "none")
            {
                if (grant != null) doc.Grants.Remove(grant);
                doc.Stars.RemoveAll(s => s.MemberId == member);
            }
            else if (grant != null) grant.Role = permission.Role;
            else doc.Grants.Add(new Grant { MemberId = member, Role = permission.Role });
            return Results.Ok(doc.Grants.Select(g => new { g.MemberId, g.Role }).ToArray());
        });

    static Task<IResult> StarDocument(HttpContext http, DocsDb db, Guid id, Favorite favorite) =>
        Change(http, db, id, (doc, user, _) =>
        {
            if (!favorite.Starred) doc.Stars.RemoveAll(s => s.MemberId == user);
            else if (doc.Stars.All(s => s.MemberId != user)) doc.Stars.Add(new Star { MemberId = user });
            return Results.NoContent();
        });

    static Task<IResult> Delete(HttpContext http, DocsDb db, Guid id, int version) =>
        Change(http, db, id, (doc, _, role) =>
        {
            if (role != "owner") return Denied();
            if (doc.Version != version) return Conflict();
            db.Documents.Remove(doc);
            return Results.NoContent();
        });
}
