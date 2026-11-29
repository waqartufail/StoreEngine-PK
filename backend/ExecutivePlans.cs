using Microsoft.EntityFrameworkCore;
using System.ComponentModel.DataAnnotations;

class CustomPlan
{
    [Key] public string Key { get; set; } = "";
    public string Name { get; set; } = "";
    public int Days { get; set; }
}
record PlanInput(string Name, int Days);
static class ExecutivePlans
{
    public static readonly string[] Presets = ["Trial","Monthly","Yearly","Lifetime"];
    public static void Map(RouteGroupBuilder owner)
    {
        owner.MapGet("/plans", async (StoreDb db) =>
            await db.CustomPlans.AsNoTracking().OrderBy(x => x.Name).Select(x => new { x.Name, x.Days }).ToListAsync());
        owner.MapPut("/plans", async (StoreDb db, PlanInput input) => {
            var name = input.Name?.Trim();
            if (string.IsNullOrWhiteSpace(name) || name.Length > 60 || input.Days is < 1 or > 3650 ||
                Presets.Contains(name, StringComparer.OrdinalIgnoreCase))
                return Rules.Bad("Choose a unique custom name and a duration from 1 to 3650 days.");
            var key = name.ToUpperInvariant();
            await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "CustomPlans" ("Key","Name","Days") VALUES ({key},{name},{input.Days})
                ON CONFLICT ("Key") DO UPDATE SET "Days"=EXCLUDED."Days"
                """);
            return Results.Ok();
        });
    }
}
