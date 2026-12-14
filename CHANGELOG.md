## Revision 39
- Enable gradient, pen and shape tools with canvas gestures, previews and contextual controls.
- Preserve Alt gestures for selection and cloning.
- Includes revision 38 bucket and text fixes.

## Revision 37
- Fix NSIS MessageBox syntax: at most two explicit return branches; Cancel falls through to skip optional AI.

# Changelog

All notable changes to Vyra will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Revisión 36]

- Corrección de tipos de clipFunc de Konva y comparación inalcanzable del pincel.

## [Revisión 31]

- Exportación: escala personalizada, límites de memoria, transparencia PNG/WebP/SVG, fondo blanco JPEG para documentos transparentes, ocultación de previsualización de pincel y errores visibles.

## [Revisión 29]

- Brand Kit: cuatro paletas, tres combinaciones tipográficas, edición y aplicación de fuentes, importación y reutilización de logotipos locales (8 de hasta 256 KB). Validación HEX y protección de capas bloqueadas.

## [Revisión 28]

- Nueva biblioteca gráfica local con 10 recursos SVG, categorías, búsqueda, favoritos y recientes persistentes. Inserción centrada como capas de imagen con proporciones conservadas.

## [Revisión 27]

- Biblioteca: 12 iconos SVG adicionales (20 en total), categorías, color previo a insertar y favoritos persistentes de iconos y stickers. Los iconos se insertan como capas de imagen SVG, no como trazados editables.

## [Revisión 24]

- Nueva capa desde selección temporal: copia los píxeles visibles a un PNG transparente independiente, conserva posición y dimensiones, respeta máscara activa y registra una operación de historial. No modifica la capa original.

## [Revisión 22]

- Contornos de selección alternantes blanco/negro cada 220 ms, con fotogramas precalculados, pausa en pestañas ocultas y respeto de movimiento reducido. La superposición sigue excluida de exportaciones.

## [Revisión 19]

- Varita mágica: clic normal crea una selección temporal con miniatura, inversión, cancelación y aplicación como máscara. Shift y Alt mantienen los modos directos.

## [Revisión 18]

- Varita mágica: Shift + clic oculta coincidencias con máscara no destructiva; Alt + clic conserva coincidencias. Intersección con máscara existente. Sin previsualización previa.

## [Revisión 17]

- Refinamiento de máscaras: expansión, contracción y suavizado con radio de 1–20 píxeles de máscara, vista ampliada y operaciones reversibles.

## [Revisión 16]

- Corrector con origen Alt + clic, transferencia de detalle y ajuste local de color, atajo J. Conserva alfa; no es relleno generativo.

## [Revisión 11]

- Pincel de restauración de transparencia desde la imagen original, con dureza, opacidad y flujo. Límite de 16 MP; no sustituye una máscara editable.
- Dos comprobaciones independientes del algoritmo; compilación e interacción pendientes.

## [Revisión 10]

- Eliminación por color contigua (4 vecinos) o global, tolerancia exacta y pruebas de conectividad.

## [Revisión 05]

- Integración de menú de escritorio, inspector y barra de estado; ver docs/REVISION_05.md.

## [1.0.0] - 2026-10-22

### Added
- **Core Visual Design Editor**:
  - Konva 2D multi-layer canvas with interactive viewport navigation (Pan, Zoom 10%-500%, Fit-to-screen).
  - Multi-handle bounding box transformation (scale, rotate, resize).
  - Smart snapping guides for canvas center and bounding boxes.
  - Text elements with typography styling (font family, weight, style, color, alignment, line height, letter spacing, shadows).
  - Vector shapes (Rectangles with border radius, Circles, Stars, Lines) with fill, stroke, and shadow controls.
  - Image element support with non-destructive image adjustments (brightness, contrast, saturation, blur).
  - Non-blocking Undo/Redo history stack (50 levels).
  - Autosave with visual status indicator.
- **Template System**:
  - Production-ready editable templates for YouTube Thumbnails, TikTok covers, Instagram posts, and Twitch banners.
- **Local AI Studio**:
  - ComfyUI integration (`http://127.0.0.1:8188`) with real-time WebSocket progress.
  - Dedicated Gaming Thumbnail Studio with tailored prompt and composition matrices.
  - Ollama integration (`http://127.0.0.1:11434`) for copywriting and prompt enhancement.
  - Built-in simulation mode for offline environments.
- **Brand Kit & Assets**:
  - Custom color palettes and typography presets.
- **Multi-Format Export Pipeline**:
  - PNG with alpha transparency.
  - JPEG with custom background color.
  - WebP with quality scaling.
  - Multiplier support ($1\times, 2\times, 3\times$).


## Revision 02 (source, unverified on Windows)
- NSIS checks each AI setup command and downloads a starter visual checkpoint.
- Native dependency commands check exit status; Ollama installer requires a valid Authenticode signature.
- Stop operations only target recorded Vyra-started processes with matching start time.
- Remaining: pinned dependencies, checkpoint hashes, real visual inference, Windows installer validation.

