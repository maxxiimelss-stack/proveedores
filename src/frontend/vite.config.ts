import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/**
 * Corta el build de producción con un mensaje claro si VITE_API_URL falta o está mal.
 * Vite "hornea" la variable en el JS al compilar: si falta, la app se publicaría rota
 * y recién lo notaríamos al abrirla. Así falla el deploy, que es mucho más fácil de ver.
 */
function validarApiUrl(mode: string) {
  // loadEnv lee .env, .env.[mode] y también las variables del sistema (las que carga Vercel).
  const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL?.trim()

  if (!url) {
    throw new Error('Falta VITE_API_URL. Copiá .env.example a .env (local) o configurala en Vercel > Settings > Environment Variables.')
  }
  if (!/^https?:\/\/[^/]+/.test(url)) {
    throw new Error(`VITE_API_URL no es una URL válida: "${url}". Ejemplo: https://mi-api.example.com/api`)
  }
  // En Vercel (VERCEL=1) la app se sirve por HTTPS: una API en localhost o por HTTP no funcionaría.
  if (process.env.VERCEL) {
    if (/localhost|127\.0\.0\.1/.test(url)) {
      throw new Error(`VITE_API_URL apunta a "${url}", que no existe en producción. Usá la URL pública de la API.`)
    }
    if (url.startsWith('http://')) {
      throw new Error(`VITE_API_URL usa http:// ("${url}"). Desde un sitio HTTPS el navegador lo bloquea (mixed content): usá https://.`)
    }
  }
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build') validarApiUrl(mode)

  return {
    plugins: [react(), tailwindcss()],
  }
})
