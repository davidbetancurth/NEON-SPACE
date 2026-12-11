# NEON-SPACE

Videojuego móvil 2D tipo **Space Shooter**, desarrollado para Android con Kotlin y Jetpack Compose.

## Descripción

El jugador controla una nave espacial ubicada en la parte inferior de la pantalla, se desplaza mediante gestos táctiles y debe enfrentar enemigos que aparecen en pantalla y avanzan hacia el jugador.

El proyecto contempla la evolución de las mecánicas básicas hacia un videojuego con disparos, colisiones, vidas, puntuación, enemigos con distintos comportamientos, niveles progresivos, mejoras, jefes, efectos audiovisuales y persistencia de estadísticas.

## Objetivo

Construir un videojuego Android 2D modular, funcional y progresivo, con una experiencia de juego inspirada en los juegos arcade espaciales.

## Tecnologías previstas

- Kotlin
- Android
- Jetpack Compose
- Android Studio

## Historias de usuario

| ID | Historia | Prioridad |
|---|---|---|
| HU-01 | Reestructuración y arquitectura del videojuego | Alta |
| HU-02 | Sistema de disparos de la nave | Alta |
| HU-03 | Sistema de colisiones | Alta |
| HU-04 | Sistema de vidas y estados del juego | Alta |
| HU-05 | Sistema de puntuación y récords | Alta |
| HU-06 | Enemigos con diferentes comportamientos | Alta |
| HU-07 | Niveles y dificultad progresiva | Media |
| HU-08 | Power-Ups y mejoras de la nave | Media |
| HU-09 | Jefes finales (Boss Battles) | Media |
| HU-10 | Interfaz gráfica y experiencia de usuario | Media |
| HU-11 | Efectos visuales y sonoros | Media |
| HU-12 | Persistencia de información y estadísticas | Media |

## Plan de trabajo

1. Fundamentación: HU-01 y HU-02.
2. Mecánicas básicas: HU-03, HU-04 y HU-05.
3. Jugabilidad: HU-06 y HU-07.
4. Experiencia avanzada: HU-08, HU-09 y HU-10.
5. Producto final: HU-11 y HU-12.

## Nota de revisión

La documentación base presenta una posible inconsistencia en el detalle de HU-07 respecto a los requisitos de jefes finales. Se debe confirmar esa asignación con el equipo o el instructor antes de convertirla en criterios definitivos de aceptación.


## Primera versión jugable

Se añadió una base Android con Jetpack Compose y una primera versión del juego:

- Nave controlada mediante pulsación: mantener para subir y soltar para bajar.
- Obstáculos tipo compuerta que se desplazan por la pantalla.
- Detección de colisiones y fin de partida.
- Puntuación y récord durante la sesión.
- Pantalla de inicio y botón para reiniciar.
- Estética espacial con fondo oscuro y elementos neón.

## Abrir el proyecto

1. Clona o descarga este repositorio.
2. Abre la carpeta raíz `NEON-SPACE` desde Android Studio.
3. Usa JDK 17 y permite que Android Studio sincronice los plugins y dependencias de Gradle.
4. Ejecuta la configuración `app` en un emulador o dispositivo Android.

Esta es una primera versión funcional de la mecánica principal; todavía faltan pruebas en dispositivo, recursos gráficos/sonoros definitivos, niveles y persistencia del récord.
