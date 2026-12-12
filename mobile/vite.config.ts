import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Version is read straight from package.json so the web build and the native
// APK report the same number.
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string;
};

// The mobile client is fully standalone: assets are bundled into the Android
// APK and every data read/write stays on the device. There is no API or
// WebSocket proxy because there is no ATOM server in the loop.
export default defineConfig({
  plugins: [react()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    // Web/dev has no native build number; the native getInfo() supplies it.
    __APP_BUILD__: JSON.stringify('')
  },
  server: {
    port: 5174
  }
});
