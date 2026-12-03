# Sala virtual propia: videollamada WebRTC creada desde cero

Las tutorías remotas ya no dependen de Zoom ni de Meet. Cada sesión remota **programada** tiene
su propia sala en `/#/sesiones/:sessionId/sala`. Solo pueden entrar el tutor y el estudiante
de esa sesión. Todo funciona con planes gratuitos.

## Arquitectura

El diagrama editable está en `docs/arquitectura-tutorias-ulima.drawio` (ábrelo en draw.io o diagrams.net).

```mermaid
flowchart LR
  subgraph Navegadores
    A[Tutor · React]
    B[Estudiante · React]
  end
  A <-- "Audio, video, chat, pizarra y subtítulos<br/>P2P cifrado (DTLS-SRTP)" --> B
  A -- "HTTPS + JWT: /api/video/:id/access" --> R
  A <-- "WebSocket + JWT: señalización (SDP / ICE)" --> R
  B <-- "WebSocket + JWT" --> R
  R[Render · Express + Socket.IO] -- "Asistencia (SQL)" --> N[(Neon · PostgreSQL)]
  R -- "Credenciales TURN temporales" --> C[Cloudflare Realtime TURN]
  A -. "Respaldo si la red bloquea P2P" .-> C
  B -.-> C
```

- **Señalización.** Socket.IO corre en el mismo Web Service de Render, en el mismo puerto que la
  API. Se autentica con el mismo JWT. Solo presenta a los dos participantes y reenvía las ofertas
  y respuestas SDP y los candidatos ICE.
- **Medios.** El audio y el video van directo de navegador a navegador (P2P). El servidor nunca
  los ve. Si una red estricta, como el wifi de una universidad, bloquea la conexión directa, la
  llamada pasa por el TURN de Cloudflare.
- **Canal de datos negociado.** El chat, la pizarra, los subtítulos y los mensajes de
  consentimiento viajan por un `RTCDataChannel` cifrado, también P2P.

## Seguridad y confidencialidad

| Capa | Medida |
|---|---|
| Acceso | Solo pueden entrar el tutor y el estudiante de la sesión. La sesión debe estar programada y ser remota. El acceso se valida dos veces: en la API REST y en la señalización, ambas con el JWT de la app. |
| Horario | La sala abre 15 min antes y cierra 60 min después del fin, en hora de Lima. A la hora límite, el servidor expulsa a los participantes. |
| Cifrado | Audio, video y canal de datos usan DTLS-SRTP de extremo a extremo. El servidor nunca recibe el contenido. |
| Verificación | Código de 20 dígitos (SHA-256 de las huellas DTLS de ambos navegadores). Si los dos participantes ven el mismo código, nadie intercepta la llamada. |
| Privacidad de red | `VIDEO_FORCE_RELAY=true` obliga a que todo pase por TURN, así ningún participante ve la IP del otro. |
| Señalización | Solo se reenvían los campos válidos de SDP e ICE, con límites de tamaño. Los mensajes están limitados a 64 KB y cada conexión a 300 eventos cada 10 s; la que supere el límite se cierra. |
| Canal P2P | Todo mensaje del otro navegador se valida: tipos permitidos, tamaños máximos, coordenadas y colores de la pizarra en lista blanca. En el chat, solo se convierten en enlace las URL `http(s)`, que se abren con `noopener noreferrer`. |
| Grabación | Requiere la autorización explícita del otro participante. Mientras se graba, ambos ven un aviso. El otro puede retirar su autorización y la grabación se detiene. El archivo se guarda solo en el equipo de quien graba. |
| Subtítulos | Se activan solo tras un aviso de privacidad, porque el navegador puede enviar el audio a Google o Microsoft. El otro participante ve un aviso mientras estén activos. |
| Pantalla compartida | Excluye la propia pestaña de la llamada y el audio del sistema. Mientras se presenta, se muestra un aviso para revisar que no haya información confidencial visible. |
| Sin almacenamiento | El chat, la pizarra y la transcripción no se guardan en ningún servidor y se eliminan al salir. En la base de datos solo se registra la asistencia (hora y minutos de permanencia). |
| Credenciales TURN | Son temporales (4 h), se piden con un identificador anónimo y se responden con `Cache-Control: no-store`. |

