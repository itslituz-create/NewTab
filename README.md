# NewTab

Extensión de Chrome que reemplaza la pestaña nueva e incluye notas, workspaces, widgets de productividad, temporizador Pomodoro, tareas e integraciones opcionales.

## Cargar en Chrome

1. Abre `chrome://extensions` y activa **Modo de desarrollador**.
2. Selecciona **Cargar extensión sin empaquetar** y elige esta carpeta.
3. Configura los servicios opcionales que vayas a usar.

## Configuración para publicar o usar tu propia copia

### Google Calendar

En `manifest.json`, reemplaza `YOUR_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com` con el ID OAuth de una aplicación configurada para tu extensión. Registra el ID de extensión generado por Chrome en la configuración OAuth correspondiente.

### Spotify

Sigue [SPOTIFY_SETUP.md](SPOTIFY_SETUP.md). La extensión usa Authorization Code con PKCE; no agregues ni publiques un Client Secret. Cada usuario conecta su propia cuenta desde la extensión.

### Canvas

El dominio de Canvas está puesto como ejemplo. Reemplaza `https://canvas.example.com` en `manifest.json`, `background.js` y `hello.js` por el dominio de tu institución. La extensión solicita el token personal desde la interfaz y lo guarda en el almacenamiento local de Chrome.

## Privacidad

Los tokens y preferencias que se generen al usarla se guardan en el perfil local de Chrome y no forman parte de este repositorio.

## Problemas

La extensión seguramente hay varios problemas todavía.

## Performance

La performance medida ha sido ok. En computadoras de baja-gama espera resultados peores. 
