# Proveedores App — Control de Stock

App para controlar el stock de productos, avisar cuando algo está por debajo del mínimo,
pedirle al proveedor por WhatsApp con un click y llevar el historial de pedidos con métricas del mes.

| Parte | Carpeta | Stack |
|---|---|---|
| Backend (API REST) | `src/backend/StockControl.API` | ASP.NET Core (.NET 11) + EF Core + SQL Server |
| Frontend (SPA) | `src/frontend` | Vite + React + TypeScript + Tailwind CSS + React Router |

## Requisitos

- [.NET SDK 11](https://dotnet.microsoft.com/download) y la herramienta de EF Core (`dotnet tool install --global dotnet-ef`)
- SQL Server (local, Express o remoto)
- [Node.js](https://nodejs.org/) **22.22 o superior** (lo exige React Router 8)

## Correr en local

### 1. Backend (`src/backend/StockControl.API`)

`appsettings.json` no se versiona (está en `.gitignore`) para no subir credenciales.
Para configurarlo:

1. Copiá `appsettings.example.json` como `appsettings.json` en la misma carpeta.
2. Reemplazá el placeholder `TU_SERVIDOR` de `ConnectionStrings:DefaultConnection` por tu servidor de SQL Server
   (o usá usuario/contraseña con `User Id=...;Password=...;` en lugar de `Integrated Security=True`).
3. Aplicá las migraciones y levantá la API:

```powershell
cd src/backend/StockControl.API
dotnet ef database update
dotnet run
```

La API queda en `http://localhost:5164` (perfil `http` de `Properties/launchSettings.json`).

### 2. Frontend (`src/frontend`)

En otra terminal:

```powershell
cd src/frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Abrí `http://localhost:5173`. El `.env` ya apunta a la API local (`http://localhost:5164/api`).

Otros scripts útiles:

| Comando | Qué hace |
|---|---|
| `npm run build` | Chequea tipos con TypeScript y genera la versión de producción en `dist/` |
| `npm run preview` | Sirve `dist/` en `http://localhost:4173` para probar el build de producción |
| `npm run lint` | Analiza el código con oxlint |

## Variables de entorno del frontend

| Variable | Obligatoria | Ejemplo | Descripción |
|---|---|---|---|
| `VITE_API_URL` | Sí | `https://mi-api.example.com/api` | URL base de la API, **incluyendo `/api`** y sin barra final |

- Vite **incrusta el valor en el JavaScript al compilar** (`npm run build`): no se lee en tiempo de ejecución.
  Si la cambiás en Vercel, tenés que volver a hacer el deploy.
- Todo lo que empieza con `VITE_` termina en el navegador y es público: **nunca pongas secretos ahí**.
- El build de producción se corta con un mensaje claro si la variable falta, no es una URL, o (en Vercel)
  apunta a `localhost` o usa `http://`. Así un error de configuración no llega a publicarse.

## Deploy del frontend en Vercel

1. En Vercel: **Add New → Project** e importá este repositorio.
2. **Root Directory**: `src/frontend` (importante: el `package.json` del frontend está ahí, no en la raíz).
3. Framework, build y salida ya están definidos en `src/frontend/vercel.json` (Vite, `npm run build`, `dist`).
4. **Settings → Environment Variables**: agregá `VITE_API_URL` con la URL pública **HTTPS** de la API
   para los entornos *Production* (y *Preview* si los usás).
5. Deploy. Cada push a `main` vuelve a publicar automáticamente.

`vercel.json` además:

- **Reescribe cualquier ruta a `index.html`**: así recargar o abrir directo `/productos` no da 404.
  Los archivos que existen (JS, CSS, íconos) se sirven normalmente; el resto lo resuelve React Router.
- **Cachea por un año los archivos de `/assets/`**: tienen un hash en el nombre, así que cada versión nueva usa nombres nuevos.
- Agrega headers de seguridad básicos (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`).

### Checklist del backend para producción

El frontend en Vercel llama a la API desde el navegador del usuario, así que la API tiene que:

- **Estar publicada con HTTPS**: un sitio HTTPS no puede llamar a una API `http://` (el navegador lo bloquea por *mixed content*).
- **Permitir el dominio del frontend en CORS** con la clave `Cors:AllowedOrigins` (array) del `appsettings.json`
  del servidor, o la variable de entorno `Cors__AllowedOrigins__0`. Va el dominio exacto, sin barra final
  (ej: `https://proveedores-three.vercel.app`); no se aceptan comodines. Si falta, la API no arranca.
  En Development se permite además `http://localhost:5173` sin configurar nada.
- **Tener una clave JWT propia** en `Jwt:Clave` (o `Jwt__Clave`), aleatoria y de 32 caracteres o más. Fuera de
  Development, la API no arranca con la clave de ejemplo ni con una clave que haya quedado publicada.
- Tener la cadena de conexión configurada en el servidor (variable de entorno `ConnectionStrings__DefaultConnection`
  o el `appsettings.json` del servidor), nunca en el repositorio.
