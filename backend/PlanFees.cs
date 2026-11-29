using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
class PlanFee {
    [Key] public string Name {get;set;}="";
    public decimal Fee {get;set;}
}
record FeeChoice(string Name, decimal Fee);
record ListedFee(string Name, decimal? Fee);
static class PlanFees {
    static async Task<List<ListedFee>> List(StoreDb db) {
        var custom=await db.CustomPlans.AsNoTracking().OrderBy(p=>p.Name).Select(p=>p.Name).ToListAsync();
        var fees=await db.PlanFees.AsNoTracking().ToDictionaryAsync(p=>p.Name,p=>p.Fee);
        return ExecutivePlans.Presets.Concat(custom).Select(name=>new ListedFee(name,name=="Trial"?0:fees.TryGetValue(name,out var fee)?fee:null)).ToList();
    }
    public static void Map(RouteGroupBuilder owner,RouteGroupBuilder admin) {
        owner.MapGet("/fees", List);
        owner.MapPut("/fees",async (FeeChoice input,StoreDb db)=>{
            if(input.Name=="Trial" || input.Fee<0 || input.Fee>10000000 || decimal.Round(input.Fee,2)!=input.Fee ||
                !(await List(db)).Any(p=>p.Name==input.Name)) return Rules.Bad("Choose a plan and a valid PKR fee.");
            await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "PlanFees" ("Name","Fee") VALUES ({input.Name},{input.Fee}) ON CONFLICT ("Name") DO UPDATE SET "Fee"=EXCLUDED."Fee" """);
            return Results.Ok();
        });
        admin.MapGet("/plans",async (HttpContext c,StoreDb db)=>new {plans=await List(db),Access.Shop(c).RequestedPlan,Access.Shop(c).RequestedFee});
        admin.MapPut("/plans",async (FeeChoice input,HttpContext c,StoreDb db)=>{
            if(input.Name=="Trial" || !(await List(db)).Any(p=>p.Name==input.Name&&p.Fee==input.Fee)) return Rules.Bad("Refresh and select an available plan.");
            var shop=Access.Shop(c);shop.RequestedPlan=input.Name;shop.RequestedFee=input.Fee;
            await db.SaveChangesAsync();return Results.Ok();
        });
    }
}
