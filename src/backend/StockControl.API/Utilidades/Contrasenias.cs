namespace StockControl.API.Utilidades
{
    /// <summary>
    /// ÚNICO lugar donde se hashean y verifican contraseñas (BCrypt). Lo usan el login, el sembrador del
    /// admin inicial y la gestión de usuarios: así un usuario creado desde la app SIEMPRE puede loguearse,
    /// porque su hash se generó con exactamente el mismo algoritmo y costo con el que se verifica.
    /// </summary>
    public static class Contrasenias
    {
        /// <summary>BCrypt solo usa los primeros 72 BYTES de la contraseña: más largo se valida antes.</summary>
        public const int MaximoBytes = 72;

        public static string Hashear(string password) => BCrypt.Net.BCrypt.HashPassword(password);

        public static bool Verificar(string password, string hash) => BCrypt.Net.BCrypt.Verify(password, hash);
    }
}
