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
Límites por dirección, solo en memoria: 120 solicitudes por minuto y 20 jugadores nuevos cada 10 minutos.
Las direcciones IPv6 de una misma red (/64) cuentan como una.
La base crece hasta 100 MB. Si se llena, lo guardado se conserva y se puede consultar o borrar,
pero lo nuevo puede fallar con 500 hasta que se borre algo.

## API

Cuerpos JSON de hasta 1024 bytes con `Content-Type: application/json`.
Éxito: 200. Errores: `{error}` (400 datos inválidos, 401 identidad,
404 ruta, 413 tamaño, 415 formato, 429 límite, 500 error interno).

- `POST /api/player {name}` devuelve `{id,key}`. Guarde ambos en el dispositivo.
  No hay recuperación, salvo desde otro dispositivo conectado. Apodo no exclusivo de 2 a 16 caracteres: letras españolas,
  números, espacios, puntos de iniciales, guiones y guiones bajos. Hay filtro de insultos y enlaces.
- Envíe `Authorization: Bearer ID:KEY` en adelante (opcional para consultar).
  `PATCH /api/player {name}` cambia el apodo y `DELETE /api/player` borra
  jugador, partidas, resultados, dispositivos y avance. Ambos devuelven `{ok:true}`.
- `POST /api/run` sin cuerpo devuelve `{run}`. Al terminar, envíe
  `POST /api/score {run,wins}` con un entero de 1 a 999. Devuelve
  `{week,all}`, una fila por período. Cuenta la fecha del cierre.
- `GET /api/ranking?period=week` o `period=all` devuelve `{top,me}`.
  Hasta 50 filas y la propia (null sin identidad o marca). Cada fila:
  `{place,name,wins}`. Gana el empate quien alcanzó la marca primero.
  La semana empieza el lunes a medianoche en Costa Rica (UTC−6).
- `POST /api/link` devuelve `{code}`, como `K7Q4-MX2P`: sirve una vez, vence en
  10 minutos y anula el anterior. Solo se guarda su huella. `GET /api/link` devuelve
  `{state}`: `waiting`, `used` o `expired`.
- `POST /api/join {code}` devuelve `{id,key,name}`: ese dispositivo pasa a ser el mismo
  jugador. Si envía su identidad anterior, sus rachas se juntan, esa identidad
  se borra y su avance queda en `inherited` hasta que un dispositivo confirme que lo juntó.
  Cada intento cuenta como 12 solicitudes: diez por minuto.
- `DELETE /api/devices` deja conectado solo al dispositivo que lo pide.
- `GET /api/save` devuelve `{save,inherited}`: el avance, o null, y los que faltan por juntar,
  cada uno `{seq,save}`. `PUT /api/save {save,joined}` guarda el avance (hasta 8192 bytes) y
  borra los heredados hasta el `seq` indicado en `joined`, que es opcional. El servidor no lo interpreta: el juego lo limpia y lo junta al leerlo.

De cada jugador se guardan solo su mejor racha y la mejor de la semana, las únicas que
se muestran. Las demás se borran al registrar una nueva.

Cada partida dura hasta seis horas y se cierra una sola vez. Se descartan
resultados de menos de un segundo por moneda, pero el servidor no verifica los tiros: alguien que
espere puede inventar un resultado. El filtro de apodos tampoco es infalible.

## Administración

Con el mismo DB_PATH y directorio: `node admin.js list`,
`node admin.js rename ID "Nuevo apodo"` o `node admin.js delete ID`
(borrado definitivo). En Compose anteponga `docker exec l4-ranking`.
El servidor copia la base al arrancar y cada día en `auto-0`, `auto-1` y `auto-2.sqlite`,
junto a la base y por turnos. Protege de un error o un archivo dañado, no de perder el servidor.
Un jugador borrado puede seguir en esas copias hasta tres días.
Para guardar una copia fuera, detenga el servidor y copie la base a un lugar privado.
En Compose: `docker compose stop l4-ranking`, luego
`docker compose cp l4-ranking:/data/ranking.sqlite ./respaldo.sqlite`
(use un nombre nuevo) y `docker compose start l4-ranking`.
