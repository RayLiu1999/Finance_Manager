using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using PFM.Domain.Aggregates.Trade;

namespace PFM.Infrastructure.Persistence.Configurations;

public class TradeConfiguration : IEntityTypeConfiguration<Trade>
{
    public void Configure(EntityTypeBuilder<Trade> builder)
    {
        builder.ToTable("trades");

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id)
            .HasColumnName("id")
            .HasConversion(id => id.Value, value => new TradeId(value))
            .UseIdentityAlwaysColumn();

        builder.Property(t => t.Symbol).HasColumnName("symbol").HasMaxLength(20).IsRequired();
        builder.Property(t => t.Market).HasColumnName("market").HasMaxLength(10).IsRequired();
        builder.Property(t => t.TradeDate).HasColumnName("trade_date").IsRequired();
        builder.Property(t => t.TradeType).HasColumnName("trade_type").HasMaxLength(10).IsRequired();
        builder.Property(t => t.Quantity).HasColumnName("quantity").HasPrecision(15, 4).IsRequired();
        builder.Property(t => t.Price).HasColumnName("price").HasPrecision(15, 4).IsRequired();
        builder.Property(t => t.Fee).HasColumnName("fee").HasPrecision(10, 2);
        builder.Property(t => t.Tax).HasColumnName("tax").HasPrecision(10, 2);
        builder.Property(t => t.TotalAmount).HasColumnName("total_amount").HasPrecision(15, 2);
        builder.Property(t => t.CostMethod).HasColumnName("cost_method").HasMaxLength(10).HasDefaultValue("AVG");
        builder.Property(t => t.Note).HasColumnName("note");
        builder.Property(t => t.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz");

        builder.HasIndex(t => new { t.Symbol, t.Market }).HasDatabaseName("idx_trades_symbol_market");
        builder.HasIndex(t => t.TradeDate).HasDatabaseName("idx_trades_date");

        builder.Ignore(t => t.DomainEvents);
    }
}
