# finances-front

App Expo (Expo Router + TypeScript) para la herramienta de seguimiento de gastos personales.
Corre en **web, iOS y Android** con el mismo código. Muestra el resumen del mes (balance,
gastos por categoría, últimos movimientos), la lista de movimientos con filtros y un formulario
para cargar, editar y borrar. Usa `GET/POST/PATCH/DELETE /movements` y `GET /categories`,
con login (`POST /session`) y refresh automático del token.

## 1. Levantar el backend

```bash
cd ../finances-back
eval "$(rbenv init - zsh)"
bin/rails db:prepare db:seed      # el seed imprime el usuario demo y su contraseña
bin/rails server -b 0.0.0.0       # 0.0.0.0 para que el emulador Android / celulares lleguen
```

## 2. Configurar

```bash
cp .env.example .env.local
```

- `EXPO_PUBLIC_API_URL` (opcional): por defecto `http://localhost:3000` en web/iOS y
  `http://10.0.2.2:3000` en el emulador Android. En un celular físico poné la IP de tu compu,
  ej. `http://192.168.0.10:3000`.

## 3. Correr

```bash
npm install
npm run web       # http://localhost:8081
npm run ios       # simulador iOS
npm run android   # emulador Android
npm run lint
npx tsc --noEmit
```

## Sesión

La app arranca en el login. Con el usuario del seed: `demo@finances.test` / `demo-password-123`.

- El login devuelve un **access token** (JWT de 15 minutos) y un **refresh token** (30 días).
- Se guardan en **SecureStore** (Keychain en iOS, Keystore en Android). En web no existe
  SecureStore, así que van a `localStorage`: sirve para desarrollar, pero un XSS los puede leer.
- Cada request manda `Authorization: Bearer <access>`. Si la API responde `401 expired_token`,
  el cliente canjea el refresh por un par nuevo y reintenta una vez. Si hay varios requests
  vencidos a la vez, comparten un solo refresh (dos con el mismo token harían que la API revoque
  todas las sesiones).
- Si el refresh falla, o la API responde otro `401`, se borran los tokens y la app vuelve al login.
- "Salir" revoca el refresh en la API (`DELETE /session`) y borra los tokens.

El diseño del lado de la API está en `../finances-back/docs/explain/session-7.md`.

## Estructura

```
src/
  app/          pantallas (Expo Router): login, index (Inicio / Movimientos) y movement (alta / edición)
  api/          cliente fetch (con refresh), tipos y endpoints (auth, movements, categories)
  auth/         tokens en SecureStore, estado de sesión y AuthProvider
  components/   UI base (ui.tsx), Kpi, HBar, MovementItem, Toast, StatusView
  hooks/        useFetch
  utils/        formato de montos, fechas y medios de pago
  config.ts     URL de la API
  theme.ts      tokens de color (claro / oscuro), fuentes y makeStyles
```
