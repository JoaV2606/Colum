# Colum

Colum es una aplicación gratuita y de código abierto en español de Joaquin Rodrigo Vera Chávez. Combina páginas con un editor por bloques, tareas y tableros Kanban. [@JoaV2606 en GitHub](https://github.com/JoaV2606)

## Espacio en el navegador

Colum abre directamente en el espacio de trabajo, sin registro ni cuenta. Cada navegador guarda sus propias páginas, tareas y tableros en IndexedDB. Los cambios se conservan al recargar en el mismo navegador y en la misma dirección. Borrar los datos del sitio elimina ese espacio local.

- En **Páginas** puedes crear documentos y subpáginas. El editor tiene bloques de párrafo, encabezado, tarea y código. En un bloque vacío, pulsa **/** para elegir el tipo.
- Las tareas incluidas en las páginas también aparecen en **Tareas de las páginas**. Puedes crearlas o marcarlas desde esa vista.
- En **Mis tableros** puedes crear tableros, personalizar listas, organizar tarjetas con arrastre y filtrarlas por prioridad, etiqueta, responsable o vencimiento.

## Ejecutar en el equipo

Necesitas Node.js 22.13 o posterior. En Windows, ejecuta `npm.cmd start` en la carpeta del proyecto. En macOS o Linux, ejecuta `npm start`. Abre [Colum en el navegador](http://127.0.0.1:4173/) para usar la misma edición que se publica en GitHub Pages.

Para abrir la edición de escritorio, ejecuta `npm run desktop` (`npm.cmd run desktop` en Windows) y abre [Colum con SQLite](http://127.0.0.1:4174/). Esta edición usa la base existente en `.colum/local.sqlite`. `npm run build` genera el Worker en `dist/server/index.js`.

## Publicar en GitHub Pages

1. Sube el código a la rama `main` de tu repositorio.
2. En **Settings → Pages → Build and deployment**, elige **GitHub Actions** como fuente.
3. En **Actions**, ejecuta el flujo **Publicar Colum**. Los siguientes cambios de `main` activarán el mismo flujo. [Publicación mediante GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

Para previsualizar la demo, ejecuta `npm run pages:build` y sirve `dist-pages/` por HTTP. Por ejemplo, `python -m http.server 8080 --directory dist-pages` y abre [la demo local](http://127.0.0.1:8080/). La compilación estática funciona desde una subcarpeta, como `/Colum/`.

## Referencias y licencia

- [Margen](https://github.com/JoaV2606/Margen) sirvió de referencia para el editor por bloques, las subpáginas y las tareas del cuaderno.
- [Codynn](https://www.youtube.com/watch?v=SGkujRfDgFM), [PedroTech](https://www.youtube.com/watch?v=ugxI1o5SyMs) y [Code With Antonio](https://www.codewithantonio.com/workshops/trello-clone/introduction-and-demo~htaex) inspiraron la estructura de tableros, listas, tarjetas y espacios.

El código se distribuye bajo la [licencia MIT](LICENSE). La portada `public/cover.webp` se generó con ImageGen a partir de una descripción de montañas islandesas al anochecer con un río azul eléctrico.

