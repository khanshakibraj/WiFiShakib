const fs = require('fs');
let code = fs.readFileSync('src/pages/PaymentsList.tsx', 'utf8');

if (code.indexOf("Download") === -1) {
    code = code.replace("import { Search, Plus", "import { Search, Plus, Download");
}

const targetExportFn = "  const filteredPayments = payments.filter(p => {";
const replacementExportFn = `  const handleExportCSV = () => {
    if (payments.length === 0) return toast.error('No payments to export');
    
    // Create CSV content
    const headers = ['Date', 'Time', 'Room/OPT', 'Name', 'Phone', 'Amount', 'Status', 'Transaction ID'];
    const rows = filteredPayments.map(p => [
      p.date || '',
      p.time || '',
      p.roomNumber || '',
      p.customerName || '',
      p.phoneNumber || '',
      p.amount || 0,
      p.status || '',
      p.transactionId || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => \`"\${cell}"\`).join(','))
    ].join('\\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', \`payments_export_\${new Date().toISOString().split('T')[0]}.csv\`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredPayments = payments.filter(p => {`;

code = code.replace(targetExportFn, replacementExportFn);

const targetButton = `<Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            <Plus className="h-4 w-4 mr-2" /> Add Payment
          </Button>`;
const replacementButton = `<div className="flex items-center gap-2">
            <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
              <Download className="h-4 w-4 mr-2" /> Export
            </Button>
            <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
              <Plus className="h-4 w-4 mr-2" /> Add Payment
            </Button>
          </div>`;

code = code.replace(targetButton, replacementButton);

fs.writeFileSync('src/pages/PaymentsList.tsx', code);
console.log('patched paymentslist to add export');
