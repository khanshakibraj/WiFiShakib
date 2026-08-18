const tsconfig = require('./tsconfig.json');
tsconfig.exclude = ["dist", "node_modules"];
require('fs').writeFileSync('tsconfig.json', JSON.stringify(tsconfig, null, 2));
