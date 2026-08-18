const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf8');

content = content.replace(/💰 Amount: ৳/g, '💰 Amount: QAR');
content = content.replace(/Total Paid:\\n৳/g, 'Total Paid:\\nQAR');
content = content.replace(/Total Unpaid:\\n৳/g, 'Total Unpaid:\\nQAR');

// also other places with ৳ -> QAR
content = content.replace(/৳/g, 'QAR ');

fs.writeFileSync('server.ts', content);
