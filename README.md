# Huellitas

Plataforma web de bienestar y protección animal en México. Conecta propietarios de mascotas, clínicas veterinarias y refugios en un solo lugar: citas con pago simulado, expedientes de salud, adopciones responsables, reportes de mascotas perdidas y panel de administración.

## Requisitos

- **Node.js 26 o superior** (la API usa `node:sqlite`, incluido en Node 22.5+; se recomienda 26).
- npm 10 o superior.
- No se necesita instalar SQLite ni compilar módulos nativos.

## Instalación y ejecución

```bash
# dependencias del proyecto, API y web
npm install
npm --prefix api install
npm --prefix web install

# crea la base de datos con datos de demostración
npm run seed

# inicia API (puerto 4000) y web (puerto 5173) a la vez
npm run dev
```

Abre **http://localhost:5173**. El health check de la API está en `http://localhost:4000/api/health`.

Comandos útiles:

| Comando | Descripción |
| --- | --- |
| `npm run dev` | API + web en modo desarrollo (recarga automática). |
| `npm run dev:api` / `npm run dev:web` | Inicia cada proceso por separado. |
| `npm run seed` | Reinicia la base de datos y carga los datos de demostración. |
| `npm run build` | Verifica tipos de la API y genera la compilación de la web en `web/dist`. |

Variables de entorno opcionales de la API: `PORT` (por defecto `4000`), `JWT_SECRET` (por defecto una clave de desarrollo), `CORS_ORIGIN` (lista de orígenes separada por comas; por defecto `http://localhost:5173`).

> En Windows PowerShell, si `npm.ps1` está bloqueado, usa `npm.cmd` o los scripts de la raíz.

## Cuentas de demostración

| Perfil | Correo | Contraseña | Estado |
| --- | --- | --- | --- |
| Administrador general | `admin@huellitas.mx` | `huellitas123` | Activo |
| Cliente Ana López | `ana@correo.com` | `huellitas123` | Activo |
| Cliente Carlos Ruiz | `carlos@correo.com` | `huellitas123` | Activo |
| Clínica VetCare Centro | `contacto@vetcare.mx` | `huellitas123` | Verificada |
| Clínica PetVida | `contacto@petvida.mx` | `huellitas123` | Verificada |
| Clínica Nueva Esperanza | `contacto@nuevaesperanza.mx` | `huellitas123` | Pendiente de verificación |
| Refugio Huellitas | `contacto@refugiohuellitas.mx` | `huellitas123` | Verificado |
| Fundación Patitas | `contacto@fundacionpatitas.mx` | `huellitas123` | Verificado |
| Refugio Nuevo Amanecer | `contacto@nuevoamanecer.mx` | `huellitas123` | Pendiente de verificación |
| Cliente suspendido | `suspendido@correo.com` | `huellitas123` | Suspendido |
| Cliente Valeria Martínez | `nuevo.cliente@correo.com` | `Huellitas2026!` | Activo |
| Cliente Sofía Ramírez | `cliente.demo2@correo.com` | `Demo2026!` | Activo |
| Clínica Huellas de Amor | `nueva.clinica@correo.com` | `Huellitas2026!` | Verificada |
| Veterinaria Patitas Felices | `clinica.demo2@correo.com` | `Demo2026!` | Verificada |
| Refugio Corazones Peludos | `nuevo.refugio@correo.com` | `Huellitas2026!` | Verificado |
| Fundación Huella Dulce | `refugio.demo2@correo.com` | `Demo2026!` | Verificado |

La página de inicio de sesión solo muestra el formulario de acceso; usa las credenciales de la tabla. Todas las cuentas se crean con `npm run seed`, incluidas las adicionales, junto con sus fotos, servicios, horarios y animales de ejemplo.

## Funcionalidad por perfil

**Público (sin sesión):** inicio con estadísticas clicables y refugios destacados, búsqueda y fichas de clínicas (fotos, servicios, precios, horarios, mapa), adopciones con pestañas **En adopción** y **Adopciones realizadas** (sin repetir animales), fichas de animales con galería de fotos, refugios y mapas, reportes de mascotas perdidas, registro de usuario e inicio de sesión. Las fotos se cargan desde Unsplash y muestran un respaldo con huella si la imagen no está disponible.

**Cliente:** perfil, mascotas con expediente (historial de consultas, vacunas y tratamientos), citas y reservación con horarios reales, pagos y reembolsos, seguimiento de adopciones, favoritos, reportes de mascotas perdidas y notificaciones.

**Clínica:** perfil público, fotos, dirección, contacto y estado de verificación, servicios y precios, horarios, agenda, aceptación o rechazo de solicitudes, expedientes médicos, clientes, pagos y estadísticas. No incluye usuarios internos ni permisos de staff.

**Refugio:** perfil público, animales rescatados con salud/vacunas/tratamientos/estatus, publicaciones de adopción, solicitudes, entrevistas, evaluaciones, aprobación/rechazo, formalización de la entrega, seguimiento posterior y estadísticas. No incluye staff, campañas ni eventos.

**Administrador general:** panel de indicadores, usuarios y suspensiones, revisión y aprobación/rechazo de registros de clínicas y refugios, transacciones y reembolsos, y bitácora administrativa separada. No modera adopciones ni administra catálogos o contenido editorial.

Dos tipos de solicitudes están separados: las **solicitudes de registro** las resuelve el administrador y las **solicitudes de adopción** las gestiona únicamente el refugio responsable.

En los cuatro perfiles, el menú lateral se puede ocultar y mostrar con las flechas del encabezado o del borde izquierdo. La preferencia se guarda en el navegador (`localStorage`). Al entrar a un módulo interno aparece **Regresar** para volver al módulo anterior, y al final del menú está **Salir del perfil**.

## Pagos simulados

- El pago es del **100% al reservar**; no se solicitan ni almacenan datos de tarjeta.
- Estados de una reservación: `pending_payment`, `pending_acceptance`, `confirmed`, `rejected`, `refund_pending`, `refunded`, `completed`, `cancelled`, `payment_failed`.
- Si la clínica rechaza la cita o el cliente cancela, se genera un reembolso completo en estado `refund_pending`.
- El reembolso **solo se completa** cuando la clínica o el administrador confirman la respuesta del proveedor mediante `POST /api/payments/:id/confirm-refund`.

## Arquitectura

```
api/src/
  index.ts          mounts /api routes, CORS, cookies, error handling
  db.ts             SQLite (node:sqlite), schema application, helpers
  schema.sql        authoritative database schema
  seed.ts           demo data (idempotent reset)
  auth.ts           bcrypt passwords + JWT in httpOnly cookie
  routes/           public, auth, client, adoptions, clinic, shelter, admin, payments
web/src/
  main.tsx          BrowserRouter + AuthProvider
  App.tsx           public and role-protected routes
  lib/              API client, auth context, formatters, types, data hook
  components/       layout, protected route, shared UI
  pages/            public, auth, client, clinic, shelter and admin screens
```

- **API:** Node + TypeScript (`tsx`), Express 4, `zod`, SQLite embebido en `api/data/huellitas.db`.
- **Web:** React + Vite + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`), React Router, Lucide icons.
- La web consume la API mediante `/api` con proxy a `http://localhost:4000` configurado en `web/vite.config.ts`.
- La autenticación usa una cookie httpOnly (`huellitas_token`, JWT de 7 días); las contraseñas se guardan con bcrypt.
- Mapas: integraciones de OpenStreetMap embebidas cuando el establecimiento o reporte tiene coordenadas.
- Para reiniciar el entorno a un estado limpio: `npm run seed` (y recarga la página).
