# CentralFit · Brief de diseño y plan de trabajo de la landing

> **Cómo usar este archivo:** pégalo (o súbelo) al inicio de cualquier chat nuevo sobre la landing, o guárdalo en el conocimiento de un Proyecto de Claude. Con esto la IA recupera todo el contexto sin que se lo expliques otra vez. Si usas Claude Code o Cursor, guárdalo como `CLAUDE.md` o `.cursorrules` en la raíz del proyecto de la landing.

---

## 1. Qué es CentralFit

Sistema web de gestión para gimnasios (venezolano, multi-gimnasio). La app ya existe en https://centralfit.netlify.app/ (React + TypeScript + Prisma + Supabase). La landing es un **proyecto separado**; sus botones llevan al sistema.

### Funciones que se pueden promocionar
- Control de miembros: estado en tiempo real (activo / por vencer / vencido).
- Pagos en USD y Bs, varios métodos (efectivo, pago móvil, Binance, Zelle).
- Tasas BCV y Euro, intercambiables, que se actualizan solas cada día.
- Control de ingresos del gimnasio por el periodo que configure el dueño o recepcionista, con gráficos y reportes.
- Asistencia con códigos QR enviados al miembro; el QR indica si está al día y puede abrir el torniquete.
- Recordatorios personalizados: pagos por vencer y cumpleaños.
- Planes y precios configurables (diario, semanal, mensual, anual, personalizado), en varias divisas.
- Seguimiento del progreso de los usuarios (en construcción, ~60%).
- Actualizaciones gratuitas periódicas.

### ✅ Estado confirmado de las funciones (para la landing)
- **Acceso por QR: funciona al 100%.** Se promociona como función activa.
- **Huella digital / biometría: NO existe todavía.** Solo "Próximamente".
- **Seguimiento del progreso de los usuarios: en construcción.** Solo "Próximamente".
- Todo dato, cifra o testimonio que se muestre debe ser **real**. Nada inventado.
- El documento de referencia del amigo dice que el QR es "próximamente": está desactualizado, ignorar ese punto.

### Contacto (botones de WhatsApp)
- Papucho: 0424-3811068
- Socio/amigo (co-desarrollador): número por confirmar
- [ ] Decidir si habrá un solo botón (rotando o elegido por orden) o dos opciones visibles.

---

## 2. Objetivo y público

- **Objetivo único:** que el visitante **escriba por WhatsApp** para coordinar instalación, pagos y demás.
- **CTA principal:** "Escríbenos por WhatsApp" (mensaje precargado). **CTA secundario:** "Ver el sistema" (enlace a la app/demo).
- **Público principal:** dueños de gimnasios pequeños y medianos en Venezuela.
- **Público secundario:** personas que conocen a un dueño de gimnasio y pueden recomendar el sistema. La página debe entenderse en 5 segundos aunque no sepan de software.
- No competimos con grandes cadenas.

## 3. Oferta (única)

- **200 USD de pago inicial + 40 USD mensuales.**
- Incluye: sistema, instalación, mantenimiento, actualizaciones gratuitas, dominio y servidor.
- ❌ Ignorar cualquier precio, descuento u oferta que aparezca en el documento de referencia del amigo.

---

## 4. Identidad visual

| Uso | Color |
|---|---|
| Verde principal (acento, CTAs) | `#51E084` |
| Oscuro principal (fondos) | `#1B2026` |
| Rojo (vencido / alerta) | `#FFB4AB` |
| Amarillo (requiere atención) | `#FFB86E` |
| Texto y logo | `#FFFFFF` |

- Logo: **recibido en PNG transparente** (rombo con fisicoculturista en línea fina blanca + "CentralFit" en degradado verde). Funciona sobre fondos oscuros; no sobre claros. Para usarlo grande conviene una versión de mayor resolución o vectorizada.
- Tipografía: por definir en la Etapa 2 (una display con carácter para titulares + una sans limpia para texto). Evitar Inter/Roboto/Arial como fuente de titulares.
- Rojo y amarillo se usan **solo con significado** (estados de membresía), nunca como decoración.

## 5. Dirección creativa

**Concepto:** *storytelling de producto guiado por scroll*, estilo Apple, sobre fondo oscuro con acentos verdes. El visitante baja y el sistema "se revela": un mockup del dashboard se acerca, cambia de pantalla y se resalta cada función mientras avanza el scroll.

**Referencias (qué tomar de cada una):**
- **unseen.co** → atmósfera, tipografía, fondo líquido sutil, tarjetas que suben con el scroll.
- **stellar.work** → profesionalismo y sobriedad, imágenes que se desplazan fuera de su lugar, paleta controlada.
- **evina.com** → intro animada, contadores que suman al llegar, cambios de color de fondo por sección, aparición escalonada de textos.

