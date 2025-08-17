import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";
import stylistic from "@stylistic/eslint-plugin";

export default defineConfig([
  stylistic.configs.customize({
    indent: 2,
    quotes: "double",
    semi: true,
  }),
  stylistic.configs.all,
  { files: ["**/*.{js,mjs,cjs,ts,mts,cts}"],
    plugins: { js,
      "@stylistic": stylistic },
    extends: ["js/recommended"],
    languageOptions: { globals: globals.node },
    rules: {
      "@stylistic/semi": "error",
      "@stylistic/quotes": "error",
    } },
]);
