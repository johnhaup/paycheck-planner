const { AndroidConfig, withAndroidStyles } = require("expo/config-plugins");

// The font resource family the expo-font config plugin writes for "Manrope" (`res/font/xml_manrope.xml`).
const FONT = "@font/xml_manrope";

/**
 * Makes Manrope the app theme's font, so native Android views that take no font from JavaScript draw in it too.
 * react-native-screens has no font option for the header search field (`headerSearchBarOptions`: its
 * `SearchViewFormatter` sets colours and the hint only), so the field's EditText otherwise falls back to Roboto.
 * React Native text sets `fontFamily` itself and is not affected.
 */
module.exports = function withAndroidThemeFont(config) {
  return withAndroidStyles(config, (stylesConfig) => {
    const parent = AndroidConfig.Styles.getAppThemeGroup();
    for (const name of ["android:fontFamily", "fontFamily"]) {
      stylesConfig.modResults = AndroidConfig.Styles.assignStylesValue(stylesConfig.modResults, {
        add: true,
        parent,
        name,
        value: FONT,
      });
    }
    return stylesConfig;
  });
};
