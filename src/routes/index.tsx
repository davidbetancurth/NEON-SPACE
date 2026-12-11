import { createFileRoute } from "@tanstack/react-router";
import { GalaxyFighter } from "@/components/GalaxyFighter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Galaxy Fighter — Arcade de naves contra aliens" },
      { name: "description", content: "Pilota un avión de combate, derrota aliens en 50 niveles, mejora tus armas y vence al jefe final." },
      { property: "og:title", content: "Galaxy Fighter — Arcade de naves contra aliens" },
      { property: "og:description", content: "50 niveles, jefes y mejoras de armas en un shooter estilo Galaga." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GalaxyFighter,
});