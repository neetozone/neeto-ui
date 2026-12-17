import commonsConfig from "@neetohq/neeto-commons-frontend/configs/nanos/eslint/index.mjs";
import storybook from "eslint-plugin-storybook";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    ignores: [
      "dist/**",
      "**/*.d.ts",
      "stories/assets/**",
      ".storybook/**",
      "babel.config.js",
      "rollup.config.js",
    ],
  },
  ...commonsConfig,
  ...storybook.configs["flat/recommended"],
  {
    rules: {
      "@neetohq/neeto/neetocommons-tips": "off",
      "@neetohq/neeto/no-blacklisted-imports": "off",
      "@neetohq/neeto/no-dangling-constants": "off",
      "@neetohq/neeto/prefix-neeto-ui-import-alias": "off",
      "@neetohq/neeto/ensure-zustand-stores-are-type-annotated": "off",
      "@neetohq/neeto/zustand-use-with-immutable-actions-wrapper-inside-create":
        "off",
      "@neetohq/neeto/no-missing-localization": "off",
      "import/extensions": ["error", "never", { pattern: { mdx: "always" } }],
      "import/order": "off",
      "no-unused-vars": ["error", { varsIgnorePattern: "^React$" }],
      "unused-imports/no-unused-imports": "off",
    },
  },
]);
