const fs = require('fs');
let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

if (!code.includes("import { doc, updateDoc }")) {
  code = code.replace("import { useCustomers }", "import { doc, updateDoc } from 'firebase/firestore';\nimport { db } from '../lib/firebase';\nimport { useCustomers }");
}

if (!code.includes("CheckCircle2")) {
  code = code.replace("AlertCircle } from 'lucide-react'", "AlertCircle, CheckCircle2 } from 'lucide-react'");
}

const sendIndivMatch = `  const handleSendIndividual = (customer: any) => {
    let num = customer.phoneNumber || '';
    if (!num.startsWith('974') && !num.startsWith('+')) {
      num = '974' + num;
    }
    num = num.replace(/\\D/g, '');
    
    const text = encodeURIComponent(generateMessage(customer));
    window.open(\`https://wa.me/\${num}?text=\${text}\`, '_blank');
  };`;

const sendIndivRep = `  const [sentSessionIds, setSentSessionIds] = useState<Set<string>>(new Set());

  const handleSendIndividual = async (customer: any) => {
    let num = customer.phoneNumber || '';
    if (!num.startsWith('974') && !num.startsWith('+')) {
      num = '974' + num;
    }
    num = num.replace(/\\D/g, '');
    
    const text = encodeURIComponent(generateMessage(customer));
    window.open(\`https://wa.me/\${num}?text=\${text}\`, '_blank');
    
    // Add to session set for immediate UI update
    setSentSessionIds(prev => new Set(prev).add(customer.id));
    
    try {
      await updateDoc(doc(db, 'customers', customer.id), {
        lastReminderSentAt: new Date().toISOString()
      });
    } catch (e) {
      console.error('Failed to update reminder status:', e);
    }
  };`;

code = code.replace(sendIndivMatch, sendIndivRep);

// Now update the UI where the name is rendered to show the checkmark
// We will look for how customer name is rendered
// Often it's <h3 className="font-bold text-slate-800">{customer.customerName}</h3>
// Let's check the code first to see how it renders the customer
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched handleSendIndividual');
