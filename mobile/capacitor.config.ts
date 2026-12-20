import type { CapacitorConfig } from '@capacitor/cli';

// Standalone app: the whole UI is bundled into the APK (`webDir`), there is no
// ATOM server to talk to, and there is no `server.url`. Gemini is called
// directly from the WebView with the key the user enters on the device.
const config: CapacitorConfig = {
  appId: 'io.github.kiranmantha.atom',
  appName: 'ATOM',
  webDir: 'dist',
  backgroundColor: '#090D16',
  android: {
    backgroundColor: '#090D16',
    allowMixedContent: false
  }
};

export default config;
