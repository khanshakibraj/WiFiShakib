const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const targetName = `<h4 className="font-bold text-slate-800">{customer.customerName}</h4>`;
const repName = `                              <h4 className="font-bold text-slate-800 flex items-center gap-2">
                                {customer.customerName}
                                {(sentSessionIds.has(customer.id) || (customer.lastReminderSentAt && (!customer.lastPaymentDate || customer.lastReminderSentAt > customer.lastPaymentDate))) && (
                                  <span title="Reminder Sent" className="text-emerald-500 flex items-center">
                                    <CheckCircle2 className="h-4 w-4" />
                                  </span>
                                )}
                              </h4>`;

code = code.replace(targetName, repName);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched UI');
