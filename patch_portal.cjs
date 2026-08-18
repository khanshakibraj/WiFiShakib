const fs = require('fs');
let code = fs.readFileSync('src/pages/CustomerPortal.tsx', 'utf8');
const target = `  const handleDownloadInvoice = () => {
    if (customer) {
      generateCustomerInvoice(customer, allPayments);
    }
  };`;
const repl = `  const handleDownloadInvoice = () => {
    if (customer) {
      try {
        generateCustomerInvoice(customer, allPayments);
        toast.success('Invoice downloaded successfully');
      } catch (err) {
        console.error('Invoice error:', err);
        toast.error('Failed to download invoice. Please try again.');
      }
    }
  };`;
code = code.replace(target, repl);
fs.writeFileSync('src/pages/CustomerPortal.tsx', code);
