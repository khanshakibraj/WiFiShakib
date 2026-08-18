import('jspdf').then((jspdf) => {
  import('jspdf-autotable').then(() => {
    try {
      const doc = new jspdf.jsPDF();
      doc.autoTable({head: [['A', 'B']], body: [['1', '2']]});
      console.log('Success');
    } catch (e) {
      console.log('Error:', e.message);
    }
  });
});
