# Investigación: física de la moneda

Medido el 21 de diciembre de 2026 con Rapier 0.21.0 en Node. Son pruebas numéricas: **falta que Luis Diego juzgue si se siente creíble**.

## Resultado

Rapier sirve para una moneda de 27,5 mm a escala real. Receta candidata:

| Ajuste | Valor |
|---|---|
| Paso fijo | 240 Hz |
| `lengthUnit` | 1, el valor normal |
| Forma | `roundCylinder`, canto redondeado al 90 % de la mitad del grosor |
| Colisión continua (CCD) | activada |
| Resistencia a rodar | 0,02 mientras toca el piso |
| Fricción y rebote | 0,4 y 0,45, provisionales |

## Mediciones, 1.000 tiros por variante

Tiros de 4 a 9 m/s; los fuertes, de 6,4 a 14,4 m/s.

| Variante | Atraviesan | Salen del piso | No paran en 15 s | De canto | Mitad para antes de | 95 % para antes de |
|---|---|---|---|---|---|---|
| **240 Hz** | 0 | 13 | 1 | 0,2 % | 1,49 s | 6,41 s |
| **240 Hz, fuertes** | 0 | 17 | 0 | 0,1 % | 1,75 s | 6,82 s |
| 120 Hz | 0 | 5 | 1 | 0,0 % | 1,40 s | 3,25 s |
| 120 Hz, fuertes | 2 | 7 | 0 | 0,0 % | 1,54 s | 3,11 s |
| 240 Hz, canto recto | 0 | 125 | 138 | 11,3 % | 1,46 s | 11,46 s |
| 240 Hz, `lengthUnit` 0,03 | 76 | 12 | 1 | 0,5 % | 1,42 s | 5,30 s |

## Qué aprendimos

- Reducir `lengthUnit`, un consejo tomado de otro juego, provoca que la moneda atraviese superficies a nuestra escala.
- El canto redondeado es indispensable.
- Sin resistencia a rodar, la moneda puede rodar casi sin frenar.
- Al principio el banco contaba como atravesadas las monedas que rodaban fuera del piso de prueba. Ya se separan.

## Límites y pendientes

- El grosor de 2 mm, la densidad del acero, la fricción y el rebote son supuestos.
- La moneda se hunde hasta unos 3,4 mm durante un impacto (percentil 95). Hay que ver si se nota.
- Un tiro de 1.000 no paró en 15 s: el juego necesita un cierre seguro.
- Solo se comprobó que cinco tiros se repiten igual en el mismo proceso. Falta comparar navegador, celular y distintas tasas de refresco.
- El costo fue de unos 5 ms por segundo simulado en esta computadora. Falta medirlo en un celular.

## Ajuste para que se vea natural

Medido el 22 de diciembre de 2026 con la física del juego, 1.600 tiros por variante. Los tiempos y distancias son de tiros sencillos desde el centro.

| Variante | Frena al rodar | 90 % para antes de | 90 % rueda de canto menos de | Distancia típica a la pared | Se gana |
|---|---|---|---|---|---|
| Anterior: 240 Hz, 4 iteraciones | 0,06 m/s² | 3,55 s | 2,47 s | 1,21 m | 16 % |
| **Actual: 240 Hz, 8 iteraciones y freno corregido** | 0,12 m/s² | 1,40 s | 0,23 s | 1,11 m | 14 % |
| Referencia fina: 960 Hz, 8 iteraciones | 0,12 m/s² | 1,75 s | 0,46 s | 1,00 m | 18 % |

- La moneda rodaba de canto mucho tiempo, sobre todo por falta de iteraciones: al calcular más fino, se cae antes.
- El freno al rodar actuaba a la mitad. Un disco que rueda frena a 2/3 × resistencia × gravedad; con 0,02 son 0,13 m/s².
- El costo no cambió: unos 7 ms por segundo simulado en esta computadora.
- Los mismos 1.000 tiros de control: ninguno atravesó superficies, todos terminaron y dieron igual a 30, 60 y 120 Hz.
- Siguen siendo supuestos: fricción 0,4, rebote 0,45 y resistencia 0,02. Falta medir una moneda real sobre cemento.
- En algunos golpes la moneda aún se hunde unos 3 mm por un instante. El ajuste de dureza de contacto de Rapier no actúa sobre paredes fijas en esta versión.

