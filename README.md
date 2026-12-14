# Mi bienestar

App web personal con un inicio de bienvenida y una tarjeta por cada sección:

- **Skin Care** (`/skincare`): rutina de día y de noche según el día de la semana, con checklist de pasos, vista semanal sincronizada con el calendario, historial y rachas. El registro empieza el 12 de diciembre de 2026. Las rachas de 3, 5, 7 y 30 días muestran una felicitación en la sección y en el inicio.
- **Ejercicio** (`/ejercicio`): ejercicios de brazo diarios (3 × 30 reps, nombres editables), gym con meta de 4 días por semana de lunes a domingo y racha semanal (desde la semana del 14 de diciembre de 2026, con 2 semanas previas cumplidas), y actividades extra con disciplina y calificación de 1 a 5 estrellas. Las de 4–5 estrellas se recuerdan la semana siguiente.
- **Hábitos y Propósitos** (`/habitos`): propósitos de Año Nuevo, hábitos diarios, rachas y un mapa de las últimas 12 semanas.

Los datos se guardan en el navegador (`localStorage`). Desde Hábitos → Progreso se puede descargar y restaurar una copia en JSON.

La rutina de skin care se define en `src/lib/skincare.ts` (`WEEKLY_ROUTINE`).

## Desarrollo

```bash
npm install
npm run dev
```

Se despliega en Vercel desde este repositorio.
