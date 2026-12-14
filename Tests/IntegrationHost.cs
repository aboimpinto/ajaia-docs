using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Npgsql;
using Reqnroll;

namespace Integration;

[Binding]
public sealed class IntegrationHost
{
    // A generated database per run. Never point the test host at the developer's documents.
    static readonly string Name = "ajaia_test_" + Guid.NewGuid().ToString("N");
    static readonly NpgsqlConnectionStringBuilder Connection = new(
        Environment.GetEnvironmentVariable("TEST_POSTGRES") ??
        "Host=localhost;Port=55326;Username=ajaia;Password=local-demo");
    static WebApplicationFactory<Program> app = null!;

    static async Task Admin(string sql)
    {
        await using var db = new NpgsqlConnection(new NpgsqlConnectionStringBuilder(Connection.ConnectionString)
        { Database = "postgres" }.ConnectionString);
        await db.OpenAsync();
        await using var command = new NpgsqlCommand(sql, db);
        await command.ExecuteNonQueryAsync();
    }

    [BeforeTestRun]
    public static async Task Start()
    {
        await Admin($"CREATE DATABASE {Name}");
        Connection.Database = Name;
        app = new WebApplicationFactory<Program>().WithWebHostBuilder(builder =>
            builder.UseSetting("ConnectionStrings:Docs", Connection.ConnectionString));
        // Finish startup migrations once before parallel scenarios request clients.
        _ = app.Services;
    }

    [AfterTestRun]
    public static async Task Stop()
    {
        if (app is null) return;
        await app.DisposeAsync();
        await Admin($"DROP DATABASE {Name} WITH (FORCE)");
    }

    public static HttpClient Browser()
    {
        var client = app.CreateClient();
        client.DefaultRequestHeaders.Add("X-Demo", "start");
        return client;
    }
}
