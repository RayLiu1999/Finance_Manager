using Microsoft.EntityFrameworkCore;
using PFM.Domain.Aggregates.Portfolio;
using PFM.Domain.Aggregates.Trade;

namespace PFM.Infrastructure.Persistence;

public class PfmDbContext(DbContextOptions<PfmDbContext> options) : DbContext(options)
{
    public DbSet<Trade> Trades => Set<Trade>();
    public DbSet<Portfolio> Portfolios => Set<Portfolio>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PfmDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
