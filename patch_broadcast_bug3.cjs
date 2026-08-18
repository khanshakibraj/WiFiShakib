const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target3 = `    if (filter30Days) {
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

const fixed3 = `    if (filter30Days) {
      result = result.filter(c => {
        const lastDateStr = c.lastPaymentDate || c.joinDate;
        if (!lastDateStr) return true; // If no date, consider them overdue to be safe
        
        // Parse date properly (assuming YYYY-MM-DD format)
        const lastDate = new Date(lastDateStr);
        if (isNaN(lastDate.getTime())) return true; // Invalid date fallback
        
        const now = new Date();
        
        // Simple day difference
        const diffTime = Math.abs(now.getTime() - lastDate.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        const validity = c.validityDays ? Number(c.validityDays) : 31;
        return diffDays >= validity;
      });
    }`;

code = code.replace(target3, fixed3);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast filter math');
