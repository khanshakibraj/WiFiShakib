const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

// Inside filteredCustomers useMemo
const target = `    if (filter30Days) {
      result = result.filter(c => {
        const lastDateStr = c.lastPaymentDate || c.joinDate;
        if (!lastDateStr) return false;
        const lastDate = new Date(lastDateStr);
        const diffDays = (new Date().getTime() - lastDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= (c.validityDays ? Number(c.validityDays) : 31);
      });
    }`;

const fixed = `    if (filter30Days) {
      result = result.filter(c => {
        const lastDateStr = c.lastPaymentDate || c.joinDate;
        if (!lastDateStr) return true; // If no date, consider them overdue to be safe
        const lastDate = new Date(lastDateStr);
        // Compare purely by dates ignoring timezones effectively
        const now = new Date();
        now.setHours(0,0,0,0);
        const checkDate = new Date(lastDate);
        checkDate.setHours(0,0,0,0);
        
        const diffDays = (now.getTime() - checkDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= (c.validityDays ? Number(c.validityDays) : 31);
      });
    }`;

code = code.replace(target, fixed);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast filter bug');
