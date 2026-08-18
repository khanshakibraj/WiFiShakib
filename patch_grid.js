const fs = require('fs');
let content = fs.readFileSync('src/pages/Customers.tsx', 'utf8');

const targetStr = `      {/* Filter Tabs & Search Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">`;

const replacement = `      {/* Filter Tabs & Search Bar */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">`;

content = content.replace(targetStr, replacement);

const unpaidBtnStr = `        <button
          onClick={() => setStatusFilter('unpaid')}
          className={\`p-4 rounded-xl border transition-all text-left flex items-center justify-between \${
            statusFilter === 'unpaid' 
              ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }\`}
        >
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Unpaid / Due</div>
              <div className="text-2xl font-bold">{unpaidCount}</div>
            </div>
          </div>
        </button>`;

const newOldBtns = `
        <button
          onClick={() => setStatusFilter('new')}
          className={\`p-4 rounded-xl border transition-all text-left flex items-center justify-between \${
            statusFilter === 'new' 
              ? 'bg-violet-600 text-white border-violet-600 shadow-lg shadow-violet-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }\`}
        >
          <div className="flex items-center gap-3">
            <UserPlus className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">New Users</div>
              <div className="text-2xl font-bold">{newCount}</div>
            </div>
          </div>
        </button>

        <button
          onClick={() => setStatusFilter('old')}
          className={\`p-4 rounded-xl border transition-all text-left flex items-center justify-between \${
            statusFilter === 'old' 
              ? 'bg-slate-600 text-white border-slate-600 shadow-lg shadow-slate-600/20' 
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }\`}
        >
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 opacity-80" />
            <div>
              <div className="text-xs uppercase font-semibold opacity-75">Old Users</div>
              <div className="text-2xl font-bold">{oldCount}</div>
            </div>
          </div>
        </button>`;

content = content.replace(unpaidBtnStr, unpaidBtnStr + newOldBtns);

fs.writeFileSync('src/pages/Customers.tsx', content);
