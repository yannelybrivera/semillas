# Semillas de crecimiento

Web para que Kah (frejol), Rafa (pallar), Yanne (lenteja) y Mey (alverja) organicen sus planes: bandeja de ideas, checklist de planes y horarios compartidos.

- **Web:** HTML, CSS y JavaScript sin dependencias, publicada en GitHub Pages.
- **API:** Google Apps Script (`apps-script/Code.gs`).
- **Base de datos:** un Google Sheet con las hojas `Ideas`, `Planes` y `Horarios`.

Todo es gratis.

## Estructura

```
index.html          Página única con 4 vistas (#inicio, #planes, #bandeja, #horarios)
css/styles.css      Estilos y paleta de las semillas
js/config.js        URL de la API (vacía = modo demo)
js/api.js           Llamadas a la API y base de datos de demostración
js/app.js           Vistas, eventos e ingreso
assets/             Imagen de las semillas y favicon
apps-script/Code.gs Código del backend para pegar en Apps Script
```

## Puesta en marcha

### 1. Base de datos y API (Google)

1. Crea un Google Sheet nuevo llamado **Semillas BD**.
2. En el Sheet: **Extensiones > Apps Script**. Borra lo que haya y pega todo `apps-script/Code.gs`.
3. En la línea `const CLAVE_INICIAL = 'cambia-esta-clave';` escribe la clave del grupo.
4. Guarda, elige la función `setup` en la barra superior y pulsa **Ejecutar**. Acepta los permisos (Google avisará que la app no está verificada: es tu propio script, entra en *Configuración avanzada > Ir a…*).
5. Revisa el Sheet: deben aparecer las hojas `Ideas`, `Planes` (con los 15 planes) y `Horarios`.
6. **Implementar > Nueva implementación**, tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
7. Copia la URL que termina en `/exec`.

### 2. Conectar la web

Pega la URL en `js/config.js`:

```js
API_URL: 'https://script.google.com/macros/s/XXXX/exec',
```

### 3. Publicar en GitHub Pages

1. Crea el repositorio público `semillas` en GitHub y sube todos los archivos.
2. **Settings > Pages > Build and deployment**: Source **Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. En uno o dos minutos la web queda en `https://<usuario>.github.io/semillas/`.

### Si cambias el código de Apps Script

**Implementar > Administrar implementaciones > Editar (lápiz) > Versión: Nueva versión > Implementar.** Así la URL `/exec` se mantiene.

### Cambiar la clave del grupo

Cambia `CLAVE_INICIAL`, vuelve a ejecutar `setup` (no borra datos) y avisa a las chicas. A cada una la web le volverá a pedir la clave.

## Notas

- El repositorio es público, pero los datos viven en el Sheet, que solo tú puedes abrir.
- La clave grupal es una protección sencilla, no un login por persona.
- La web se actualiza sola cada 30 segundos.
- Para un respaldo en Excel: en el Sheet, **Archivo > Descargar > Microsoft Excel (.xlsx)**.
- Para probar en tu computadora sin API: `python3 -m http.server` en la carpeta y abre `http://localhost:8000`.
