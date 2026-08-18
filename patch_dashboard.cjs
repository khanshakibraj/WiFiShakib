const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// The duplicate UI blocks for Today's Summary
const duplicateBlock = `          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="border-0 shadow-sm border-l-4 border-l-indigo-500">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Today's Payment</p>
                  <h4 className="text-lg font-bold text-slate-800">{formatCurrency(todayTotalPayment)}</h4>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm border-l-4 border-l-emerald-500">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Today's Paid</p>
                  <h4 className="text-lg font-bold text-slate-800">{formatCurrency(todayPaid)}</h4>
                </div>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm border-l-4 border-l-rose-500">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Today's Unpaid</p>
                  <h4 className="text-lg font-bold text-slate-800">{formatCurrency(todayUnpaid)}</h4>
                </div>
              </CardContent>
            </Card>
          </div>`;

code = code.replace(duplicateBlock, ''); // Remove the first duplicate block (the thin cards)

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Fixed Dashboard UI');
