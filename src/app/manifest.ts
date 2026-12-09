import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flux Babies — Picnic OS",
    short_name: "Flux Babies",
    description:
      "Live social operating system for Flux Babies at Ndubuisi Kanu Park, Ikeja.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0B2118",
    theme_color: "#0B2118",
    icons: [
      {
        src: "/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
