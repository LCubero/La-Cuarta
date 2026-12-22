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

## Repetir

`npm install` y luego `node research/physics/bench.mjs 1000`
