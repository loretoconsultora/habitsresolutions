# Mi bienestar

App web personal con un inicio de bienvenida y tarjetas agrupadas por categoría.

**Bienestar**

- **Skin Care** (`/skincare`): rutina de día y de noche según el día de la semana, con checklist de pasos, vista semanal sincronizada con el calendario, historial y rachas. El registro empieza el 12 de diciembre de 2026. Las rachas de 3, 5, 7 y 30 días muestran una felicitación en la sección y en el inicio.
- **Ejercicio** (`/ejercicio`): ejercicios de brazo diarios (3 × 30 reps, nombres editables), gym con meta de 4 días por semana de lunes a domingo y racha semanal (desde la semana del 14 de diciembre de 2026, con 2 semanas previas cumplidas), y actividades extra con disciplina y calificación de 1 a 5 estrellas. Las de 4–5 estrellas se recuerdan la semana siguiente.

**Hobbies** (configurados en `src/lib/hobbies.ts`)

- **Guitarra** (`/guitarra`): mínimo 4 días de práctica por semana.
- **Pintura** (`/pintura`): al menos una pintura cada 2 semanas.
- **Fotografía** (`/fotografia`): un taller de práctica por semana, con tema, insights y aprendizajes.
- **Escultura** (`/escultura`): se habilita el 4 de enero de 2027; meta por definir.
- **Patinaje sobre hielo** (`/patinaje`): se habilita el 1 de febrero de 2027; una asistencia por semana.

**Crecimiento Personal**

- **Lectura** (`/lectura`): casilla diaria "Lectura de mínimo 15 páginas", asociada al libro en curso. Un libro a la vez: al terminarlo se puede empezar otro.
- **Escuchar Podcast** (`/podcast`): mínimo 2 capítulos por semana; al marcar cada casilla se registran título del podcast, autor y aprendizajes destacados.

Todas las rachas (días o semanas seguidas) muestran una felicitación al llegar a 3, 5, 7 y 30, en su sección y en el inicio.

**Metas**

- **Hábitos y Propósitos** (`/habitos`): propósitos de Año Nuevo, hábitos diarios, rachas y un mapa de las últimas 12 semanas.

## Perfiles y datos en la nube

Al abrir la app aparece la lista de perfiles. Cada persona entra tocando su nombre y escribiendo su PIN de 4 dígitos, y ve su registro desde cualquier dispositivo. Tras 5 intentos fallidos el perfil se bloquea 15 minutos.

Los datos se guardan en **Vercel Blob** (privado), un archivo por perfil en `profiles/<id>.json`, a través de las rutas `/api/*`. El PIN se guarda cifrado (scrypt) y la sesión es una cookie firmada.

Para activarlo en Vercel: **Storage → Create → Blob** y conectarlo a este proyecto. Eso agrega la variable `BLOB_READ_WRITE_TOKEN`; no hace falta nada más. Mientras no esté conectado, la app guarda solo en el navegador (`localStorage`), como antes.

En desarrollo local se puede usar una carpeta en lugar de Blob:

```bash
BLOB_LOCAL_DIR=./.blob-local npm run dev
```

La rutina de skin care se define en `src/lib/skincare.ts` (`WEEKLY_ROUTINE`).

## Desarrollo

```bash
npm install
npm run dev
```

Se despliega en Vercel desde este repositorio: la rama `main` publica en producción (habitsresolutions.vercel.app).
