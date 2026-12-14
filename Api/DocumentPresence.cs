using Microsoft.Extensions.Caching.Memory;

namespace Ajaia;

// Presence belongs to an open tab, not a saved revision. The demo runs one app instance.
// A short lease covers lost disconnects without storing activity in PostgreSQL.
sealed class DocumentPresence(IMemoryCache cache, TimeProvider clock)
{
    static readonly TimeSpan Lease = TimeSpan.FromSeconds(12);
    readonly object gate = new();

    public int[] Visit(Guid workspace, Guid document, int member, Guid tab, int[] allowed)
    {
        lock (gate)
        {
            var now = clock.GetUtcNow();
            var key = (workspace, document);
            var visits = cache.Get<Dictionary<(int Member, Guid Tab), DateTimeOffset>>(key) ?? [];
            foreach (var (person, expires) in visits)
                if (expires <= now || !allowed.Contains(person.Member)) visits.Remove(person);

            visits[(member, tab)] = now + Lease;
            cache.Set(key, visits, Lease);
            return visits.Keys.Select(v => v.Member).Distinct().Order().ToArray();
        }
    }

    public void Leave(Guid workspace, Guid document, int member, Guid tab)
    {
        lock (gate)
        {
            var key = (workspace, document);
            var visits = cache.Get<Dictionary<(int Member, Guid Tab), DateTimeOffset>>(key);
            visits?.Remove((member, tab));
        }
    }
}
