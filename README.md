# Tetris

Implementación del clásico **Tetris** en JavaScript vanilla, usando HTML5 Canvas y CSS. Sin dependencias externas, sin frameworks, sin proceso de build: solo abrir y jugar.

![Tech](https://img.shields.io/badge/HTML5-Canvas-orange)
![Tech](https://img.shields.io/badge/CSS3-blueviolet)
![Tech](https://img.shields.io/badge/JavaScript-Vanilla-yellow)

---

## Tabla de contenidos

- [Tetris](#tetris)
  - [Tabla de contenidos](#tabla-de-contenidos)
  - [Qué hace el proyecto](#qué-hace-el-proyecto)
  - [Cómo ejecutar el juego](#cómo-ejecutar-el-juego)
    - [Opción 1: abrir el archivo directamente](#opción-1-abrir-el-archivo-directamente)
    - [Opción 2: servidor local (recomendado)](#opción-2-servidor-local-recomendado)
  - [Controles](#controles)
  - [Cómo funciona](#cómo-funciona)
    - [1. `index.html`](#1-indexhtml)
    - [2. `style.css`](#2-stylecss)
    - [3. `game.js`](#3-gamejs)
    - [Flujo del juego](#flujo-del-juego)
  - [Tabla de records](#tabla-de-records)
  - [Tecnologías](#tecnologías)
  - [Estructura del proyecto](#estructura-del-proyecto)
  - [Personalización](#personalización)
  - [Licencia](#licencia)

---

## Qué hace el proyecto

Es una versión jugable del Tetris clásico con todas las mecánicas que esperarías:

- Tablero de **10 × 20** celdas.
- Las **7 piezas estándar** (I, O, T, S, Z, J, L) con colores diferenciados.
- **Rotación** con _wall kicks_ básicos (pequeños desplazamientos para que la pieza pueda rotar pegada a la pared).
- **Soft drop** (bajada acelerada) y **hard drop** (caída instantánea).
- **Pieza fantasma** (_ghost piece_): muestra dónde aterrizará la pieza actual.
- **Vista previa** de la siguiente pieza.
- **Sistema de puntuación** clásico de Tetris (100 / 300 / 500 / 800 multiplicado por nivel).
- **Niveles** que aumentan cada 10 líneas y aceleran la caída.
- **Combos encadenados**: limpiar líneas en piezas consecutivas multiplica la puntuación (x2, x3, x4…).
- **T-spin** (regla de las 3 esquinas): 400 / 800 / 1200 / 1600 × nivel para 0 / 1 / 2 / 3 líneas.
- **Back-to-Back**: un Tetris o T-spin seguido de otro vale ×1,5.
- **Perfect Clear**: bonus de 800 / 1200 / 1800 / 2000 × nivel si el tablero queda vacío.
- **Power-ups**: cada 5 líneas la siguiente pieza llega marcada (brillo + icono) con un efecto que se activa al fijarla:
  - 💣 **Bomba** — destruye un área de 3×3 alrededor de la pieza.
  - ⚡ **Rayo** — limpia la fila donde aterriza (cuenta como línea).
  - 🎨 **Tinte** — todos los bloques del color más abundante se vuelven comodines y desaparecen; lo de encima cae.
  - 🌀 **Gravedad** — compacta los huecos del tablero.
  - ❄ **Congelar** — detiene la caída automática durante 5 segundos.
- **Efectos visuales y sonoros**: textos emergentes, destello de filas, partículas, sacudida del tablero y sonidos sintetizados (Web Audio) que suben de tono con el combo.
- **Menú de pausa** (`P` o `Esc`) con las opciones:
  - **Reanudar**: vuelve a la partida.
  - **Reiniciar**: empieza una partida nueva sin recargar la página.
  - **Ver controles**: muestra la lista de teclas dentro del propio menú.
  - **Nivel inicial** (1–10): elige con qué nivel (y velocidad) empieza la próxima partida; se guarda en `localStorage`.
- Mientras el menú está abierto **se bloquean los controles del juego**, y al reanudar se ignoran las teclas que siguieran pulsadas para evitar movimientos accidentales.
- **Game Over** con opción de reinicio.
- **Skins visuales** seleccionables desde el panel lateral (selector `SKIN`), aplicadas al instante sin recargar y guardadas en `localStorage`:
  - **Retro** — bloques cuadrados y colores planos (aspecto clásico).
  - **Neon** — fondo negro y bloques con efecto _glow_ (`shadowBlur` del canvas).
  - **Pastel** — colores suaves y bordes redondeados con un leve brillo.
  - **Pixel art** — textura de píxeles con luces y sombras dibujada sobre cada bloque.
- **Tema claro / oscuro** compatible con cualquier skin.
- **Pantalla de inicio** con la tabla de records y botón **Jugar** (también `Enter` / `Espacio`).
- **Tabla de records local** (top 5) guardada en `localStorage`, con nombre del jugador, mejor combo y líneas máximas históricas.

---

## Cómo ejecutar el juego

No hay nada que instalar ni compilar. Tienes dos opciones:

### Opción 1: abrir el archivo directamente

```bash
open index.html        # macOS
xdg-open index.html    # Linux
start index.html       # Windows
```

### Opción 2: servidor local (recomendado)

Cualquier servidor estático funciona. Algunos ejemplos:

```bash
# Con Python 3
python3 -m http.server 8000

# Con Node.js (npx)
npx serve .

# Con PHP
php -S localhost:8000
```

Después abre `http://localhost:8000` en el navegador.

---

## Controles

| Tecla     | Acción                            |
| --------- | --------------------------------- |
| `←` / `→` | Mover la pieza horizontalmente    |
| `↑` o `X` | Rotar la pieza en sentido horario |
| `↓`       | Soft drop (bajar más rápido)      |
| `Espacio` | Hard drop (caída instantánea, sin auto-repetición) |
| `P` o `Esc` | Abrir / cerrar el menú de pausa |
| `M`       | Activar / silenciar el sonido     |
| `Enter` / `Espacio` | Empezar la partida desde la pantalla de inicio |

Mientras escribes tu nombre en el campo de récord, el teclado del juego queda desactivado (`Enter` guarda el nombre).

Dentro del menú de pausa:

| Tecla               | Acción                                              |
| ------------------- | --------------------------------------------------- |
| `↑` / `↓`           | Cambiar la opción seleccionada                      |
| `Enter`             | Activar la opción seleccionada                      |
| `←` / `→`           | Bajar / subir el nivel inicial (con el selector elegido) |
| `Esc`               | En «Ver controles», volver al menú; si no, reanudar |

También se puede usar el ratón para pulsar las opciones.

---

## Cómo funciona

El juego se compone de tres archivos que cooperan:

### 1. `index.html`

Define la estructura visual:

- Un `<canvas id="board">` de **300 × 600** píxeles donde se renderiza el tablero.
- Un panel lateral con `SCORE`, `LINES`, `LEVEL`, `COMBO` (con indicador `B2B`), `POWER-UP`, vista de la siguiente pieza y la lista de controles.
- Un overlay compartido para la **pantalla de inicio**, el **menú de pausa** (opciones y sub-vista de controles) y el **GAME OVER**, con la tabla de records, el campo de nombre y los botones Jugar / Reiniciar / Borrar records.

### 2. `style.css`

Aporta el aspecto visual con estética _dark / retro arcade_: fondo oscuro, tipografía monoespaciada para los marcadores y _backdrop blur_ en los overlays.

### 3. `game.js`

Contiene toda la lógica del juego. A grandes rasgos:

- **Modelo del tablero**: una matriz `ROWS × COLS` donde cada celda guarda `0` (vacía) o un índice de color (1–7) que identifica la pieza.
- **Piezas**: definidas como matrices cuadradas. Para rotar se calcula la transposición + reverso de filas (`rotateCW`).
- **Detección de colisiones** (`collide`): comprueba que ninguna celda de la pieza salga del tablero ni se solape con bloques ya fijados.
- **Wall kicks** (`tryRotate`): si la rotación choca, intenta desplazar la pieza ±1 y ±2 columnas antes de descartar el giro.
- **Game loop** (`loop`): basado en `requestAnimationFrame`, acumula el tiempo transcurrido y baja la pieza una fila cuando se supera `dropInterval`.
- **Limpieza de líneas** (`clearLines`): recorre el tablero de abajo hacia arriba; cada fila completa se elimina y se inserta una vacía en la cima.
- **Puntuación**: usa la tabla clásica `[0, 100, 300, 500, 800]` multiplicada por el nivel actual; el hard drop suma 2 puntos por celda recorrida y el soft drop 1 punto por fila.
- **Nivel y velocidad**: el nivel es `nivelInicial + floor(líneas / 10)`, así que sube cada 10 líneas; la velocidad de caída se calcula como `max(100, 1000 − (level − 1) × 90)` milisegundos.
- **Ghost piece** (`ghostY`): proyecta la posición final de la pieza actual hacia abajo y la dibuja con `globalAlpha = 0.2`.

### Flujo del juego

```
init(true)                          → pantalla de inicio (sin loop)
  └─ Jugar / Enter / Espacio → init()

init()
  ├─ createBoard()                  → matriz vacía
  ├─ next = randomPiece()
  ├─ spawn()                        → mueve next a current y genera nueva next
  └─ requestAnimationFrame(loop)
        ↓
   loop(timestamp)
     ├─ acumula dt
     ├─ si dt ≥ dropInterval → baja la pieza o llama a lockPiece()
     ├─ draw()  (grid + tablero + ghost + pieza actual)
     └─ requestAnimationFrame(loop)

   keydown → mover / rotar / soft-drop / hard-drop / pausa
```

Cuando una pieza recién generada ya colisiona al aparecer (`spawn`), se dispara `endGame()` y se muestra el overlay de **Game Over**, que actualiza las mejores marcas y, si procede, pide el nombre para la tabla de records.

---

## Tabla de records

Las 5 mejores puntuaciones se guardan en el navegador (`localStorage`), así que persisten entre sesiones sin servidor:

- **Pantalla de inicio**: al cargar la página se muestra la tabla de records y las mejores marcas; la partida no empieza hasta pulsar **Jugar**, `Enter` o `Espacio`.
- **Game Over**: muestra la puntuación, las líneas y el mejor combo de la partida junto a la tabla. Si la puntuación (mayor que 0) entra en el top 5 aparece **«¡Nuevo récord! Puesto #N»** y un campo para el nombre (máx. 12 caracteres, precargado con el último nombre usado). Al pulsar **Guardar** (o `Enter`) la fila nueva se resalta en la tabla.
- **Reiniciar sin guardar**: el récord no se pierde; se guarda con lo escrito en el campo o, si está vacío, con el último nombre usado (o **«Anónimo»** si no hay ninguno). Lo mismo ocurre si se cierra la pestaña.
- **Mejores marcas**: el **mejor combo** (limpiezas de líneas consecutivas) y las **líneas máximas** en una partida se registran sobre todas las partidas, aunque no entren en el top 5.
- **Borrar records**: botón disponible en la pantalla de inicio y en Game Over (pide confirmación). Borra la tabla y las mejores marcas.

Claves usadas en `localStorage`:

| Clave              | Contenido                                                               |
| ------------------ | ----------------------------------------------------------------------- |
| `tetris-records`   | Array (máx. 5) de `{ name, score, lines, maxCombo, level, date }`       |
| `tetris-bests`     | `{ maxCombo, maxLines }` históricos                                     |
| `tetris-last-name` | Último nombre introducido                                               |

Todo acceso a `localStorage` va envuelto en `try/catch` y el JSON leído se valida: si está corrupto se trata como una lista vacía, y si el navegador no permite almacenamiento el juego sigue funcionando (sin guardar records).

---

## Tecnologías

- **HTML5** — marcado y dos elementos `<canvas>` (tablero y vista previa).
- **CSS3** — _flexbox_, variables de color, `backdrop-filter` y `box-shadow`.
- **JavaScript (ES6+) vanilla** — `const`/`let`, _arrow functions_, _spread operator_, `Array.from`, _template literals_…
- **Canvas 2D API** — para todo el renderizado del juego.
- **`requestAnimationFrame`** — para el bucle de juego sincronizado con el navegador.

**Sin dependencias.** No hay `package.json`, ni bundler, ni transpilador.

---

## Estructura del proyecto

```
03-tetris/
├── index.html      # Estructura del DOM y canvas
├── style.css       # Estilos del juego (dark theme)
├── game.js         # Toda la lógica del Tetris (~300 líneas)
└── README.md
```

---

## Personalización

Algunos parámetros fáciles de tunear en `game.js`:

| Constante      | Significado                              | Por defecto           |
| -------------- | ---------------------------------------- | --------------------- |
| `COLS`         | Columnas del tablero                     | `10`                  |
| `ROWS`         | Filas del tablero                        | `20`                  |
| `BLOCK`        | Tamaño en píxeles de cada celda          | `30`                  |
| `SKINS`        | Skins disponibles: `name`, paleta `colors` (índices 0–7), `grid`, `bg` y `drawBlock()` | `retro`, `neon`, `pastel`, `pixel` |
| `COLORS`       | Referencia a la paleta de la skin activa | paleta de `retro`     |
| `LINE_SCORES`  | Puntos por 1, 2, 3 o 4 líneas eliminadas | `[0,100,300,500,800]` |
| `TSPIN_SCORES` | Puntos por T-spin de 0, 1, 2 o 3 líneas  | `[400,800,1200,1600]` |
| `PC_SCORES`    | Bonus de Perfect Clear por nº de líneas  | `[0,800,1200,1800,2000]` |
| `B2B_FACTOR`   | Multiplicador Back-to-Back               | `1.5`                 |
| `POWERUP_EVERY`| Líneas entre power-ups                   | `5`                   |
| `FREEZE_MS`    | Duración de Congelar en ms               | `5000`                |
| `dropInterval` | Velocidad inicial de caída en ms         | `1000`                |

> Para añadir una skin, agrega una entrada a `SKINS` con su paleta y su función `drawBlock(context, x, y, colorIndex, size, alpha)`; aparecerá automáticamente en el selector. Si `grid` o `bg` son `null` se usan los colores del tema activo. La preferencia se guarda en `localStorage` con la clave `tetris-skin`.

> Si cambias `COLS`, `ROWS` o `BLOCK`, recuerda ajustar también `width` y `height` del `<canvas id="board">` en `index.html` para que coincida (`COLS × BLOCK` × `ROWS × BLOCK`).

---

## Licencia

Proyecto de uso libre con fines educativos y de práctica.
