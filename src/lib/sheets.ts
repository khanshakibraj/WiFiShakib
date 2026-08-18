export const createSpreadsheet = async (title: string, token: string) => {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: { title }
    })
  });
  if (!res.ok) {
    throw new Error('Failed to create spreadsheet');
  }
  return res.json();
};

export const updateSpreadsheet = async (spreadsheetId: string, range: string, values: any[][], token: string) => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range,
      majorDimension: 'ROWS',
      values
    })
  });
  if (!res.ok) {
    throw new Error('Failed to update spreadsheet');
  }
  return res.json();
};

export const appendToSpreadsheet = async (spreadsheetId: string, range: string, values: any[][], token: string) => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      range,
      majorDimension: 'ROWS',
      values
    })
  });
  if (!res.ok) {
    throw new Error('Failed to append to spreadsheet');
  }
  return res.json();
};
