import('jspdf').then((jspdf) => {
  import('jspdf-autotable').then((autoTable) => {
    try {
      const doc = new jspdf.jsPDF();
      autoTable.default(doc, {head: [['A', 'B']], body: [['1', '2']]});
      console.log('Success2');
    } catch (e) {
      console.log('Error2:', e.message);
    }
  });
});
