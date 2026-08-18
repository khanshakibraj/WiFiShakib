const fs = require('fs');
let code = fs.readFileSync('src/pages/Dashboard.tsx', 'utf8');

code = code.replace("  const [editFormData, setEditFormData] = useState({", "  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));\n  const [editFormData, setEditFormData] = useState({");

fs.writeFileSync('src/pages/Dashboard.tsx', code);
console.log('Added selectedDate state');
