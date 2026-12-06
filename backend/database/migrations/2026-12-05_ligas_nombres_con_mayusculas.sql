-- =============================================================================
-- 2026-12-05 — §2 Ligas: los nombres de las ligas y de los ecosistemas van con
--   iniciales en mayúscula ("Ballena Jorobada", "Bosque Seco"), como nombres propios.
--   · leagues.name y leagues.habitat;
--   · el nombre de las insignias "Liga … superada" y las menciones de los
--     ecosistemas en sus descripciones ("el Bosque Seco").
--   Las descripciones largas de las ligas no cambian: ahí el animal va en minúscula
--   porque es la especie ("cada año la ballena jorobada viaja…").
-- Idempotente (replace sobre el texto viejo). No toca slugs.
-- =============================================================================
UPDATE leagues SET
  name = replace(replace(replace(replace(replace(replace(name,
           'Ballena jorobada', 'Ballena Jorobada'), 'Cangrejo azul', 'Cangrejo Azul'),
           'Delfín rosado', 'Delfín Rosado'), 'Cardenal guajiro', 'Cardenal Guajiro'),
           'Tití cabeciblanco', 'Tití Cabeciblanco'), 'Oso de anteojos', 'Oso de Anteojos'),
  habitat = replace(replace(habitat, 'Bosque seco', 'Bosque Seco'), 'Bosque andino', 'Bosque Andino');

UPDATE badges SET
  name = replace(replace(replace(replace(replace(replace(name,
           'Ballena jorobada', 'Ballena Jorobada'), 'Cangrejo azul', 'Cangrejo Azul'),
           'Delfín rosado', 'Delfín Rosado'), 'Cardenal guajiro', 'Cardenal Guajiro'),
           'Tití cabeciblanco', 'Tití Cabeciblanco'), 'Oso de anteojos', 'Oso de Anteojos'),
  description = replace(replace(description, 'Bosque seco', 'Bosque Seco'), 'Bosque andino', 'Bosque Andino')
WHERE category = 'liga';
