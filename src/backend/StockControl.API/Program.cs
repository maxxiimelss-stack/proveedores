using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using StockControl.API.Datos;

var builder = WebApplication.CreateBuilder(args);



builder.Services.AddControllers().AddJsonOptions(opciones => 
opciones.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles); 

builder.Services.AddDbContext<ApplicationDbContext>(opciones => 
    opciones.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))); 
builder.Services.AddAutoMapper(_ => { }, typeof(Program).Assembly);
builder.Services.AddCors(opciones =>
{
    opciones.AddPolicy("Permitir Frontend", politica =>
    {
        politica.AllowAnyOrigin()
                .AllowAnyMethod()
                .AllowAnyHeader(); 
        }); 
    });
var app = builder.Build();


app.UseCors("PermitirFrontend"); 
app.MapControllers();

app.Run();
