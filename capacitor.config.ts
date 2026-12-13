import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.absydelivry.customer",
  appName: "Absy Delivry",
  webDir: "dist",
  server: {
    // url: "https://supedelivy3.onrender.com/courier/login",
    // url: "http://supedelivy3.onrender.com/customer/login" ,
    url: "http://supedelivy3.onrender.com/admin/login",
    // url: "http://supedelivy3.onrender.com/restaurant/login" ,
  },
};

export default config;
