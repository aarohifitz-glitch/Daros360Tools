import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daros 360 Tools",
    short_name: "Daros 360",
    description:
      "Free, browser-based utilities for images, PDFs, text, developers and everyday tasks.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#2563EB",
    icons: [
      {
        src: "/branding/daros-360-icon.png",
        sizes: "429x426",
        type: "image/png",
      },
    ],
  };
}
