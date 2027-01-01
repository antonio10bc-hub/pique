# Pique

Party game de pesca para 2 a 20 jugadores, cada uno en su móvil. Gana quien más puntos saque antes de que acabe el tiempo. Entre los peces hay sabotajes: quien pesca uno elige a quién se lo manda.

## Probar
`npm run dev` y abre `http://localhost:8137`. En `sim.html` hay una mesa con de 2 a 20 móviles en la misma sala, sin internet (`?n=6` para elegir cuántos, `&net=mqtt` para usar los servidores de verdad). El primer móvil es tuyo y los demás los juega un bot tocando la pantalla (`js/pilot.js`); con `&bots` juegan todos solos. `npm test` prueba las reglas.

Con la tecla **M** se silencia todo, música y sonidos.

En el agua solo se ven siluetas genéricas de cuatro tamaños (`SIZE` en `rules.js`). Lo que era cada una se sabe al sacarla, sabotajes incluidos. `nextArrival` decide cada cuánto vienen y cuántas.

## Dónde está cada cosa
- `js/rules.js`: peces, puntos, probabilidades, sabotajes y sala. Sin DOM ni red.
- `js/room.js`: anfitrión, entradas, relevo y vuelta tras recargar. `js/network.js` es la capa de red de El Caballero con otro prefijo.
- `js/fishing.js`: el mar de cada jugador, picada y recogida. `js/sabotage.js`: lo que hace cada sabotaje al recibirlo; `js/actors.js`: cangrejo, gaviota y flota animados.
- `js/events.js`: los eventos entre jugadores, en la pantalla de cada uno: duelo de anzuelos, pez globo, reto de la botella y cofre. Los arbitra el anfitrión en `rules.js` (`tickEvents`, `taps`, `pass`).
- `js/caras.js`: las caritas con las que se contesta a un sabotaje.
- `js/version.js`: huella de lo publicado. La escribe `npm test` (`tools/version.mjs`), así que **hay que pasar las pruebas antes de publicar**: con ella los móviles con una versión vieja se recargan solos en la portada o en la sala.
- `img/enlace.jpg`: la imagen que sale al compartir el enlace. Su dirección completa está en `index.html`: si cambia el dominio, hay que cambiarla ahí.
- `js/sea.js`: mar abierto en dos capas de bloques, el agua honda y una superficie translúcida con oleaje; las siluetas van entre las dos. `js/scene.js` y `js/models.js`: cámara, caña, siluetas y lo que se pesca.
- `js/texts.js`: todo lo que se le dice al jugador en cada momento.
- `js/final.js`: el fin de partida (cartel, resumen, clasificación del último al primero, campeón y destacados), el mismo de Sports Roulette.
- `js/mar-temas.js`: los colores del mar de cada ronda (solo aspecto). `js/compartir.js`: la imagen del podio.
- Ritmo de la ronda, en `rules.js`: `CALM` (primeros segundos sin sabotajes, solo en la primera ronda de la sala), `FEVER` (últimos, con puntos dobles) y `luck` (ayuda secreta al último).
- `js/aspecto.js`, `js/gorros.js`: piel, peinado y sombrero de cada jugador, copia literal de Sports Roulette. `js/cabeza.js`: la cabeza que va junto a cada nombre y el muñeco, pintados por código sin 3D; `cab`, `conCab`, `marca` y `rico` sirven para ponerla en cualquier texto. `js/editor.js`: tu personaje, en la sala. Estos cinco archivos, con `js/mano.js`, son los mismos en Cubilete.
- `js/mano.js`: la mano que enseña el gesto, con su letrero (`MANO` en `texts.js`). Aquí sale siempre que haya algo que hacer y no lo estés haciendo (`ya`). Qué señala lo decide `queHacer` en `app.js`. Lleva `ya`, `t` y `suelta`, que la de Cubilete aún no tiene.
- **Móviles justos:** `scene.js` baja la calidad sola si va lento y lo recuerda 7 días (`?lite=1` fuerza la más baja). `sea.js` solo dibuja las columnas de agua que caben en pantalla: si cambias la cámara de `scene.js`, cambia también `CY`, `CZ`, `FY` y `FZ`.
- `vendor/three-160-….min.js` lleva solo las piezas de three que se usan. Si usas una clase nueva, `npm run three` (las pruebas avisan). `vendor/` se guarda un año en el móvil: un archivo que cambia, cambia de nombre.
- `js/ayuda.js`: el botón «i», con capturas reales en `img/ayuda/` (sus pasos, en `HELP` de `texts.js`). Cubilete usa el mismo archivo.
- `js/app.js`: pantallas y mando. En plena partida, el engranaje abre la misma hoja que en Maleza (`game`): sonido, jugadores, QR, terminar y salir. En la sala, cada uno cambia su personaje y su nombre tocando su fila (`edit`). `js/audio.js`: todo el sonido, sintetizado: instrumentos, partitura, mar y efectos. Música y sonidos se apagan por separado en Ajustes (`pique.mus` y `pique.snd`).

## Añadir un sabotaje
En la sala se elige cuáles hay (`room.usa`): uno nuevo aparece solo en la barra y en la lista, con la foto de su figura (`fotos`, en `scene.js`), pero apagado si no está en `DEFECTO` (`rules.js`).

Una línea en `CATCH` (`rules.js`), su figura en `GEO` (`models.js`) su efecto en `FX` (`sabotage.js`) y sus textos en `WHAT`, `NOTE` y, si se toca, `MANO` (`texts.js`). Los que llevan `ev` o `all` no son efectos sino eventos: se abren en `open` y se resuelven en `close` (`rules.js`), y se dibujan en `events.js`.

## Límites de la base
- Cada móvil cuenta al anfitrión lo que ha pescado. El anfitrión limita la frecuencia, pero no puede comprobar que el pez existiera.
- Los servidores MQTT son públicos y gratuitos, como en El Caballero.

**Icono:** es el 2 de `iconos.html` (dibujado en `js/iconos.js`); los PNG están en `icons/`.
