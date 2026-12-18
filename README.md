# Propuesta de Nómina Servipica — deploy a Vercel

Contenido de esta carpeta (3 archivos):
- `index.html` — la app completa (datos, lógica y Excel de soporte embebidos). No requiere build ni dependencias de servidor.
- `vercel.json` — configuración mínima (cleanUrls).
- `middleware.js` — autenticación real (Basic Auth) a nivel de servidor. Ver sección de seguridad abajo.

## Hallazgo de seguridad y por qué se agregó `middleware.js`

El PIN dentro de `index.html` **no protege los datos**: es una verificación en JavaScript que corre después de que el navegador ya descargó la página completa, y esa página ya trae, en texto plano/base64, los 12 salarios y el Excel. Cualquiera que abra "Ver código fuente" (Ctrl+U) o la pestaña Network ve todo, sin pasar el PIN. Revisé el código completo y no hay API keys, tokens ni otras credenciales expuestas — es únicamente este punto.

La única forma de evitarlo en un sitio estático es que el **servidor** bloquee la entrega del archivo antes de que llegue al navegador. Eso es lo que hace `middleware.js`: corre en el Edge de Vercel, antes de servir cualquier archivo, y pide usuario/clave (HTTP Basic Auth). La clave real nunca va en el código ni en GitHub — vive como variable de entorno en Vercel, encriptada.

### Activar la protección real (obligatorio para que `middleware.js` haga algo)
En el dashboard de Vercel, después de importar el proyecto:
1. Ve a **Settings → Environment Variables**.
2. Agrega:
   - `BASIC_AUTH_USER` = el usuario que quieras (ej. `servipica`)
   - `BASIC_AUTH_PASS` = una clave fuerte, distinta del PIN de la app
3. Marca ambas para **Production** y **Preview**.
4. Vuelve a desplegar (Deployments → el último → **Redeploy**), porque las variables de entorno no aplican a un deploy que ya corrió.

Si no configuras estas variables, el sitio queda exactamente como está ahora (solo con el PIN cosmético) — `middleware.js` no bloquea nada por defecto, para que no te quedes fuera por accidente.

### Las 2 capas, juntas
- **Basic Auth (middleware.js)**: la protección real. Pide usuario/clave antes de que el servidor entregue cualquier archivo.
- **PIN dentro de la app**: se mantiene como segunda pantalla, cosmética, dentro de la página ya cargada. No hace daño dejarlo, pero no es la barrera de seguridad — puedes cambiarlo o quitarlo, es indistinto para la seguridad real.

### Qué sigue expuesto incluso con Basic Auth activo
Una vez alguien pasa el usuario/clave, ve la página completa con los datos — eso es esperado (como cualquier app con login). Lo que cambia es que ya nadie puede llegar a esos datos sin esa clave, ni abriendo el link directo, ni mirando el código fuente antes de autenticarse.

### Si prefieres algo más simple (sin middleware)
Si el equipo encargado de revisar la propuesta usa cuentas con acceso a tu organización en Vercel, puedes en cambio activar **Vercel Password Protection / Deployment Protection** desde el dashboard (Settings → Deployment Protection) — requiere plan Pro, pero no necesita este archivo ni variables de entorno. Dime si prefieres esa vía y quito el middleware.

## Plan de despliegue (GitHub → Vercel), paso a paso

Ya tienes cuenta en ambos, así que el camino más simple es: subir estos 2 archivos a un repo de GitHub, e importar ese repo en Vercel.

### 1. Crear el repositorio en GitHub
1. Entra a github.com → botón **New repository**.
2. Nombre sugerido: `nomina-servipica-propuesta` (puede ser privado — recomendado, dado que contiene datos salariales).
3. Créalo vacío (sin README, sin .gitignore).

### 2. Subir los archivos
Desde tu computador, en una carpeta nueva con estos 3 archivos (`index.html`, `vercel.json`, `middleware.js`):

```bash
git init
git add index.html vercel.json middleware.js
git commit -m "Propuesta de nómina — app comparativa"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/nomina-servipica-propuesta.git
git push -u origin main
```

(Reemplaza `TU-USUARIO` por tu usuario de GitHub. Si GitHub te pide autenticación, usa un Personal Access Token en lugar de tu contraseña, o el flujo de `gh auth login` si tienes el CLI de GitHub.)

### 3. Importar el proyecto en Vercel
1. Entra a vercel.com → **Add New... → Project**.
2. Selecciona **Import Git Repository** y elige el repo que acabas de crear.
3. En "Configure Project":
   - **Framework Preset**: *Other* (sitio estático, sin build).
   - **Build Command**: deja vacío.
   - **Output Directory**: deja el default (`.` / raíz) — Vercel detecta `index.html` automáticamente.
4. Clic en **Deploy**. Toma menos de un minuto.
5. Inmediatamente después, configura `BASIC_AUTH_USER` y `BASIC_AUTH_PASS` como se explica arriba, y haz **Redeploy** — si no, el sitio queda accesible sin autenticación real.

### 4. Verificar
1. Vercel te da una URL tipo `nomina-servipica-propuesta.vercel.app`.
2. Al abrirla deberías ver primero el cuadro de usuario/clave del navegador (Basic Auth) — si no configuraste las variables de entorno, este paso no aparece.
3. Luego de pasar esa autenticación, prueba el PIN de la app, el selector de trabajadores, el gráfico y el botón de descarga del Excel.
3. Si algo no se ve igual que en el artefacto de Claude, dímelo — hay una diferencia de entorno conocida: el botón de descarga usa aquí el método estándar del navegador (no la capacidad especial del artefacto), así que debería funcionar igual o mejor en Vercel.

### 5. Antes de enviar el link a revisión
- Confirma que cambiaste el PIN (paso previo).
- Si el repo de GitHub es público, cualquiera puede ver el código fuente (y por tanto el PIN y los datos embebidos) sin siquiera abrir la app — por eso se recomienda repo **privado**. Vercel puede desplegar desde un repo privado sin problema, con el mismo flujo.

## Actualizar un mes nuevo más adelante
Como los datos quedaron embebidos (decisión que tomamos para esta versión), para cargar un Excel nuevo hay que regenerar `index.html` con los datos actualizados y volver a hacer `git push` — Vercel redeploya automáticamente con cada push a `main`.
