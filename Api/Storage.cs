using Microsoft.EntityFrameworkCore;

namespace Ajaia;

public sealed class Workspace
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public sealed record Member(int Id, string Name);

public sealed class Document
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WorkspaceId { get; set; }
    public int OwnerId { get; set; }
    public required string Title { get; set; }
    public required string Content { get; set; }
    public string FileType { get; set; } = "doc";
    public int Cover { get; set; }
    public int Version { get; set; } = 1;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public List<Grant> Grants { get; } = [];
    public List<Star> Stars { get; } = [];

    public string? Role(int user) => OwnerId == user ? "owner"
        : Grants.SingleOrDefault(g => g.MemberId == user)?.Role;
}

public sealed class Grant
{
    public Guid DocumentId { get; set; }
    public int MemberId { get; set; }
    public required string Role { get; set; }
}

public sealed class Star
{
    public Guid DocumentId { get; set; }
    public int MemberId { get; set; }
}

public sealed class DocsDb(DbContextOptions<DocsDb> options) : DbContext(options)
{
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<Workspace> Workspaces => Set<Workspace>();
    public DbSet<Member> Members => Set<Member>();

    protected override void OnModelCreating(ModelBuilder model)
    {
        model.Entity<Member>().HasData(new Member(1, "Maya Chen"), new Member(2, "Leo Park"),
            new Member(3, "Sofia Reyes"));
        var doc = model.Entity<Document>();
        doc.HasOne<Workspace>().WithMany().HasForeignKey(d => d.WorkspaceId);
        doc.HasOne<Member>().WithMany().HasForeignKey(d => d.OwnerId);
        doc.Property(d => d.Content).HasColumnType("jsonb");
        doc.Property(d => d.FileType).HasMaxLength(4).HasDefaultValue("doc");
        doc.Property(d => d.Title).HasMaxLength(120);
        doc.Property(d => d.Version).IsConcurrencyToken();
        doc.HasIndex(d => new { d.WorkspaceId, d.UpdatedAt });
        model.Entity<Grant>().HasKey(g => new { g.DocumentId, g.MemberId });
        model.Entity<Grant>().HasOne<Member>().WithMany().HasForeignKey(g => g.MemberId);
        model.Entity<Star>().HasKey(s => new { s.DocumentId, s.MemberId });
        model.Entity<Star>().HasOne<Member>().WithMany().HasForeignKey(s => s.MemberId);
    }
}
