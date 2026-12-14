using System.IO.Compression;
using System.Text.Json;
using System.Xml;
using System.Xml.Linq;

namespace Ajaia;

// Read just the WordprocessingML parts needed by the editor. No file extraction,
// HTML conversion, embedded objects, network requests or external relationships.
static class WordImport
{
    public sealed class ImportException(string message) : Exception(message);

    static XElement? Part(ZipArchive archive, string path, int limit)
    {
        var entry = archive.GetEntry(path);
        if (entry is null) return null;
        if (entry.Length > limit) throw new ImportException("This .docx file is too complex. Try a shorter document.");
        using var stream = entry.Open();
        using var reader = XmlReader.Create(stream, new XmlReaderSettings
        {
            DtdProcessing = DtdProcessing.Prohibit,
            XmlResolver = null,
            MaxCharactersInDocument = limit
        });
        return XElement.Load(reader, LoadOptions.PreserveWhitespace);
    }

    public static JsonElement Read(Stream stream)
    {
        using var archive = new ZipArchive(stream, ZipArchiveMode.Read);
        var types = Part(archive, "[Content_Types].xml", 256_000);
        if (types is null || !types.Elements().Any(e =>
            (string?)e.Attribute("PartName") == "/word/document.xml" &&
            (string?)e.Attribute("ContentType") == "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"))
            throw new InvalidDataException();

        var document = Part(archive, "word/document.xml", 4_000_000) ?? throw new InvalidDataException();
        var w = document.Name.Namespace;
        if (document.Name.LocalName != "document" || w.NamespaceName is not
            ("http://schemas.openxmlformats.org/wordprocessingml/2006/main" or "http://purl.oclc.org/ooxml/wordprocessingml/main"))
            throw new InvalidDataException();
        var body = document.Element(w + "body") ?? throw new InvalidDataException();
        var styles = new Dictionary<string, XElement>();
        foreach (var style in Part(archive, "word/styles.xml", 2_000_000)?.Elements(w + "style") ?? [])
            if ((string?)style.Attribute(w + "styleId") is string key) styles[key] = style;
        var numbering = ListTypes(Part(archive, "word/numbering.xml", 1_000_000), w);

        var blocks = new List<object>();
        var items = new List<object>();
        string? lastList = null;
        int paragraphs = 0, characters = 0, runs = 0;
        bool hasText = false;
        // Table cells become paragraphs in reading order. Skip removed text and drawings.
        foreach (var paragraph in body.Descendants(w + "p"))
        {
            if (paragraph.Ancestors(w + "del").Any() || paragraph.Ancestors(w + "txbxContent").Any()) continue;
            if (++paragraphs > 4000) throw new ImportException("Choose a .docx with at most 4,000 paragraphs.");
            var props = paragraph.Element(w + "pPr");
            var styleId = Value(props?.Element(w + "pStyle")) ?? "";
            styles.TryGetValue(styleId, out var style);
            var name = (Value(style?.Element(w + "name")) ?? styleId).Replace(" ", "").ToLowerInvariant();
            var styleProps = style?.Element(w + "pPr");
            var outline = Value(props?.Element(w + "outlineLvl") ?? styleProps?.Element(w + "outlineLvl"));
            var heading = name switch
            {
                "title" or "heading1" => 1,
                "heading2" => 2,
                "heading3" or "heading4" or "heading5" or "heading6" => 3,
                _ => outline switch { "0" => 1, "1" => 2, "2" => 3, _ => 0 }
            };
            var number = props?.Element(w + "numPr") ?? styleProps?.Element(w + "numPr");
            var id = Value(number?.Element(w + "numId"));
            var level = Value(number?.Element(w + "ilvl")) ?? "0";
            var list = id switch
            {
                "0" => null,
                null when name.StartsWith("listbullet") => "bulletList",
                null when name.StartsWith("listnumber") => "orderedList",
                null => null,
                _ => numbering.GetValueOrDefault((id, level), "orderedList")
            };

            var inline = ReadParagraph(paragraph);
            var paragraphNode = new { type = "paragraph", content = inline };
            if (list != null)
            {
                var group = $"{list}/{id}";
                if (group != lastList)
                {
                    items = [];
                    blocks.Add(new { type = list, content = items });
                }
                items.Add(new { type = "listItem", content = new[] { paragraphNode } });
                lastList = group;
            }
            else
            {
                lastList = null;
                if (heading > 0) blocks.Add(new { type = "heading", attrs = new { level = heading }, content = inline });
                else if (name == "quote") blocks.Add(new { type = "blockquote", content = new[] { paragraphNode } });
                else blocks.Add(paragraphNode);
            }
        }
        if (!hasText) throw new ImportException("No editable text found in this .docx file.");
        var json = JsonSerializer.SerializeToUtf8Bytes(new { type = "doc", content = blocks });
        if (json.Length > 900_000) throw new ImportException("This .docx has too much formatting. Try a shorter document.");
        return JsonSerializer.Deserialize<JsonElement>(json);

        List<object> ReadParagraph(XElement paragraph)
        {
            var inline = new List<object>();
            foreach (var run in paragraph.Descendants(w + "r"))
            {
                if (++runs > 15000) throw new ImportException("This .docx has too much formatting. Try a shorter document.");
                if (run.Ancestors(w + "del").Any() || run.Ancestors(w + "p").First() != paragraph) continue;
                var format = run.Element(w + "rPr");
                var runStyle = Value(format?.Element(w + "rStyle"));
                var inherited = styles.GetValueOrDefault(runStyle ?? "")?.Element(w + "rPr");
                var marks = new List<object>();
                foreach (var (tag, mark) in MarkTypes)
                {
                    var flag = format?.Element(w + tag) ?? inherited?.Element(w + tag);
                    if (flag != null && Value(flag) is not ("0" or "false" or "off" or "none"))
                        marks.Add(new { type = mark });
                }
                foreach (var part in run.Elements())
                {
                    if (part.Name == w + "br" || part.Name == w + "cr")
                        inline.Add(new { type = "hardBreak" });
                    string text = part.Name == w + "t" ? part.Value : part.Name == w + "tab" ? "\t" : "";
                    if (text.Length == 0) continue;
                    characters += text.Length;
                    if (characters > 100_000) throw new ImportException("Choose a .docx with at most 100,000 characters.");
                    hasText |= !string.IsNullOrWhiteSpace(text);
                    inline.Add(new { type = "text", text, marks });
                }
            }
            return inline;
        }

        string? Value(XElement? element) => (string?)element?.Attribute(w + "val");
    }

