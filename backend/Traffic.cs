using Microsoft.EntityFrameworkCore;

class VisitSession {
    public int ShopId { get; set; }
    public Guid Id { get; set; }
    public DateTime Seen { get; set; }
}
class VisitDay {
    public int ShopId { get; set; }
    public DateOnly Date { get; set; }
    public int Visits { get; set; }
    public int Peak { get; set; }
}
record VisitPulse(Guid Id);

static class Traffic {
    static Task<int> Current(StoreDb db, int shop, DateTime now) =>
        db.VisitSessions.CountAsync(x => x.ShopId == shop && x.Seen > now.AddSeconds(-90));

    public static void Map(RouteGroupBuilder admin, RouteGroupBuilder store) {
        store.MapPost("/traffic", async (VisitPulse body, StoreDb db, HttpContext ctx) => {
            if (body.Id == Guid.Empty) return Results.BadRequest();
            var shop = Access.Shop(ctx).Id;
            var now = DateTime.UtcNow;
            var date = DateOnly.FromDateTime(now);
            await db.VisitSessions.Where(x => x.ShopId == shop && x.Seen <= now.AddMinutes(-30)).ExecuteDeleteAsync();
            var session = await db.VisitSessions.FindAsync(shop, body.Id);
            var firstVisit = session == null || DateOnly.FromDateTime(session.Seen) != date;
            if (session == null) db.VisitSessions.Add(new VisitSession { ShopId = shop, Id = body.Id, Seen = now });
            else session.Seen = now;
            await db.SaveChangesAsync();
            var day = await db.VisitDays.FindAsync(shop, date);
            if (day == null) {
                day = new VisitDay { ShopId = shop, Date = date };
                db.VisitDays.Add(day);
            }
            if (firstVisit) day.Visits++;
            day.Peak = Math.Max(day.Peak, await Current(db, shop, now));
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
        admin.MapGet("/traffic", async (StoreDb db, HttpContext ctx) => {
            var shop = Access.Shop(ctx).Id;
            var days = await db.VisitDays.Where(x => x.ShopId == shop).OrderBy(x => x.Date)
                .Select(x => new { x.Date, x.Visits, x.Peak }).ToListAsync();
            return new { current = await Current(db, shop, DateTime.UtcNow), maximum = days.Select(x => x.Peak).DefaultIfEmpty().Max(), days };
        });
        admin.MapGet("/overview", async (StoreDb db, HttpContext ctx) => {
            var shop = Access.Shop(ctx).Id;
            return new {
                totalOrders = await db.Orders.CountAsync(x => x.ShopId == shop),
                products = await db.Products.Where(x => x.ShopId == shop && x.IsActive).OrderBy(x => x.Id)
                    .Select(x => new { x.Id, x.Name, x.Stock }).ToListAsync(),
                current = await Current(db, shop, DateTime.UtcNow),
                maximum = await db.VisitDays.Where(x => x.ShopId == shop).MaxAsync(x => (int?)x.Peak) ?? 0
            };
        });
    }
}
