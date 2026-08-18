const fs = require('fs');
let code = fs.readFileSync('src/lib/autoUnpaid.ts', 'utf8');

const target = `          await recordActivityLog({
            actionType: 'auto_unpaid',
            details: \\\`System auto-marked \\\${c.customerName} as unpaid after \\\${validity} days.\\\`,
            amount: 0,
            customerName: c.customerName,
            roomNumber: c.roomNumber
          });`;
          
const fixed = `          await recordActivityLog({
            actionType: 'auto_unpaid',
            title: 'Auto Unpaid Alert',
            source: 'System',
            details: \\\`System auto-marked \\\${c.customerName} as unpaid after \\\${validity} days.\\\`,
            amount: 0,
            customerName: c.customerName,
            roomNumber: c.roomNumber
          });`;

code = code.replace("actionType: 'auto_unpaid',", "actionType: 'auto_unpaid',\n            title: 'Auto-Unpaid Alert',\n            source: 'System',");
fs.writeFileSync('src/lib/autoUnpaid.ts', code);
