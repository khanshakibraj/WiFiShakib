const fs = require('fs');
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const targetImport = "import { Trash2, Edit, Search, Plus, MessageCircle, MoreVertical, ShieldAlert, ShieldCheck, \\n  Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle } from 'lucide-react';";
const replacementImport = "import { Trash2, Edit, Search, Plus, MessageCircle, MoreVertical, ShieldAlert, ShieldCheck, \\n  Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle, Download } from 'lucide-react';";
code = code.replace(targetImport, replacementImport);
if (code === fs.readFileSync('src/pages/Customers.tsx', 'utf8')) {
  const tImport2 = "import { Trash2, Edit, Search, Plus, MessageCircle, MoreVertical, ShieldAlert, ShieldCheck, \n  Copy, Users, UserCheck, UserX, Phone, Home, Filter, UserPlus, History, AlertCircle } from 'lucide-react';";
  code = code.replace(tImport2, replacementImport);
}
if(code.indexOf("import { Download }") === -1 && code.indexOf("Download,") === -1) {
  code = code.replace("import { Trash2,", "import { Trash2, Download,");
}

const targetExportFn = "  const filteredCustomers = customers.filter(c => {";
const replacementExportFn = `  const handleExportCSV = () => {
    if (customers.length === 0) return toast.error('No customers to export');
    
    // Create CSV content
    const headers = ['Name', 'Phone Number', 'Room/OPT', 'Status', 'Total Paid', 'Total Unpaid', 'Last Payment Date'];
    const rows = filteredCustomers.map(c => [
      c.customerName || '',
      c.phoneNumber || '',
      c.roomNumber || '',
      c.status === 'blocked' ? 'Blocked' : (c.paymentStatus === 'unpaid' || c.totalUnpaid > 0 ? 'Unpaid' : 'Active'),
      c.totalPaid || 0,
      c.totalUnpaid || 0,
      c.lastPaymentDate || ''
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.map(cell => \`"\${cell}"\`).join(','))
    ].join('\\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', \`customers_export_\${new Date().toISOString().split('T')[0]}.csv\`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredCustomers = customers.filter(c => {`;
code = code.replace(targetExportFn, replacementExportFn);

const targetButton = `            <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
              <Plus className="h-4 w-4 mr-2" /> Add Customer
            </Button>`;
const replacementButton = `            <div className="flex items-center gap-2">
              <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
                <Download className="h-4 w-4 mr-2" /> Export
              </Button>
              <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
                <Plus className="h-4 w-4 mr-2" /> Add Customer
              </Button>
            </div>`;
code = code.replace(targetButton, replacementButton);

fs.writeFileSync('src/pages/Customers.tsx', code);
console.log('patched customers to add export');
