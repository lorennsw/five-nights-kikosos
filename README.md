# Five Nights con los Kikosos

Juego de terror web al estilo *Five Nights at Freddy's*. Eres **Kike**, vigilante nocturno de *Kikolandia*, y debes sobrevivir 6 noches (12 AM–6 AM) a los Kikosos. Sin dependencias: HTML + Canvas + WebAudio.

**Jugar:** abre `index.html` o usa GitHub Pages (el workflow de `.github/workflows/pages.yml` lo despliega).

## Controles
| Acción | Tecla / gesto |
|---|---|
| Puerta izq / der | `Q` / `E` (o botones en pantalla) |
| Luz izq / der (mantener) | `A` / `D` |
| Cámaras | `Espacio`; cambia de cámara con `1`-`9` o con el mapa |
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

## Estructura
```
index.html        pantallas y HUD
css/style.css     interfaz, transiciones y efectos
js/util.js        utilidades y guardado
js/audio.js       motor de audio WebAudio procedural
js/art.js         dibujo en Canvas (oficina, cámaras, Kikosos)
js/scares.js      jumpscares por personaje
js/game.js        IA, eventos, pantallas y bucle principal
audio/            llamadas
```

Lore y diseño: [`docs/DISENO.md`](docs/DISENO.md).
