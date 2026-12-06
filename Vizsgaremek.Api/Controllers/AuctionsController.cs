using Microsoft.AspNetCore.Mvc;
using Vizsgaremek.Api.Models;

namespace Vizsgaremek.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")] // Ez adja az /api/auctions útvonalat
    public class AuctionsController : ControllerBase
    {
        // Ideiglenes memória-lista (a következő lépésben cseréljük MySQL DbContext-re)
        private static readonly List<AuctionDto> _mockAuctions = new()
        {
            new AuctionDto
            {
                Id = 1,
                Title = "Fél mangalica húscsomag (kb. 35-40 kg)",
                Description = "Szabadtartású szőke mangalica, novemberi vágás.",
                Category = "Húskészítmények",
                SellerName = "Kovács Gazdaság (Pécs)",
                StartingPrice = 60000,
                CurrentPrice = 85000,
                MinBidIncrement = 2000,
                BidCount = 12,
                EndTime = DateTime.UtcNow.AddDays(2),
                ImageUrl = "https://placehold.co/600x400?text=Mangalica"
            },
            new AuctionDto
            {
                Id = 2,
                Title = "5 kg Termelői Akácméz",
                Description = "2026-os pergetés, 100% tiszta mecseki akácméz.",
                Category = "Méz & Lekvár",
                SellerName = "Mecsek Méhészet",
                StartingPrice = 15000,
                CurrentPrice = 19500,
                MinBidIncrement = 500,
                BidCount = 6,
                EndTime = DateTime.UtcNow.AddHours(14),
                ImageUrl = "https://placehold.co/600x400?text=Akacmez"
            }
        };

        [HttpGet]
        public ActionResult<IEnumerable<AuctionDto>> GetAll()
        {
            return Ok(_mockAuctions);
        }

        [HttpGet("{id}")]
        public ActionResult<AuctionDto> GetById(int id)
        {
            var auction = _mockAuctions.FirstOrDefault(a => a.Id == id);
            if (auction == null)
            {
                return NotFound(new { message = "A keresett aukció nem található." });
            }
            return Ok(auction);
        }
    }
}