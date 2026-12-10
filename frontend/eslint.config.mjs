import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import jsdoc from "eslint-plugin-jsdoc";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Coding-Standard (PR-13): Jede exportierte Funktion, Komponente und Klasse hat einen Kommentar,
  // der Aufgabe und Zusammenspiel beschreibt – wie die Docstrings im Backend (ruff D-Regeln).
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}", "lib/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}"],
    plugins: { jsdoc },
    rules: {
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          require: { FunctionDeclaration: true, ArrowFunctionExpression: true, ClassDeclaration: true },
          checkConstructors: false,
        },
      ],
    },
  },
  // Ausnahme: Der Name der Symbole beschreibt sie vollständig (IconCalendar, IconMail …).
  { files: ["components/ui/icons.tsx"], rules: { "jsdoc/require-jsdoc": "off" } },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-e2e/**",
    "test-results/**",
    "playwright-report/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
