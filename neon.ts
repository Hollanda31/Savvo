import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  functions: {
    dados: { name: "Savvo dados", source: "functions/index.mjs" },
  },
});