## Funciones

- **Diseño:** combina la estructura de Google Meet con la identidad de la web.
  - El lobby, la verificación de acceso y la pantalla final se muestran dentro de la web, con su barra de navegación, su ruta de navegación y sus tarjetas.
  - La llamada usa un fondo carbón neutro. El lavanda de marca marca los controles activos y el ámbar, la presencia del otro participante.
- **Lobby, como la pantalla previa de Meet:** vista previa de la cámara con botones de micrófono y cámara, nivel de voz, selección de dispositivos y "¿Todo listo para unirte?", indicando si el otro participante ya está en la sala.
- **Paneles laterales, uno a la vez:** detalles y seguridad, participantes y chat.
- **Videollamada 1 a 1:**
  - calidad adaptativa;
  - reconexión automática;
  - resaltado de quién está hablando.
- **Barra inferior como la de Meet:**
  - a la izquierda, la hora, el curso y el candado de seguridad;
  - al centro, botones redondos con descripción al pasar el mouse y el botón de colgar rojo;
  - a la derecha, los botones de los paneles y de la pizarra.

  En el celular, las funciones secundarias pasan al menú ⋮.
- **Reacciones con emojis:** 👍 👏 ❤️ 😂 😮 🎉 🤔 🙌. Flotan con el nombre de quien reacciona y respetan la opción de movimiento reducido del sistema.
- **Levantar la mano, presentar pantalla y chat cifrado.**
- **Pizarra colaborativa**, inspirada en Excalidraw y tldraw:
  - lápiz, resaltador, línea, flecha, rectángulo, elipse, texto, nota adhesiva, borrador de objetos y puntero láser, con atajos de teclado (P, H, L, A, R, O, T, N, E, K);
  - 6 colores y 3 grosores; Mayús mientras arrastras dibuja formas perfectas;
  - deshacer y rehacer de las acciones propias (Ctrl+Z / Ctrl+Shift+Z);
  - fondo de puntos, cuadrícula o liso, y exportación a PNG;
  - cursor del otro participante con su nombre, en tiempo real;
  - sincronización por operaciones (agregar, extender trazo, actualizar, borrar) y fusión completa al reconectar.
- **Subtítulos y transcripción** con aviso de privacidad.
- **Grabación con consentimiento.**
- **Imágenes en la pizarra:** pega con Ctrl+V una captura o una foto y aparece donde está el puntero. Antes de enviarla, se reduce y se vuelve a codificar en el navegador, lo que elimina metadatos como la ubicación GPS. Viaja en partes validadas por el canal cifrado y admite borrar, deshacer y exportar a PNG.
- **Aviso de conexión fallida:** si en 20 s no se logra conectar, explica la causa probable (servidor o red que bloquea la conexión directa) y ofrece Reintentar.
- **Asistencia automática** en el historial de la sesión.

## Cómo se entra a la sala

- Con el botón **Entrar a la sala** en el detalle de la sesión o en **Mis sesiones**, en sesiones remotas programadas.
- Con el enlace directo `/#/sesiones/:id/sala`. Si no has iniciado sesión, primero se pide el login y luego vuelves a la sala.

## Estructura del código (frontend)

