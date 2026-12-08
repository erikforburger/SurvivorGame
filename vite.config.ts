import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Builds the whole game into one self-contained dist/index.html,
// so every build can be opened or shared as a single page.
export default defineConfig({
  plugins: [viteSingleFile()],
});
