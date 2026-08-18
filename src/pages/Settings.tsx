import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, writeBatch, collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Save, MessageCircle, Info, Download, Upload, Database } from 'lucide-react';
import toast from 'react-hot-toast';
import { WhatsAppTemplates, GeneralSettings } from '../hooks/useSettings';
import { Input } from '../components/ui/input';


const defaultTemplates: WhatsAppTemplates = {
  paid: `🧾 *INVOICE DETAILS*\nPayment Confirm\nName: {name}\nAmount: QAR {amount}\nStatus: PAID\nDate: {date}\nRef: {ref}\n\nThank you!`,
  unpaid: `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`,
  broadcast: `Hello {name},
Phone: {phone}

This is a message from OPS WiFi.

📅 Service Start Date: {start_date}
📅 Service End Date: {end_date}
⏳ Overdue: {overdue_days} Days

📢 Payment Reminder
Your OPS WiFi subscription has been overdue.
Kindly renew your account as soon as possible, or we will disconnect the service.
Thank you`
};


// A simple custom switch component if not using shadcn
function CustomSwitch({ checked, onCheckedChange }: { checked: boolean, onCheckedChange: (c: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={`${checked ? 'bg-blue-600' : 'bg-slate-200'} relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2`}
    >
      <span className={`${checked ? 'translate-x-5' : 'translate-x-0'} pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out`} />
    </button>
  );
}

export default function Settings() {
  const [templates, setTemplates] = useState<WhatsAppTemplates>(defaultTemplates);
  const [generalSettings, setGeneralSettings] = useState<GeneralSettings>({ telegramToken: '', telegramChatId: '', autoUnpaidEnabled: false });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'whatsapp_templates'));
        const genSnap = await getDoc(doc(db, 'settings', 'general'));
        if (genSnap.exists()) setGeneralSettings(genSnap.data() as GeneralSettings);
        if (snap.exists()) {
          setTemplates(snap.data() as WhatsAppTemplates);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  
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
      link.download = `paymanage_backup_${new Date().toISOString().split('T')[0]}.json`;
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
        if (!confirm(`Are you sure you want to restore from this backup? This will overwrite existing matching records. Found ${data.customers.length} customers and ${data.payments.length} payments.`)) {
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

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'whatsapp_templates'), templates);
      await setDoc(doc(db, 'settings', 'general'), generalSettings);
      toast.success('WhatsApp templates saved successfully!');
    } catch (e) {
      toast.error('Failed to save templates');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex p-8 justify-center">Loading settings...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Configure your app preferences and message templates.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-green-500" />
            WhatsApp Message Templates
          </CardTitle>
          <CardDescription>
            Customize the default messages sent to customers. You can use the following variables in your text:
          </CardDescription>
          <div className="mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg text-sm text-blue-800 space-y-1">
            <p><strong>{`{name}`}</strong> - Customer's Full Name</p>
            <p><strong>{`{phone}`}</strong> - Phone Number</p>
            <p><strong>{`{date}`}</strong> - Last Payment Date / Join Date</p>
            <p><strong>{`{amount}`}</strong> - Payment Amount</p>
            <p><strong>{`{ref}`}</strong> - Transaction Reference</p>
            <p><strong>{`{days}`}</strong> - Days since joined (or validity days)</p>
            <p><strong>{`{start_date}`}</strong> - Validity Start Date</p>
            <p><strong>{`{end_date}`}</strong> - Validity End Date</p>
            <p><strong>{`{overdue_days}`}</strong> - Number of days overdue</p>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">Paid Invoice Template</label>
            <Textarea
              rows={6}
              value={templates.paid}
              onChange={(e) => setTemplates({ ...templates, paid: e.target.value })}
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">Unpaid / Reminder Template</label>
            <Textarea
              rows={6}
              value={templates.unpaid}
              onChange={(e) => setTemplates({ ...templates, unpaid: e.target.value })}
              className="font-mono text-sm"
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-semibold text-slate-700">Broadcast Message Template</label>
            <Textarea
              rows={6}
              value={templates.broadcast}
              onChange={(e) => setTemplates({ ...templates, broadcast: e.target.value })}
              className="font-mono text-sm"
            />
          </div>

          <Button onClick={handleSave} disabled={saving} className="w-full bg-blue-600 hover:bg-blue-700">
            {saving ? 'Saving...' : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Templates
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm mt-6">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-blue-500" /> Telegram & Automation Settings
          </CardTitle>
          <CardDescription>Configure automatic 30-day unpaid checks and Telegram alerts.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          <div className="flex items-center justify-between border-b pb-6">
            <div className="space-y-0.5">
              <h4 className="font-medium text-slate-800">Auto-Mark Unpaid after 30 Days</h4>
              <p className="text-sm text-slate-500">Automatically check everyday and mark customers as unpaid if 30 days passed.</p>
            </div>
            <CustomSwitch 
              checked={generalSettings.autoUnpaidEnabled} 
              onCheckedChange={(c) => setGeneralSettings({...generalSettings, autoUnpaidEnabled: c})} 
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Telegram Bot Token</label>
              <Input 
                value={generalSettings.telegramToken}
                onChange={e => setGeneralSettings({...generalSettings, telegramToken: e.target.value})}
                placeholder="123456789:ABCdefGHIjklMNOpqrSTUvwxYZ"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Telegram Chat ID</label>
              <Input 
                value={generalSettings.telegramChatId}
                onChange={e => setGeneralSettings({...generalSettings, telegramChatId: e.target.value})}
                placeholder="e.g. 12345678"
              />
            </div>
          </div>
        </CardContent>
      </Card>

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

    </div>
  );
}
