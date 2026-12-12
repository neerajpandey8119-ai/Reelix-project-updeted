import { Platform } from 'react-native';
import { fontFamily, type TextFont } from '@reelix/shared';

const SCRIPT_FONT = Platform.select({
  ios: 'Snell Roundhand',
  android: 'cursive',
  default: 'cursive',
});

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

/** Maps the four design font styles onto available platform families. */
export function textFontFamily(font: TextFont): string {
  switch (font) {
    case 'bold':
      return fontFamily.headingBold;
    case 'script':
      return SCRIPT_FONT ?? fontFamily.headingRegular;
    case 'serif':
      return SERIF_FONT ?? fontFamily.body;
    case 'clean':
    default:
      return fontFamily.bodySemiBold;
  }
}