Fuentes: [Cross, 2018](https://doi.org/10.1088/1361-6404/aaaac9), solo el resumen: un disco de latón de 50,6 mm tarda de unos 3 s en lija a 30 s en vidrio, según la resistencia a rodar. [Hernández-Navarro y Piñero, 2022](https://arxiv.org/html/2103.10927v3), consultado por fragmentos: usa rebote constante, con 0,5 en su ejemplo. [Banco Central](https://www.bccr.fi.cr/cr/es/billetes-y-monedas/monedas/moneda-500-colones/reverso-comun.html), en el resultado de búsqueda: la moneda de 500 colones mide 28 mm y pesa 10,5 g; la nuestra, 27,5 mm y unos 9,3 g.

Encontradas pero no leídas: [Strzałko y otros, 2008](http://www.perlikowski.kdm.p.lodz.pl/papers/PR2008.pdf), la descarga falló; [Ma, Liu y otros, 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4123768/), no se pudo extraer el texto; [Hamilton Caster](https://www.hamiltoncaster.com/Portals/0/blog/White%20Paper%20Rolling%20Resistance.pdf), acceso denegado.

## Sonido

Todo se genera en el navegador, sin archivos. Cada golpe suma un toque seco de la superficie y los tonos en que vibra una moneda.

- Una moneda de 25 centavos de EE. UU. vibra desde unos 9,2 kHz, según el [informe del LLNL](https://st.llnl.gov/sites/default/files/inline-files/Mechanical_Waves_Sound_TechReport_1.pdf), consultado solo en el resultado de búsqueda. Por grosor entre radio al cuadrado, a la nuestra le tocan unos 8,2 kHz. La de cobre usa 7,8 y la de plata 8,5 para distinguir a cada jugador.
- El repiqueteo final sale del movimiento simulado: suena cada golpe contra el piso, con su fuerza.
- Ganar suena a marimba, con sus tonos en proporción 1 : 4 : 10 ([Princeton, 1999](https://soundlab.cs.princeton.edu/publications/1999_icmc_bar.pdf), consultado en el resultado de búsqueda). La melodía es propia.
- Se midieron volumen y tonos, sin saturación. Si suena bonito lo decide Luis Diego. La alternativa es grabar monedas reales.

## Repetir

`npm install` y luego `node research/physics/bench.mjs 1000`

## Prototipo gris

Usa la receta candidata, con pared y piso de colores provisionales y sin sonido, para juzgar la física y comparar dos controles:

- **A, marcar y jalar:** el punto de la pared fija la dirección. Al jalar, el lado del dedo decide desde dónde se tira y el largo decide la fuerza. Si el tiro da bono, se suelta con el aro de concentración cerrado.
- **B, un gesto:** empieza desde donde se tira, termina hacia donde va la moneda, y la rapidez es la fuerza. Llega al máximo con 7,4 alturas de pantalla por segundo; con 3, un deslizamiento normal ya salía al máximo.

La fuerza se ve en una barra vertical junto a la pared, con color, marcas cada 25 % y porcentaje. Sigue visible durante el vuelo.

### Concentración

El primer prototipo daba a cada tiro un giro fijo que desviaba la moneda. En 150 tiros suaves y rectos por caso, el desvío lateral típico fue de 35 cm con ese giro y de 1 cm con la moneda plana y sin giro.

- **Tiro sencillo, sin bono:** no hay aro y la moneda siempre sale plana. Lo pidió Luis Diego.
- **Aro cerrado:** sale plana y sin giro, y vuelve recta.
- **Aro abierto:** el temblor de la mano agrega inclinación y giro al azar. El rebote nunca se altera.
- **B** es muy rápido para el aro: siempre sale plana.

La ventaja es pequeña: en unos 450 tiros por caso hacia la moneda, con fuerza al azar, se ganó cerca del 26 % con el aro cerrado y del 22 % abierto. La distancia a la pared todavía varía bastante.

El patio, 4 × 4 m, es provisional.

**Desde el juego en `src/`**, el jugador camina con botones o teclado, la cámara lo sigue y el tiro sale de donde está parado. Al tirar, los pies no se mueven, como pidió Luis Diego: jalar hacia un lado dirige el tiro hacia el otro. Lo que sigue describe el prototipo.

Luis Diego se queda con los dos controles. El lado y la dirección salen del arrastre, no de barras, porque así lo pidió. Se puede tirar hasta 1,9 m a cada lado, casi en la línea del patio; la cámara gira con el tirador y la fuerza no cambia con el ángulo. **Ajustar** deja solo distancia (inicial 2,5 m), altura de la mano e inclinación de la moneda.

El punto se puede marcar en toda la pared del patio, hasta 2,4 m de alto. El zoom va de 0,6 a 5 veces: dos dedos, rueda, botones o teclas + y −. La vista se mueve a los lados con ← y →, dos dedos, botón derecho del mouse o Shift y rueda; al tirar vuelve al centro.

Los puntos siguen la regla 11 de [reglas](reglas.md). La moneda rival queda a 80 cm o más de la pared en cerca del 17 % de los casos.

Tirar de costado es más difícil pero posible. Con 24 monedas y 81 tiros planos por moneda y posición, desde 2,5 m, se ganó el 31 % de frente, el 22 % a 50 cm, el 12 % a 1 m y el 7 % a 1,9 m. Todas las monedas tuvieron al menos un tiro ganador desde cada posición.

Abrir en esta computadora: `npm run play`. Para un celular en la misma red: `npm run play -- --host`. Pruebas: `npm test`.

Referencia sobre controles: [Swipe or Pull Back?](https://nesimapps.com/blog/swipe-or-pull-back-mobile-bowling-throw-control-first-playtest/) cambió el deslizamiento por jalar y soltar en un juego de bolos. Se basa en la prueba de una sola persona, así que no decide por nosotros.
