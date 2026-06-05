using Microsoft.EntityFrameworkCore;
using PFM.API.Endpoints;
using PFM.Application;
using PFM.Domain.Repositories;
using PFM.Infrastructure.Persistence;
using PFM.Infrastructure.Persistence.Repositories;
using Serilog;

// ── Serilog 基礎設定 ────────────────────────────────────────────────────────
Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) =>
    lc.ReadFrom.Configuration(ctx.Configuration)
      .WriteTo.Console());

// ── Database ─────────────────────────────────────────────────────────────────
builder.Services.AddDbContext<PfmDbContext>(opts =>
    opts.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

// ── Repositories & UnitOfWork ────────────────────────────────────────────────
builder.Services.AddScoped<ITradeRepository, EfCoreTradeRepository>();
builder.Services.AddScoped<IPortfolioRepository, EfCorePortfolioRepository>();
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();

// ── MediatR — 掃描整個 Application 專案 ─────────────────────────────────────────
builder.Services.AddMediatR(cfg =>
{
    // 使用 Marker Interface 註冊，以後新增功能都不需要動到這裡
    cfg.RegisterServicesFromAssemblyContaining<IApplicationMarker>();
});

// ── Swagger / OpenAPI ────────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new()
    {
        Title = "個人財務觀測系統 API",
        Version = "v1",
        Description = "Phase 1: 損益追蹤、持倉管理、資產快照、現金流、財務目標"
    });
});

// ── CORS ─────────────────────────────────────────────────────────────────────
builder.Services.AddCors(opts =>
    opts.AddDefaultPolicy(p =>
        p.WithOrigins(
                builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                ?? ["http://localhost:5173"])
         .AllowAnyHeader()
         .AllowAnyMethod()));

var app = builder.Build();

// ── Middleware Pipeline ───────────────────────────────────────────────────────
app.UseSerilogRequestLogging();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "PFM API v1");
        c.RoutePrefix = "swagger";
    });
}

app.UseCors();

// ── Endpoints ────────────────────────────────────────────────────────────────
app.MapTrades();
app.MapPortfolio();
app.MapAssets();
app.MapCashflows();
app.MapGoals();

app.MapGet("/health", () => Results.Ok(new { status = "healthy", timestamp = DateTimeOffset.UtcNow }))
   .WithTags("Health")
   .WithName("HealthCheck");

app.Run();
