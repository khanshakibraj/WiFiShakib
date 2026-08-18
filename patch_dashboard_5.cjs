const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const todayCustomersLogic = `  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;`;

const newTodayCustomersLogic = `  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;`;

const todayPaymentsLogic = `  const todayPayments = payments.filter(p => {
    if (p.date === selectedDate) return true;
    if (p.createdAt && typeof p.createdAt.toDate === 'function') {
      const ds = p.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (p.createdAt && typeof p.createdAt === 'string' && p.createdAt.startsWith(selectedDate)) return true;
    return false;
  });
  
  const todayRenewCustomers = todayPayments.filter(p => !todayCustomers.some(c => c.name === p.customerName || c.id === p.customerId)).length;`;

code = code.replace(`  const todayPayments = payments.filter(p => {
    if (p.date === selectedDate) return true;
    if (p.createdAt && typeof p.createdAt.toDate === 'function') {
      const ds = p.createdAt.toDate().toISOString().split('T')[0];
      if (ds === selectedDate) return true;
    }
    if (p.createdAt && typeof p.createdAt === 'string' && p.createdAt.startsWith(selectedDate)) return true;
    return false;
  });`, todayPaymentsLogic);

// Now update the UI for "Customers Added"
const customersAddedUIOld = `<p className="text-sm font-medium text-slate-500 mb-1">Customers Added</p>
                    <div className="flex items-center gap-2">
                       <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">New: {todayNewCustomers}</span>
                       <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">Old: {todayOldCustomers}</span>
                    </div>`;

const customersAddedUINew = `<p className="text-sm font-medium text-slate-500 mb-1">
                      Customers {selectedDate === format(new Date(), 'yyyy-MM-dd') ? 'Added Today' : \`Added on \${format(new Date(selectedDate), 'MMM d')}\`}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap">
                       <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">New: {todayNewCustomers}</span>
                       <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">Old: {todayOldCustomers}</span>
                       <span className="text-[11px] font-bold text-slate-700 bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Renew: {todayRenewCustomers}</span>
                    </div>`;

code = code.replace(customersAddedUIOld, customersAddedUINew);

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Patched UI and Logic');
