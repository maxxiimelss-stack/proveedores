# Frontend — Control de Stock

SPA en Vite + React + TypeScript + Tailwind CSS. Las instrucciones para correrlo en local,
las variables de entorno y el deploy en Vercel están en el [README de la raíz](../../README.md).

## Estructura

```
src/
├── main.tsx            Punto de entrada: monta React con el router y los toasts
├── router.tsx          Tabla de rutas (/, /productos, /proveedores, /pedidos, 404)
├── types/              Interfaces que espejan los DTOs del backend
├── services/           Capa HTTP: apiClient (fetch + errores) y un servicio por controller
├── hooks/              useApi (carga con estados) y useToast
├── components/
│   ├── layout/         Layout responsive (sidebar en PC, pestañas abajo en celu)
│   ├── ui/             Botones, inputs, modal, toasts, estados de carga/vacío/error
│   ├── inicio/         Alertas de bajo stock y resumen del mes
│   ├── productos/      Tarjeta con +/- de stock, formulario y badge
│   ├── proveedores/    Tarjeta con métricas y formulario
│   └── pedidos/        Formulario de pedidos
├── pages/              Una página por ruta
└── utils/              Formatos (moneda, fechas), fechas UTC, WhatsApp, texto, stock
```
