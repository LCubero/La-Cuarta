# Versiones y actualizaciones

**La versión vive en un solo lugar: `package.json`.** De ahí sale la que se ve en «Cómo se juega» y la que anuncia el sitio.

## Qué número subir

| Cambio | Ejemplo | Sube |
|---|---|---|
| Arreglo o ajuste visual | 0.8.0 → 0.8.1 | El último |
| Algo nuevo para jugar | 0.8.1 → 0.9.0 | El del medio |
| Versión que Luis Diego dé por terminada | 0.9.0 → 1.0.0 | El primero |

La primera versión con número es la **0.8.0**, porque es la octava publicación.

## Cómo le llega a la gente

1. **Quien abre el juego** recibe siempre la última versión. El navegador no guarda la página.
2. **Quien lo tenía abierto** ve «Hay una versión nueva · Actualizar» al volver al inicio. El juego compara su número con `version.json`, como mucho cada diez minutos.
3. **Nunca se interrumpe una partida.** El aviso solo sale en el inicio.
4. **El progreso se conserva.** Está en el navegador y no depende de la versión.

## Sacar una versión

1. Sube el número: `npm version 0.8.1 --no-git-tag-version`.
2. Anota los cambios en [CHANGELOG.md](../CHANGELOG.md) bajo ese número.
3. Corre `npm test` y haz el commit.
4. Publica con la skill `l4-deploy`. Cada publicación necesita permiso de Luis Diego.
5. Cuando esté comprobada en vivo, marca el commit con la etiqueta `v0.8.1` y crea el release en GitHub.

Así, una etiqueta siempre señala algo que de verdad estuvo publicado.

## Dos reglas para no romper nada

- Un guardado viejo debe seguir abriendo. Si cambia el formato, se agrega una prueba con el anterior.
- El servidor del ranking se actualiza **antes** que el juego, y debe aceptar también la versión anterior.
