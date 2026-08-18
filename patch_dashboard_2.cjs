const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// Swap titles
code = code.replace('Recent Payments Table */}', 'Recent Transactions Table */}');
code = code.replace('<h3 className="text-base font-bold text-slate-800">Recent Payments</h3>', '<h3 className="text-base font-bold text-slate-800">Recent Transactions</h3>');

code = code.replace('Recent Transactions Mini List */}', 'Recent Payments Mini List */}');
code = code.replace('<h3 className="text-base font-bold text-slate-800">Recent Transactions</h3>', '<h3 className="text-base font-bold text-slate-800">Recent Payments</h3>');

// Add receipt icon to table Action buttons
const actionButtons = `<button onClick={() => navigate(\`/payments/\${payment.id}\`)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors" title="View Details">
                              <Eye className="h-4 w-4" />
                            </button>`;
const actionButtonsWithReceipt = `<button onClick={() => navigate(\`/receipt/\${payment.id}\`)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors" title="Send Receipt">
                              <FileText className="h-4 w-4" />
                            </button>
                            <button onClick={() => navigate(\`/payments/\${payment.id}\`)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors" title="View Details">
                              <Eye className="h-4 w-4" />
                            </button>`;
code = code.replace(actionButtons, actionButtonsWithReceipt);

// Add state for selectedDate
if (!code.includes('const [selectedDate, setSelectedDate]')) {
  code = code.replace('const [paymentsLoading, setPaymentsLoading] = useState(true);', 'const [paymentsLoading, setPaymentsLoading] = useState(true);\n  const [selectedDate, setSelectedDate] = useState(format(new Date(), \'yyyy-MM-dd\'));');
}

// Modify Today calculation logic
const todayCustomersLogic = `  const todayCustomers = customers.filter(c => {
    if (c.createdAt && typeof c.createdAt.toDate === 'function') return isToday(c.createdAt.toDate());
    if (c.createdAt && typeof c.createdAt === 'string') return isToday(new Date(c.createdAt));
    if (c.joinDate) return isToday(new Date(c.joinDate));
    return false;
  });
  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;
  const todayPayments = payments.filter(p => isToday(new Date(p.date)));`;

const selectedDateLogic = `  const todayCustomers = customers.filter(c => {
    if (c.createdAt && typeof c.createdAt.toDate === 'function') {
      const ds = c.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (c.createdAt && typeof c.createdAt === 'string' && c.createdAt.startsWith(selectedDate)) return true;
    if (c.joinDate === selectedDate) return true;
    return false;
  });
  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;
  const todayPayments = payments.filter(p => {
    if (p.date === selectedDate) return true;
    if (p.createdAt && typeof p.createdAt.toDate === 'function') {
      const ds = p.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (p.createdAt && typeof p.createdAt === 'string' && p.createdAt.startsWith(selectedDate)) return true;
    return false;
  });`;

code = code.replace(todayCustomersLogic, selectedDateLogic);

// Update UI to have the date picker in Today's Summary
const todaySummaryHeader = `<div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-bold text-slate-800">Today's Summary</h3>
            </div>`;
const filterSummaryHeader = `<div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between flex-wrap gap-4">
              <h3 className="text-base font-bold text-slate-800">Daily Summary</h3>
              <div className="flex items-center gap-2">
                 <span className="text-sm font-medium text-slate-500">Filter Date:</span>
                 <input 
                   type="date" 
                   className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium text-slate-700 bg-slate-50"
                   value={selectedDate}
                   onChange={e => setSelectedDate(e.target.value)}
                 />
              </div>
            </div>`;
code = code.replace(todaySummaryHeader, filterSummaryHeader);

// Replace instances of "Today's" with "Selected Day's"
code = code.replace(/>Today added:</g, '>Selected Date added:<');
code = code.replace(/>Today's Total Payment</g, '>Daily Total Payment<');
code = code.replace(/>Today's Paid</g, '>Daily Paid<');
code = code.replace(/>Today's Unpaid</g, '>Daily Unpaid<');

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Patched Dashboard logic');
