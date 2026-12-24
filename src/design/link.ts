import { type GestureResponderEvent, Linking, Platform } from 'react-native';

type Press = (event: GestureResponderEvent) => void;

/**
 * What makes a Pressable a link. In the browser it is a real one, with middle click and "copy the address".
 *
 * - `href` and `onPress`: a page of this app. A plain click moves there without loading anything; with Ctrl, Cmd or Shift the browser
 *   does what it always does.
 * - only `href`: an address outside. It opens beside the app, which stays where it is.
 */
export function linkTo(href: string | undefined, onPress: (() => void) | undefined): object {
  if (Platform.OS !== 'web' || !href)
    return { onPress: onPress ?? (href ? () => void Linking.openURL(href) : undefined) };
  if (!onPress) return { href, hrefAttrs: { target: 'blank', rel: 'noopener' } };
  const press: Press = (event) => {
    const { ctrlKey, metaKey, shiftKey } = event.nativeEvent as unknown as MouseEvent;
    if (ctrlKey || metaKey || shiftKey) return;
    event.preventDefault();
    onPress();
  };
  return { href, onPress: press };
}
