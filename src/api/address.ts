import Constants from 'expo-constants';

/**
 * A phone needs a whole address. While developing it asks the computer from which the app came: its dev server hands /api on to
 * the server, as it does for the browser.
 */
const given = process.env.EXPO_PUBLIC_API_URL;
const computer = Constants.expoConfig?.hostUri;

export const apiAddress = `${given ?? (computer ? `http://${computer.split('/')[0]}` : 'http://localhost:4017')}/api`;
