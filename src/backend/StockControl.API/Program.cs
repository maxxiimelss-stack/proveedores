using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers().AddJsonOptions(opciones => 
opciones.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles); 

builder.Services.AddDbContext<ApplicationDbContext>(opciones => 
    opciones.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))); 
builder.Services.AddAutoMapper(_ => { }, typeof(Program).Assembly);
var app = builder.Build();



app.MapControllers();

app.Run();
