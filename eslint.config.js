// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*"],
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
          ],
        },
      ],
    },
  },
]);
