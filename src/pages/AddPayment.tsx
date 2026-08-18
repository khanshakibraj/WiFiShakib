import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect } from 'react';
import { AlertCircle } from 'lucide-react';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import toast from 'react-hot-toast';
import { ClipboardPaste, X } from 'lucide-react';
import { recordActivityLog } from '../lib/activityLogger';

export default function AddPayment() {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [isAutoPasteOpen, setIsAutoPasteOpen] = useState(false);
  const [pastedText, setPastedText] = useState('');
  
  const [existingCustomer, setExistingCustomer] = useState<{name: string, room: string} | null>(null);
  const [formData, setFormData] = useState({
    roomNumber: location.state?.roomNumber || '',
    customerName: location.state?.customerName || '',
    phoneNumber: location.state?.phoneNumber || '',
    amount: location.state?.amount || '',
    status: 'paid',
    userType: 'new',
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().split(' ')[0].substring(0, 5),
    transactionId: '',
    notes: '',
    validityDays: '31',
  });

  useEffect(() => {
    const checkExisting = async () => {
      if (formData.phoneNumber && formData.phoneNumber.length >= 7) {
        try {
          const q = query(collection(db, 'customers'), where('phoneNumber', '==', formData.phoneNumber));
          const snap = await getDocs(q);
          if (!snap.empty) {
            setExistingCustomer({
              name: snap.docs[0].data().customerName,
              room: snap.docs[0].data().roomNumber
            });
          } else {
            setExistingCustomer(null);
          }
        } catch (e) {
          setExistingCustomer(null);
        }
      } else {
        setExistingCustomer(null);
      }
    };
    
    const timeoutId = setTimeout(() => {
      checkExisting();
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [formData.phoneNumber]);

  const parsePastedData = (text: string) => {
    const lines = text.split('\n').map(l => l.trim()).filter(l => l !== '');
    if (lines.length >= 3) {
      return {
        customerName: lines[0],
        phoneNumber: lines[1],
        roomNumber: lines[2]
      };
    }
    return null;
  };

  const parsedData = parsePastedData(pastedText);

  const handleAutoPasteClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setPastedText(text);
      }
    } catch (err) {
      console.log('Clipboard access denied or failed', err);
      // It's okay, we'll just open the modal with empty textarea
      setPastedText('');
    }
    setIsAutoPasteOpen(true);
  };

  const handleApplyPaste = () => {
    if (parsedData) {
      setFormData(prev => ({
        ...prev,
        customerName: parsedData.customerName,
        phoneNumber: parsedData.phoneNumber,
        roomNumber: parsedData.roomNumber
      }));
      setIsAutoPasteOpen(false);
      setPastedText('');
      toast.success('Fields auto-filled successfully');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const amount = Number(formData.amount);
      const isPaid = formData.status === 'paid';
      
      // Check for duplicate payment (same phone, same date, same amount)
      const dupQ = query(collection(db, 'payments'), where('phoneNumber', '==', formData.phoneNumber));
      const allPhoneSnap = await getDocs(dupQ);
      const isDup = allPhoneSnap.docs.some(d => d.data().date === formData.date && d.data().amount === amount);
      if (isDup) {
        toast.error('Payment already exists for this user on this date!');
        setLoading(false);
        return;
      }

      // Check for existing customer by phone number
      const q = query(collection(db, 'customers'), where('phoneNumber', '==', formData.phoneNumber));
      const snap = await getDocs(q);
      
      let custRef;
      let totalPaid = 0;
      let totalUnpaid = 0;
      let paymentType = 'renewal';
      
      if (snap.empty) {
        paymentType = 'new';
        // Create new customer
        totalPaid = isPaid ? amount : 0;
        totalUnpaid = isPaid ? 0 : amount;
        custRef = await addDoc(collection(db, 'customers'), {
          customerName: formData.customerName,
          phoneNumber: formData.phoneNumber,
          roomNumber: formData.roomNumber,
          joinDate: formData.date,
          joinTime: formData.time,
          monthlyAmount: amount,
          userType: formData.userType,
          status: 'active',
          totalPaid,
          totalUnpaid,
          totalPayment: amount,
          lastPaymentDate: formData.date,
          lastPaymentAmount: amount,
          lastTransactionRef: formData.transactionId,
          validityDays: Number(formData.validityDays),
          paymentStatus: formData.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        // Record Activity Log
        await recordActivityLog({
          actionType: 'customer_created',
          title: `New Customer Added: ${formData.customerName}`,
          customerName: formData.customerName,
          phoneNumber: formData.phoneNumber,
          roomNumber: formData.roomNumber,
          amount,
          previousPaid: 0,
          newPaid: totalPaid,
          previousUnpaid: 0,
          newUnpaid: totalUnpaid,
          previousStatus: 'None',
          newStatus: formData.status,
          source: 'web',
          date: formData.date,
          time: formData.time,
          transactionId: formData.transactionId,
          details: `Registered new customer with ${formData.status.toUpperCase()} payment of QAR ${amount}. Room/OPT: ${formData.roomNumber}. Validity: ${formData.validityDays} days.`,
          notes: formData.notes,
        });
      } else {
        // Update existing customer
        const custDoc = snap.docs[0];
        custRef = custDoc.ref;
        const custData = custDoc.data();
        
        if (custData.status === 'blocked') {
          toast.error('Customer is blocked. Cannot add payment.');
          setLoading(false);
          return;
        }

        const prevPaid = Number(custData.totalPaid || 0);
        const prevUnpaid = Number(custData.totalUnpaid || 0);
        
        totalPaid = prevPaid + (isPaid ? amount : 0);
        // If it's a paid amount, reduce the unpaid balance (down to 0)
        totalUnpaid = isPaid 
           ? Math.max(0, prevUnpaid - amount) 
           : prevUnpaid + amount;
        const totalPayment = (custData.totalPayment || 0) + amount;
        
        const monthlyAmount = Number(custData.monthlyAmount || 25);
        let calculatedValidity = Number(formData.validityDays);
        if (isPaid && monthlyAmount > 0) {
            const monthsPaidFor = Math.floor(amount / monthlyAmount);
            if (monthsPaidFor > 1 && calculatedValidity === 31) {
                calculatedValidity = monthsPaidFor * 31;
            }
        }

        if (isPaid) {
          // If paying, mark all previous unpaid as paid for this customer
          const unpaidQ = query(collection(db, 'payments'), where('phoneNumber', '==', formData.phoneNumber));
          const unpaidSnap = await getDocs(unpaidQ);
          const unpaidDocs = unpaidSnap.docs.filter(d => d.data().status === 'unpaid');
          for (const uDoc of unpaidDocs) {
            await updateDoc(doc(db, 'payments', uDoc.id), { 
              status: 'paid',
              updatedAt: serverTimestamp() 
            });
          }
          // Clear unpaid balance entirely if we mark all as paid
          if (unpaidDocs.length > 0) {
            totalPaid += totalUnpaid; // add whatever was unpaid to totalPaid
            totalUnpaid = 0;
          }
        }
        
        await updateDoc(custRef, {
          totalPaid,
          totalUnpaid,
          totalPayment,
          lastPaymentDate: formData.date,
          lastPaymentAmount: amount,
          lastTransactionRef: formData.transactionId,
          validityDays: calculatedValidity,
          paymentStatus: totalUnpaid > 0 ? 'unpaid' : formData.status,
          updatedAt: serverTimestamp(),
        });

        // Record Activity Log for existing customer payment
        await recordActivityLog({
          actionType: 'payment_added',
          title: `Payment Recorded (${formData.status.toUpperCase()}): ${formData.customerName}`,
          customerName: formData.customerName,
          phoneNumber: formData.phoneNumber,
          roomNumber: formData.roomNumber,
          amount,
          previousPaid: prevPaid,
          newPaid: totalPaid,
          previousUnpaid: prevUnpaid,
          newUnpaid: totalUnpaid,
          previousStatus: custData.paymentStatus || 'unpaid',
          newStatus: formData.status,
          source: 'web',
          date: formData.date,
          time: formData.time,
          transactionId: formData.transactionId,
          details: `Recorded QAR ${amount} (${formData.status.toUpperCase()}). Paid balance changed from QAR ${prevPaid} -> QAR ${totalPaid}. Unpaid balance changed from QAR ${prevUnpaid} -> QAR ${totalUnpaid}.`,
          notes: formData.notes,
        });
      }

      const paymentData = {
        ...formData,
        amount,
        customerId: custRef.id,
        paymentType,
        createdAt: serverTimestamp(),
      };
      
      const paymentRef = await addDoc(collection(db, 'payments'), paymentData);
      
      // Notify Telegram directly (for Netlify hosting)
      const typeMsg = paymentType === 'renewal' ? '🔄 RENEWAL' : '🆕 NEW CUSTOMER';
      const msg = `✅ ${typeMsg} PAYMENT RECEIVED\n\n👤 Customer: ${paymentData.customerName}\n📱 Number: <code>${paymentData.phoneNumber || '-'}</code>\n🏠 Room/OPT: ${paymentData.roomNumber}\n\n💰 Amount: QAR ${Number(paymentData.amount).toFixed(2)}\n🟢 Status: ${paymentData.status?.toUpperCase()}\n\n📅 Date: ${paymentData.date}\n⏰ Time: ${paymentData.time}\n\n🔖 Ref: <code>${paymentData.transactionId || '-'}</code>\n\nTotal Paid:\nQAR ${Number(totalPaid || 0).toFixed(2)}\n\nTotal Unpaid:\nQAR ${Number(totalUnpaid || 0).toFixed(2)}`;
      const TELEGRAM_TOKEN = '8942678290:AAEfivpWJxiTanbaGDXkc4pL5mJXROX0Inc';
      const ADMIN_CHAT_ID = '6561403866';
      fetch(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: ADMIN_CHAT_ID, text: msg, parse_mode: 'HTML' }),
      }).catch(console.error);

      toast.success('Payment added successfully');
      navigate(`/receipt/${paymentRef.id}`);
    } catch (error: any) {
      toast.error('Failed to add payment: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-6">
      <Card className="border-t-4 border-t-blue-600 shadow-lg">
        <CardHeader className="bg-slate-50/50 pb-6 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-100 rounded-lg text-blue-600">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
              </div>
              <div>
                <CardTitle className="text-2xl font-bold text-slate-800">Add New Payment</CardTitle>
                <p className="text-sm text-slate-500 mt-1">Enter transaction details below to record a new payment.</p>
              </div>
            </div>
            <Button 
              type="button" 
              onClick={handleAutoPasteClick}
              className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-md flex items-center gap-2 w-full sm:w-auto"
            >
              <ClipboardPaste className="h-4 w-4" />
              Smart Auto Paste
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <label className="text-sm font-medium">Customer Name *</label>
                <Input
                  required
                  value={formData.customerName}
                  onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                  placeholder="e.g. Rahim"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Phone Number *</label>
                <Input
                  required
                  value={formData.phoneNumber}
                  onChange={e => setFormData({ ...formData, phoneNumber: e.target.value })}
                  placeholder="e.g. 66544444"
                />
                {existingCustomer && (
                  <div className="flex items-start gap-2 mt-2 text-amber-600 bg-amber-50 p-2.5 rounded-md border border-amber-200">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <p className="text-xs font-medium leading-relaxed">
                      Warning: This number is already registered under <b>{existingCustomer.name}</b> (Room {existingCustomer.room}). 
                      Submitting will add a new payment to this existing customer.
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Room/OPT No. *</label>
                <Input
                  required
                  value={formData.roomNumber}
                  onChange={e => setFormData({ ...formData, roomNumber: e.target.value })}
                  placeholder="e.g. 05"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Payment Amount (QAR) *</label>
                <Input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.amount}
                  onChange={e => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="100.00"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">User Type</label>
                <select
                  value={formData.userType}
                  onChange={e => setFormData({ ...formData, userType: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="new">🆕 New User</option>
                  <option value="old">👥 Old User</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Status *</label>
                <select
                  required
                  value={formData.status}
                  onChange={e => setFormData({ ...formData, status: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="paid">✅ PAID</option>
                  <option value="unpaid">❌ UNPAID</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-1">
                <label className="text-sm font-medium">Transaction/Reference ID</label>
                <Input
                  value={formData.transactionId}
                  onChange={e => setFormData({ ...formData, transactionId: e.target.value })}
                  placeholder="e.g. TXN12345"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Validity (Days) *</label>
                <Input
                  required
                  type="number"
                  min="1"
                  value={formData.validityDays}
                  onChange={e => setFormData({ ...formData, validityDays: e.target.value })}
                  placeholder="e.g. 31"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Date *</label>
                <Input
                  required
                  type="date"
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Time *</label>
                <Input
                  required
                  type="time"
                  value={formData.time}
                  onChange={e => setFormData({ ...formData, time: e.target.value })}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <label className="text-sm font-medium">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="flex min-h-[80px] w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Optional notes about this payment"
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Saving...' : 'Save Payment'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Auto Paste Modal */}
      {isAutoPasteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b bg-slate-50">
              <h3 className="font-semibold text-lg flex items-center gap-2 text-slate-800">
                <ClipboardPaste className="h-5 w-5 text-indigo-600" />
                Smart Auto Paste
              </h3>
              <button onClick={() => setIsAutoPasteOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Paste Data Here (3 lines):</label>
                <textarea
                  className="w-full h-24 p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none text-sm font-mono bg-slate-50"
                  placeholder={`Aggrey\n31673599\nS8`}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                />
              </div>

              {parsedData ? (
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-indigo-800 uppercase tracking-wider">Preview</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">👤</span>
                      <span className="font-medium text-slate-900">{parsedData.customerName}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">📱</span>
                      <span className="font-medium text-slate-900">{parsedData.phoneNumber}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🏠</span>
                      <span className="font-medium text-slate-900">{parsedData.roomNumber}</span>
                    </div>
                  </div>
                </div>
              ) : pastedText.trim() !== '' ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-lg text-sm">
                  Please paste exactly 3 lines of data.
                </div>
              ) : null}
            </div>

            <div className="p-4 border-t bg-slate-50 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setIsAutoPasteOpen(false)}>
                Cancel
              </Button>
              <Button 
                type="button" 
                onClick={handleApplyPaste}
                disabled={!parsedData}
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                Apply / Fill Fields
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
