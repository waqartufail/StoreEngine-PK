using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using Google.Apis.Auth;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

class ExecutiveAccount {
    [Key] public string Email {get;set;}="";
    public string PasswordHash {get;set;}="";
}
record GoogleLogin(string Credential);
static class ExecutiveAccess {
    public static async Task<bool> VerifyPassword(StoreDb db,string email,string password) {
        var account = await db.ExecutiveAccounts.FindAsync(email);
        return account != null && new PasswordHasher<ExecutiveAccount>().VerifyHashedPassword(account,account.PasswordHash,password)!=PasswordVerificationResult.Failed;
    }
    public static void Map(RouteGroupBuilder auth,RouteGroupBuilder owner,string primary) {
        auth.MapGet("/owner/google",async (StoreDb db)=>new {clientId=await PlatformGoogle.Client(db) ?? ""});
        auth.MapPost("/owner/google",async (GoogleLogin input,StoreDb db,HttpContext ctx)=>{
            var clientId=await PlatformGoogle.Client(db);
            if(string.IsNullOrEmpty(clientId)||string.IsNullOrEmpty(input.Credential)||input.Credential.Length>8192) return Results.Unauthorized();
            try {
                var identity=await GoogleJsonWebSignature.ValidateAsync(input.Credential,new GoogleJsonWebSignature.ValidationSettings{Audience=new[]{clientId}});
                var email=identity.Email?.ToLowerInvariant();
                if(email==null || !identity.EmailVerified || (!email.EndsWith("@gmail.com") && string.IsNullOrWhiteSpace(identity.HostedDomain))) return Results.Unauthorized();
                if(email!=primary && !await db.ExecutiveAccounts.AnyAsync(a=>a.Email==email)) return Results.StatusCode(403);
                await ctx.SignInAsync("owner",new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim("role","owner"),new Claim(ClaimTypes.Email,email)},"owner")));
                return Results.Ok();
            } catch (InvalidJwtException){return Results.Unauthorized();}
            catch(HttpRequestException){return Results.StatusCode(503);}
        });
        owner.MapGet("/executives",async (StoreDb db)=>(await db.ExecutiveAccounts.Select(x=>x.Email).ToListAsync()).Prepend(primary));
        owner.MapPost("/executives",async (Login input, StoreDb db)=>{
            var email=input.Email?.Trim().ToLowerInvariant();
            if(!Rules.Email(email)||!Rules.Password(input.Password)) return Rules.Bad("Enter a valid email and a password of 12–128 characters.");
            if(email==primary) return Results.Conflict();
            var account=new ExecutiveAccount{Email=email!};
            var hash=new PasswordHasher<ExecutiveAccount>().HashPassword(account,input.Password);
            var count=await db.Database.ExecuteSqlInterpolatedAsync($"""INSERT INTO "ExecutiveAccounts" ("Email","PasswordHash") VALUES ({email},{hash}) ON CONFLICT ("Email") DO NOTHING""");
            return count==1 ? Results.Ok() : Results.Conflict();
        });
    }
}
