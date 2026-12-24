# TallerTrack

[![CI](https://github.com/LucasEAlonso97/taller-track/actions/workflows/ci.yml/badge.svg)](https://github.com/LucasEAlonso97/taller-track/actions/workflows/ci.yml)

Sistema web para talleres técnicos: organiza clientes, equipos y reparaciones, desde el ingreso hasta la entrega. El cliente sigue su reparación y aprueba el presupuesto desde un enlace, sin crear una cuenta.

**[Ver la demo](https://tallertrack.onrender.com)** · La primera carga puede tardar hasta un minuto, porque el servidor gratuito se apaga cuando nadie lo usa.

![Panel de inicio con el resumen del taller](docs/inicio.png)

| Gestión de una reparación | Lo que ve el cliente |
| --- | --- |
| <img src="docs/reparacion.png" alt="Orden con diagnóstico y presupuesto" width="560"> | <img src="docs/seguimiento.png" alt="Seguimiento con botones para aprobar o rechazar el presupuesto" width="240"> |

## Problema que resuelve

Muchos talleres se manejan con papel, planillas o conversaciones de WhatsApp. Así se pierde información, no queda claro qué se presupuestó y cada cliente tiene que llamar para saber cómo va su equipo.

## Funcionalidades

- **Reparaciones:** diagnóstico, presupuesto, notas internas, fotos, fecha estimada e historial con quién hizo cada cambio.
- **Seguimiento para el cliente:** enlace privado y código QR, con aprobación o rechazo del presupuesto.
- **Inicio:** órdenes atrasadas, sin movimiento, listas para retirar y respuestas de clientes.
- **WhatsApp:** mensaje armado según el estado de la orden.
- **Comprobante de ingreso** listo para imprimir y firmar.
- **Búsqueda, filtros y paginación** resueltos en el servidor.
- **Tres roles:** administrador, técnico y solo lectura.

## Flujo de una reparación

```text
Recibido → En diagnóstico → Esperando aprobación → En reparación → Listo para retirar → Entregado
```

También existen los estados `Cancelado` y `Sin reparación`.

## Decisiones técnicas

- **Aprobación sin pisar datos.** La respuesta del cliente incluye la versión del presupuesto que está viendo. Si el taller lo cambió mientras tanto, o llegan dos respuestas juntas, la API devuelve un conflicto en vez de aprobar algo que el cliente no vio.
- **Sesiones que se pueden cerrar.** Cada token lleva un número de versión del usuario. Al cambiar la contraseña o el rol, los tokens anteriores dejan de servir.
- **Solo lectura controlado en un único lugar.** Un guard global rechaza toda escritura de ese rol, así que las rutas nuevas quedan protegidas sin código extra.
- **Seguimiento público con datos mínimos.** El enlace no incluye nombre, teléfono ni notas internas, y un test lo verifica.
- **Fotos achicadas en el navegador** antes de subirlas, para que las de celular entren en el límite y suban rápido.
- **Tests e2e contra PostgreSQL real.** El CI aplica las migraciones y recorre una reparación completa en cada cambio.

## Tecnologías

### Frontend

- React
- TypeScript
- Vite

### Backend

- Node.js
- NestJS
- TypeScript
- PostgreSQL y Prisma ORM
- Cloudinary para las fotos

## Estructura del proyecto

```text
taller-track/
├── apps/
│   ├── api/    # API REST desarrollada con NestJS
│   └── web/    # Aplicación web desarrollada con React
├── compose.yaml    # PostgreSQL para desarrollo
└── README.md
```

## Ejecución local

Necesitás Node.js 24 y Docker.

### Base de datos

Copiá `.env.example` como `.env` en la raíz del proyecto, cambiá la contraseña y levantá PostgreSQL:

```bash
docker compose up -d
```

### Backend

Copiá `apps/api/.env.example` como `apps/api/.env` y completá los valores. `DATABASE_URL` tiene que usar los mismos datos que el `.env` de la raíz.

```bash
cd apps/api
npm install
npx prisma generate
npm run db:deploy
npm run start:dev
```

El backend estará disponible en `http://localhost:3000/api`.

#### Primer administrador

Definí `SETUP_KEY` en `apps/api/.env` y, con la API corriendo y la base vacía, creá el usuario:

```bash
curl -X POST http://localhost:3000/api/auth/setup \
  -H 'Content-Type: application/json' \
  -d '{"name":"Tu nombre","email":"vos@ejemplo.com","password":"una-contraseña-segura","setupKey":"el valor de SETUP_KEY"}'
```

Si `SETUP_KEY` está vacía, este endpoint queda deshabilitado.

#### Recuperar el acceso del administrador

Si el administrador olvidó su contraseña, corré esto desde `apps/api` en el servidor:

```bash
npm run build
npm run admin:reset-password
```

Muestra una contraseña temporal y cierra las sesiones abiertas de ese usuario. Si hay más de un administrador, agregá el email: `npm run admin:reset-password -- vos@ejemplo.com`.

Si tu hosting no tiene consola, corrélo en tu computadora con `DATABASE_URL` apuntando a la base de producción.

### Frontend

Copiá `apps/web/.env.example` como `apps/web/.env`.

```bash
cd apps/web
npm install
npm run dev
```

El frontend estará disponible en `http://localhost:5173`.

## Demo con datos de ejemplo

Desde `apps/api`, con la base migrada:

```bash
npm run build
npm run demo:seed
```

Carga 12 órdenes en distintos estados. Las fechas son relativas al día en que se corre, así que se puede repetir para renovarlas: vuelve a crear solo las órdenes de ejemplo. Si la base tiene otras órdenes se detiene, salvo que agregues `-- --force`; en ese caso las deja como están.

Para mostrar "Entrar a la demo" en el login, definí `VITE_DEMO_EMAIL` y `VITE_DEMO_PASSWORD` al compilar el frontend. Quedan a la vista de cualquiera, así que usá un usuario de solo lectura.

## Tests y lint

En `apps/api` y en `apps/web`:

```bash
npm run lint
npm test
```

En la API, `npm run lint:fix` corrige el formato automáticamente.

Los tests e2e de la API usan una base aparte, que **se vacía en cada corrida**. Por seguridad, su nombre tiene que terminar en `_test`:

```bash
docker compose exec postgres createdb -U tallertrack taller_track_test
```

Después, desde `apps/api`, definí `TEST_DATABASE_URL` con esa base, aplicale las migraciones y corré los tests:

```bash
export TEST_DATABASE_URL="postgresql://tallertrack:change_me@localhost:5432/taller_track_test?schema=public"
DATABASE_URL="$TEST_DATABASE_URL" npm run db:deploy
npm run test:e2e
```

En PowerShell:

```powershell
$env:TEST_DATABASE_URL = "postgresql://tallertrack:change_me@localhost:5432/taller_track_test?schema=public"
$env:DATABASE_URL = $env:TEST_DATABASE_URL
npm run db:deploy
npm run test:e2e
```

## Autor

Desarrollado por **Lucas Alonso**.
