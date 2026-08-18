import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, Home, PlusCircle, CreditCard, History, Wallet,
  CheckCircle, XCircle, BarChart3, FileText, Settings, 
  Users, User, LogOut, Menu, X, Search, Moon, Bell, RefreshCw,
  ChevronRight, Lock, ClipboardList, MessageCircle, Receipt
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { runAutoUnpaidCheck } from '../lib/autoUnpaid';
import { useSettings } from '../hooks/useSettings';
import { Input } from '../components/ui/input';
import toast from 'react-hot-toast';

export default function AppLayout() {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('auth_passcode') === '0188';
  });
  const [passcode, setPasscode] = useState('');
  const { general } = useSettings();

  useEffect(() => {
    if (isAuthenticated && general?.autoUnpaidEnabled) {
      runAutoUnpaidCheck(general);
    }
  }, [isAuthenticated, general]);

  const handleLogin = (e: any) => {
    e.preventDefault();
    if (passcode === '0188') {
      localStorage.setItem('auth_passcode', '0188');
      setIsAuthenticated(true);
      toast.success('Access Granted');
    } else {
      toast.error('Incorrect Passcode');
      setPasscode('');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_passcode');
    setIsAuthenticated(false);
    navigate('/');
  };

  if (!isAuthenticated) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 font-sans">
        <div className="w-full max-w-sm p-8 bg-white rounded-2xl shadow-xl text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 text-blue-600 flex items-center justify-center rounded-full mb-6">
            <Lock className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-2">Admin Access</h2>
          <p className="text-slate-500 mb-8 text-sm">Enter the passcode to access the management dashboard.</p>
          <form onSubmit={handleLogin} className="space-y-4">
            <Input 
              type="password" 
              placeholder="Enter passcode" 
              value={passcode}
              onChange={e => setPasscode(e.target.value)}
              className="text-center text-lg h-12"
              autoFocus
            />
            <Button type="submit" className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-lg">
              Unlock
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const navGroups = [
    {
      title: 'MANAGEMENT',
      items: [
        { name: 'Room/Numbers', href: '/rooms', icon: Home },
        { name: 'Customers', href: '/customers', icon: Users },
        { name: 'Renew User', href: '/renew', icon: RefreshCw },
        { name: 'Add Payment', href: '/payments/add', icon: PlusCircle },
        { name: 'Payments', href: '/payments', icon: CreditCard },
        { name: 'Payment History', href: '/history', icon: History },
      ]
    },
    {
      title: 'COMMUNICATIONS',
      items: [
        { name: 'Bulk WhatsApp', href: '/broadcast', icon: MessageCircle, Receipt },
      ]
    },
    {
      title: 'AUDIT & LOGS',
      items: [
        { name: 'UPDATE Logs', href: '/logs', icon: ClipboardList },
      ]
    },
    {
      title: 'FINANCE',
      items: [
        { name: 'Available Balance', href: '/balance', icon: Wallet },
      ]
    },
    {
      title: 'REPORTS',
      items: [
        { name: 'Reports', href: '/reports', icon: BarChart3 },
  { name: 'Expenses', href: '/expenses', icon: Receipt },
      ]
    },
    {
      title: 'SYSTEM',
      items: [
        { name: 'Settings', href: '/settings', icon: Settings },
      ]
    }
  ];

  return (
    <div className="flex h-screen bg-[#f4f7fe] font-sans">
      {/* Desktop Sidebar */}
      <aside className="hidden w-[280px] flex-col bg-[#0b1437] text-white md:flex">
        <div className="flex h-[100px] items-center px-8 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight">PayManage</h1>
              <p className="text-[10px] text-slate-400">Payment Management</p>
            </div>
          </div>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto py-6 px-4 custom-scrollbar">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `flex items-center rounded-xl px-4 py-3.5 mb-6 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <LayoutDashboard className="mr-3 h-5 w-5" />
            Dashboard
          </NavLink>

          {navGroups.map((group, idx) => (
            <div key={idx} className="mb-6">
              <h3 className="mb-4 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {group.title}
              </h3>
              <nav className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    className={({ isActive }) =>
                      `group flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <item.icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}

          <div className="mt-auto pt-6">
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="w-full justify-start text-slate-400 hover:bg-white/5 hover:text-white py-6 rounded-xl"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Logout
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden relative">
        {/* Top Header */}
        <header className="flex h-[90px] items-center justify-between px-4 md:px-8 bg-transparent shrink-0">
          <div className="flex items-center gap-4 md:hidden">
            <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <h1 className="text-xl font-bold text-slate-900">PayManage</h1>
          </div>
          
          <div className="hidden md:flex flex-1 max-w-xl relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type="text"
              placeholder="Search by Room/Number, Name, or Transaction ID..."
              className="w-full bg-white h-12 rounded-full pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm border-none"
            />
          </div>

          <div className="flex items-center gap-2 md:gap-6 ml-auto">
            <button className="p-2 text-slate-400 hover:text-slate-600 hidden md:block">
              <Moon className="h-5 w-5" />
            </button>
            <button className="p-2 text-slate-400 hover:text-slate-600 relative hidden md:block">
              <Bell className="h-5 w-5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 border border-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-2 md:pl-6 md:border-l border-slate-200">
              <img src={`https://ui-avatars.com/api/?name=Admin+User&background=eff6ff&color=2563eb`} alt="Avatar" className="h-10 w-10 rounded-full" />
              <div className="hidden md:block">
                <p className="text-sm font-bold text-slate-700">Admin</p>
                <p className="text-xs text-slate-500">Super Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-8 pb-20 md:pb-8">
          <Outlet />
        </main>
      </div>
      
      {/* Mobile Sidebar Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <aside 
        className={`fixed top-0 left-0 bottom-0 z-50 w-[280px] flex-col bg-[#0b1437] text-white transition-transform duration-300 ease-in-out md:hidden ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[90px] items-center justify-between px-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg">
              <CreditCard className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight">PayManage</h1>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(false)} className="text-white hover:bg-white/10">
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto py-6 px-4 custom-scrollbar">
          <NavLink
            to="/"
            onClick={() => setIsMobileMenuOpen(false)}
            className={({ isActive }) =>
              `flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-colors mb-6 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            <LayoutDashboard className="mr-3 h-5 w-5" />
            Dashboard
          </NavLink>

          {navGroups.map((group, idx) => (
            <div key={idx} className="mb-6">
              <h3 className="mb-4 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                {group.title}
              </h3>
              <nav className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.name}
                    to={item.href}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      `group flex items-center rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    <item.icon className="mr-3 h-5 w-5" />
                    {item.name}
                  </NavLink>
                ))}
              </nav>
            </div>
          ))}

          <div className="mt-auto pt-6">
            <Button 
              variant="ghost" 
              onClick={() => {
                setIsMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full justify-start text-slate-400 hover:bg-white/5 hover:text-white py-6 rounded-xl"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t border-slate-200 bg-white px-2 pb-safe md:hidden shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)]">
        {[
          { name: 'Home', href: '/', icon: LayoutDashboard },
          { name: 'Payments', href: '/payments', icon: CreditCard },
          { name: 'Add', href: '/payments/add', icon: PlusCircle },
          { name: 'Balance', href: '/balance', icon: Wallet },
          { name: 'History', href: '/history', icon: FileText },
        ].map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center w-full h-full space-y-1 ${
                isActive ? 'text-blue-600' : 'text-slate-500'
              }`
            }
          >
            <item.icon className="h-5 w-5" />
            <span className="text-[10px] font-medium">{item.name}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
