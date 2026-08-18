const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const regex = /<\/Card>\s*<\/div>\s*<p className="text-white\/60 text-xs mt-3">Total Rooms\/Numbers<\/p>\s*<\/CardContent>\s*<\/Card>\s*<\/div>/g;
code = code.replace(regex, '</Card>\n          </div>');

fs.writeFileSync('src/pages/Dashboard.tsx', code);
