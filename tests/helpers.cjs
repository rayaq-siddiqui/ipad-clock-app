const fs = require('node:fs');
const { chromium } = require('playwright');
exports.browser = () => chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  headless: true,
  args: ['--no-sandbox']
});
