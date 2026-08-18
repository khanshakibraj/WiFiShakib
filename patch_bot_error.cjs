const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  bot.on('polling_error', (error) => {
    if (error && error.message && error.message.includes('fetch failed')) {
      // Ignore network errors from polling
      return;
    }
    console.log("Polling error:", error.message || error);
  });`;

const replaceStr = `  bot.on('polling_error', (error) => {
    if (error && error.message && (error.message.includes('fetch failed') || error.message.includes('409 Conflict'))) {
      // Ignore network errors and multiple instance conflicts from polling
      return;
    }
    console.log("Polling error:", error.message || error);
  });`;

code = code.replace(targetStr, replaceStr);

fs.writeFileSync('server.ts', code);
console.log('patched');
