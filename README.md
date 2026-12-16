# Five Nights con los Kikosos

Juego de terror web al estilo *Five Nights at Freddy's*. Eres **Kike**, vigilante nocturno de *Kikolandia*, y debes sobrevivir 6 noches (12 AM–6 AM) a los Kikosos. Sin dependencias: HTML + Canvas + WebAudio.

**Jugar:** abre `index.html` o usa GitHub Pages (el workflow de `.github/workflows/pages.yml` lo despliega).

## Controles
| Acción | Tecla |
|---|---|
| Puerta izq / der | `Q` / `E` |
| Luz izq / der (mantener) | `A` / `D` |
| Cámaras | `Espacio` (y `1`-`9` para cambiar de cámara) |
| Escuchar la cocina | botón en CAM 6 |

Se juega mejor con auriculares: los pasos y respiraciones indican de qué lado vienen.

## Mecánicas (inspiradas en FNAF)
- Energía limitada; puertas, luces y cámaras consumen "barras" de uso.
- IA por niveles 0-20: en cada tick hay una oportunidad de movimiento `random(1..20) <= nivel`. Sube cada noche y con bonos a las 2, 3 y 4 AM.
- Cada Kikoso tiene una regla única (ver `docs/DISENO.md`): Kiko Rubio (puerta izq), La Churri (puerta der, se retrasa escuchando la cocina), Pelusón (avanza si no lo miras), Don Kikón (solo se mueve mientras miras las cámaras; apagón = cajita de música) y El Otro Kike (alucinación del póster).
- Llamadas de Paco cada noche con voces generadas con ElevenLabs (`audio/call1-5.mp3`) y subtítulos. Si falta un mp3 (la noche 6 de momento), usa la voz del navegador.
- Noche 7 personalizada tras ganar la 6. Código secreto en el menú: `1997`.
- Progreso guardado en `localStorage`.

Lore y diseño: [`docs/DISENO.md`](docs/DISENO.md).
