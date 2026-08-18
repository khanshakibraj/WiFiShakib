const fs = require('fs');

// Fix Customers
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');
const cTarget = `<Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
          Add New Customer
        </Button>`;
const cRepl = `<div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            Add New Customer
          </Button>
        </div>`;
code = code.replace(cTarget, cRepl);

// Wait, let's just use regex just in case
code = code.replace(/<Button onClick=\{\(\) => navigate\('\/payments\/add'\)\} className="bg-blue-600 hover:bg-blue-700 shadow-md">\s*Add New Customer\s*<\/Button>/, cRepl);
fs.writeFileSync('src/pages/Customers.tsx', code);


// Fix Payments
let pCode = fs.readFileSync('src/pages/PaymentsList.tsx', 'utf8');
const pRepl = `<div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700">
            <Plus className="h-4 w-4 mr-2" />
            Add New Payment
          </Button>
        </div>`;

pCode = pCode.replace(/<Button onClick=\{\(\) => navigate\('\/payments\/add'\)\} className="bg-blue-600 hover:bg-blue-700">\s*<Plus className="h-4 w-4 mr-2" \/>\s*Add New Payment\s*<\/Button>/, pRepl);
fs.writeFileSync('src/pages/PaymentsList.tsx', pCode);

console.log('Fixed buttons');
