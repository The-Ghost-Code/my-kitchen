const { devices } = require("@playwright/test");
module.exports = {
  testDir: "tests",
  timeout: 15000,
  use: { baseURL: "http://127.0.0.1:8031" },
  projects: [
    { name: "desktop", use: devices["Desktop Chrome"] },
    { name: "phone", use: devices["iPhone 13"] },
  ],
  webServer: { command: "node server.js", url: "http://127.0.0.1:8031" },
};
