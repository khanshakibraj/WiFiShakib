const fs = require('fs');
let code = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

// 1. Add Edit icon import if missing
if (!code.includes('Edit,')) {
    code = code.replace(/Trash2, MessageCircle,/, 'Trash2, MessageCircle, Edit,');
}

// 2. Add state for editCustomer
const stateHookPos = code.indexOf('const [processingId, setProcessingId] = useState<string | null>(null);');
if (stateHookPos !== -1) {
    const editStates = `  const [processingId, setProcessingId] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState<any>(null);
  const [editFormData, setEditFormData] = useState({
    customerName: '',
    phoneNumber: '',
    roomNumber: '',
    monthlyAmount: ''
  });

  const openEdit = (c: any) => {
    setEditCustomer(c);
    setEditFormData({
      customerName: c.customerName || '',
      phoneNumber: c.phoneNumber || '',
      roomNumber: c.roomNumber || '',
      monthlyAmount: (c.monthlyAmount || '').toString()
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCustomer) return;
    try {
      await updateDoc(doc(db, 'customers', editCustomer.id), {
        customerName: editFormData.customerName,
        phoneNumber: editFormData.phoneNumber,
        roomNumber: editFormData.roomNumber,
        monthlyAmount: Number(editFormData.monthlyAmount)
      });
      toast.success('Customer Updated Successfully');
      setEditCustomer(null);
    } catch (error: any) {
      toast.error('Failed to update customer: ' + error.message);
    }
  };
`;
    code = code.replace('const [processingId, setProcessingId] = useState<string | null>(null);', editStates);
}

// 3. Add Edit Button
const deleteButtonPos = code.indexOf('onClick={() => handleDelete(c.id, c.phoneNumber, c.customerName)}');
if (deleteButtonPos !== -1) {
    const editButton = `
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => openEdit(c)}
                            className="border-slate-200 hover:bg-blue-50 text-slate-500 hover:text-blue-600 h-8 px-2"
                            title="Edit Customer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Button>`;
                          
    code = code.replace(`onClick={() => handleDelete(c.id, c.phoneNumber, c.customerName)}
                            className="border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 h-8 px-2"`, 
                        `onClick={() => handleDelete(c.id, c.phoneNumber, c.customerName)}
                            className="border-slate-200 hover:bg-rose-50 text-slate-500 hover:text-rose-600 h-8 px-2"`);
                            
    const trashButtonEnd = code.indexOf('</Button>', deleteButtonPos);
    code = code.substring(0, trashButtonEnd + 9) + editButton + code.substring(trashButtonEnd + 9);
}

// 4. Add the Modal JSX at the end, right before final closing div
const finalDivIndex = code.lastIndexOf('</div>');
const modalCode = `
      {/* Edit Customer Modal */}
      {editCustomer && (
        <div className="fixed inset-0 bg-slate-900/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Edit Customer</h2>
              <button onClick={() => setEditCustomer(null)} className="text-slate-400 hover:text-slate-600">
                <Trash2 className="h-5 w-5 opacity-0" /> {/* Just for spacing or close icon if added */}
              </button>
            </div>
            <div className="p-6">
              <form onSubmit={handleEditSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Customer Name</label>
                  <Input required value={editFormData.customerName} onChange={e => setEditFormData({ ...editFormData, customerName: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone Number</label>
                  <Input required value={editFormData.phoneNumber} onChange={e => setEditFormData({ ...editFormData, phoneNumber: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Room/OPT No.</label>
                  <Input required value={editFormData.roomNumber} onChange={e => setEditFormData({ ...editFormData, roomNumber: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Monthly Amount (QAR)</label>
                  <Input required type="number" min="0" step="0.01" value={editFormData.monthlyAmount} onChange={e => setEditFormData({ ...editFormData, monthlyAmount: e.target.value })} />
                </div>
                <div className="pt-4 flex justify-end gap-2 border-t">
                  <Button type="button" variant="outline" onClick={() => setEditCustomer(null)}>Cancel</Button>
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">Save Changes</Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
`;

code = code.substring(0, finalDivIndex) + modalCode + code.substring(finalDivIndex);

fs.writeFileSync('src/pages/Customers.tsx', code);
console.log('Done!');
