# La Cuarta

**Tira tu moneda contra la pared y déjala a una cuarta de la otra.** El juego de barrio de Costa Rica, en 3D, para celular, tableta o computadora.

**[Jugar en l4.ld9.dev](https://l4.ld9.dev/)** · [Guía de juego](docs/guia-de-juego.md) · [Qué cambió](CHANGELOG.md)

![Un tiro: la moneda rebota en la pared, cae a 13 cm de la otra y la mano mide la cuarta](docs/img/jugar.gif)

| Tirar | Duelo | Retos | Ranking | Personalizar |
|---|---|---|---|---|
| ![Apuntando un tiro en la playa](docs/img/tiro.jpg) | ![Duelo en la pulpería](docs/img/duelo.jpg) | ![Mapa de retos](docs/img/retos.jpg) | ![Podio semanal de rachas](docs/img/ranking.jpg) | ![Estelas del grupo Destellos](docs/img/personalizar.jpg) |

![Inicio de La Cuarta: el logo frente al patio y los modos de juego](docs/img/inicio.jpg)

## Qué trae

- **Cinco modos:** Retos, Racha, Duelo, Práctica y Reto del día.
- **72 retos** en seis lugares, iglesia incluida, cada uno con su piso, su pared y sus obstáculos.
- **60 retos del día** que no salen en el mapa, uno distinto cada fecha y el mismo para todos.
- **Duelo** de dos personas en el mismo aparato, o contra Beto, Don Memo y Abuela Luz, cada uno con su moneda y sus huellas.
- **Ranking** semanal e histórico, solo con un apodo.
- **El mismo usuario en varios dispositivos:** un código corto junta tu avance, sin correo ni contraseña.
- **En español y en inglés.**
- **Personalizar:** 220 diseños: 55 monedas, 55 estelas, 55 huellas y 55 grafitis que giras y agrandas. Todo se consigue jugando. Nada cuesta dinero ni cambia el tiro.

## Correrlo en tu computadora

Necesitas Node 26.

```sh
npm install
npm run play
```

| Quiero | Comando |
|---|---|
| Jugar | `npm run play` |
| Abrirlo en un celular de la misma red | `npm run play -- --host` |
| Probar también el ranking | `npm run ranking`, en otra ventana |
| Cambiar código y ver el resultado al instante | `npm run dev` |
| Correr las pruebas | `npm test` |

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/` | El juego: JavaScript, Three.js y la física de Rapier |
| `server/` | El ranking: Node y SQLite, sin dependencias. [Cómo funciona](server/README.md) |
| `docs/` | Guía, reglas, versiones y estado del proyecto |

- **Para jugar:** [guía de juego](docs/guia-de-juego.md) y [reglas con sus fuentes](docs/reglas.md)
- **Para publicar:** [versiones y actualizaciones](docs/versiones.md)
- **Para seguir el proyecto:** [estado actual](docs/repo-harness/current-state.md), [hoja de ruta](docs/repo-harness/roadmap.md), [decisiones](docs/repo-harness/decisions.md) e [investigación de física](docs/investigacion-fisica.md)

## Autor y licencias

Hecho por **Luis Diego Cubero Chavarría** ([LCubero](https://github.com/LCubero)).

- **Código:** [MIT](LICENSE).
- **Dibujos, sonidos, imágenes y textos originales:** [CC BY 4.0](LICENSE-ASSETS). Puedes usarlos si das crédito.
- **De terceros:** three.js, Rapier, Barlow Condensed, Nunito y la guía de Sculta conservan su licencia. Están en [CREDITS.md](CREDITS.md).

<!-- repo-harness-builder:start -->
<!-- doc-role:repository-harness -->
## Harness del repositorio

Este repositorio usa un harness generado de documentación y continuidad. Comience con [`REPO-HARNESS.md`](REPO-HARNESS.md) para las reglas operativas y con [`docs/repo-harness/usage.md`](docs/repo-harness/usage.md) para el flujo humano en español.

El contenido entre los marcadores `repo-harness-builder` es administrado por el constructor. El contenido fuera de los marcadores pertenece a quienes mantienen el repositorio.
<!-- repo-harness-builder:end -->
