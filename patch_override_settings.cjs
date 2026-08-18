const fs = require('fs');

let code = fs.readFileSync('src/pages/Settings.tsx', 'utf8');

const target = `  useEffect(() => {
    if (!loading) {
      setLocalT(templates);
      setLocalG(general);
    }
  }, [templates, general, loading]);`;

const rep = `  useEffect(() => {
    if (!loading) {
      let t = { ...templates };
      if (t.broadcast && t.broadcast.includes("for more than {days} days")) {
         t.broadcast = defaultTemplates.broadcast;
      }
      if (t.unpaid && t.unpaid.includes("for more than {days} days")) {
         t.unpaid = defaultTemplates.unpaid;
      }
      setLocalT(t);
      setLocalG(general);
    }
  }, [templates, general, loading]);`;

code = code.replace(target, rep);
fs.writeFileSync('src/pages/Settings.tsx', code);
console.log('patched Settings override');
