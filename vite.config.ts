import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// `npm run preview` sends the same security headers as the live site.
const { headers } = JSON.parse(readFileSync("vercel.json", "utf8")) as {
  headers: { headers: { key: string; value: string }[] }[];
};

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      workbox: {
        // Every file is stored on the first visit, including the PDF reader.
        globPatterns: ["**/*.{html,js,mjs,css,svg,png,pdf}"],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      },
      manifest: {
        name: "Offline PDF Query",
        short_name: "PDF Query",
        description: "Ask questions about your PDFs. Nothing leaves your device.",
        theme_color: "#1c1917",
        background_color: "#fafaf9",
        display: "standalone",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  preview: {
    headers: Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value])),
  },
});
