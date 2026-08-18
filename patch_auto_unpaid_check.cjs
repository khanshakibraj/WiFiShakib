const fs = require('fs');
let code = fs.readFileSync('src/lib/autoUnpaid.ts', 'utf8');

// Also update the math in autoUnpaid.ts to be exactly the same and robust
const target = `const isExpired = (lastDateStr: string, validityDays: number) => {
  if (!lastDateStr) return false;
  const lastDate = new Date(lastDateStr);
  const now = new Date();
  
  // Calculate difference in days
  const diffTime = now.getTime() - lastDate.getTime();
  const diffDays = diffTime / (1000 * 3600 * 24);
  
  return diffDays >= validityDays;
};`;

const fixed = `const isExpired = (lastDateStr: string, validityDays: number) => {
  if (!lastDateStr) return true;
  const lastDate = new Date(lastDateStr);
  if (isNaN(lastDate.getTime())) return true;
  
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - lastDate.getTime());
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  return diffDays >= validityDays;
};`;

code = code.replace(target, fixed);
fs.writeFileSync('src/lib/autoUnpaid.ts', code);
console.log('patched auto unpaid check math');
