import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StatusGate: API Flow Challenge", short_name: "StatusGate",
    description: "Game edukatif HTTP status code: seret request ke status code yang tepat.",
    start_url: "/", display: "standalone", background_color: "#0b1120", theme_color: "#0b1120",
    icons: [{ src: "/pwa-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
