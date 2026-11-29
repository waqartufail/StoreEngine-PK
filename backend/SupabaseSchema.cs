using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using System.Data.Common;

// Supabase owns other schemas in the same database. Scope every application connection.
sealed class SupabaseSchema : DbConnectionInterceptor
{
    public override void ConnectionOpened(DbConnection connection, ConnectionEndEventData eventData)
    {
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SET search_path TO naturwala";
        cmd.ExecuteNonQuery();
    }
    public override async Task ConnectionOpenedAsync(DbConnection connection, ConnectionEndEventData eventData, CancellationToken cancellationToken = default)
    {
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = "SET search_path TO naturwala";
        await cmd.ExecuteNonQueryAsync(cancellationToken);
    }
    public static async Task Initialize(StoreDb db, string upgrade)
    {
        await using var tx = await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(726135820)");
        var schema = await db.Database.SqlQueryRaw<string>("SELECT COALESCE(current_schema(),'') AS \"Value\"").SingleAsync();
        if (schema != "naturwala") throw new InvalidOperationException("Run backend/Database/supabase-setup.sql with the project owner and use the naturwala_app database login.");
        var exists = await db.Database.SqlQueryRaw<bool>("SELECT to_regclass('naturwala.\"Products\"') IS NOT NULL AS \"Value\"").SingleAsync();
        if (!exists) await db.Database.ExecuteSqlRawAsync(db.Database.GenerateCreateScript());
        await db.Database.ExecuteSqlRawAsync(upgrade);
        await tx.CommitAsync();
    }
}
