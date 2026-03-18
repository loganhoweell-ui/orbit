import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.orbit.app',
  appName: 'Orbit',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#111827',
      showSpinner: false,
    },
    StatusBar: {
      overlaysWebView: true,
      style: 'Dark',
      backgroundColor: '#111827',
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
}

export default config
