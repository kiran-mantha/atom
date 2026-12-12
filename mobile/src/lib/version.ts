import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export interface InstalledVersion {
  version: string;
  build: string;
}

/** Resolves the installed app version: native getInfo() when packaged, build-time define on web. */
export async function getInstalledVersion(): Promise<InstalledVersion> {
  if (Capacitor.isNativePlatform()) {
    try {
      const info = await CapApp.getInfo();
      if (info.version) {
        return { version: info.version, build: info.build || '' };
      }
    } catch {
      // fall through to the build-time value
    }
  }
  return { version: __APP_VERSION__, build: __APP_BUILD__ };
}
