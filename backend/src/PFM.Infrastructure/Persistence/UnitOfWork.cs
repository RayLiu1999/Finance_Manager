using PFM.Domain.Repositories;

namespace PFM.Infrastructure.Persistence;

public sealed class UnitOfWork(PfmDbContext context) : IUnitOfWork
{
    public Task<int> SaveChangesAsync(CancellationToken ct = default) =>
        context.SaveChangesAsync(ct);
}
