import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.absydelivry.customer",
  appName: "Absy Delivry",
  webDir: "dist",
  server: {
    url: "https://supedelivy3.onrender.com/customer/login",
  },
};

export default config;
