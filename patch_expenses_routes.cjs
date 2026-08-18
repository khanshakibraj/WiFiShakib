const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const targetImport = "import Broadcast from './pages/Broadcast';";
const replacementImport = "import Broadcast from './pages/Broadcast';\nimport Expenses from './pages/Expenses';";
code = code.replace(targetImport, replacementImport);

const targetRoute = "<Route path=\"settings\" element={<Settings />} />";
const replacementRoute = "<Route path=\"settings\" element={<Settings />} />\n          <Route path=\"expenses\" element={<Expenses />} />";
code = code.replace(targetRoute, replacementRoute);

fs.writeFileSync('src/App.tsx', code);

let layoutCode = fs.readFileSync('src/layouts/AppLayout.tsx', 'utf8');
const targetLayoutImport = "import { LayoutDashboard, Users, CreditCard, History as HistoryIcon, Home, BarChart3, Settings, LogOut, Wallet, RefreshCw, Smartphone, Search, Menu, X, HelpCircle, FileText, Bell, CheckCircle2, AlertCircle, XCircle, Clock, ShieldCheck, Mail, Send, Activity, Settings2 } from 'lucide-react';";
const replacementLayoutImport = "import { LayoutDashboard, Users, CreditCard, History as HistoryIcon, Home, BarChart3, Settings, LogOut, Wallet, RefreshCw, Smartphone, Search, Menu, X, HelpCircle, FileText, Bell, CheckCircle2, AlertCircle, XCircle, Clock, ShieldCheck, Mail, Send, Activity, Settings2, Receipt } from 'lucide-react';";
if(layoutCode.indexOf("import {") !== -1 && layoutCode.indexOf("Receipt") === -1) {
    layoutCode = layoutCode.replace("Settings2 }", "Settings2, Receipt }");
}

const targetNavItem = "{ name: 'Reports', href: '/reports', icon: BarChart3 },";
const replacementNavItem = "{ name: 'Reports', href: '/reports', icon: BarChart3 },\n  { name: 'Expenses', href: '/expenses', icon: Receipt },";
if(layoutCode.indexOf("{ name: 'Expenses',") === -1) {
    layoutCode = layoutCode.replace(targetNavItem, replacementNavItem);
}

fs.writeFileSync('src/layouts/AppLayout.tsx', layoutCode);
console.log('patched routes and layout');