## Revision 03 (source)
- Setup requires actual completed Ollama inference and ComfyUI generation with a decodable 256px image using the selected checkpoint.
- Offline or invalid responses no longer pass verification; final setup checks both services.
- Added request deadlines and prompt ID validation; polling cancellation no longer sends a global interrupt from this path.
- Updated regression tests. Native Windows and real model execution remain unverified.

## Revision 04
- Conservative hardware reporting: unknown RAM/disk/VRAM no longer replaced by invented capacities; browser renderer does not prove CUDA.
- Native profile recommendations account for RAM and disk; NVIDIA detection requires a successful nvidia-smi query (not a full PyTorch compatibility test).
- Wizard respects selected starter profile and chooses 1B or 3B language model based on RAM; removes unsupported SDXL/Flux promises.
- Ollama setup inference requests immediate model unload; ComfyUI setup no longer returns success after an unverified timeout or browser-only model registration.
- Windows runtime, dependencies and GPU behavior remain untested.

## Revisión 06
- Barra de herramientas integrada, trazos básicos, navegación y cuentagotas. Ver docs/REVISION_06.md.

## Revision 07
- Rectangular, elliptical and freehand lasso layer selection by rendered bounds centre; Shift adds and Alt subtracts.
- Shift-click toggles layer selection; Delete removes selected layers; Escape clears selection.
- Raster export and thumbnail capture hide selection overlays and transformer temporarily.
- Geometry tests added; standalone geometry and TypeScript syntax checked. Full build and interactive tests not run. Pixel selection, masks, eraser and retouch remain pending.

## Revisión 08
- Borrador raster con transparencia y operación de historial por trazo.

## Revisión 09
- Eliminación global de píxeles por color con tolerancia, atajo W y deshacer. Límite 16 MP; no es selección contigua ni máscara editable.
- Pruebas unitarias añadidas; comprobación sintáctica y cuatro casos del algoritmo ejecutados independientemente.

## Revisión 12
- Máscaras raster no destructivas importadas, inversión, activación y eliminación. SVG bloqueado para máscaras activas. Pendiente validación interactiva y pincel de máscara.

## Revisión 13
- Pinceles de máscara para ocultar y revelar sin modificar la imagen; creación automática al pintar, controles de tamaño, dureza, opacidad y flujo. Recortes no admitidos en esta operación.

## Revisión 14
- Tampón de clonar con origen Alt + clic, mezcla alfa, dureza y flujo; límite 16 MP, sin recortes activos.
- Pendiente validación interactiva y compilación completa.

## Revision 15
- Local blur and sharpen brushes with alpha-preserving 5x5 neighbourhood, brush size, hardness, opacity and flow. Existing history integration. Healing brush remains pending.
- Syntax and isolated pixel tests passed; full build and UI validation pending.

## Revisión 20
- Selección geométrica temporal de píxeles (rectángulo, elipse y lazo), opcional frente al modo de capas.
- Unión y sustracción de regiones, inversión y aplicación mediante máscaras existentes.
- Limitada a imágenes sin giro, volteo o recorte; vista previa en miniatura.

## Revisión 21
- Superposición temporal de selección de píxeles en el lienzo, con tinte violeta y borde alternado estático (imágenes sin rotación ni volteo).
- Expansión y contracción de selecciones binarias con radio de 1–20 píxeles.
- La superposición pertenece a la capa de selección excluida de la exportación raster.

## Revisión 23
- Selección de objetos experimental por descripción con Ollama visual local: polígono aproximado, previsualización y conversión a máscara existente. Q activa la herramienta. Modelo visual instalado requerido; sin segmentación SAM ni fallback remoto.

## Revisión 25
- Copiar y cortar selección al portapapeles interno; pegar mediante el flujo existente. Corte no destructivo mediante máscara e historial. Menú Editar y Ctrl+C/X/V.

## Revision 26
- Eight original editable templates, dynamic categories, favorites and approximate SVG previews.
- Opening a template creates a separate project after checking local persistence; existing project ID is not overwritten.
- Preview supports text and rectangles only; full build and Windows validation pending.

## Revisión 30
- Perfiles de marca independientes, creación, cambio, renombrado y eliminación con confirmación. Migración inicial del Brand Kit anterior; errores de cuota visibles.

## Revision 32
- Local raster PDF (current page), TIFF RGBA, runtime-dependent AVIF, preview, DPI and blank print margins with crop marks. Multipage, PSD and CMYK remain pending.

## Revision 33
- Optional independent AI choices in NSIS, shared setup orchestration, logs, disk preflight, native error propagation and Windows build launcher.

## Revision 34
- Windows build diagnostics, stable setup output path, manual CI artifact build.

## Revision 35
- Corrected hardware fallback test and isolated setup orchestration tests from live AI services; added failure regression.

## Revision 38
- Enable text placement and bucket fill, keyboard shortcuts X/G, and contiguous native-resolution raster fill.
- Add bucket regression tests.
