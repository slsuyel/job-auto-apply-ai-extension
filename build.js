import { build } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";
import fs from "fs";

const __dirname = resolve();

async function runBuild() {
  console.log("Building popup and options...");
  // 1. Build Popup and Options
  await build({
    root: resolve(__dirname),
    plugins: [react()],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: resolve(__dirname, "popup.html"),
          options: resolve(__dirname, "options.html"),
        },
      },
    },
  });

  console.log("Building background script...");
  // 2. Build Background Script
  await build({
    root: resolve(__dirname),
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    build: {
      outDir: "dist",
      emptyOutDir: false,
      lib: {
        entry: resolve(__dirname, "src/background/index.ts"),
        name: "background",
        formats: ["iife"],
        fileName: () => "background.js",
      },
      rollupOptions: {
        output: {
          extend: true,
        },
      },
    },
  });

  console.log("Building content script...");
  // 3. Build Content Script
  await build({
    root: resolve(__dirname),
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
      },
    },
    build: {
      outDir: "dist",
      emptyOutDir: false,
      lib: {
        entry: resolve(__dirname, "src/content/index.ts"),
        name: "content",
        formats: ["iife"],
        fileName: () => "content.js",
      },
      rollupOptions: {
        output: {
          extend: true,
        },
      },
    },
  });

  // Copy manifest.json to dist
  console.log("Copying manifest.json and icons...");
  fs.copyFileSync(
    resolve(__dirname, "manifest.json"),
    resolve(__dirname, "dist/manifest.json"),
  );

  // Copy icons folder if it exists in root
  if (!fs.existsSync(resolve(__dirname, "dist/icons"))) {
    fs.mkdirSync(resolve(__dirname, "dist/icons"), { recursive: true });
  }

  if (fs.existsSync(resolve(__dirname, "icons"))) {
    const files = fs.readdirSync(resolve(__dirname, "icons"));
    for (const file of files) {
      fs.copyFileSync(
        resolve(__dirname, "icons", file),
        resolve(__dirname, "dist/icons", file),
      );
    }
  }

  console.log("Build completed successfully!");
}

runBuild().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});
