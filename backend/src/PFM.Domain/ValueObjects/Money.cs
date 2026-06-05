namespace PFM.Domain.ValueObjects;

/// <summary>金額值物件（台幣為主，NUMERIC(15,2)）</summary>
public sealed record Money(decimal Amount)
{
    public static readonly Money Zero = new(0m);

    public static Money Create(decimal amount)
    {
        if (amount < 0) throw new ArgumentException("金額不可為負數", nameof(amount));
        return new(Math.Round(amount, 2));
    }

    public static Money operator +(Money a, Money b) => new(a.Amount + b.Amount);
    public static Money operator -(Money a, Money b) => new(a.Amount - b.Amount);
    public static Money operator *(Money a, decimal multiplier) => new(a.Amount * multiplier);

    public override string ToString() => Amount.ToString("F2");
}
