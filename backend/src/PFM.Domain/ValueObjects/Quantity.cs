namespace PFM.Domain.ValueObjects;

/// <summary>股數值物件（支援零股，NUMERIC(15,4)）</summary>
public sealed record Quantity(decimal Value)
{
    public static readonly Quantity Zero = new(0m);

    public static Quantity Create(decimal value)
    {
        if (value < 0) throw new ArgumentException("股數不可為負數", nameof(value));
        return new(Math.Round(value, 4));
    }

    public static Quantity operator +(Quantity a, Quantity b) => new(a.Value + b.Value);
    public static Quantity operator -(Quantity a, Quantity b) => new(a.Value - b.Value);
    public bool IsZero => Value == 0m;

    public override string ToString() => Value.ToString("F4");
}
