const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target3 = `    if (filter30Days) {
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

const fixed3 = `    if (filter30Days) {
      result = result.filter(c => {
        const lastDateStr = c.lastPaymentDate || c.joinDate;
        if (!lastDateStr) return true;
        
        const lastDate = new Date(lastDateStr);
        if (isNaN(lastDate.getTime())) return true;
        
        const now = new Date();
        
        // Time difference (ignoring hours/mins properly)
        const d1 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const d2 = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
        
        const diffTime = d1.getTime() - d2.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        
        const validity = c.validityDays ? Number(c.validityDays) : 31;
        return diffDays >= validity;
      });
    } else {
      // If NOT filtering by 30 days, we ONLY want to show people who actually have an unpaid balance
      result = result.filter(c => ((c.totalUnpaid || 0) > 0 || c.paymentStatus === 'unpaid'));
    }`;

code = code.replace(target3, fixed3);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast to fix filter logic');
