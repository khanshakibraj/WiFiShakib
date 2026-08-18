const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

const tableHeaderOld = `<div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Payments</h3>`;
const tableHeaderNew = `<div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Transactions</h3>`;

const miniListHeaderOld = `<div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Transactions</h3>`;
const miniListHeaderNew = `<div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-800">Recent Payments</h3>`;

code = code.replace(tableHeaderOld, tableHeaderNew);
code = code.replace(miniListHeaderOld, miniListHeaderNew);

const miniListAmountOld = `<div className={\`text-sm font-bold \${payment.status === 'paid' ? 'text-emerald-600' : 'text-slate-700'}\`}>
                      {formatCurrency(payment.amount)}
                    </div>`;
                    
const miniListAmountNew = `<div className="flex flex-col items-end gap-1">
                      <div className={\`text-sm font-bold \${payment.status === 'paid' ? 'text-emerald-600' : 'text-slate-700'}\`}>
                        {formatCurrency(payment.amount)}
                      </div>
                      <button onClick={(e) => {
                              e.stopPropagation();
                              const text = \`Hello \${payment.customerName}, your payment of \${payment.amount} QAR has been received. Status: \${payment.status === 'paid' ? 'Paid' : 'Unpaid'}. Room: \${payment.roomNumber}. Thanks!\`;
                              const url = \`https://wa.me/\${payment.phoneNumber?.replace(/[^0-9]/g, '')}?text=\${encodeURIComponent(text)}\`;
                              window.open(url, '_blank');
                            }} className="flex items-center gap-1 p-1 text-xs font-medium text-green-600 hover:bg-green-50 rounded-md transition-colors" title="Send WhatsApp SMS">
                              <MessageSquare className="h-3 w-3" /> SMS
                      </button>
                    </div>`;

code = code.replace(miniListAmountOld, miniListAmountNew);

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Patched headers and mini list WS button');