```
src/features/videoCall/
├─ services/videoCallService.js   API REST (/api/video) y URL de señalización
├─ lib/                            lógica pura, sin React
│  ├─ dataProtocol.js              protocolo P2P validado (listas blancas, tamaños)
│  ├─ whiteboardModel.js           dibujo, medición y detección de impacto de la pizarra
│  ├─ securityCode.js              código de verificación del cifrado
│  ├─ imageUtils.js                reducción y limpieza de imágenes pegadas
│  └─ format.js                    utilidades de formato
├─ hooks/                          estado y efectos
│  ├─ useVideoRoom.js              orquestador: acceso, lobby, consentimientos, cierre
│  ├─ useVideoCall.js              motor WebRTC: señalización (cola ordenada, quien entra
│  │                                después ofrece), P2P, estadísticas, reacciones
│  ├─ useWhiteboard.js             estado y sincronización de la pizarra
│  ├─ useLiveCaptions.js           subtítulos y transcripción
│  ├─ useRecorder.js               grabación local
│  └─ useSpeaking.js               detección de quién habla
└─ components/                     solo presentación
   ├─ VideoRoomPage.jsx            elige la vista según la fase
   ├─ VideoTile.jsx, Whiteboard.jsx
   └─ room/                        RoomShell (marco de la web), Lobby, StatusScreens, Call,
                                   ControlBar, SidePanel + Info/People/Chat, ReactionsLayer,
                                   ConsentDialogs, Ended
```

La carpeta sigue la misma convención de `features/*` del proyecto (components / hooks / services)
y reutiliza los componentes compartidos (`Button`, `Modal`, `ConfirmDialog`, `Avatar`). Los colores
de la sala son tokens del sistema de diseño: las variables `--room-*` de `theme.css`, disponibles en
Tailwind como `room.*`.

## Puesta en marcha

### 1. TURN gratis en Cloudflare (recomendado)

Sin TURN, la sala funciona en la mayoría de redes domésticas, pero puede fallar en redes
corporativas o universitarias.

1. Crea una cuenta gratuita en Cloudflare. No pide tarjeta.
2. En el panel, entra a **Realtime → TURN Server → Create**.
3. Copia el **Turn Token ID** y el **API Token**.
4. El plan gratuito incluye 1 000 GB al mes. Una hora de videollamada 720p retransmitida consume
   entre 1 y 1,5 GB, y solo se descuenta cuando la conexión directa falla.

### 2. Backend (Render)

Agrega estas variables en **Environment**:

```
FRONTEND_URL=https://pedroipc18.github.io/frontend-tutoria-entre-pares-ulima
CLOUDFLARE_TURN_KEY_ID=...
CLOUDFLARE_TURN_KEY_API_TOKEN=...
VIDEO_ALLOW_ANYTIME=false    # true para demos: la sala abre a cualquier hora
VIDEO_FORCE_RELAY=false      # true = modo privacidad (oculta las IP; requiere TURN)
```

No hace falta migrar la base de datos: la asistencia usa la tabla de historial que ya existe.

### 3. Frontend

No hay que configurar nada nuevo. La URL de señalización se obtiene de `VITE_API_URL`
(se usa el origen, sin `/api`).

## Probar en local

```bash
# backend
npm install && npm run dev          # http://localhost:4000

# frontend
npm install && npm run dev          # http://localhost:5173
```

Abre la sesión con dos navegadores distintos, o con una ventana normal y otra de incógnito.
Inicia sesión como el tutor en una y como el estudiante en la otra, y pulsa **Entrar a la sala**.
Para la demo en clase, usa `VIDEO_ALLOW_ANYTIME=true`.

## Limitaciones conocidas

- La sala es 1 a 1, igual que una tutoría del modelo de datos. Para grupos haría falta un SFU
  (mediasoup o LiveKit) en un servidor que acepte UDP, y el plan gratuito de Render no lo permite.
- El plan gratuito de Render se apaga tras 15 minutos sin tráfico. El primer ingreso puede tardar
  hasta un minuto y el lobby lo avisa. Durante la llamada, los latidos de Socket.IO lo mantienen
  despierto.
- Los subtítulos dependen del navegador. En Firefox y Safari el botón no aparece.
