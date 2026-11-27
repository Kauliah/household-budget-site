/* Lentera Household Budget — sample dataset.
   One invented household, the Marlowe family, with concrete figures that
   every page of the site computes from. Nothing here is fetched: it is the
   site's own data, and edits the household makes are layered on top of it
   in localStorage by app.js. */
(function () {
  'use strict';

  var CATEGORIES = [
    { id: 'housing',      name: 'Housing',       color: '#2e6f5e', icon: '⌂' },
    { id: 'groceries',    name: 'Groceries',     color: '#4a9e6d', icon: '◍' },
    { id: 'transport',    name: 'Transport',     color: '#c98a2b', icon: '➤' },
    { id: 'utilities',    name: 'Utilities',     color: '#4f7fa8', icon: '✦' },
    { id: 'childcare',    name: 'Childcare',     color: '#8a6fb8', icon: '♥' },
    { id: 'dining',       name: 'Dining out',    color: '#c65b4e', icon: '✿' },
    { id: 'fun',          name: 'Fun money',     color: '#d9a441', icon: '★' },
    { id: 'health',       name: 'Health',        color: '#3f8f8a', icon: '+' },
    { id: 'clothing',     name: 'Clothing',      color: '#7a6a58', icon: '⬡' },
    { id: 'subscriptions',name: 'Subscriptions', color: '#6b7f8f', icon: '▣' },
    { id: 'personal',     name: 'Personal',      color: '#a8587a', icon: '◆' }
  ];

  /* Planned monthly budget. The amounts add to $5,325 of spending; with the
     $1,200 savings transfer and a $325 buffer they use the full $6,850. */
  var PLAN = {
    housing: 1850, groceries: 720, transport: 480, utilities: 310,
    childcare: 950, dining: 260, fun: 180, health: 240, clothing: 120,
    subscriptions: 65, personal: 150
  };

  var MONTHS = [
    {
      id: '2026-09', label: 'September 2026',
      spent: { housing: 1850, groceries: 668, transport: 441, utilities: 322,
               childcare: 950, dining: 231, fun: 142, health: 189, clothing: 214,
               subscriptions: 65, personal: 128 }
    },
    {
      id: '2026-10', label: 'October 2026',
      spent: { housing: 1850, groceries: 731, transport: 469, utilities: 287,
               childcare: 950, dining: 268, fun: 196, health: 254, clothing: 86,
               subscriptions: 65, personal: 163 }
    },
    {
      id: '2026-11', label: 'November 2026',
      spent: { housing: 1850, groceries: 694, transport: 512, utilities: 298,
               childcare: 950, dining: 287, fun: 164, health: 226, clothing: 98,
               subscriptions: 65, personal: 171 }
    }
  ];

  var TRANSACTIONS = [
    { id: 't01', date: '2026-11-01', merchant: 'Maple Grove Rent', category: 'housing', amount: 1850.00, note: 'Monthly rent, 2-bed apartment' },
    { id: 't02', date: '2026-11-02', merchant: 'GreenMart Groceries', category: 'groceries', amount: 142.60, note: 'Weekly shop' },
    { id: 't03', date: '2026-11-03', merchant: 'City Transit Pass', category: 'transport', amount: 98.00, note: 'November bus pass' },
    { id: 't04', date: '2026-11-04', merchant: 'Bright Sprouts Daycare', category: 'childcare', amount: 475.00, note: 'First half of month' },
    { id: 't05', date: '2026-11-05', merchant: 'Corner Bakery', category: 'dining', amount: 24.50, note: 'Breakfast with the kids' },
    { id: 't06', date: '2026-11-06', merchant: 'GreenMart Groceries', category: 'groceries', amount: 118.35, note: 'Weekly shop' },
    { id: 't07', date: '2026-11-07', merchant: 'Fuel Stop 42', category: 'transport', amount: 52.40, note: 'Petrol, family car' },
    { id: 't08', date: '2026-11-08', merchant: 'Northside Power', category: 'utilities', amount: 132.80, note: 'Electricity bill' },
    { id: 't09', date: '2026-11-09', merchant: 'GreenMart Groceries', category: 'groceries', amount: 156.90, note: 'Weekly shop + pantry stock-up' },
    { id: 't10', date: '2026-11-10', merchant: 'Pasta House', category: 'dining', amount: 68.20, note: 'Friday dinner out' },
    { id: 't11', date: '2026-11-11', merchant: 'Pharmacy Plus', category: 'health', amount: 41.75, note: 'Prescriptions' },
    { id: 't12', date: '2026-11-12', merchant: 'StreamBox', category: 'subscriptions', amount: 15.99, note: 'Monthly streaming' },
    { id: 't13', date: '2026-11-13', merchant: 'Fuel Stop 42', category: 'transport', amount: 48.60, note: 'Petrol, family car' },
    { id: 't14', date: '2026-11-14', merchant: 'GreenMart Groceries', category: 'groceries', amount: 129.45, note: 'Weekly shop' },
    { id: 't15', date: '2026-11-15', merchant: 'Bright Sprouts Daycare', category: 'childcare', amount: 475.00, note: 'Second half of month' },
    { id: 't16', date: '2026-11-16', merchant: 'City Water Works', category: 'utilities', amount: 64.30, note: 'Water bill' },
    { id: 't17', date: '2026-11-17', merchant: 'Book Nook', category: 'fun', amount: 38.90, note: 'Two paperbacks for Maya' },
    { id: 't18', date: '2026-11-18', merchant: 'GreenMart Groceries', category: 'groceries', amount: 146.70, note: 'Weekly shop' },
    { id: 't19', date: '2026-11-19', merchant: 'Dental Care Clinic', category: 'health', amount: 120.00, note: 'Leo check-up co-pay' },
    { id: 't20', date: '2026-11-20', merchant: 'Noodle Bar', category: 'dining', amount: 54.80, note: 'Takeaway Thursday' },
    { id: 't21', date: '2026-11-21', merchant: 'RideShare Go', category: 'transport', amount: 26.40, note: 'Airport run for grandma' },
    { id: 't22', date: '2026-11-22', merchant: 'Thread & Co', category: 'clothing', amount: 98.00, note: 'Winter coats for the kids' },
    { id: 't23', date: '2026-11-23', merchant: 'Cinema Rex', category: 'fun', amount: 46.00, note: 'Family movie night' },
    { id: 't24', date: '2026-11-24', merchant: 'Internet One', category: 'utilities', amount: 59.00, note: 'Broadband bill' },
    { id: 't25', date: '2026-11-25', merchant: 'Hair Studio', category: 'personal', amount: 62.00, note: 'Maya haircut' },
    { id: 't26', date: '2026-11-26', merchant: 'Sushi Lane', category: 'dining', amount: 139.50, note: 'Anniversary dinner' },
    { id: 't27', date: '2026-11-27', merchant: 'Fuel Stop 42', category: 'transport', amount: 55.30, note: 'Petrol, family car' },
    { id: 't28', date: '2026-11-27', merchant: 'Gym & Swim', category: 'health', amount: 64.25, note: 'Monthly family membership' },
    { id: 't29', date: '2026-11-27', merchant: 'MusicStream', category: 'subscriptions', amount: 10.99, note: 'Monthly music' },
    { id: 't30', date: '2026-11-27', merchant: 'CloudNotes Pro', category: 'subscriptions', amount: 8.00, note: 'Monthly app' },
    { id: 't31', date: '2026-11-09', merchant: 'Shield Mutual', category: 'transport', amount: 112.00, note: 'Car insurance, monthly premium' },
    { id: 't32', date: '2026-11-15', merchant: 'HeatHome Gas', category: 'utilities', amount: 41.90, note: 'Gas heating bill' },
    { id: 't33', date: '2026-11-17', merchant: 'Metro Parking', category: 'transport', amount: 34.90, note: 'Downtown parking, two visits' },
    { id: 't34', date: '2026-11-21', merchant: 'AutoCare Garage', category: 'transport', amount: 84.40, note: 'Oil change and check' },
    { id: 't35', date: '2026-11-22', merchant: 'Toy Chest', category: 'fun', amount: 50.00, note: 'Craft kit for June' },
    { id: 't36', date: '2026-11-23', merchant: 'Party Store', category: 'fun', amount: 29.10, note: 'Board game night supplies' },
    { id: 't37', date: '2026-11-24', merchant: 'Barber Tom', category: 'personal', amount: 34.00, note: 'Tom haircut' },
    { id: 't38', date: '2026-11-25', merchant: 'Glow Skincare', category: 'personal', amount: 45.00, note: 'Maya skincare restock' },
    { id: 't39', date: '2026-11-26', merchant: 'Shoe Barn', category: 'personal', amount: 30.00, note: 'Work shoes for Tom' },
    { id: 't40', date: '2026-11-27', merchant: 'NewsDaily', category: 'subscriptions', amount: 12.99, note: 'Monthly news subscription' },
    { id: 't41', date: '2026-11-27', merchant: 'CloudSafe Backup', category: 'subscriptions', amount: 9.99, note: 'Monthly cloud backup' },
    { id: 't42', date: '2026-11-27', merchant: 'MealPlan App', category: 'subscriptions', amount: 7.04, note: 'Monthly meal planning app' }
  ];

  /* The November ledger adds up exactly to the November column in MONTHS:
     housing $1,850, groceries $694, transport $512, utilities $298,
     childcare $950, dining $287, fun $164, health $226, clothing $98,
     subscriptions $65, personal $171 — $5,315 spent in all. */

  var GOALS = [
    { id: 'g1', name: 'Emergency fund', target: 15000, current: 9200,
      deadline: '2027-06-30', note: 'Six months of essential spending, kept in a separate savings account.' },
    { id: 'g2', name: 'Family vacation — coast trip', target: 3500, current: 1480,
      deadline: '2027-07-01', note: 'A week at the coast next summer: cottage, fuel and food.' },
    { id: 'g3', name: 'Car down payment', target: 8000, current: 2750,
      deadline: '2027-12-31', note: 'Replace the 2014 hatchback with a safer family car.' },
    { id: 'g4', name: 'Kids college starter', target: 5000, current: 640,
      deadline: '2028-06-30', note: 'A small head start for Leo and June, added to every month.' }
  ];

  var DEBTS = [
    { id: 'd1', name: 'Everyday credit card', balance: 2340, apr: 22.9, minimum: 70,
      note: 'Used for groceries and the odd repair; cleared first in the snowball plan.' },
    { id: 'd2', name: 'Personal loan', balance: 6800, apr: 9.5, minimum: 185,
      note: 'Taken out for the kitchen repair in 2025, fixed term.' },
    { id: 'd3', name: 'Student loan — Maya', balance: 4150, apr: 5.8, minimum: 95,
      note: 'The last of Maya\u2019s degree loan, due to finish in 2028.' }
  ];

  var BILLS = [
    { name: 'Internet One — broadband', amount: 59.00, due: 'Dec 1', category: 'utilities' },
    { name: 'Bright Sprouts Daycare', amount: 475.00, due: 'Dec 1', category: 'childcare' },
    { name: 'Northside Power', amount: 128.00, due: 'Dec 5', category: 'utilities' },
    { name: 'Car insurance — Shield Mutual', amount: 112.00, due: 'Dec 9', category: 'transport' },
    { name: 'StreamBox', amount: 15.99, due: 'Dec 12', category: 'subscriptions' },
    { name: 'Maple Grove Rent', amount: 1850.00, due: 'Dec 1', category: 'housing' }
  ];

  var HOUSEHOLD = {
    name: 'The Marlowe household',
    members: 'Maya & Tom Marlowe, with Leo (7) and June (4)',
    income: 6850,
    incomeNote: 'Monthly take-home pay: Maya $3,900 (nurse) + Tom $2,950 (teacher)',
    savingsTransfer: 1200,
    buffer: 325,
    monthLabel: 'November 2026'
  };

  window.LenteraData = {
    CATEGORIES: CATEGORIES,
    PLAN: PLAN,
    MONTHS: MONTHS,
    TRANSACTIONS: TRANSACTIONS,
    GOALS: GOALS,
    DEBTS: DEBTS,
    BILLS: BILLS,
    HOUSEHOLD: HOUSEHOLD
  };
})();
