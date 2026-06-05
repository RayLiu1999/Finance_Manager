using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PFM.Domain.Aggregates.Portfolio;

namespace PFM.Infrastructure.Persistence.Configurations;

public class PortfolioConfiguration : IEntityTypeConfiguration<Portfolio>
{
    public void Configure(EntityTypeBuilder<Portfolio> builder)
    {
        builder.ToTable("portfolios");

        builder.HasKey(p => p.Id);
        builder.Property(p => p.Id)
            .HasColumnName("id")
            .HasConversion(id => id.Value, value => new PortfolioId(value))
            .UseIdentityAlwaysColumn();

        builder.Property(p => p.Symbol).HasColumnName("symbol").HasMaxLength(20).IsRequired();
        builder.Property(p => p.Market).HasColumnName("market").HasMaxLength(10).IsRequired();
        builder.Property(p => p.Quantity).HasColumnName("quantity").HasPrecision(15, 4);
        builder.Property(p => p.AvgCost).HasColumnName("avg_cost").HasPrecision(15, 4);
        builder.Property(p => p.TotalCost).HasColumnName("total_cost").HasPrecision(15, 2);
        builder.Property(p => p.RealizedPnl).HasColumnName("realized_pnl").HasPrecision(15, 2);
        builder.Property(p => p.LastPrice).HasColumnName("last_price").HasPrecision(15, 4);
        builder.Property(p => p.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz");

        builder.HasIndex(p => new { p.Symbol, p.Market })
            .IsUnique()
            .HasDatabaseName("idx_portfolios_symbol_market");

        builder.Ignore(p => p.DomainEvents);
        builder.Ignore(p => p.UnrealizedPnl);
    }
}
