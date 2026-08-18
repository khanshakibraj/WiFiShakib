const fs = require('fs');

let code = fs.readFileSync('src/pages/Broadcast.tsx', 'utf8');

const target = `  useEffect(() => {
    if (templates?.broadcast) {
      setMessageTemplate(templates.broadcast);
    }
  }, [templates]);`;

const rep = `  useEffect(() => {
    if (templates?.broadcast) {
      // Force override if it looks like the old template
      if (templates.broadcast.includes("for more than {days} days")) {
        setMessageTemplate(defaultTemplate);
        
        // Auto update db
        updateDoc(doc(db, 'settings', 'whatsapp_templates'), {
           broadcast: defaultTemplate,
           unpaid: defaultTemplate
        }).catch(e => console.error(e));
      } else {
        setMessageTemplate(templates.broadcast);
      }
    }
  }, [templates]);`;

code = code.replace(target, rep);
fs.writeFileSync('src/pages/Broadcast.tsx', code);
console.log('patched Broadcast override');
