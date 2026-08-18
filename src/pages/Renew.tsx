import React, { useState } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Search, RefreshCw, User, Home, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { recordActivityLog } from '../lib/activityLogger';

export default function Renew() {
  const navigate = useNavigate();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);

  const [formData, setFormData] = useState({
    amount: '',
    month: new Date().toLocaleString('default', { month: 'long' }) + ' ' + new Date().getFullYear(),
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(' ')[0].substring(0, 5),
    transactionId: 'REN-' + Math.floor(Math.random() * 10000),
  });

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!phoneNumber) {
      toast.error('Please enter a phone number');
      return;
    }
    
    setSearching(true);
    setCustomer(null);
    try {
      const q = query(collection(db, 'customers'), where('phoneNumber', '==', phoneNumber));
      const snap = await getDocs(q);
      
      if (!snap.empty) {
        const custDoc = snap.docs[0];
        setCustomer({ id: custDoc.id, ref: custDoc.ref, ...custDoc.data() });
        setFormData(prev => ({ ...prev, amount: custDoc.data().monthlyAmount?.toString() || '' }));
      } else {
        toast.error('Customer not found with this number');
      }
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setSearching(false);
    }
  };

  const handleRenew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;
    
    setLoading(true);
    try {
      const amount = Number(formData.amount);
      const isPaid = true; // Renewals are inherently paid

      // Check for duplicate
      const dupQ = query(collection(db, 'payments'), where('phoneNumber', '==', customer.phoneNumber));
      const allPhoneSnap = await getDocs(dupQ);
      const isDup = allPhoneSnap.docs.some(d => d.data().date === formData.date && d.data().amount === amount);
      if (isDup) {
        toast.error('Payment already exists for this date and amount!');
        setLoading(false);
        return;
      }

      // Mark any previously 'unpaid' payments for this customer as 'paid'
      const unpaidQ = query(collection(db, 'payments'), where('phoneNumber', '==', customer.phoneNumber));
      const unpaidSnap = await getDocs(unpaidQ);
      const unpaidDocs = unpaidSnap.docs.filter(d => d.data().status === 'unpaid');
      for (const uDoc of unpaidDocs) {
        await updateDoc(doc(db, 'payments', uDoc.id), { 
          status: 'paid',
          updatedAt: serverTimestamp() 
        });
      }

      // Update customer stats
      const totalPaid = (customer.totalPaid || 0) + amount + (customer.totalUnpaid || 0); // They paid the new amount + cleared unpaid (or just the amount if you want)
      const totalUnpaid = 0; // Clear all unpaid since everything is marked paid
      const totalPayment = (customer.totalPayment || 0) + amount;

      await updateDoc(customer.ref, {
        totalPaid,
        totalUnpaid,
        totalPayment,
        lastPaymentDate: formData.date,
        lastPaymentAmount: amount,
        paymentStatus: 'paid',
        updatedAt: serverTimestamp(),
      });

      // Add payment
      const paymentData = {
        roomNumber: customer.roomNumber,
        customerName: customer.customerName,
        phoneNumber: customer.phoneNumber,
        amount,
        status: 'paid',
        date: formData.date,
        time: formData.time,
        transactionId: formData.transactionId,
        notes: `Renewed for ${formData.month}`,
        customerId: customer.id,
        paymentType: 'renewal',
        createdAt: serverTimestamp(),
      };
      
      await addDoc(collection(db, 'payments'), paymentData);

      // Record Activity Log
      const prevPaid = Number(customer.totalPaid || 0);
      const prevUnpaid = Number(customer.totalUnpaid || 0);
      await recordActivityLog({
        actionType: 'renewal',
        title: `Subscription Renewed: ${customer.customerName} (${formData.month})`,
        customerName: customer.customerName,
        phoneNumber: customer.phoneNumber,
        roomNumber: customer.roomNumber,
        amount,
        previousPaid: prevPaid,
        newPaid: totalPaid,
        previousUnpaid: prevUnpaid,
        newUnpaid: 0,
        previousStatus: customer.paymentStatus || 'unpaid',
        newStatus: 'paid',
        source: 'web',
        date: formData.date,
        time: formData.time,
        transactionId: formData.transactionId,
        details: `Renewed for ${formData.month}. Paid QAR ${amount}. Paid balance: QAR ${prevPaid} -> QAR ${totalPaid}. Unpaid balance: QAR ${prevUnpaid} -> QAR 0 (cleared).`,
        notes: `Month: ${formData.month}`,
      });

      // Telegram notification
      const msg = `✅ 🔄 OLD USER RENEWAL\n\n👤 Customer: ${paymentData.customerName}\n📱 Number: <code>${paymentData.phoneNumber || '-'}</code>\n🏠 Room/OPT: ${paymentData.roomNumber}\n\n💰 Amount: QAR ${Number(paymentData.amount).toFixed(2)}\n📆 Month: ${formData.month}\n\n📅 Date: ${paymentData.date}\n⏰ Time: ${paymentData.time}\n\n🔖 Ref: <code>${paymentData.transactionId}</code>\n\nTotal Paid:\nQAR ${Number(totalPaid || 0).toFixed(2)}\n\nTotal Unpaid:\nQAR ${Number(totalUnpaid || 0).toFixed(2)}`;
      const TELEGRAM_TOKEN = '8942678290:AAEfivpWJxiTanbaGDXkc4pL5mJXROX0Inc';
      const ADMIN_CHAT_ID = '6561403866';
      
      fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: ADMIN_CHAT_ID, text: msg, parse_mode: 'HTML' }),
      }).catch(console.error);

      toast.success('Renewal successful!');
      navigate('/history');
    } catch (error: any) {
      toast.error('Failed to renew: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6">
      <Card className="border-t-4 border-t-emerald-600 shadow-lg">
        <CardHeader className="bg-slate-50/50 pb-6 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 rounded-lg text-emerald-600">
              <RefreshCw className="h-6 w-6" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-slate-800">Renew Subscription</CardTitle>
              <p className="text-sm text-slate-500 mt-1">Search for an old user to renew</p>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="p-6">
          <form onSubmit={handleSearch} className="flex gap-2 mb-8">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-5 w-5" />
              <Input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter customer phone number..."
                className="pl-10 h-12 text-lg"
                autoFocus
              />
            </div>
            <Button type="submit" disabled={searching} className="h-12 px-6 bg-slate-800 hover:bg-slate-900 text-white">
              {searching ? 'Searching...' : 'Find User'}
            </Button>
          </form>

          {customer && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
              <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex flex-wrap gap-4 items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-lg mb-1">
                    <User className="h-5 w-5 text-emerald-600" />
                    {customer.customerName}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1"><Home className="h-4 w-4" /> Room: {customer.roomNumber}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="inline-flex px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-bold rounded-full uppercase tracking-wider">
                    Found Old User
                  </span>
                </div>
              </div>

              <form onSubmit={handleRenew} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Select Month to Renew</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <Input
                        type="month"
                        value={formData.date.slice(0,7)}
                        onChange={(e) => {
                          const dateObj = new Date(e.target.value + '-01');
                          setFormData({...formData, date: e.target.value + '-01', month: dateObj.toLocaleString('default', { month: 'long' }) + ' ' + dateObj.getFullYear()})
                          const monthStr = dateObj.toLocaleString('default', { month: 'long' }) + ' ' + dateObj.getFullYear();
                          
                        }}
                        className="pl-10 h-12 bg-white"
                        required
                      />
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Currently selected: <span className="font-semibold text-emerald-600">{formData.month}</span></p>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700">Renewal Amount (QAR)</label>
                    <Input
                      type="number"
                      value={formData.amount}
                      onChange={(e) => setFormData({...formData, amount: e.target.value})}
                      placeholder="e.g. 500"
                      className="h-12 bg-white text-lg font-bold"
                      required
                      min="0"
                      step="0.01"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <Button type="submit" disabled={loading} className="w-full h-14 text-lg font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 rounded-xl transition-all hover:-translate-y-0.5">
                    {loading ? <RefreshCw className="h-5 w-5 animate-spin mr-2" /> : <RefreshCw className="h-5 w-5 mr-2" />}
                    Confirm Renewal
                  </Button>
                </div>
              </form>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
