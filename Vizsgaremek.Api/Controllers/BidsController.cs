using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Controllers;

[ApiController]
[Route("api/auctions/{auctionId:int}/bids")]
public class BidsController : ControllerBase
{
    private readonly AppDbContext _context;

    public BidsController(AppDbContext context)
    {
        _context = context;
    }

    public record BidDto(
        int Id,
        int AuctionId,
        int UserId,
        string BidderName,
        int Amount,
        DateTime CreatedAt
    );

    [HttpGet]
    public async Task<ActionResult<IEnumerable<BidDto>>> GetBids(int auctionId)
    {
        var exists = await _context.Auctions.AnyAsync(a => a.Id == auctionId);
        if (!exists) return NotFound("Az aukció nem található.");

        var bids = await _context.Bids
            .Where(b => b.AuctionId == auctionId)
            .OrderByDescending(b => b.Amount)
            .ThenByDescending(b => b.CreatedAt)
            .Select(b => new BidDto(
                b.Id,
                b.AuctionId,
                b.UserId,
                b.User != null ? b.User.FullName : string.Empty,
                b.Amount,
                b.CreatedAt
            ))
            .ToListAsync();

        return Ok(bids);
    }

    [HttpPost]
    public async Task<ActionResult<BidDto>> PlaceBid(int auctionId, [FromBody] PlaceBidDto dto)
    {
        if (dto.Amount <= 0)
            return BadRequest("A licit összegének pozitívnak kell lennie.");

        await using var tx = await _context.Database.BeginTransactionAsync();
        try
        {
            var auction = await _context.Auctions.FirstOrDefaultAsync(a => a.Id == auctionId);
            if (auction == null) return NotFound("Az aukció nem található.");
            if (auction.EndTime <= DateTime.UtcNow) return BadRequest("Az aukció már lejárt.");

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == dto.UserId);
            if (user == null) return BadRequest("A felhasználó nem található.");

            if (dto.Amount <= auction.CurrentPrice)
                return Conflict($"A licitnek nagyobbnak kell lennie a jelenlegi árnál ({auction.CurrentPrice}).");

            var bid = new Bid
            {
                AuctionId = auctionId,
                UserId = user.Id,
                Amount = dto.Amount,
                CreatedAt = DateTime.UtcNow
            };

            _context.Bids.Add(bid);
            auction.CurrentPrice = dto.Amount;
            auction.BidCount += 1;

            await _context.SaveChangesAsync();
            await tx.CommitAsync();

            var result = new BidDto(
                bid.Id,
                bid.AuctionId,
                bid.UserId,
                user.FullName,
                bid.Amount,
                bid.CreatedAt
            );

            return CreatedAtAction(nameof(GetBids), new { auctionId }, result);
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }
}