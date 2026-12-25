# Ranking de Racha

Desde `server/`, con Node 26, ejecute `node server.js`. No requiere npm.
Valores locales: `HOST=127.0.0.1`, `PORT=3000`, `DB_PATH=ranking.sqlite`.

En producción es el contenedor `l4-ranking`: sin puertos publicados, sin permisos
de administrador y con el disco de solo lectura, salvo su base. Caddy le reenvía
`/api/*` por la red interna `web`, bajo el mismo dominio del juego. Como Cloudflare
va delante, Caddy debe pasar la dirección real de cada visita; sin eso, el límite de
solicitudes se compartiría entre todos:

```
handle /api/* {
	reverse_proxy l4-ranking:3000 {
		header_up X-Forwarded-For {header.CF-Connecting-IP}
	}
}
```

`TRUST_PROXY=1` solo es seguro porque nadie más llega a ese contenedor.
Límite: 120 solicitudes por dirección por minuto, solo en memoria.

## API

Cuerpos JSON de hasta 1024 bytes con `Content-Type: application/json`.
Éxito: 200. Errores: `{error}` (400 datos inválidos, 401 identidad,
404 ruta, 413 tamaño, 415 formato, 429 límite, 500 error interno).

- `POST /api/player {name}` devuelve `{id,key}`. Guarde ambos en el dispositivo.
  No hay recuperación. Apodo no exclusivo de 2 a 16 caracteres: letras españolas,
  números, espacios, puntos de iniciales, guiones y guiones bajos. Hay filtro de insultos y enlaces.
- Envíe `Authorization: Bearer ID:KEY` en adelante (opcional para consultar).
  `PATCH /api/player {name}` cambia el apodo y `DELETE /api/player` borra
  jugador, partidas y resultados. Ambos devuelven `{ok:true}`.
- `POST /api/run` sin cuerpo devuelve `{run}`. Al terminar, envíe
  `POST /api/score {run,wins}` con un entero de 1 a 999. Devuelve
  `{week,all}`, una fila por período. Cuenta la fecha del cierre.
- `GET /api/ranking?period=week` o `period=all` devuelve `{top,me}`.
  Hasta 50 filas y la propia (null sin identidad o marca). Cada fila:
  `{place,name,wins}`. Gana el empate quien alcanzó la marca primero.
  La semana empieza el lunes a medianoche en Costa Rica (UTC−6).

Cada partida dura hasta seis horas y se cierra una sola vez. Se descartan
resultados de menos de un segundo por moneda, pero el servidor no verifica los tiros: alguien que
espere puede inventar un resultado. El filtro de apodos tampoco es infalible.

## Administración

Con el mismo DB_PATH y directorio: `node admin.js list`,
`node admin.js rename ID "Nuevo apodo"` o `node admin.js delete ID`
(borrado definitivo). En Compose anteponga `docker exec l4-ranking`.
Para respaldar, detenga el servidor y copie la base a un lugar privado.
En Compose: `docker compose stop l4-ranking`, luego
`docker compose cp l4-ranking:/data/ranking.sqlite ./respaldo.sqlite`
(use un nombre nuevo) y `docker compose start l4-ranking`.
