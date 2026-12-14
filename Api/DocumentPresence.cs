using Microsoft.Extensions.Caching.Memory;

namespace Ajaia;

// Zero denotes the title. Positive positions are offsets in a specific ProseMirror document.
// Markdown can lose whitespace between two views of the same revision.
record TextAnchor(int Block, int Offset)
{
    public bool Valid() => Block is >= 0 and <= 100000 && Offset is >= 0 and <= 1000000;
}
record EditLocation(int Version, int Position, int? End = null, TextAnchor? StartAnchor = null, TextAnchor? EndAnchor = null);
record Visitor(int MemberId, string Role, EditLocation? Edit, int RemainingMs);

sealed class DocumentPresence(IMemoryCache cache, TimeProvider clock)
{
    static readonly TimeSpan Lease = TimeSpan.FromSeconds(12);
    static readonly TimeSpan Marker = TimeSpan.FromSeconds(7);
    readonly object gate = new();

    record VisitState(DateTimeOffset Expires, EditLocation? Edit, DateTimeOffset EditExpires);

    public Visitor[] Visit(Guid workspace, Guid document, int member, Guid tab,
        Dictionary<int, string> roles, int version, EditLocation? edit)
    {
        lock (gate)
        {
            var now = clock.GetUtcNow();
            var key = (workspace, document);
            var visits = cache.Get<Dictionary<(int Member, Guid Tab), VisitState>>(key) ?? [];
            foreach (var (person, state) in visits)
            {
                if (state.Expires <= now || !roles.TryGetValue(person.Member, out var role))
                    visits.Remove(person);
                else if (state.Edit != null &&
                         (state.EditExpires <= now || role == "viewer" || state.Edit.Version != version))
                    visits[person] = state with { Edit = null, EditExpires = default };
            }

            // A regular check-in keeps a tab present without extending its last edit.
            var current = visits.GetValueOrDefault((member, tab)) ?? new VisitState(default, null, default);
            if (edit?.Version == version && roles[member] != "viewer")
                current = current with { Edit = edit, EditExpires = now + Marker };
            visits[(member, tab)] = current with { Expires = now + Lease };
            cache.Set(key, visits, Lease);

            return visits.GroupBy(pair => pair.Key.Member).OrderBy(group => group.Key).Select(group =>
            {
                var latest = group.MaxBy(pair => pair.Value.EditExpires).Value;
                return new Visitor(group.Key, roles[group.Key], latest.Edit,
                    latest.Edit == null ? 0 : (int)(latest.EditExpires - now).TotalMilliseconds);
            }).ToArray();
        }
    }

    public void Leave(Guid workspace, Guid document, int member, Guid tab)
    {
        lock (gate)
        {
            var key = (workspace, document);
            var visits = cache.Get<Dictionary<(int Member, Guid Tab), VisitState>>(key);
            visits?.Remove((member, tab));
        }
    }
}
