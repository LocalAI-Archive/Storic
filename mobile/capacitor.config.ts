import type { CapacitorConfig } from "@capacitor/cli";

// Native Android shell for the phone UI. The web build in dist/ is bundled into the APK,
// so the app starts offline; only API calls go to VITE_API_BASE_URL (the owner's Tailscale HTTPS host).
const config: CapacitorConfig = {
  appId: "com.storic.app",
  appName: "Storic",
  webDir: "dist",
  backgroundColor: "#0f0f11",
  android: {
    allowMixedContent: false,
  },
  plugins: {
    // Dark UI: light status and navigation bar icons.
    SystemBars: { style: "DARK" },
  },
};

export default config;
