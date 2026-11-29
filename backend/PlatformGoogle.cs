using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

record GoogleClient(string ClientId);
class PlatformSetting
{
    public int Id { get; set; }
    public string GoogleClientId { get; set; } = "";
}
static class PlatformGoogle
{
    public static Task<string?> Client(StoreDb db) => db.PlatformSettings.AsNoTracking()
        .Where(x => x.Id == 1).Select(x => x.GoogleClientId).SingleOrDefaultAsync();

    public static NewsletterRule Resolve(NewsletterRule? saved, string? platformClient)
    {
        var rule = saved ?? new NewsletterRule();
        var enabled = rule.GoogleEnabled ?? !string.IsNullOrEmpty(rule.GoogleClientId);
        return rule with { GoogleEnabled = enabled, GoogleClientId = enabled ? platformClient ?? "" : "" };
    }

    public static void Map(RouteGroupBuilder owner)
    {
        owner.MapGet("/google", async (StoreDb db) => new GoogleClient(await Client(db) ?? ""));
        owner.MapPut("/google", async (GoogleClient input, StoreDb db) =>
        {
            var id = input.ClientId?.Trim();
            if (id == null || (id.Length > 0 && !Regex.IsMatch(id, @"^[a-zA-Z0-9-]{1,220}\.apps\.googleusercontent\.com$")))
                return Rules.Bad("Enter the Google web client ID or clear the field.");
            await using var tx = await db.Database.BeginTransactionAsync();
            await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "PlatformSettings" ("Id","GoogleClientId") VALUES (1,{id}) ON CONFLICT ("Id") DO UPDATE SET "GoogleClientId"=EXCLUDED."GoogleClientId" """);
            await db.Shops.ExecuteUpdateAsync(s => s.SetProperty(x => x.SettingsVersion, x => x.SettingsVersion + 1));
            await tx.CommitAsync();
            return Results.Ok(new GoogleClient(id));
        });
    }
}
