# Prospección de Clínicas · Andalucía

Dashboard de leads para vender **automatización de captación de pacientes y recordatorio de citas por WhatsApp** a clínicas independientes de Andalucía (dental, estética, fisioterapia y veterinaria).

## Qué hay aquí

- **`informe-clinicas.html`** — El dashboard. Ábrelo con doble clic en cualquier navegador. No necesita internet ni instalación.
- **`data/clinicas.json`** — Los 105 leads en bruto (por si quieres reutilizar los datos en un CRM o una hoja de cálculo).

## Cómo se usa

- **Cifras arriba:** total de clínicas, ciudades/provincias cubiertas, reseñas sumadas y valoración media.
- **Gráficas:** reparto por ciudad y por tipo de clínica.
- **Listado en tarjetas:** busca por nombre/ciudad/servicio, filtra por tipo o ciudad, y ordena por puntuación, valoración o nº de reseñas. Hay atajos de "Solo con teléfono" y "Solo sin llamar".
- **En cada tarjeta:** toca el teléfono para llamar, pulsa **Ver en Maps** para abrir la ficha, marca **Ya la he llamado** y escribe tus **notas de la llamada**. Las marcas y notas se guardan en el navegador (localStorage), así que siguen ahí cuando vuelvas a abrir el archivo en el mismo equipo.

## Cómo se puntúa (0–100)

Se parte de una base y se suma/resta según lo interesante que es llamar a la clínica:

- **+** Tener teléfono (crítico). Sin teléfono pero con email suma poco; sin ninguno, resta.
- **+** Ser **independiente** y, dentro de eso, cuanto **más grande y completa** (equipamiento propio, varios especialistas, hospitalización, laboratorio…), mejor: más presupuesto.
- **−** Ser **cadena o franquicia** (Vitaldent, Cleardent, Dental Company, MiBO, Evidensia, Nexo…): quien coge el teléfono no decide.
- **−** Mostrar ya **automatización** (WhatsApp Business o reserva online funcionando): el problema que resuelves ya está cubierto y hay menos margen.
- Buenas reseñas suman; web e Instagram **no** puntúan (solo desempatan).

## Nota de método

Los datos se reunieron con búsquedas web públicas y directorios (valoración, reseñas, teléfono, servicios). El acceso automatizado directo a Google Maps y a las webs de las clínicas estaba bloqueado por la política de red del entorno de ejecución, por lo que **"teléfono sin confirmar"** significa que no se pudo verificar en la búsqueda, no que la clínica no lo tenga: el botón *Ver en Maps* lo resuelve. **Verifica el teléfono antes de llamar.**
