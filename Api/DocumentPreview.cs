using System.Text.Json;
using System.Text.Json.Nodes;

namespace Ajaia;

static class DocumentPreview
{
    // Keep the start of the saved tree, including inline formatting. Limit both
    // text and nodes so empty paragraphs or deeply nested lists stay cheap.
    public static JsonObject? Extract(string? content)
    {
        if (content is null) return null;
        using var document = JsonDocument.Parse(content);
        int characters = 640, nodes = 64;
        return Copy(document.RootElement);

        JsonObject Copy(JsonElement node)
        {
            nodes--;
            var result = new JsonObject { ["type"] = node.GetProperty("type").GetString() };
            if (node.TryGetProperty("text", out var value))
            {
                var text = value.GetString()!;
                var length = Math.Min(characters, text.Length);
                if (length > 0 && char.IsHighSurrogate(text[length - 1])) length--;
                result["text"] = text[..length];
                characters = text.Length > length ? 0 : characters - length;
            }
            foreach (var key in new[] { "marks", "attrs" })
                if (node.TryGetProperty(key, out var property))
                    result[key] = JsonNode.Parse(property.GetRawText());
            if (node.TryGetProperty("content", out var children))
            {
                var items = new JsonArray();
                foreach (var child in children.EnumerateArray())
                {
                    if (characters == 0 || nodes == 0) break;
                    items.Add(Copy(child));
                }
                result["content"] = items;
            }
            return result;
        }
    }
}
