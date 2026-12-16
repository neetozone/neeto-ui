const defaultConfig = require("@bigbinary/neeto-commons-frontend/configs/babel.js");
const { mergeDeepLeft } = require("ramda");

// With a version of 7.27 or later, transform-runtime imports the
// `helpers/regenerator*` helpers instead of `@babel/runtime/regenerator`,
// which @babel/runtime 8 no longer exports.
const TRANSFORM_RUNTIME = [
  "@babel/plugin-transform-runtime",
  { version: "7.27.0" },
];

module.exports = api => {
  const commonConfig = defaultConfig(api);
  const projectConfig = {
    plugins: [
      ...commonConfig.plugins.map(plugin =>
        plugin === "@babel/plugin-transform-runtime"
          ? TRANSFORM_RUNTIME
          : plugin
      ),
      ["import", { libraryName: "antd", libraryDirectory: "lib" }],
    ],
  };

  return mergeDeepLeft(projectConfig, commonConfig);
};
