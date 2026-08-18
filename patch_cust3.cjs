const fs = require('fs');
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

// I messed up with sed. Let's reset the file and manually add it to lucide-react.
// Actually git restore might fail if no repo.
