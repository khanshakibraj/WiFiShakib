const fs = require('fs');

let serverTs = fs.readFileSync('server.ts', 'utf8');

const regex = /bot\.onText\(\/\\\/users\/[\s\S]*bot\.onText\(\/\\\/search \(\.\+\)\/, \(msg, match\) => \{[\s\S]*?\}\);\n  \}\);/g;
// Wait, regex matching might be brittle.
// I'll just use string replacement.