    static readonly (string Tag, string Mark)[] MarkTypes =
        [("b", "bold"), ("i", "italic"), ("u", "underline"), ("strike", "strike")];

    static Dictionary<(string, string), string> ListTypes(XElement? numbering, XNamespace w)
    {
        var result = new Dictionary<(string, string), string>();
        if (numbering is null) return result;
        var formats = new Dictionary<(string, string), string>();
        foreach (var definition in numbering.Elements(w + "abstractNum"))
        {
            var key = (string?)definition.Attribute(w + "abstractNumId");
            if (key == null) continue;
            foreach (var level in definition.Elements(w + "lvl"))
                if ((string?)level.Attribute(w + "ilvl") is string index)
                    formats[(key, index)] = (string?)level.Element(w + "numFmt")?.Attribute(w + "val") == "bullet"
                        ? "bulletList" : "orderedList";
        }
        foreach (var num in numbering.Elements(w + "num"))
        {
            var id = (string?)num.Attribute(w + "numId");
            var key = (string?)num.Element(w + "abstractNumId")?.Attribute(w + "val");
            if (id == null || key == null) continue;
            for (int i = 0; i < 9; i++)
                if (formats.TryGetValue((key, i.ToString()), out var type)) result[(id, i.ToString())] = type;
        }
        return result;
    }
}
