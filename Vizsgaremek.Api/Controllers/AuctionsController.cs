using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Vizsgaremek.Api.Data;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")] // /api/auctions
    public class AuctionsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public AuctionsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<AuctionDto>>> GetAll()
        {
            var items = await _context.Auctions
                .AsNoTracking()
                .OrderBy(a => a.Id)
                .Select(a => new AuctionDto
                {
                    Id = a.Id,
                    Title = a.Title,
                    Category = a.Category,
                    SellerName = a.ProducerName,
                    StartingPrice = a.StartingPrice,
                    CurrentPrice = a.CurrentPrice,
                    BidCount = a.BidCount,
                    EndTime = a.EndTime,
                    ImageUrl = a.ImageUrl
                })
                .ToListAsync();

            return Ok(items);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<AuctionDto>> GetById(int id)
        {
            var a = await _context.Auctions
                .AsNoTracking()
                .FirstOrDefaultAsync(x => x.Id == id);

            if (a is null)
            {
                return NotFound(new { message = "A keresett aukció nem található." });
            }

            return Ok(new AuctionDto
            {
                Id = a.Id,
                Title = a.Title,
                Category = a.Category,
                SellerName = a.ProducerName,
                StartingPrice = a.StartingPrice,
                CurrentPrice = a.CurrentPrice,
                BidCount = a.BidCount,
                EndTime = a.EndTime,
                ImageUrl = a.ImageUrl
            });
        }
    }
}