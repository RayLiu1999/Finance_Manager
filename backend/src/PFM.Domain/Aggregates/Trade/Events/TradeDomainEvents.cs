using PFM.Domain.Common;

namespace PFM.Domain.Aggregates.Trade.Events;

public record TradePlacedDomainEvent(TradeId TradeId) : IDomainEvent;
public record TradeUpdatedDomainEvent(TradeId TradeId) : IDomainEvent;
public record TradeDeletedDomainEvent(TradeId TradeId, string Symbol, string Market) : IDomainEvent;
