const fs = require('fs');
let code = fs.readFileSync('src/pages/AddPayment.tsx', 'utf8');

const target = `        const totalPayment = (custData.totalPayment || 0) + amount;

        if (isPaid) {
          // If paying, mark all previous unpaid as paid for this customer`;

const replacement = `        const totalPayment = (custData.totalPayment || 0) + amount;
        
        const monthlyAmount = Number(custData.monthlyAmount || 25);
        let calculatedValidity = Number(formData.validityDays);
        if (isPaid && monthlyAmount > 0) {
            const monthsPaidFor = Math.floor(amount / monthlyAmount);
            if (monthsPaidFor > 1 && calculatedValidity === 31) {
                calculatedValidity = monthsPaidFor * 31;
            }
        }

        if (isPaid) {
          // If paying, mark all previous unpaid as paid for this customer`;

code = code.replace(target, replacement);
fs.writeFileSync('src/pages/AddPayment.tsx', code);
console.log('Fixed validity in AddPayment');
