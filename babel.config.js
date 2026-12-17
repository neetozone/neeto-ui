const defaultConfig = require("@neetohq/neeto-commons-frontend/configs/babel.js");
const { mergeDeepLeft } = require("ramda");

module.exports = api => {
  const commonConfig = defaultConfig(api);
  const plugins = commonConfig.plugins.map(plugin =>
    Array.isArray(plugin) && plugin[0] === "module-resolver"
      ? [plugin[0], { ...plugin[1], root: [] }]
      : plugin
  );
  const projectConfig = {
    plugins: [
      ...plugins,
      ["import", { libraryName: "antd", libraryDirectory: "lib" }],
    ],
  };

  return mergeDeepLeft(projectConfig, commonConfig);
};
