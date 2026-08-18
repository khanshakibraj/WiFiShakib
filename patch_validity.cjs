const fs = require('fs');
let code = fs.readFileSync('src/pages/AddPayment.tsx', 'utf8');

const target = `        let advanceMonths = 0;
        if (isPaid && amount > prevUnpaid) {
           const excess = amount - prevUnpaid;
           advanceMonths = Math.floor(excess / monthlyAmount);
        }
        
        // Calculate the new validity days based on advance payment, or user's input
        // If user explicitly typed a different validity in the form, we can respect it,
        // but if they just left the default '31', we can boost it if they paid in advance.
        let calculatedValidity = Number(formData.validityDays);
        if (advanceMonths > 1 && calculatedValidity === 31) {
            calculatedValidity = advanceMonths * 31;
        }`;

const replacement = `        // Calculate validity based on amount paid (e.g. paying 50 for a 25/mo plan gives 62 days)
        let calculatedValidity = Number(formData.validityDays);
        if (isPaid && monthlyAmount > 0) {
            const monthsPaidFor = Math.floor(amount / monthlyAmount);
            if (monthsPaidFor > 1 && calculatedValidity === 31) {
                calculatedValidity = monthsPaidFor * 31;
            }
        }`;

code = code.replace(target, replacement);
fs.writeFileSync('src/pages/AddPayment.tsx', code);
console.log('patched validity logic');
