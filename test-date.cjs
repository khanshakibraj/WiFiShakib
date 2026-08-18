const d = new Date('2026-08-07');
d.setDate(d.getDate() + 31);
console.log(d.toISOString().split('T')[0]);
