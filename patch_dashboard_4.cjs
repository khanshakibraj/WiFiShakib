const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

// 1. Add MessageSquare to lucide-react imports
code = code.replace(/FileText\n} from 'lucide-react';/, "FileText, MessageSquare\n} from 'lucide-react';");

// 2. Remove the custom line from Total Customers Card
const totalCustomersOld = `<div className="flex gap-2 text-white/80 text-xs mt-3 bg-white/10 w-fit px-2 py-1 rounded">
                   <span>Selected Date added:</span>
                   <span className="font-bold">New {todayNewCustomers}</span>
                   <span>|</span>
                   <span className="font-bold">Old {todayOldCustomers}</span>
                </div>`;
code = code.replace(totalCustomersOld, '');

// 3. Add to Daily Summary
const dailySummaryGridOld = `<div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100">`;
const dailySummaryGridNew = `<div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100">
                <div className="p-6 flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                    <Users className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">Customers Added</p>
                    <div className="flex items-center gap-2">
                       <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">New: {todayNewCustomers}</span>
                       <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">Old: {todayOldCustomers}</span>
                    </div>
                  </div>
                </div>`;
code = code.replace(dailySummaryGridOld, dailySummaryGridNew);

// 4. Add WhatsApp button
const actionButtonsWithReceipt = `<button onClick={() => navigate(\`/receipt/\${payment.id}\`)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors" title="Send Receipt">
                              <FileText className="h-4 w-4" />
                            </button>`;
const newActionButtons = `<button onClick={() => {
                              const text = \`Hello \${payment.customerName}, your payment of \${payment.amount} QAR has been received. Status: \${payment.status === 'paid' ? 'Paid' : 'Unpaid'}. Room: \${payment.roomNumber}. Thanks!\`;
                              const url = \`https://wa.me/\${payment.phoneNumber?.replace(/[^0-9]/g, '')}?text=\${encodeURIComponent(text)}\`;
                              window.open(url, '_blank');
                            }} className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors" title="Send WhatsApp SMS">
                              <MessageSquare className="h-4 w-4" />
                            </button>
                            <button onClick={() => navigate(\`/receipt/\${payment.id}\`)} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors" title="Send Receipt">
                              <FileText className="h-4 w-4" />
                            </button>`;
code = code.replace(actionButtonsWithReceipt, newActionButtons);

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Patched again');
