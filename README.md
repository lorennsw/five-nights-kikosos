# Five Nights con los Kikosos

Juego de terror web al estilo *Five Nights at Freddy's*. Eres **Kike**, vigilante nocturno de *Kikolandia*, y debes sobrevivir 6 noches (12 AM–6 AM) a los Kikosos. Ahora en **3D real** (Three.js empaquetado en `vendor/`, sin CDN ni instalación): reflejos en el suelo pulido, luces dinámicas con sombras, niebla, bloom, profundidad de campo y un plano isométrico 3D de la pizzería. Funciona abriendo `index.html` directamente.

**Jugar:** abre `index.html` o usa GitHub Pages (el workflow de `.github/workflows/pages.yml` lo despliega).

## Controles
| Acción | Tecla / gesto |
|---|---|
| Puerta izq / der | `Q` / `E` (o botones en pantalla) |
| Luz izq / der (mantener) | `A` / `D` |
| Cámaras | `Espacio`; cambia de cámara con `1`-`9` o con el plano 3D |
| Ampliar plano | `M` (o botón ⤡ del plano) |
| Escuchar la cocina | botón en CAM 6 |
| Pausa | `P` / `Esc` (también se pausa sola al cambiar de pestaña) |

Se juega mejor con auriculares: pasos, respiraciones y risas se oyen por el lado de donde vienen. Funciona en móvil (botones táctiles) y se adapta a cualquier resolución. Algunas cosas de la oficina y del menú responden si las tocas... pero no todo se cuenta.

## Mecánicas (inspiradas en FNAF)
- Energía limitada; puertas, luces y cámaras consumen "barras" de uso. Si se acaba, apagón.
- IA por niveles 0-20: en cada tick hay una oportunidad de movimiento `random(1..20) <= nivel`. Sube cada noche y con bonos a las 2, 3 y 4 AM. Los Kikosos dudan, retroceden y reaccionan al jugador, así que no son predecibles.
- Reglas únicas (ver `docs/DISENO.md`): Kiko Rubio (puerta izq, odia la luz), La Churri (puerta der, la cocina la distrae), Pelusón (avanza si no lo miras), Don Kikón (solo se mueve mientras miras las cámaras; apagón = cajita de música) y El Otro Kike (alucinación).
- Cada Kikoso tiene su propio jumpscare, sonido de pasos y animación en cámara.
- Eventos paranormales raros, falsas alarmas y silencios incómodos; algunos solo se ven en ciertas cámaras.
- Llamadas de Paco con voces de ElevenLabs (`audio/call1-5.mp3`) y subtítulos; la noche 6 usa la voz del navegador.
- Menú: Ajustes (volúmenes, voces, subtítulos, efectos), Archivo de secretos, Estadísticas, Noche 7 personalizada con preajustes (tras ganar la 6). Existe un código en el menú.
- Progreso, ajustes y estadísticas en `localStorage` (con copia de seguridad y migración de partidas antiguas).

## Gráficos 3D
- Ajustes → **Calidad gráfica 3D**: Auto (baja sola si va lento), Alta, Media, Baja o **Clásica (2D)** (motor Canvas original; se usa solo si WebGL no está disponible).
- Ajustes → *Mostrar Kikosos en el plano* (modo ayuda): marca en el plano su posición exacta; por defecto solo la última vista.
- El plano muestra salas con nombre, cámaras, tu oficina, zonas de peligro y el cono de la cámara activa.
- Reconstruir `vendor/three.min.js`: `tools/build-vendor.sh` (requiere `npm i three esbuild`).

## Estructura
```
index.html        pantallas y HUD
css/style.css     interfaz, transiciones y efectos
js/util.js        utilidades y guardado
js/audio.js       motor de audio WebAudio procedural
js/art.js         motor 2D clásico (fallback)
js/gl/tex.js      texturas procedurales
js/gl/chars.js    modelos 3D de los Kikosos
js/gl/world.js    pizzería 3D, plano isométrico, luces
js/gl/gl.js       renderer, post-proceso, cámaras, jumpscares 3D
vendor/           Three.js empaquetado
tools/            build del vendor
js/scares.js      jumpscares por personaje
js/game.js        IA, eventos, pantallas y bucle principal
audio/            llamadas
```

Lore y diseño: [`docs/DISENO.md`](docs/DISENO.md).
