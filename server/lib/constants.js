export const EXPENSE_CATEGORIES = [
  'Food & groceries', 'Transport', 'Rent', 'Airtime & data', 'Utilities',
  'School fees', 'Health', 'Family support', 'Shopping', 'Entertainment', 'Savings', 'Other',
];
export const INCOME_CATEGORIES = ['Salary', 'Business', 'Freelance', 'Allowance', 'Gift', 'Other income'];
export const METHODS = ['MTN MoMo', 'Airtel Money', 'M-Pesa', 'Cash', 'Bank'];
export const CURRENCIES = [
  { code: 'RWF', name: 'Rwandan franc' },
  { code: 'KES', name: 'Kenyan shilling' },
  { code: 'UGX', name: 'Ugandan shilling' },
  { code: 'TZS', name: 'Tanzanian shilling' },
  { code: 'SSP', name: 'South Sudanese pound' },
  { code: 'USD', name: 'US dollar' },
];
export const CURRENCY_CODES = CURRENCIES.map((c) => c.code);
