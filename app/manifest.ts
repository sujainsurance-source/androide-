import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Orbit OS — DroidCloud",
    short_name: "Orbit OS",
    description: "A personal mobile-first cloud operating system experience.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#101326",
    theme_color: "#101326",
    categories: ["utilities", "productivity"],
  };
}
