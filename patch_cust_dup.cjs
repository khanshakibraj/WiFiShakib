const fs = require('fs');
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const dup = `        <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            Add New Customer
          </Button>
        </div>
        </div>`;

const fixed = `        <div className="flex items-center gap-2">
          <Button onClick={handleExportCSV} variant="outline" className="bg-white hover:bg-slate-50 text-slate-700 border-slate-200">
            <Download className="h-4 w-4 mr-2" /> Export
          </Button>
          <Button onClick={() => navigate('/payments/add')} className="bg-blue-600 hover:bg-blue-700 shadow-md">
            Add New Customer
          </Button>
        </div>`;

code = code.replace(dup, fixed);
fs.writeFileSync('src/pages/Customers.tsx', code);
