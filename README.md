# TallerTrack

Sistema web para gestionar clientes, equipos y órdenes de reparación en talleres técnicos.

## Descripción

TallerTrack centraliza el proceso completo de reparación de un equipo, desde su ingreso al taller hasta la entrega al cliente.

El sistema permite registrar clientes y dispositivos, administrar diagnósticos y presupuestos, actualizar el estado de cada reparación y mantener un historial de los cambios realizados.

Los clientes pueden consultar el avance de su reparación mediante un enlace privado, sin necesidad de crear una cuenta.

## Problema que resuelve

Muchos talleres técnicos administran sus reparaciones mediante papel, planillas de cálculo o conversaciones de WhatsApp.

Esto puede provocar:

- Pérdida de información.
- Falta de seguimiento de los equipos.
- Confusión sobre presupuestos y pagos.
- Dificultad para comunicar avances al cliente.
- Ausencia de un historial de reparaciones.

## Funcionalidades del MVP

- Registro y administración de clientes.
- Registro de equipos.
- Creación de órdenes de reparación.
- Gestión de diagnósticos.
- Creación y aprobación de presupuestos.
- Actualización del estado de las reparaciones.
- Historial de cambios de estado.
- Registro de fotografías y archivos.
- Enlace privado de seguimiento para el cliente.
- Panel de gestión para el taller.

## Flujo de una reparación

```text
Recibido
   ↓
En diagnóstico
   ↓
Esperando aprobación
   ↓
En reparación
   ↓
Listo para retirar
   ↓
Entregado
```

También existen los estados `Cancelado` y `Sin reparación`.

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
