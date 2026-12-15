namespace StockControl.API.Utilidades
{
    public static class PoliticasRateLimit
    {
        /// <summary>Limita los intentos de login por IP para frenar ataques de fuerza bruta.</summary>
        public const string Login = "login";
    }
}
