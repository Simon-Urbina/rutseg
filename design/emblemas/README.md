# Emblemas de RutSeg

> **Primera versión, ya no se usa.** Desde el 2026-11-27 las insignias son las ilustraciones de `design/insignias/original/` (WEBP en `frontend/public/insignias/webp/`). Esta carpeta queda como referencia.

Generadores de los SVG de `frontend/public/insignias/` (estilo emblema: hexágono con aro dorado o plateado, banda de color facetada, escena de fondo y el personaje saliéndose del marco por arriba).

- `frame.py`: el marco común (`emblem(...)`). `cut` es la altura hasta donde el personaje puede salirse del marco.
- `e1_chiguiro.py` … `e7_condor.py`: las 7 insignias de La Ruta (aro dorado).
- `logros.py`: los 7 logros (aro plateado).
- `hoja.html`: hoja de vista previa (abrir junto a los SVG).

Para regenerar: `python3 e1_chiguiro.py` (o el que cambie) dentro de esta carpeta y copiar el `.svg` a `frontend/public/insignias/`.
El nombre del archivo es el `slug` de la tabla `badges`.
