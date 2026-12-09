import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flux Babies",
    short_name: "Flux Babies",
    description:
      "Flux Babies picnic app for December 23 at Ndubuisi Kanu Park, Ikeja.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F4F5F6",
    theme_color: "#0E2A1F",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
