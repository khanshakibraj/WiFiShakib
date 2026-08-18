const fs = require('fs');
let code = fs.readFileSync('src/pages/AddPayment.tsx', 'utf8');

const target = `      await addDoc(collection(db, 'payments'), paymentData);`;
const replacement = `      const paymentRef = await addDoc(collection(db, 'payments'), paymentData);`;
code = code.replace(target, replacement);

const targetNav = `      navigate('/payments');`;
const replaceNav = `      navigate(\`/receipt/\${paymentRef.id}\`);`;
code = code.replace(targetNav, replaceNav);

fs.writeFileSync('src/pages/AddPayment.tsx', code);
console.log('patched AddPayment.tsx to navigate to receipt');
