# bu-datacontrol.github.io

Página de entrada del portafolio: **[bu-datacontrol.github.io](https://bu-datacontrol.github.io/)**

![Portada](assets/captura_portada.png)

- **Portada 3D** hecha con Three.js (WebGL). Las barras son las ventas trimestrales reales del proyecto [SARIMAX](https://github.com/bu-datacontrol/forecast-sarimax-palancas) y su forecast 2025 con banda P10–P90. El eje está truncado y la escena es de uso ilustrativo.
- **Del dato a la decisión:** el recorrido de punta a punta, del EEFF a la solución.
- **8 proyectos** con su demo en vivo y su código.

## Estructura

```
index.html                 página completa (HTML + CSS + JS)
assets/escena.js           escena 3D
assets/vendor/             Three.js r170 y sus módulos de postproceso (licencia MIT, incluida)
assets/img/                miniaturas de los proyectos
assets/banner.gif          banner animado para el README del perfil (generado con index.html?banner)
```

Sin dependencias externas ni CDN: todo se sirve desde este repositorio. La página respeta `prefers-reduced-motion` (sin animación) y muestra un fondo estático si el navegador no tiene WebGL. La etiqueta `noindex` evita que los buscadores la indexen.
