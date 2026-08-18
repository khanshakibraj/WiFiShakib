const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target2 = `  const unpaidCustomers = useMemo(() => {
    return customers.filter(c => 
      c.status === 'active' && 
      ((c.totalUnpaid || 0) > 0 || c.paymentStatus === 'unpaid') &&
      c.phoneNumber // Must have a phone number to message
    );
  }, [customers]);`;

// Since we want ALL active customers to be evaluable for the "30+ Days Overdue" filter regardless of their current payment status!
// Because if they are "paid" but 30 days have passed, we want them to show up!
const fixed2 = `  const unpaidCustomers = useMemo(() => {
    return customers.filter(c => 
      c.status === 'active' && 
      c.phoneNumber // Must have a phone number to message
    );
  }, [customers]);`;

code = code.replace(target2, fixed2);

// Make sure the title at top reflects reality
code = code.replace("{unpaidCustomers.length} Customers with Due Balances", "{unpaidCustomers.length} Active Customers");
code = code.replace("No unpaid customers found.", "No customers found.");
code = code.replace("Great job! Everyone has paid.", "Adjust your filters to see more.");

fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched broadcast to show all active when filtering');
