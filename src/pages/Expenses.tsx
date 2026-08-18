import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Plus, Trash2, Receipt, Search, ArrowUpCircle, ArrowDownCircle, DollarSign, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { formatCurrency, formatDate } from '../lib/utils';

export default function Expenses() {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    category: 'Internet Bill',
    date: new Date().toISOString().split('T')[0]
  });

  const categories = ['Internet Bill', 'Router/Hardware', 'Maintenance', 'Staff Salary', 'Other'];

  useEffect(() => {
    const q = query(collection(db, 'expenses'), orderBy('date', 'desc'));
    const unsub = onSnapshot(q, (snap) => {
      setExpenses(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) return;
    
    try {
      await addDoc(collection(db, 'expenses'), {
        title: formData.title,
        amount: Number(formData.amount),
        category: formData.category,
        date: formData.date,
        createdAt: serverTimestamp()
      });
      toast.success('Expense added successfully');
      setFormData({ ...formData, title: '', amount: '' });
      setIsAdding(false);
    } catch (error: any) {
      toast.error('Error adding expense: ' + error.message);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (window.confirm(`Are you sure you want to delete expense "${title}"?`)) {
      try {
        await deleteDoc(doc(db, 'expenses', id));
        toast.success('Expense deleted');
      } catch (error: any) {
        toast.error('Error deleting: ' + error.message);
      }
    }
  };

  const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  const thisMonthExpenses = expenses
    .filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading expenses...</div>;

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
            <Receipt className="h-8 w-8 text-rose-500" />
            Expense Tracker
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Keep track of your WiFi line bills, equipment, and other costs.
          </p>
        </div>
        <Button onClick={() => setIsAdding(!isAdding)} className="bg-rose-600 hover:bg-rose-700 shadow-md">
          {isAdding ? 'Cancel' : <><Plus className="h-4 w-4 mr-2" /> Add Expense</>}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-rose-100 flex items-center justify-center text-rose-600">
              <ArrowDownCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">This Month's Expenses</p>
              <h3 className="text-2xl font-bold text-slate-900">QAR {thisMonthExpenses.toFixed(2)}</h3>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white border-slate-200 shadow-sm">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
              <Wallet className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">Total All-Time Expenses</p>
              <h3 className="text-2xl font-bold text-slate-900">QAR {totalExpenses.toFixed(2)}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      {isAdding && (
        <Card className="border-t-4 border-t-rose-500 shadow-md animate-in fade-in slide-in-from-top-4">
          <CardContent className="pt-6">
            <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
              <div className="space-y-2 lg:col-span-2">
                <label className="text-sm font-medium">Expense Title/Details</label>
                <Input 
                  required 
                  placeholder="e.g. Ooredoo Fiber Bill" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Amount (QAR)</label>
                <Input 
                  required 
                  type="number" 
                  min="0"
                  step="0.01"
                  placeholder="0.00" 
                  value={formData.amount} 
                  onChange={e => setFormData({...formData, amount: e.target.value})} 
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <select 
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  value={formData.category}
                  onChange={e => setFormData({...formData, category: e.target.value})}
                >
                  {categories.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Date</label>
                <Input 
                  required 
                  type="date" 
                  value={formData.date} 
                  onChange={e => setFormData({...formData, date: e.target.value})} 
                />
              </div>
              <Button type="submit" className="w-full bg-rose-600 hover:bg-rose-700 lg:col-span-5">
                Save Expense
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-semibold text-slate-800">Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Title</th>
                  <th className="px-6 py-4 font-semibold">Category</th>
                  <th className="px-6 py-4 font-semibold text-right">Amount</th>
                  <th className="px-6 py-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                      No expenses recorded yet.
                    </td>
                  </tr>
                ) : (
                  expenses.map(exp => (
                    <tr key={exp.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 text-slate-600 whitespace-nowrap">
                        {exp.date}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {exp.title}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">
                          {exp.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-bold text-rose-600 text-right whitespace-nowrap">
                        QAR {exp.amount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button 
                          onClick={() => handleDelete(exp.id, exp.title)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete Expense"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
