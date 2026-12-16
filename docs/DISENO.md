# Diseño y lore: Five Nights con los Kikosos

## Análisis de FNAF aplicado
- **Oficina fija + recurso único (energía)**: cada sistema activo suma una barra de consumo; a 0 % se apaga todo.
- **IA 0-20 con ticks**: `random(1..20) <= nivel` → el enemigo avanza por su ruta.
- **Una regla única por enemigo**, aprendible como un puzzle.
- **Audio como información**: pasos, respiración, batidora, risa.
- **Llamadas de teléfono** como tutorial y lore; **5 AM → 6 AM** como recompensa; **Custom Night** al terminar.

## Lore
Kikolandia (bolera y pizzería de los 90) cerró en 1997 tras la desaparición de Enrique "Kikín" Morales, de 5 años, hijo del dueño. Su padre programó a las mascotas (los Kikosos) con una orden: *"Encontrad a Kikín y traedlo de vuelta al escenario"*. **Kike (Enrique Navarro, 19) es ese niño**, adoptado tras perder la memoria. Los Kikosos lo reconocen y quieren ponerle el traje que le hicieron a medida.

## Kikosos
| Nombre | Estilo | Regla |
|---|---|---|
| Kiko Rubio | Bonnie | Llega por la puerta izquierda; en el umbral solo se ve con luz |
| La Churri | Chica | Puerta derecha; en la cocina (solo audio) se retrasa si la escuchas |
| Pelusón | Foxy | Avanza de fase cuanto menos miras CAM 1C; esprinta por el pasillo oeste; los golpes roban energía |
| Don Kikón | Freddy | Solo se mueve mientras miras las cámaras; en el apagón viene con la cajita de música |
| El Otro Kike | Golden Freddy | Si ves el póster de CAM 2B y bajas el monitor, aparece: 1,5 s para volver a subirlo |

### IA por noche (Rubio / Churri / Pelusón / Kikón)
N1 0/0/-/- · N2 3/1/1/- · N3 5/4/3/1 · N4 7/7/5/3 · N5 10/10/8/6 · N6 14/13/12/10 (+1 a las 2, 3 y 4 AM).

## Energía
60 s reales por hora (6 min por noche). 0,1 %/s por barra + drenaje extra por noche (0 a 0,06 %/s). Golpes de Pelusón: -2 %, -4 %, -6 %...

## Ampliación v2 (sin spoilers)
- **Terror impredecible:** eventos aleatorios con enfriamientos (pasos, tuberías, risas lejanas, silencios, alucinaciones, falsas alarmas), todos con sonido direccional.
- **Jumpscares únicos:** Rubio se abalanza, La Churri rebota entre confeti, Pelusón corre desde el fondo, Don Kikón abre los ojos en la oscuridad y El Otro Kike corrompe la pantalla.
- **IA más natural:** dudas, retrocesos y reacciones (Rubio se encoge con la luz; La Churri drena energía en la puerta cerrada; Don Kikón se enfurece con poca batería).
- **Archivo de secretos:** 14 secretos ocultos que revelan lore de Kikolandia y el misterio de Kikín, descubiertos observando cámaras concretas, tocando objetos o jugando noches específicas.
- **Noche 7 mejorada:** niveles por personaje, modo rápido, modo intenso y preajustes.


## Capa visual 3D
Mundo en metros (x este, z sur). La IA, el audio y el guardado no dependen del renderer: `js/gl/gl.js` solo lee el estado (`S.en`, `S.ev`, puertas, luces, `S.curCam`). Canvas WebGL (`#gl`) bajo el canvas 2D (`#c`), que se usa para ruido, textos de cámara y overlays de jumpscare. Post-proceso propio: bloom, DoF, aberración cromática, ACES, efectos VHS en cámaras. Reflejos con un `Reflector` único sobre el suelo y un mapa de brillo por sala. Plano isométrico: segundo pase de la misma escena con cámara ortográfica y los techos ocultos. Calidades high/med/low con degradado automático.
