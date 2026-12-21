# Moon Studio

Sitio web y sistema de turnos para Moon Studio. Permite conocer el estudio, sus servicios y profesionales, además de solicitar citas desde cualquier dispositivo.

Incluye un panel privado para administrar turnos, servicios, profesionales, horarios y días sin disponibilidad.

## Tecnologías

- React y Vite
- Node.js y Express
- MySQL
- Nginx

## Despliegue

La aplicación está desplegada en una instancia Ubuntu de Amazon Lightsail. Nginx sirve el frontend y actúa como proxy para la API, mientras que el backend y MySQL se ejecutan dentro del servidor.

La configuración contempla un dominio personalizado, conexión HTTPS y la incorporación de Cloudflare para administrar DNS, seguridad y caché.

### Primera instalación de Mi perfil en Lightsail

1. Desde el repositorio actualizado, aplicar `backend/src/config/galerias.sql` a la misma base MySQL de la API. Solo crea la tabla de galerías. Mantener disponible `frontend/src/data/team.js` en el servidor porque contiene las fichas originales que lee la API.
2. En `backend/.env`, definir `PROFILE_UPLOAD_DIR=/var/lib/moonstudio/fotos`. Crear esa carpeta con permisos de escritura para el usuario que ejecuta Node e incluirla en los respaldos junto con MySQL. Si se omite la variable se usa la carpeta moonstudio-photos del usuario de Node.
3. Ejecutar `npm ci --include=optional` dentro de backend en Linux para instalar Sharp y reiniciar únicamente la API de Moon Studio.
4. Incorporar el bloque `location ^~ /api/perfiles/` de `deploy/nginx/moonstudio.conf` al servidor HTTPS activo de Moon. Conservar la configuración TLS y de los demás sitios. Ejecutar `sudo nginx -t && sudo systemctl reload nginx`. Excluir la lista de perfiles de cualquier regla de caché de Cloudflare.
5. En frontend ejecutar `npm ci` y `npm run build`. Antes de editar, comprobar en Mi perfil que cada nombre corresponde a la ficha pública correcta. La primera asociación usa nombre completo o primer nombre único, sin acentos. Si no hay coincidencia se ofrece una ficha nueva. Para vincular una ficha existente con un alias, asignar su clave manualmente en MySQL antes de guardar.

Al guardar por primera vez se registran las fotos elegidas. Quitar una original la oculta de la galería sin borrar recursos del repositorio. Las nuevas fotos se guardan en disco y se eliminan al quitarlas y guardar. Los siguientes cambios no requieren compilar.
