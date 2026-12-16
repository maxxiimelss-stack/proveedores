namespace StockControl.API.Utilidades
{
    /// <summary>
    /// Orígenes (dominios del frontend) que pueden llamar a la API desde el navegador.
    /// Se leen de la configuración "Cors:AllowedOrigins" (array). En Development se suma siempre
    /// http://localhost:5173 (Vite), así no hace falta configurarlo en tu PC.
    /// </summary>
    public static class OrigenesCors
    {
        public const string Seccion = "Cors:AllowedOrigins";
        public const string Politica = "PermitirFrontend";
        private const string ViteLocal = "http://localhost:5173";

        public static string[] Obtener(IConfiguration config, bool esDesarrollo)
        {
            var configurados = config.GetSection(Seccion).Get<string[]>() ?? [];
            var origenes = new List<string>();

            foreach (var crudo in configurados.Where(o => !string.IsNullOrWhiteSpace(o)))
            {
                // Un comodín abriría la API a cualquier sitio: se rechaza en vez de aceptarlo en silencio.
                if (crudo.Contains('*'))
                {
                    throw new InvalidOperationException($"{Seccion} no admite comodines ('{crudo}'). Poné el dominio exacto.");
                }

                // El navegador manda el Origin sin barra final ni ruta: "https://x.vercel.app/" nunca coincidiría.
                if (!Uri.TryCreate(crudo.Trim(), UriKind.Absolute, out var uri) || (uri.Scheme != "https" && uri.Scheme != "http"))
                {
                    throw new InvalidOperationException($"{Seccion}: '{crudo}' no es una URL válida (ej: https://mi-app.vercel.app).");
                }
                origenes.Add(uri.GetLeftPart(UriPartial.Authority));
            }

            if (esDesarrollo)
            {
                origenes.Add(ViteLocal);
            }

            if (origenes.Count == 0)
            {
                // Mejor no arrancar que arrancar con un front que falla con "CORS error" sin explicación.
                throw new InvalidOperationException(
                    $"Falta configurar {Seccion} con el dominio del frontend (ej: [\"https://proveedores-three.vercel.app\"]).");
            }

            return origenes.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        }
    }
}
