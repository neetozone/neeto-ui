import path from "path";

import alias from "@rollup/plugin-alias";
import babel from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import resolve from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import svgr from "@svgr/rollup";
import { mergeDeepLeft } from "ramda";
import cleaner from "rollup-plugin-cleaner";
import copy from "rollup-plugin-copy";
import peerDepsExternal from "rollup-plugin-peer-deps-external";
import styles from "rollup-plugin-styles";

import packageJson from "./package.json";
import input from "./rollup-config/input";
import { getWatchConfig } from "./rollup-config/watchConfig";

const commonResolve = require("@bigbinary/neeto-commons-frontend/configs/nanos/webpack/resolve.js");
const projectResolve = require("./alias.js");

const { alias: aliasEntries } = mergeDeepLeft(projectResolve, commonResolve);

const config = args => {
  const { watchPlugins, appPath } = getWatchConfig();
  const destination = args.app ? appPath : __dirname;

  const plugins = [
    cleaner({
      targets: [path.resolve(__dirname, destination, `dist`)],
    }),
    peerDepsExternal(),
    alias({ entries: aliasEntries }),
    replace({
      "process.env.NODE_ENV": JSON.stringify("production"),
      preventAssignment: true,
    }),
    svgr(),
    babel({ exclude: "node_modules/**", babelHelpers: "runtime" }),
    resolve({
      preferBuiltins: true,
      extensions: [".js", ".jsx", ".svg"],
      moduleDirectories: ["node_modules"],
    }),
    commonjs({ include: /\**node_modules\**/ }),
    json(),
    styles({
      extensions: [".css", ".scss", ".min.css"],
      mode: ["extract", "index.css"],
    }),
    copy({
      targets: [
        {
          src: "src/translations",
          dest: path.resolve(destination, "dist/src"),
        },
      ],
    }),
    // Plugins for local development.
    ...watchPlugins,
  ];

  return {
    input,
    output: ["esm", "cjs"].map(format => ({
      dir: path.resolve(destination, `dist/${format === "cjs" ? "cjs/" : ""}`),
      format,
      sourcemap: true,
      exports: "auto",
      interop: "auto",
      assetFileNames: "[name][extname]",
      // Bundled third-party code imports @babel/runtime/helpers/esm/*, which
      // @babel/runtime 8 removed. The plain paths resolve to ESM via the
      // package's export conditions on runtime 7.13+ and on 8.
      paths: id =>
        id.replace(
          /^@babel\/runtime\/helpers\/esm\//,
          "@babel/runtime/helpers/"
        ),
    })),
    plugins,
  };
};

export default config;
