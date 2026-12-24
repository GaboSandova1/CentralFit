# CentralFit: scanner sin Enter y sonidos de membresía

## Resumen
1. La asistencia se registra aunque el scanner no envíe `Enter`.
2. Suena un tono distinto según la membresía esté al día o vencida, con interruptor en Configuración.

Solo cambia el frontend. No hay cambios en Prisma, Supabase, backend, dependencias ni variables de entorno.

## Archivos (dentro de `Frontend/src/`)
| Archivo | Cambio |
|---|---|
| `hooks/useGlobalScanner.ts` | Envía la lectura tras 150 ms de pausa |
| `lib/sounds.ts` (nuevo) | Genera los sonidos y guarda la preferencia |
| `components/Layout.tsx` | Suena al registrar por scanner |
| `views/Attendance.tsx` | Suena al registrar a mano o por el puente local |
| `components/SettingsModal.tsx` | Interruptor "Efectos de sonido" |

## Scanner
**Causa:** el código solo procesaba la lectura al recibir `Enter`.

**Ahora:** 7 u 8 dígitos con menos de 80 ms entre teclas, seguidos de 150 ms sin escribir, se envían solos. Si llega `Enter`, se envía de inmediato y una sola vez. La escritura manual sigue necesitando `Enter`.

Los tiempos se ajustan con `IDLE_SUBMIT_MS` (150) y el límite `80` del mismo archivo. Un scanner que tarde más de 80 ms entre caracteres no se detectará.

## Sonidos
- Al día (`Activo`): dos tonos agudos ascendentes.
- `Vencido`: dos tonos graves y más largos.
- No suena si la cédula no existe, si hay error o si se repite la entrada en menos de 1 minuto.
- Activado por defecto. Se guarda en el navegador de cada equipo, sin pulsar "Guardar Cambios".
- El navegador puede bloquear el audio hasta que haya un clic o una tecla en la página.

**Días de gracia:** la asistencia considera `Vencido` todo plan cuya fecha final ya pasó, aunque esté en gracia. Este comportamiento no se modificó.

## Instalar y desplegar
Desde la raíz del repositorio, en la rama `dev`, después de copiar la carpeta `Frontend`:

```bash
cd Frontend
npm install
npm run lint
npm run build
cd ..
git add Frontend/src
git commit -m "Scanner sin Enter y sonidos de membresía"
git push origin dev
```

Netlify desplegará si está configurado para hacerlo desde `dev`. No hace falta `prisma migrate` ni redesplegar Render.

**Deshacer:** `git revert HEAD` y `git push origin dev`.

## Pruebas realizadas
En Chromium, con los componentes `Layout`, `Attendance` y `SettingsModal`, la API simulada y sin estilos: scanner con y sin `Enter`, `Enter` atrasado, escritura manual, longitudes inválidas, foco en otros campos, lecturas repetidas, sonidos y persistencia del interruptor. Todo pasó.

**No probado:** el build de producción, la revisión de tipos completa, el aspecto visual, el backend real, el puente local y el scanner físico.

## Prueba en el gimnasio
- [ ] Escanear un miembro al día y uno vencido.
- [ ] Comprobar que cada uno queda registrado una sola vez.
- [ ] Escribir una cédula a mano y pulsar `Enter`.
- [ ] Desactivar el sonido, recargar y escanear.
- [ ] Confirmar que se oye bien con el ruido del gimnasio.
