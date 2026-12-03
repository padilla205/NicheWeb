# Niche

Niche es un clóset digital con red social y marketplace. Guardas tus prendas con fotos, armas outfits, los compartes con la comunidad y vendes o compras ropa entre usuarios.

**Pruébala:** https://niche-web-alpha.vercel.app

## Qué puedes hacer

- **Clóset:** sube tus prendas con la cámara o desde la galería, recorta y endereza las fotos, quita el fondo con IA (en tu propio navegador) y filtra por tipo, color, temporada o marca.
- **Escaneo con IA:** toma fotos de una prenda y la IA sugiere tipo, marca, década, colores y un precio estimado de reventa.
- **Outfits:** generador aleatorio que elige una prenda por categoría, respeta las que bloqueas y filtra por temporada. Los outfits se pueden compartir con un link público.
- **Feed:** publica tus outfits; da likes, comenta y responde comentarios.
- **Perfiles y seguidores:** perfil público con tu clóset, tus publicaciones y tus ventas.
- **Marketplace:** publica ventas, busca y filtra por precio, talla, marca o estado, y guarda tus favoritas. El trato se cierra fuera de la app, en persona.
- **Chat:** mensajes entre comprador y vendedor con fotos, reacciones y opción de bloquear.

Funciona en computadora y en celular.

## Tecnologías

- React, Vite y TypeScript
- Tailwind CSS, shadcn/ui y Motion para animaciones
- TanStack Query y React Router
- Supabase: inicio de sesión, base de datos Postgres, almacenamiento de fotos, tiempo real y Edge Functions
- Gemini (Google) para el escaneo de prendas
- Hosting en Vercel

## Correr el proyecto en tu computadora

Necesitas Node.js y un proyecto de Supabase.

```bash
git clone https://github.com/padilla205/NicheWeb.git
cd NicheWeb
npm install
cp .env.example .env.local   # llena la URL y la clave pública de tu proyecto de Supabase
npm run dev
```

Para compilar la versión de producción: `npm run build`.

Los cambios de la base de datos están en `supabase/migrations` y la función del escaneo en `supabase/functions/escanear-prenda`.

## Estado

En beta. Todas las tablas tienen seguridad por fila (RLS) en Supabase. Pagos dentro de la app y envíos están planeados para después de la beta.
