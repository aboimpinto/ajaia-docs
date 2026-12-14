using System.Text.Json;

namespace Ajaia;

// Keep this allowlist aligned with the enabled Tiptap extensions. Never store HTML.
static class RichText
{
    public static bool Valid(JsonElement root)
    {
        if (root.ValueKind != JsonValueKind.Object || TypeOf(root) != "doc") return false;
        int nodes = 0;
        return Visit(root, 0);

        bool Visit(JsonElement node, int depth)
        {
            if (depth > 24 || ++nodes > 15000 || node.ValueKind != JsonValueKind.Object) return false;
            string? type = TypeOf(node);
            if (node.EnumerateObject().Any(p => p.Name is not ("type" or "content" or "attrs" or "text" or "marks")))
                return false;
            if (node.TryGetProperty("marks", out var marks))
            {
                if (type is not ("text" or "hardBreak") || marks.ValueKind != JsonValueKind.Array) return false;
                var seen = new HashSet<string>();
                foreach (var mark in marks.EnumerateArray())
                {
                    if (TypeOf(mark) is not ("bold" or "italic" or "underline" or "strike") ||
                        mark.EnumerateObject().Count() != 1 || !seen.Add(TypeOf(mark)!)) return false;
                }
            }
            var hasAttrs = node.TryGetProperty("attrs", out var attrs);
            if (type == "heading")
            {
                if (!hasAttrs || attrs.ValueKind != JsonValueKind.Object || attrs.EnumerateObject().Count() != 1 ||
                    !attrs.TryGetProperty("level", out var level) || level.ValueKind != JsonValueKind.Number ||
                    !level.TryGetInt32(out var size) || size is < 1 or > 3) return false;
            }
            else if (hasAttrs)
            {
                if (type != "orderedList" || attrs.ValueKind != JsonValueKind.Object) return false;
                foreach (var attr in attrs.EnumerateObject())
                {
                    if (attr.Name == "start" && attr.Value.ValueKind == JsonValueKind.Number && attr.Value.TryGetInt32(out _)) continue;
                    if (attr.Name == "type" && (attr.Value.ValueKind == JsonValueKind.Null ||
                        attr.Value.ValueKind == JsonValueKind.String && attr.Value.GetString() is "1" or "i" or "I" or "a" or "A")) continue;
                    return false;
                }
            }

            bool children = node.TryGetProperty("content", out var content);
            if (type == "text") return !children && node.TryGetProperty("text", out var text) &&
                text.ValueKind == JsonValueKind.String && text.GetString() is { Length: > 0 } s && !s.Contains('\0');
            if (node.TryGetProperty("text", out _)) return false;
            if (type == "hardBreak") return !children;
            if (!children) return type is "paragraph" or "heading";
            if (content.ValueKind != JsonValueKind.Array) return false;
            int index = 0;
            foreach (var child in content.EnumerateArray())
            {
                var kind = TypeOf(child);
                bool allowed = type switch
                {
                    "paragraph" or "heading" => kind is "text" or "hardBreak",
                    "bulletList" or "orderedList" => kind == "listItem",
                    "listItem" when index == 0 => kind == "paragraph",
                    "doc" or "listItem" or "blockquote" => kind is "paragraph" or "heading" or "bulletList" or "orderedList" or "blockquote",
                    _ => false
                };
                if (!allowed || !Visit(child, depth + 1)) return false;
                index++;
            }
            return index > 0 || type is "paragraph" or "heading";
        }
    }

    private static string? TypeOf(JsonElement value) =>
        value.ValueKind == JsonValueKind.Object && value.TryGetProperty("type", out var type) &&
        type.ValueKind == JsonValueKind.String ? type.GetString() : null;
}
