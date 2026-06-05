import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "What's My Offer",
    short_name: "WMO",
    description:
      "Know the true value of every job offer before you negotiate.",
    start_url: "/",
    display: "standalone",
    background_color: "#050507",
    theme_color: "#d9af4d",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}
