import type { MetadataRoute } from "next";
import { SCHOOL_NAME } from "@/lib/config";

// Served at /manifest.webmanifest — this is what PWABuilder reads.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SCHOOL_NAME} Online Voting`,
    short_name: "MOMA Vote",
    description: `Secure online voting for ${SCHOOL_NAME} student elections.`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#1E3A8A",
    theme_color: "#1E3A8A",
    lang: "en",
    dir: "ltr",
    categories: ["education", "productivity"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Vote with Pass Key",
        short_name: "Vote",
        description: "Enter your pass key and cast your vote",
        url: "/student/login",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Live Results",
        short_name: "Results",
        description: "See the live election results",
        url: "/results",
        icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
