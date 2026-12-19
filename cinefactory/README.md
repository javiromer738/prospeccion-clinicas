# CineTop · Fábrica de páginas «Las mejores películas»

Web pública de listas de películas (las mejores de acción, de terror de los 80, españolas, de viajes en el tiempo…) generada por una **fábrica automática** a partir de un catálogo de películas reales, con un **panel privado** para controlar visitas, ingresos y producción.

## Qué hay dentro

| Parte | Ruta | Qué hace |
|---|---|---|
| Web pública | `/` | Portada, listas (`/mejores-…`), fichas (`/pelicula/…`), géneros (`/genero/…`), páginas legales, `sitemap.xml`, `robots.txt`, `ads.txt` |
| Panel privado | `/panel` | Dashboard, Fábrica, Páginas, Catálogo, Visitas, Google y SEO, Ingresos y gastos, Configuración |
| Fábrica | `src/lib/factory.ts` | Combina el catálogo (género × década × país × temática × director), redacta cada página, filtra por calidad y duplicados, y publica con cupo diario |
| Catálogo base | `src/data/catalog.ts` | 300 películas reales en 19 géneros: datos factuales + sinopsis y valoración propias (sin pósters ni textos copiados) |
| Analítica propia | `POST /api/t` | Cuenta visitas por página, fuente (Google, Bing, redes, directo) y país aproximado. Sin cookies, sin IPs, descarta robots |
| Cron | `GET /api/factory/run?token=…` | Ejecución diaria automática de la fábrica |

Con el catálogo actual salen **129 páginas** posibles; al ritmo por defecto (10/día) son unas dos semanas de producción. Cada película que añadas abre combinaciones nuevas.

## Principios (por qué está hecho así)

- **Nada inventado:** las métricas solo muestran datos registrados. Los datos de demostración llevan la marca **DEMO** y se borran con un clic.
- **Calidad antes que cantidad:** Google penaliza el «contenido masivo» generado en serie. Por eso hay cupo diario, nota de calidad mínima, filtro anti-duplicados (80 % de películas en común) y revisión humana opcional.
- **Sin derechos de terceros:** sin pósters ni sinopsis copiadas. Los «pósters» son tipográficos.

## Tecnología

Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS 4 · Prisma 7 con **MySQL/MariaDB** (incluida en el hosting de Hostinger) · Recharts · autenticación propia (bcrypt + sesiones en base de datos, cookie httpOnly) con roles Administración / Editor / Analista · pdfkit para informes.

## Desarrollo local

```bash
cp .env.example .env          # y rellena DATABASE_URL
npm install
npx prisma migrate deploy
ADMIN_PASSWORD="una-clave-larga" npm run db:seed   # crea admin + catálogo
npm run dev
```

`npm run db:demo` carga además visitas e ingresos **DEMO** (necesita páginas publicadas: ejecuta antes la fábrica desde el panel).

## Despliegue en Hostinger (Node.js)

1. **Base de datos:** hPanel → Bases de datos → crear una base MySQL y un usuario.
2. **Web Node.js:** hPanel → Sitios web → Añadir → Node.js, conectada a este repositorio (carpeta `cinefactory`). Comandos: `npm install`, `npm run build` y `npm start`. `start` aplica las migraciones antes de arrancar.
3. **Variables de entorno** (en la configuración de la app, nunca en el código):
   - `DATABASE_URL=mysql://USUARIO:CLAVE@127.0.0.1:3306/BASE`
   - `SITE_URL=https://tu-dominio.com`
   - `FACTORY_CRON_TOKEN=<cadena aleatoria larga>`
   - Opcional: `INDEXNOW_KEY=<cadena aleatoria>` (avisa a Bing al publicar)
4. **Primer acceso:** abre `https://tu-dominio.com/panel`. Al no haber usuarios, te pedirá crear la cuenta de administración; el «código de instalación» es el valor de `FACTORY_CRON_TOKEN`.
5. **Producción diaria:** hPanel → Avanzado → Tareas Cron, una vez al día:
   `curl -s "https://tu-dominio.com/api/factory/run?token=TU_TOKEN"`
6. **Google:** da de alta el dominio en Search Console y envía `https://tu-dominio.com/sitemap.xml` (ver Panel → Google y SEO).
7. **Datos legales:** Panel → Configuración (titular, NIF, correo). Son obligatorios por la LSSI y necesarios para AdSense.

## Seguridad

Contraseñas con bcrypt (coste 12) · sesiones aleatorias de 256 bits guardadas como hash SHA-256 · cookie `httpOnly`, `SameSite=Lax` y `Secure` en producción · comprobación de permisos en cada acción del servidor · límite de intentos de acceso · token del cron comparado en tiempo constante · cabeceras de seguridad · CSV protegido contra inyección de fórmulas · panel con `noindex` y bloqueado en `robots.txt` · registro de actividad.

Más detalle sobre el negocio y las próximas fases en [`docs/ESTRATEGIA.md`](docs/ESTRATEGIA.md).
