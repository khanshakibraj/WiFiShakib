import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { formatCurrency, formatDate } from '../lib/utils';
import { Wallet, TrendingUp, TrendingDown, PlusCircle, MinusCircle, History, X, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

interface BalanceTransaction {
  id: string;
  type: 'added' | 'deduction';
  amount: number;
  reason: string;
  note: string;
  date: string;
  createdAt: any;
  previousBalance?: number;
  newBalance?: number;
}

export default function Balance() {
  const [transactions, setTransactions] = useState<BalanceTransaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'added' | 'deduction'>('deduction');
  
  const [formData, setFormData] = useState({
    amount: '',
    reason: '',
    note: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDelete = async (id: string) => {
    
    try {
      await deleteDoc(doc(db, 'balance_transactions', id));
      toast.success('Transaction deleted successfully');
    } catch (error) {
      toast.error('Failed to delete transaction');
    }
  };

  useEffect(() => {
    const q = query(collection(db, 'balance_transactions'), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const txs: BalanceTransaction[] = [];
      let runningBalance = 0;
      
      snapshot.forEach((doc) => {
        const data = doc.data();
        const prevBal = runningBalance;
        
        if (data.type === 'added') {
          runningBalance += Number(data.amount);
        } else if (data.type === 'deduction') {
          runningBalance -= Number(data.amount);
        }
        
        txs.push({
          id: doc.id,
          ...data,
          previousBalance: prevBal,
          newBalance: runningBalance
        } as BalanceTransaction);
      });
      
      // Reverse to show latest first
      setTransactions(txs.reverse());
    });

    return () => unsubscribe();
  }, []);

  const totalAdded = transactions.reduce((sum, tx) => tx.type === 'added' ? sum + tx.amount : sum, 0);
  const totalDeducted = transactions.reduce((sum, tx) => tx.type === 'deduction' ? sum + tx.amount : sum, 0);
  const availableBalance = totalAdded - totalDeducted;

  const handleOpenModal = (type: 'added' | 'deduction') => {
    setModalType(type);
    setFormData({
      amount: '',
      reason: '',
      note: '',
      date: new Date().toISOString().split('T')[0]
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.amount || isNaN(Number(formData.amount)) || Number(formData.amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    if (!formData.reason) {
      toast.error('Reason is required');
      return;
    }

    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'balance_transactions'), {
        type: modalType,
        amount: Number(formData.amount),
        reason: formData.reason,
        note: formData.note,
        date: formData.date,
        createdAt: serverTimestamp(),
      });
      toast.success(modalType === 'added' ? 'Balance Added Successfully' : 'Deduction Added Successfully');
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save transaction');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Balance & Expenses</h2>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            onClick={() => handleOpenModal('deduction')} 
            className="flex-1 sm:flex-none bg-rose-600 hover:bg-rose-700 text-white"
          >
            <MinusCircle className="mr-2 h-4 w-4" />
            Add Deduction
          </Button>
          <Button 
            onClick={() => handleOpenModal('added')} 
            className="flex-1 sm:flex-none bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Balance
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-700 text-white border-0 shadow-lg shadow-indigo-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-indigo-100 font-medium">Available Balance</p>
              <div className="bg-white/20 p-2 rounded-lg">
                <Wallet className="h-5 w-5 text-white" />
              </div>
            </div>
            <h3 className="text-3xl font-bold">{formatCurrency(availableBalance)}</h3>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-500 font-medium">Total Added</p>
              <div className="bg-emerald-50 p-2 rounded-lg">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">{formatCurrency(totalAdded)}</h3>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-slate-500 font-medium">Total Deducted</p>
              <div className="bg-rose-50 p-2 rounded-lg">
                <TrendingDown className="h-5 w-5 text-rose-600" />
              </div>
            </div>
            <h3 className="text-3xl font-bold text-slate-800">{formatCurrency(totalDeducted)}</h3>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-200 shadow-sm overflow-hidden">
        <CardHeader className="bg-slate-50 border-b border-slate-100 flex flex-row items-center justify-between py-4">
          <CardTitle className="text-lg font-semibold text-slate-800 flex items-center">
            <History className="mr-2 h-5 w-5 text-slate-500" />
            Balance History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Type</th>
                  <th className="px-6 py-4 font-semibold">Reason</th>
                  <th className="px-6 py-4 font-semibold">Note</th>
                  <th className="px-6 py-4 font-semibold text-right">Previous Balance</th>
                  <th className="px-6 py-4 font-semibold text-right">Amount</th>
                  <th className="px-6 py-4 font-semibold text-right">New Balance</th>
                  <th className="px-6 py-4 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8 text-center text-slate-500">
                      No transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {formatDate(tx.date)}
                      </td>
                      <td className="px-6 py-4">
                        <span className={tx.type === "added" ? "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-100 text-emerald-700" : "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-100 text-rose-700"}>
                          {tx.type === "added" ? "Added" : "Deduction"}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-800">{tx.reason}</td>
                      <td className="px-6 py-4 text-slate-500 text-xs max-w-[200px] truncate" title={tx.note}>
                        {tx.note || '-'}
                      </td>
                      <td className="px-6 py-4 text-right text-slate-500">
                        {formatCurrency(tx.previousBalance || 0)}
                      </td>
                      <td className={tx.type === "added" ? "px-6 py-4 text-right font-semibold text-emerald-600" : "px-6 py-4 text-right font-semibold text-rose-600"}>
                        {tx.type === "added" ? "+" : "-"} {formatCurrency(tx.amount)}
                      </td>
                      <td className="px-6 py-4 text-right font-bold text-slate-800">
                        {formatCurrency(tx.newBalance || 0)}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <Button variant="outline" size="sm" onClick={() => handleDelete(tx.id)} className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 border-red-100">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex justify-between items-center p-4 border-b">
              <h3 className="text-lg font-bold text-slate-800">
                {modalType === "added" ? "Add Balance" : "Add Deduction"}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Amount (QAR)</label>
                <Input
                  type="number"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                  min="0.01"
                  step="0.01"
                  className="font-semibold text-lg"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Reason</label>
                <Input
                  type="text"
                  placeholder={modalType === "added" ? "e.g., Initial Deposit, Cash Added" : "e.g., Personal Expense, Office Supplies"}
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Note (Optional)</label>
                <Input
                  type="text"
                  placeholder="Additional details..."
                  value={formData.note}
                  onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">Date</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <div className="pt-4 flex gap-3">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={isSubmitting}
                  className={modalType === "added" ? "flex-1 text-white bg-emerald-600 hover:bg-emerald-700" : "flex-1 text-white bg-rose-600 hover:bg-rose-700"}
                >
                  {isSubmitting ? 'Saving...' : 'Confirm'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}