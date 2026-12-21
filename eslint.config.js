// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
  },
  // `lint` covers the whole repo (`expo lint .`), so the import ban below reaches every folder
  {
    files: ["plugins/**/*.js", "scripts/**/*.mjs"],
    languageOptions: { globals: { __dirname: "readonly", Buffer: "readonly" } },
  },
  {
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react-native",
              importNames: ["Alert", "ActionSheetIOS"],
              message: "Ask with the app's own sheet: ask, tell or confirmDestructive from @/services/ask.",
            },
            {
              name: "react-native",
              importNames: ["Animated", "PanResponder"],
              message: "Use react-native-reanimated and react-native-gesture-handler (rules/react-native.md).",
            },
          ],
        },
      ],
    },
  },
]);
