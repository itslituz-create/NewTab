# Spotify en la página nueva

## Configuración inicial

1. Abre [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) y crea o abre la aplicación de la extensión.
2. En la configuración de la aplicación, activa **Web API**.
3. En **Redirect URIs**, agrega exactamente la dirección que aparece dentro de la extensión en **Widgets → Spotify → Configurar**. Normalmente tiene este formato:

   `https://<ID-de-la-extensión>.chromiumapp.org/spotify`

   Guarda la dirección en el Dashboard. Debe coincidir exactamente, incluyendo `/spotify`.
4. Copia el **Client ID** del Dashboard y guárdalo en la sección de Spotify de la extensión.
5. Abre `chrome://extensions`, activa **Modo de desarrollador**, pulsa **Cargar extensión sin empaquetar** y elige esta carpeta. Si ya estaba cargada, pulsa **Actualizar**.
6. En la página nueva, pulsa **Conectar Spotify** y acepta los permisos. Si ya estaba conectado, vuelve a conectarlo para autorizar playlists, búsqueda, controles y el historial reciente necesario para ordenar tus playlists.

No pegues un Client Secret: esta extensión usa Authorization Code con PKCE y no necesita guardar secretos.

## Funciones

- Elige una playlist y reprodúcela desde el menú compacto, ordenado según las playlists que aparecen más en tus últimas 50 canciones reproducidas. Si la canción actual se reproduce desde una playlist, esa playlist se selecciona automáticamente; puedes elegir otra y se conserva mientras siga el mismo contexto de reproducción.
- Usa **＋** en la tarjeta de Now Playing para agregar la canción actual a la playlist seleccionada.
- Activa o desactiva el shuffle de la reproducción actual.
- Abre **Seleccionar dispositivo** en **Spotify · Música** para ver los dispositivos Spotify Connect disponibles y transferir ahí la reproducción. Usa ↻ para actualizar la lista.
- Busca canciones y reprodúcelas; usa **≡+** para agregarlas a la cola de reproducción.
- Usa **+** en un resultado para agregar esa canción a la playlist seleccionada.
- Las tarjetas de Notas, Pomodoro, Calendario y Spotify comparten el mismo fondo y se pueden colapsar por separado.

El orden se calcula con el contexto de playlist de las hasta 50 canciones reproducidas más recientes que Spotify comparte con la Web API.

Spotify exige Premium para iniciar, controlar o transferir la reproducción desde la Web API. El selector solo muestra los dispositivos que Spotify reporta como disponibles; algunos modelos pueden no aparecer. La búsqueda, lectura de playlists y agregar canciones dependen de los permisos de cuenta aceptados durante la conexión.

