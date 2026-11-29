# Guía de Despliegue — Tutorías entre Pares (Universidad de Lima)

Esta guía te indica paso a paso cómo separar los repositorios y desplegar:
- **Base de datos PostgreSQL** en **Neon** (o Render).
- **Backend (API REST Node.js + Express + Prisma)** en **Render**.
- **Frontend (React + Vite)** en **GitHub Pages**.

> **Nota:** Todo el proyecto sigue funcionando normalmente en local (`npm run dev` en la raíz y `cd backend && npm run dev`). Los pasos de esta guía son solo para cuando decidas subirlo a la nube.

---

## Paso 1: Separar y subir `backend/` a su propio repositorio de GitHub

El enunciado exige **2 repositorios independientes en GitHub** (uno para el frontend y otro para el backend), sin credenciales ni archivos `.env` subidos.

### 1.1. Crear el repositorio del backend en GitHub
1. Entra a [github.com/new](https://github.com/new).
2. Nómbralo, por ejemplo: `tutoria-entre-pares-ulima-api`.
3. Déjalo **público**, sin README ni `.gitignore` inicial (ya existen dentro de `backend/`).
4. Copia la URL HTTPS del repositorio creado (ejemplo: `https://github.com/pedroipc18/tutoria-entre-pares-ulima-api.git`).

### 1.2. Inicializar Git dentro de `backend/` y hacer push
Abre PowerShell en la raíz del proyecto y ejecuta:

```powershell
cd backend

# Verifica que .env NO aparezca como archivo a subir (está ignorado por backend/.gitignore)
git init
git status

git add .
git commit -m "feat: api rest tutorias entre pares ulima"
git branch -M main
git remote add origin https://github.com/pedroipc18/tutoria-entre-pares-ulima-api.git
git push -u origin main
```

> **Verificación importante:** Entra a tu nuevo repositorio en GitHub y comprueba que existan `.env.example` y `src/`, pero **NO** exista `.env` ni `node_modules/`.

### 1.3. Evitar que `backend/` se suba al repositorio del frontend
En la raíz del proyecto (repositorio del frontend `tutoria-entre-pares-ulima`):
1. Agrega una línea `backend/` al final de `.gitignore` de la raíz para que el repositorio del frontend solo contenga el aplicativo web.
2. Si `backend/` ya hubiera sido rastreado antes por Git en la raíz, retíralo solo del índice (sin borrar la carpeta de tu PC):
   ```powershell
   git rm -r --cached backend
   ```

---

## Paso 2: Crear la base de datos PostgreSQL en Neon y cargar los datos (`seed`)

### 2.1. Crear la base de datos en Neon (recomendado, capa gratuita)
1. Crea o inicia sesión en [neon.tech](https://neon.tech).
2. Haz clic en **New Project**:
   - **Project name:** `tutorias-ulima`
   - **PostgreSQL version:** 16 o 17 (la predeterminada).
   - **Region:** la más cercana (por ejemplo, US East).
3. Al crearse el proyecto, haz clic en **Connect** y copia el **Connection string** (cadena `postgresql://...`).
   - Se verá similar a:
     ```text
     postgresql://neondb_owner:TU_PASSWORD@ep-xxxx-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require
     ```
4. Guarda esta cadena de conexión en un lugar seguro (también deberás entregarla en un `.txt` junto con tu trabajo según el enunciado).

*(Alternativa en Render: entra a Render → **New +** → **PostgreSQL** → plan **Free** → una vez creada, copia el **External Database URL** para el seed local y el **Internal/External Database URL** para el Web Service).*

### 2.2. Sincronizar el esquema con Prisma y ejecutar el `seed` contra la BD en la nube
Desde tu PC (sin editar tu `.env` local de desarrollo, usando una variable temporal en PowerShell), sincroniza el esquema con Prisma y corre el seed apuntando a Neon:

```powershell
cd backend
$env:DATABASE_URL="postgresql://neondb_owner:TU_PASSWORD@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require"
npx prisma generate
npx prisma db push
npm run seed
```

Cuando termine correctamente verás el resumen de registros insertados (cursos, usuarios con contraseñas cifradas en `bcrypt`, tutores, disponibilidad, sesiones y reseñas).

> **Limpia la variable temporal** después de correr el seed (o cierra esa terminal):
> ```powershell
> Remove-Item Env:DATABASE_URL
> ```
> **Ojo:** `npm run seed` limpia los datos actuales y vuelve a cargar los datos de prueba. Ejecútalo solo al inicializar la BD (o cuando quieras resetear los datos de prueba).

---

## Paso 3: Desplegar el Backend en Render

1. Inicia sesión en [render.com](https://render.com) con tu cuenta de GitHub.
2. Haz clic en **New +** → **Web Service**.
3. Conecta y selecciona tu repositorio del backend (`tutoria-entre-pares-ulima-api`).
4. Configura los campos del servicio:
   - **Name:** `tutorias-ulima-api` (o el nombre que prefieras).
   - **Branch:** `main`
   - **Root Directory:** *(déjalo vacío si el repositorio contiene directamente `package.json` y `src/`)*.
   - **Runtime:** `Node`
   - **Build Command:** `npm install && npx prisma generate && npx prisma db push` *(o `npx prisma migrate deploy` si usas migraciones versionadas)*
   - **Start Command:** `npm start`
   - **Instance Type:** `Free`
5. En la sección **Environment Variables**, agrega exactamente estas variables:

| Key | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | *(pega la cadena de conexión de Neon/Render con `?sslmode=require`)* |
| `JWT_SECRET` | *(genera una clave larga aleatoria, puedes usar la misma de tu `backend/.env` local o generar una nueva)* |
| `JWT_EXPIRES_IN` | `24h` |
| `CORS_ORIGIN` | `https://pedroipc18.github.io,http://localhost:5173` |

> **Sobre `CORS_ORIGIN`:** El backend normaliza automáticamente cada URL para extraer su origen y soporta múltiples orígenes separados por coma. Dejar `https://pedroipc18.github.io,http://localhost:5173` permite que funcione tanto tu sitio en GitHub Pages como tus pruebas locales.
>
> **Sobre `PORT`:** No es necesario crearlo manualmente en Render; Render inyecta `PORT` automáticamente y `backend/src/config/env.js` lo lee desde `process.env.PORT`.

6. Haz clic en **Create Web Service** y espera a que termine el despliegue (2 a 4 minutos).
7. Una vez aparezca **Live**, copia la URL pública de tu API, por ejemplo:
   `https://tutorias-ulima-api.onrender.com`
8. **Verifica que responda correctamente** abriendo en tu navegador:
   ```text
   https://tutorias-ulima-api.onrender.com/api/health
   ```
   Debes recibir HTTP `200` con:
   ```json
   {
     "status": "ok",
     "service": "tutorias-entre-pares-ulima-api",
     "database": "connected"
   }
   ```

*(Nota: en el plan gratuito de Render, el servicio entra en reposo tras 15 minutos sin tráfico; la primera petición puede tardar ~30–50 segundos en despertar).*

---

## Paso 4: Desplegar el Frontend en GitHub Pages

El frontend ya está preparado para GitHub Pages:
- `vite.config.js` usa `base: '/tutoria-entre-pares-ulima/'` en builds de producción (y `'/'` en local).
- `src/routes/AppRouter.jsx` usa `HashRouter`, por lo que recargar cualquier ruta (`/directorio`, `/tutores/:id`, `/mis-sesiones`, `/coordinador/tablero`, etc.) **nunca** devolverá 404 en GitHub Pages.

### Opción recomendada: Despliegue automático con GitHub Actions

1. En tu repositorio del frontend (`tutoria-entre-pares-ulima`) en GitHub:
   - Ve a **Settings → Secrets and variables → Actions → Variables** (pestaña *Variables*).
   - Haz clic en **New repository variable**:
     - **Name:** `VITE_API_URL`
     - **Value:** `https://tutorias-ulima-api.onrender.com/api` *(reemplaza con tu URL real de Render, terminando en `/api` y sin barra final)*.
2. Ve a **Settings → Pages**:
   - En **Build and deployment → Source**, elige **GitHub Actions**.
3. Crea el archivo `.github/workflows/deploy-pages.yml` en la raíz del repositorio del frontend con este contenido:

```yaml
name: Deploy Frontend to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          VITE_API_URL: ${{ vars.VITE_API_URL }}
          VITE_BASE_PATH: /tutoria-entre-pares-ulima/
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

4. Haz commit y push a `main`:
   ```powershell
   git add .
   git commit -m "chore: conectar frontend a api y configurar despliegue github pages"
   git push origin main
   ```
5. Ve a la pestaña **Actions** en GitHub y espera a que el workflow termine en verde.
6. Tu aplicación quedará publicada en:
   ```text
   https://pedroipc18.github.io/tutoria-entre-pares-ulima/
   ```

---

## Paso 5: Verificación final en producción (Checklist antes de la exposición)

- [ ] Abrir `https://<tu-api>.onrender.com/api/health` y confirmar `"database": "connected"`.
- [ ] Abrir `https://pedroipc18.github.io/tutoria-entre-pares-ulima/` y verificar que carguen los tutores destacados y cursos frecuentes desde el API (sin errores CORS en consola).
- [ ] Probar login con las cuentas semilla:
  - Estudiante: `joaquin.medina@aloe.ulima.edu.pe` / `Ulima2026!`
  - Estudiante + Tutor: `camila.quispe@aloe.ulima.edu.pe` / `Ulima2026!`
  - Coordinadora: `rosa.enriquez@ulima.edu.pe` / `Coord2026!`
- [ ] Recargar la página (`F5`) en rutas internas (ej. `/#/directorio`, `/#/mis-sesiones`, `/#/coordinador/tablero`) y confirmar que no aparece 404.
- [ ] Preparar los entregables del curso:
  - PDF con los 2 enlaces de GitHub (Frontend + Backend) y las URLs desplegadas.
  - Archivo `.txt` con la cadena de conexión `DATABASE_URL` de la base de datos en la nube.
  - Documento de declaración de uso de herramientas de IA.
  - Archivo `.zip` con el código fuente (sin `node_modules/` ni `.env`).
