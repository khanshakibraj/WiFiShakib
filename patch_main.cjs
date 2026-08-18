const fs = require('fs');
let code = fs.readFileSync('src/main.tsx', 'utf8');

const injection = `
// Suppress Vite websocket errors and other harmless unhandled rejections
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message && event.reason.message.includes('WebSocket')) {
    event.preventDefault();
  }
});
`;

if (!code.includes('unhandledrejection')) {
  code = injection + '\n' + code;
  fs.writeFileSync('src/main.tsx', code);
  console.log('Patched main.tsx');
}
