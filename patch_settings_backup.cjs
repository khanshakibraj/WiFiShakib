const fs = require('fs');
let code = fs.readFileSync('src/pages/Settings.tsx', 'utf8');

const backupImports = `import { collection, getDocs, writeBatch } from 'firebase/firestore';
import { Download, Upload } from 'lucide-react';
`;

code = code.replace("import { Save, MessageCircle, Info } from 'lucide-react';", "import { Save, MessageCircle, Info, Download, Upload, Database } from 'lucide-react';");

// Insert backup logic right before handleSave
const backupLogic = `
  const handleBackup = async () => {
    try {
      const customersSnap = await getDocs(collection(db, 'customers'));
      const paymentsSnap = await getDocs(collection(db, 'payments'));
      const activitySnap = await getDocs(collection(db, 'activity_logs'));
      
      const backupData = {
        timestamp: new Date().toISOString(),
        customers: customersSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        payments: paymentsSnap.docs.map(d => ({ id: d.id, ...d.data() })),
        activity_logs: activitySnap.docs.map(d => ({ id: d.id, ...d.data() }))
      };
      
      const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = \`paymanage_backup_\${new Date().toISOString().split('T')[0]}.json\`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Backup downloaded successfully!');
    } catch (e) {
      console.error(e);
      toast.error('Failed to create backup.');
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (!data.customers || !data.payments) {
          throw new Error('Invalid backup file format');
        }
        
        // This is a simplified restore - in a real production environment, 
        // you would want to be careful not to overwrite indiscriminately.
        if (!confirm(\`Are you sure you want to restore from this backup? This will overwrite existing matching records. Found \${data.customers.length} customers and \${data.payments.length} payments.\`)) {
          return;
        }
        
        toast.loading('Restoring database...', { id: 'restore' });
        
        // Restore customers in batches
        let count = 0;
        for (let i = 0; i < data.customers.length; i += 500) {
          const batch = writeBatch(db);
          const chunk = data.customers.slice(i, i + 500);
          chunk.forEach((c: any) => {
            const { id, ...rest } = c;
            batch.set(doc(db, 'customers', id), rest, { merge: true });
          });
          await batch.commit();
          count += chunk.length;
        }
        
        // Restore payments in batches
        for (let i = 0; i < data.payments.length; i += 500) {
          const batch = writeBatch(db);
          const chunk = data.payments.slice(i, i + 500);
          chunk.forEach((p: any) => {
            const { id, ...rest } = p;
            batch.set(doc(db, 'payments', id), rest, { merge: true });
          });
          await batch.commit();
        }
        
        toast.success('Database restored successfully!', { id: 'restore' });
        
        // Reset file input
        e.target.value = '';
      } catch (err) {
        console.error(err);
        toast.error('Failed to parse or restore backup file', { id: 'restore' });
      }
    };
    reader.readAsText(file);
  };
`;

code = code.replace('const handleSave = async () => {', backupLogic + '\n  const handleSave = async () => {');

// Insert Backup UI at the end of the return statement
const backupUI = `
      {/* Database Backup & Restore */}
      <Card className="border-0 shadow-sm mt-6">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="h-5 w-5 text-indigo-500" /> Database Backup & Restore
          </CardTitle>
          <CardDescription>Export your entire database to a JSON file or restore from a previous backup.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4 p-4 border rounded-xl bg-slate-50/50">
              <div>
                <h4 className="font-semibold text-slate-800 flex items-center gap-2"><Download className="h-4 w-4 text-slate-500"/> Backup Database</h4>
                <p className="text-xs text-slate-500 mt-1">Download all customers, payments, and activity logs to your computer as a JSON file.</p>
              </div>
              <Button onClick={handleBackup} className="w-full bg-slate-800 hover:bg-slate-900" variant="default">
                Download Backup
              </Button>
            </div>
            
            <div className="space-y-4 p-4 border rounded-xl bg-slate-50/50 border-orange-100">
              <div>
                <h4 className="font-semibold text-slate-800 flex items-center gap-2"><Upload className="h-4 w-4 text-slate-500"/> Restore Database</h4>
                <p className="text-xs text-slate-500 mt-1">Upload a previous JSON backup file. This will merge and overwrite existing matching records.</p>
              </div>
              <div className="relative">
                <input 
                  type="file" 
                  accept=".json" 
                  onChange={handleRestore} 
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
                <Button className="w-full bg-orange-100 hover:bg-orange-200 text-orange-800 border border-orange-200" variant="outline">
                  Select Backup File
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
`;

code = code.replace('</Card>\n    </div>', '</Card>\n' + backupUI + '\n    </div>');

// add writeBatch to imports
if (!code.includes('writeBatch')) {
  code = code.replace("import { doc, getDoc, setDoc } from 'firebase/firestore';", "import { doc, getDoc, setDoc, writeBatch, collection, getDocs } from 'firebase/firestore';");
}

fs.writeFileSync('src/pages/Settings.tsx', code);
console.log('Patched Settings.tsx');