**Decisiones:**
- Sin 3D real. Efecto "Apple" con elementos fijados (*pinned*) + animación atada al scroll + secuencia de frames/video para el momento estrella (hero o revelado del dashboard).
- Fondo líquido/gradiente animado **muy sutil**, en verde y oscuro de la marca. Partículas con el mouse solo en escritorio y de forma discreta.
- Los efectos sirven a la venta: cada animación debe ayudar a entender una función o a generar confianza, no solo lucir.

## 6. Estructura de secciones (borrador a validar en Etapa 1)

1. **Intro + Hero:** foto de gimnasio a pantalla completa con la promesa y el CTA; al bajar, el dashboard aparece sobre la foto.
2. **El problema:** registro manual, socios que entrenan sin pagar, falta de datos.
3. **La solución:** CentralFit como el "cerebro" del gimnasio.
4. **Recorrido de producto (pinned):** dashboard → membresías → pagos USD/Bs y tasas → asistencia por QR y torniquete → recordatorios.
5. **Números / confianza:** contadores animados (solo cifras reales y verificables).
6. **Cómo funciona la instalación:** pasos simples (contacto → instalación → listo).
7. **Precio:** 200 USD inicial + 40 USD/mes, qué incluye.
8. **Preguntas frecuentes.**
9. **CTA final + footer:** WhatsApp, enlace al sistema.

## 7. Tono de los textos

Español de Venezuela, cercano pero profesional. Frases cortas, beneficios antes que funciones ("deja de perder dinero por membresías vencidas", no "módulo de gestión de membresías"). Sin tecnicismos. No prometer nada que no esté confirmado en la sección 1.

---

## 8. Stack técnico

- **Vite + React + TypeScript + Tailwind CSS** (mismo ecosistema que la app).
- **GSAP + ScrollTrigger** para animaciones atadas al scroll; **Lenis** para scroll suave.
- Despliegue en **Netlify**, como sitio independiente.
- Imágenes en WebP/AVIF, secuencias de frames optimizadas, video con `poster`.

## 9. Reglas de calidad (no negociables)

- **Peso:** objetivo < 2 MB en la carga inicial; todo lo pesado con carga diferida. El público usa conexiones lentas y móviles de gama media/baja.
- **Móvil primero:** la mayoría de los dueños la verán desde el teléfono. Versión móvil con animaciones simplificadas.
- **Accesibilidad:** respetar `prefers-reduced-motion`, contraste suficiente, navegación por teclado.
- **Rendimiento:** animar solo `transform` y `opacity`; nada de layout thrashing.
- **SEO básico:** título, descripción, Open Graph, datos de la organización.
- **Entrega de código:** archivos completos listos para pegar, no diffs parciales.

---

## 10. Plan de trabajo por etapas

Cada etapa termina con una entrega y **tu aprobación** antes de pasar a la siguiente.

| # | Etapa | Qué se hace | Entregable | Necesito de ti |
|---|---|---|---|---|
| 0 | **Preparación** | Reunir material y cerrar los puntos por confirmar de la sección 1 | Checklist completo | Logo, capturas limpias del sistema, WhatsApp oficial |
| 1 | **Concepto y storyboard** | Definir la historia, el orden de secciones y qué pasa en cada scroll | Storyboard escrito sección por sección + borrador de textos en español | Aprobar o ajustar |
| 2 | **Sistema de diseño** | Tipografías, paleta aplicada, espaciados, botones, tarjetas, reglas de movimiento | Guía de diseño + tokens (Tailwind) | Elegir entre 2 o 3 opciones de estilo |
| 3 | **Estructura estática** | Construir todas las secciones sin animación, responsive, con textos reales | Proyecto base funcionando | Revisar en tu teléfono y PC |
| 4 | **Movimiento** | Intro, scroll suave, secciones pinned, revelados, contadores, fondo líquido | Landing animada | Probar y pedir ajustes |
| 5 | **Momento estrella** | Secuencia estilo Apple del dashboard (frames/video) | Hero o sección clave terminada | Aprobar |
| 6 | **Optimización** | Peso, móvil, rendimiento, accesibilidad, SEO, pruebas en conexión lenta | Reporte + correcciones | Probar en un teléfono modesto |
| 7 | **Publicación** | Deploy en Netlify, dominio, botones conectados a WhatsApp y al sistema, analítica básica | Landing en línea | Credenciales/dominio |

## 11. Material pendiente

- [x] Logo en PNG transparente (idealmente pedir versión de mayor resolución/SVG)
- [ ] Capturas de pantalla originales del sistema (idealmente sin mockup de laptop): dashboard, miembros, pagos, reportes
- [x] Confirmaciones de funciones (sección 1)
- [ ] Número de WhatsApp del socio
- [ ] Dominio propio para la landing (si lo hay)
- [ ] Fotos o videos de gimnasios (propios o de banco libre de derechos)
