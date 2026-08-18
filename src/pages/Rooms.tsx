import React, { useState } from 'react';
import { useRooms, Room } from '../hooks/useData';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Search, Plus, Trash2, Edit } from 'lucide-react';
import { collection, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, getDocs, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import toast from 'react-hot-toast';

export default function Rooms() {
  const { rooms, loading } = useRooms();
  const [searchTerm, setSearchTerm] = useState('');
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [currentRoom, setCurrentRoom] = useState<Room | null>(null);
  
  const [formData, setFormData] = useState({
    roomNumber: '',
    customerName: '',
    monthlyPayment: '',
    currentStatus: 'Occupied',
    paymentStatus: 'paid',
  });

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Check if room already exists
      const roomsQuery = query(collection(db, 'rooms'));
      const snapshot = await getDocs(roomsQuery);
      const exists = snapshot.docs.some(doc => doc.data().roomNumber.toLowerCase() === formData.roomNumber.toLowerCase());
      
      if (exists) {
        toast.error('This Room/Number already exists!');
        return;
      }

      await addDoc(collection(db, 'rooms'), {
        ...formData,
        monthlyPayment: Number(formData.monthlyPayment),
        createdAt: serverTimestamp(),
      });
      toast.success('Room added successfully');
      setIsAddOpen(false);
      setFormData({ roomNumber: '', customerName: '', monthlyPayment: '', currentStatus: 'Occupied', paymentStatus: 'paid' });
    } catch (error) {
      toast.error('Failed to add room');
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRoom) return;
    try {
      await updateDoc(doc(db, 'rooms', currentRoom.id), {
        ...formData,
        monthlyPayment: Number(formData.monthlyPayment),
      });
      toast.success('Room updated successfully');
      setIsEditOpen(false);
      setCurrentRoom(null);
    } catch (error) {
      toast.error('Failed to update room');
    }
  };

  const handleDelete = async (roomId: string) => {
    
    try {
      await deleteDoc(doc(db, 'rooms', roomId));
      toast.success('Room deleted successfully');
    } catch (error) {
      toast.error('Failed to delete room');
    }
  };

  const openEdit = (room: Room) => {
    setCurrentRoom(room);
    setFormData({
      roomNumber: room.roomNumber,
      customerName: room.customerName,
      monthlyPayment: room.monthlyPayment.toString(),
      currentStatus: room.currentStatus,
      paymentStatus: room.paymentStatus,
    });
    setIsEditOpen(true);
  };

  const filteredRooms = rooms.filter(r => 
    r.roomNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.customerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Room/Number Management</h2>
        <Button onClick={() => setIsAddOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Room/Number
        </Button>
      </div>

      {(isAddOpen || isEditOpen) && (
        <Card className="mb-6 border-blue-200 shadow-md">
          <CardHeader>
            <CardTitle>{isEditOpen ? 'Edit Room' : 'Add New Room/Number'}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={isEditOpen ? handleEditSubmit : handleAddSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Room/No.</label>
                  <Input required value={formData.roomNumber} onChange={e => setFormData({...formData, roomNumber: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Customer</label>
                  <Input required value={formData.customerName} onChange={e => setFormData({...formData, customerName: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Monthly Pay (QAR)</label>
                  <Input required type="number" min="0" value={formData.monthlyPayment} onChange={e => setFormData({...formData, monthlyPayment: e.target.value})} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <select required value={formData.currentStatus} onChange={e => setFormData({...formData, currentStatus: e.target.value})} className="flex h-10 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="Occupied">Occupied</option>
                    <option value="Available">Available</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Payment</label>
                  <select required value={formData.paymentStatus} onChange={e => setFormData({...formData, paymentStatus: e.target.value})} className="flex h-10 w-full rounded-md border border-slate-300 px-3 py-2 text-sm">
                    <option value="paid">Paid</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => { setIsAddOpen(false); setIsEditOpen(false); }}>Cancel</Button>
                <Button type="submit">Save</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card className="p-4">
        <div className="relative max-w-sm w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
          <Input 
            placeholder="Search rooms..." 
            className="pl-9"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredRooms.length === 0 ? (
          <div className="col-span-full py-8 text-center text-slate-500">No rooms found.</div>
        ) : (
          filteredRooms.map(room => (
            <Card key={room.id} className="overflow-hidden hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <div className="bg-slate-50 p-4 border-b border-slate-100 flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{room.roomNumber}</h3>
                    <p className="text-sm text-slate-500 line-clamp-1">{room.customerName || 'No Customer'}</p>
                  </div>
                  <Badge variant={room.currentStatus === 'Available' ? 'outline' : 'default'}>
                    {room.currentStatus}
                  </Badge>
                </div>
                <div className="p-4 space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Monthly</span>
                    <span className="font-semibold">QAR {room.monthlyPayment}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Payment</span>
                    <Badge variant={room.paymentStatus === 'paid' ? 'success' : 'destructive'} className="text-[10px]">
                      {room.paymentStatus.toUpperCase()}
                    </Badge>
                  </div>
                </div>
                <div className="bg-slate-50 border-t border-slate-100 p-2 flex justify-end gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(room)}>
                    <Edit className="h-4 w-4 text-slate-500" />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(room.id)}>
                    <Trash2 className="h-4 w-4 text-red-500" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
