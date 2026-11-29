-- Parche corto (aplicado en producción): solo el lab que-cambio-del-2021-al-2025 de owasp-a01-control-acceso.
-- Equivale a la migración canónica 2026-11-28_a01_cambios_2021_2025.sql. Lo genera build9.py.
DO $parche$
DECLARE v_mod uuid; v_lab uuid; v_q uuid; v_ok boolean;
BEGIN
  SELECT cm.id INTO v_mod FROM course_modules cm JOIN courses co ON co.id = cm.course_id
  WHERE co.slug = 'owasp-a01-control-acceso' AND cm.slug = 'fundamentos-control-acceso';
  IF v_mod IS NULL THEN RAISE EXCEPTION 'No existe el módulo fundamentos-control-acceso'; END IF;

  IF NOT EXISTS (SELECT 1 FROM laboratories WHERE module_id = v_mod AND slug = 'que-cambio-del-2021-al-2025') THEN
    -- Correr los labs del módulo desde la posición 1 (en dos pasos, por el índice único)
    UPDATE laboratories SET position = position + 1000 WHERE module_id = v_mod AND position >= 1;
    UPDATE laboratories SET position = position - 999 WHERE module_id = v_mod AND position >= 1000;
  END IF;

  INSERT INTO laboratories (module_id, slug, title, content_markdown, position, estimated_minutes,
    quiz_questions_required, points, is_published, ethics_notice)
  VALUES (v_mod, 'que-cambio-del-2021-al-2025', 'Del Top 10:2021 al 2025: qué cambió', '## Objetivo

Al terminar sabrás leer material escrito con el OWASP Top 10:2021 y ubicar cada riesgo en la lista de 2025: cuáles son nuevos, cuáles se movieron y cuáles cambiaron de nombre o de alcance.

## El escenario

En la biblioteca del **Campus RutSeg** encuentras una guía de seguridad muy buena… de 2021. Dice cosas como *"A03: Inyección"* o *"A10: SSRF"*. Antes de estudiarla, conviene saber a qué corresponde cada número hoy, porque en 2025 la lista cambió.

## Qué es el Top 10

El OWASP Top 10 es un documento para **crear conciencia y priorizar**: los diez riesgos más importantes en aplicaciones web. No es una lista de verificación completa (para eso OWASP tiene otro proyecto, ASVS).

Se arma así: **ocho** categorías salen de datos de aplicaciones probadas y **dos** de una encuesta a la comunidad, porque los datos no alcanzan a ver todo. En 2025, las dos que llegaron por la encuesta fueron la cadena de suministro (A03) y el registro y las alertas (A09).

## La lista 2025 frente a la de 2021

| 2025 | Categoría | En 2021 |
|---|---|---|
| A01 | Control de acceso roto | A01, y ahora incluye SSRF |
| A02 | Configuración de seguridad incorrecta | A05 |
| A03 | Fallos en la cadena de suministro de software | Amplía A06, componentes vulnerables y desactualizados |
| A04 | Fallos criptográficos | A02 |
| A05 | Inyección | A03 |
| A06 | Diseño inseguro | A04 |
| A07 | Fallos de autenticación | A07, antes "de identificación y autenticación" |
| A08 | Fallos de integridad del software o de los datos | A08 |
| A09 | Fallos de registro y alertas | A09, antes "de registro y monitoreo" |
| A10 | Manejo inadecuado de condiciones excepcionales | Nueva |

## Los cambios, en cuatro grupos

- **Nuevas:** A03, que lleva los componentes vulnerables a toda la cadena (dependencias, sistemas de compilación y distribución), y A10, errores manejados mal, lógica que falla y sistemas que "fallan abiertos".
- **Fusión:** SSRF, que era A10 en 2021, ahora es parte de **A01**. No desapareció: se estudia dentro del control de acceso.
- **Nombres:** A07 se llama solo "Fallos de autenticación", y A09 cambió "monitoreo" por **alertas**: no basta con guardar registros, alguien tiene que enterarse a tiempo.
- **Puestos:** la configuración incorrecta sube del 5 al **2**; criptografía, inyección y diseño inseguro bajan dos puestos cada una. Que bajen no quiere decir que importen menos: siguen en la lista.

## 🧪 Pruébalo tú

Clasifica cada categoría según lo que le pasó entre 2021 y 2025.

## Idea clave

El número cambia, el riesgo no. Cuando leas *"A03"* o *"A10"*, fíjate de qué año es la lista: en 2025 la inyección es A05 y SSRF vive dentro de A01.
', 1, 10, 7, 100,
    TRUE, FALSE)
  ON CONFLICT (module_id, slug) DO UPDATE SET title = EXCLUDED.title, content_markdown = EXCLUDED.content_markdown,
    position = EXCLUDED.position, is_published = EXCLUDED.is_published, ethics_notice = EXCLUDED.ethics_notice
  RETURNING id INTO v_lab;


  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 1, 'multiple_choice', '¿Cuáles son las dos categorías nuevas del OWASP Top 10:2025?', 'A03 (Fallos en la cadena de suministro de software) y A10 (Manejo inadecuado de condiciones excepcionales) son las dos nuevas. SSRF no es nueva: se unió a A01.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'Cadena de suministro (A03) y excepciones (A10)', TRUE), (v_q, 2, 'Inyección (A05) y diseño inseguro (A06)', FALSE), (v_q, 3, 'SSRF (A10) y configuración incorrecta (A02)', FALSE), (v_q, 4, 'Autenticación (A07) y registro y alertas (A09)', FALSE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 2, 'multiple_choice', 'Tu guía de 2021 dedica un capítulo a "A10: SSRF". ¿Dónde está SSRF en la lista de 2025?', 'En 2025, SSRF pasó a formar parte de A01, Control de acceso roto. El puesto A10 ahora es el manejo inadecuado de condiciones excepcionales.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'Sigue en A10, con el mismo nombre', FALSE), (v_q, 2, 'Dentro de A01, Control de acceso roto', TRUE), (v_q, 3, 'Dentro de A05, Inyección', FALSE), (v_q, 4, 'Salió de la lista porque ya no es común', FALSE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 3, 'multiple_choice', '¿Qué categoría tuvo la mayor subida entre 2021 y 2025?', 'La configuración de seguridad incorrecta pasó del puesto 5 en 2021 al 2 en 2025.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'Inyección, del puesto 5 al 1', FALSE), (v_q, 2, 'Fallos criptográficos, del puesto 4 al 2', FALSE), (v_q, 3, 'Configuración incorrecta, del puesto 5 al 2', TRUE), (v_q, 4, 'Diseño inseguro, del puesto 6 al 4', FALSE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 4, 'multiple_choice', '¿Cómo se eligen las diez categorías del Top 10?', 'OWASP toma ocho categorías de los datos de aplicaciones probadas y dos de una encuesta a la comunidad, porque los datos no alcanzan a mostrar todos los riesgos.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'Las diez salen de una votación abierta en internet', FALSE), (v_q, 2, 'Las diez salen del número de CVE de cada año', FALSE), (v_q, 3, 'Las define un comité sin usar datos de aplicaciones', FALSE), (v_q, 4, 'Ocho salen de datos y dos de una encuesta a la comunidad', TRUE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 5, 'multiple_choice', 'La guía dice "A03: Inyección". ¿Qué categoría es la inyección en 2025?', 'La inyección bajó dos puestos: de A03 en 2021 a A05 en 2025. Sigue siendo un riesgo importante.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'A05:2025, Inyección', TRUE), (v_q, 2, 'A03:2025, Inyección', FALSE), (v_q, 3, 'A01:2025, Inyección', FALSE), (v_q, 4, 'Ya no está en la lista', FALSE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 6, 'multiple_choice', '¿Por qué A09 cambió "monitoreo" por "alertas"?', 'El cambio subraya que guardar registros no basta: tienen que generar alertas para que alguien reaccione a tiempo.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM question_activities WHERE question_id = v_q;
  INSERT INTO laboratory_question_options (question_id, option_order, option_text, is_correct) VALUES (v_q, 1, 'Porque ya no hace falta guardar registros', FALSE), (v_q, 2, 'Porque registrar sin avisar a nadie no sirve', TRUE), (v_q, 3, 'Porque ahora solo cuenta el monitoreo de red', FALSE), (v_q, 4, 'Porque se unió con la categoría de autenticación', FALSE)
  ON CONFLICT (question_id, option_order) DO UPDATE SET option_text = EXCLUDED.option_text, is_correct = EXCLUDED.is_correct;

  INSERT INTO laboratory_questions (laboratory_id, question_order, question_type, question_text, explanation)
  VALUES (v_lab, 7, 'activity_response', 'Clasifica cada categoría según lo que le pasó entre el Top 10:2021 y el 2025.', 'Nuevas: A03 y A10. Cambiaron de nombre o de alcance: A01 (suma SSRF), A07 y A09. Cambiaron de puesto: configuración incorrecta, criptografía, inyección y diseño inseguro. Igual: integridad del software o de los datos, en A08.')
  ON CONFLICT (laboratory_id, question_order) DO UPDATE SET question_type = EXCLUDED.question_type,
    question_text = EXCLUDED.question_text, explanation = EXCLUDED.explanation
  RETURNING id INTO v_q;
  DELETE FROM laboratory_question_options WHERE question_id = v_q;
  INSERT INTO question_activities (question_id, title, instructions_markdown, expected_action_key, success_feedback,
    is_published, activity_type, config, solution, accepted_action_keys, hint)
  VALUES (v_q, '¿Qué le pasó a cada una?', 'Ubica cada categoría de 2025 según su cambio frente a 2021. Si cambió de nombre o de alcance, va en esa columna aunque también se haya movido.', 'classify', 'Con esto puedes leer cualquier material de 2021 y saber dónde queda cada riesgo hoy.', TRUE, 'classify',
    $j${"buckets":[{"id":"nueva","label":"Nueva en 2025"},{"id":"alcance","label":"Cambió de nombre o de alcance"},{"id":"puesto","label":"Solo cambió de puesto"},{"id":"igual","label":"Igual que en 2021"}],"items":[{"id":"a10","text":"Manejo inadecuado de condiciones excepcionales (A10)"},{"id":"a03","text":"Fallos en la cadena de suministro de software (A03)"},{"id":"a01","text":"Control de acceso roto (A01), que ahora incluye SSRF"},{"id":"a07","text":"Fallos de autenticación (A07)"},{"id":"a02","text":"Configuración de seguridad incorrecta (A02)"},{"id":"a05","text":"Inyección (A05)"},{"id":"a06","text":"Diseño inseguro (A06)"},{"id":"a08","text":"Fallos de integridad del software o de los datos (A08)"}]}$j$::jsonb, $j${"answers":{"a10":"nueva","a03":"nueva","a01":"alcance","a07":"alcance","a02":"puesto","a05":"puesto","a06":"puesto","a08":"igual"}}$j$::jsonb, '{}'::text[], 'Revisa la tabla de la lección: la columna "En 2021" dice si la categoría es nueva, si se movió o si cambió de nombre.')
  ON CONFLICT (question_id) DO UPDATE SET title = EXCLUDED.title, instructions_markdown = EXCLUDED.instructions_markdown,
    expected_action_key = EXCLUDED.expected_action_key, success_feedback = EXCLUDED.success_feedback, is_published = TRUE,
    activity_type = EXCLUDED.activity_type, config = EXCLUDED.config, solution = EXCLUDED.solution,
    accepted_action_keys = EXCLUDED.accepted_action_keys, hint = EXCLUDED.hint;

  DELETE FROM laboratory_questions WHERE laboratory_id = v_lab AND question_order > 7;
  UPDATE laboratories SET quiz_questions_required = 7,
    estimated_minutes = estimate_lab_minutes(v_lab), points = recommended_lab_points(v_lab) WHERE id = v_lab;
  UPDATE courses SET content_reviewed_at = (now() AT TIME ZONE 'America/Bogota')::date WHERE slug = 'owasp-a01-control-acceso';

  -- Verificación: A01 queda con los labs de la definición, en su orden, y el lab nuevo con sus 7 preguntas
  SELECT array_agg(l.slug::text ORDER BY cm.position, l.position) = ARRAY['que-cambio-del-2021-al-2025', 'autenticacion-vs-autorizacion', 'modelos-y-politicas-de-acceso', 'idor-referencias-directas', 'escalada-horizontal-vertical', 'bypass-controles-prevencion', 'prevenir-control-acceso-roto', 'ssrf-server-side-request-forgery', 'ssrf-defensa']::text[] INTO v_ok
  FROM laboratories l JOIN course_modules cm ON cm.id = l.module_id JOIN courses co ON co.id = cm.course_id
  WHERE co.slug = 'owasp-a01-control-acceso';
  IF NOT v_ok THEN RAISE EXCEPTION 'A01 no quedó con los labs de la definición'; END IF;
  IF (SELECT COUNT(*) FROM laboratory_questions WHERE laboratory_id = v_lab) <> 7
     OR (SELECT COUNT(*) FROM laboratory_question_options o JOIN laboratory_questions lq ON lq.id = o.question_id
         WHERE lq.laboratory_id = v_lab) <> 24 THEN
    RAISE EXCEPTION 'El lab nuevo no quedó completo';
  END IF;
END $parche$;
