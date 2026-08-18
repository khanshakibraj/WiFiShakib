const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const todayCustomersLogic = `
  const todayCustomers = customers.filter(c => {
    if (c.createdAt && typeof c.createdAt.toDate === 'function') return isToday(c.createdAt.toDate());
    if (c.createdAt && typeof c.createdAt === 'string') return isToday(new Date(c.createdAt));
    if (c.joinDate) return isToday(new Date(c.joinDate));
    return false;
  });
  const todayNewCustomers = todayCustomers.filter(c => c.userType === 'new').length;
  const todayOldCustomers = todayCustomers.filter(c => c.userType === 'old').length;
`;

code = code.replace("const todayPayments = payments.filter(p => isToday(new Date(p.date)));", todayCustomersLogic.trim() + "\n  const todayPayments = payments.filter(p => isToday(new Date(p.date)));");

const totalCustomersUI = `                <p className="text-white/80 text-sm font-medium mb-1">Total Customers</p>
                <h3 className="text-2xl font-bold">{customers.length}</h3>
                <p className="text-white/60 text-xs mt-3">{payments.length} Transactions</p>`;

const newTotalCustomersUI = `                <p className="text-white/80 text-sm font-medium mb-1">Total Customers</p>
                <h3 className="text-2xl font-bold">{customers.length}</h3>
                <div className="flex gap-2 text-white/80 text-xs mt-3 bg-white/10 w-fit px-2 py-1 rounded">
                   <span>Today added:</span>
                   <span className="font-bold">New {todayNewCustomers}</span>
                   <span>|</span>
                   <span className="font-bold">Old {todayOldCustomers}</span>
                </div>`;

code = code.replace(totalCustomersUI, newTotalCustomersUI);

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Patched Dashboard');
