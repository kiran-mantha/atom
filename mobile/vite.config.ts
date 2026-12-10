import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The mobile client is fully standalone: assets are bundled into the Android
// APK and every data read/write stays on the device. There is no API or
// WebSocket proxy because there is no ATOM server in the loop.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174
  }
});
