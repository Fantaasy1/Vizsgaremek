namespace Vizsgaremek.Api.Models;

public class Auction
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string ProducerName { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public int StartingPrice { get; set; }
    public int CurrentPrice { get; set; }
    public int BidCount { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }

    public int? ProducerId { get; set; }
    public User? Producer { get; set; }

    public List<Bid> Bids { get; set; } = new();
    public string Description { get; set; } = string.Empty;

    // Az admin által törölt aukciók jelölése
    // false = nincs törölve
    // true = törölve
    public bool IsCancelled { get; set; } = false;

}

public class Bid
{
    public int Id { get; set; }
    public int AuctionId { get; set; }
    public Auction? Auction { get; set; }

    public int UserId { get; set; }
    public User? User { get; set; }

    public int Amount { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class CreateAuctionDto
{
    public string Title { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public int StartingPrice { get; set; }
    public int DurationHours { get; set; } = 24;
    public int ProducerId { get; set; }
}

public class PlaceBidDto
{
    public int UserId { get; set; }
    public int Amount { get; set; }
}
