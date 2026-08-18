const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target2 = `  const unpaidCustomers = useMemo(() => {
    return customers.filter(c => 
      c.status === 'active' && 
      (c.totalUnpaid || 0) > 0 &&
      c.phoneNumber // Must have a phone number to message
    );
  }, [customers]);`;

const fixed2 = `  const unpaidCustomers = useMemo(() => {
    return customers.filter(c => 
      c.status === 'active' && 
      ((c.totalUnpaid || 0) > 0 || c.paymentStatus === 'unpaid') &&
      c.phoneNumber // Must have a phone number to message
    );
  }, [customers]);`;

code = code.replace(target2, fixed2);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast unpaid criteria');
