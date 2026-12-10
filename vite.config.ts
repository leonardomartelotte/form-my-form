import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    restoreMocks: true,
    // Load the library stylesheet so tests can check its tokens.
    css: { include: [/src\/lib\/index\.css/] },
  },
});
