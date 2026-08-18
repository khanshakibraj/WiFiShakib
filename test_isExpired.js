const isExpired = (lastDateStr, validityDays) => {
  if (!lastDateStr) return false;
  const lastDate = new Date(lastDateStr);
  const now = new Date();
  
  // Calculate difference in days
  const diffTime = now.getTime() - lastDate.getTime();
  const diffDays = diffTime / (1000 * 3600 * 24);
  
  return diffDays >= validityDays;
};

console.log("32 days ago", isExpired('2026-07-14', 31)); // Should be true
console.log("30 days ago", isExpired('2026-07-16', 31)); // Should be false
