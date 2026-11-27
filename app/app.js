/* Lentera Household Budget — routing and every tool on the site.
   All figures come from data.js (window.LenteraData); edits the household
   makes are kept in localStorage under LENTERA_KEY and layered on top, so
   a refresh never loses a changed budget, a contribution or a transaction. */
(function () {
  'use strict';

  var D = window.LenteraData;
  var C = window.LenteraCharts;
  var KEY = 'lentera-state-v1';
  var CURRENT_MONTH = '2026-11';
  var TODAY = '2026-11-27';

  /* ---------- state ---------- */

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }

  function defaultState() {
    return {
      plan: clone(D.PLAN),
      income: D.HOUSEHOLD.income,
      savings: D.HOUSEHOLD.savingsTransfer,
      goals: clone(D.GOALS),
      transactions: clone(D.TRANSACTIONS),
      debtExtra: 150,
      debtStrategy: 'snowball'
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      var saved = JSON.parse(raw);
      var base = defaultState();
      if (saved.plan) base.plan = saved.plan;
      if (typeof saved.income === 'number') base.income = saved.income;
      if (typeof saved.savings === 'number') base.savings = saved.savings;
      if (Array.isArray(saved.goals)) base.goals = saved.goals;
      if (Array.isArray(saved.transactions)) base.transactions = saved.transactions;
      if (typeof saved.debtExtra === 'number') base.debtExtra = saved.debtExtra;
      if (saved.debtStrategy) base.debtStrategy = saved.debtStrategy;
      return base;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  var state = loadState();

  /* ---------- small helpers ---------- */

  function $(id) { return document.getElementById(id); }
  function esc(s) { return C.esc(s); }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 }); }
  function money2(n) { return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function cat(id) {
    for (var i = 0; i < D.CATEGORIES.length; i++) if (D.CATEGORIES[i].id === id) return D.CATEGORIES[i];
    return { id: id, name: id, color: '#6b7f8f', icon: '◆' };
  }
  function planTotal() {
    var t = 0;
    D.CATEGORIES.forEach(function (c) { t += Number(state.plan[c.id]) || 0; });
    return t;
  }
  function monthSpent(monthId) {
    var m = null;
    D.MONTHS.forEach(function (mo) { if (mo.id === monthId) m = mo; });
    return m ? m.spent : {};
  }
  function spentTotal(monthId) {
    var s = monthSpent(monthId), t = 0;
    Object.keys(s).forEach(function (k) { t += s[k]; });
    return t;
  }
  /* November spending = the sample month's figures plus anything the
     household added this month through the quick-add or ledger forms. */
  function currentSpentByCat() {
    var out = clone(monthSpent(CURRENT_MONTH));
    state.transactions.forEach(function (tx) {
      if (tx.date && tx.date.indexOf(CURRENT_MONTH) === 0 && !isSampleTx(tx.id)) {
        out[tx.category] = (out[tx.category] || 0) + Number(tx.amount);
      }
    });
    return out;
  }
  function isSampleTx(id) {
    return D.TRANSACTIONS.some(function (t) { return t.id === id; });
  }
  function currentSpentTotal() {
    var s = currentSpentByCat(), t = 0;
    Object.keys(s).forEach(function (k) { t += s[k]; });
    return t;
  }
  function monthsUntil(deadline) {
    var parts = deadline.split('-');
    var y = Number(parts[0]), m = Number(parts[1]);
    return (y - 2026) * 12 + (m - 11);
  }
  function fmtDate(iso) {
    var p = iso.split('-');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[Number(p[1]) - 1] + ' ' + Number(p[2]) + ', ' + p[0];
  }

  /* ---------- shell ---------- */

  var NAV = [
    ['#/', 'Dashboard', ''],
    ['#/planner', 'Monthly Budget Planner', 'planner'],
    ['#/goals', 'Savings Goals', 'goals'],
    ['#/debt', 'Debt Payoff', 'debt'],
    ['#/spending', 'Spending Breakdown', 'spending'],
    ['#/transactions', 'Transactions', 'transactions'],
    ['#/guide', 'Money Guide', 'guide']
  ];

  function renderShell(route) {
    var links = NAV.map(function (n) {
      return '<a href="' + n[0] + '" class="nav-link' + (n[2] === route ? ' active' : '') + '">' + n[1] + '</a>';
    }).join('');
    $('nav').innerHTML = links;
    $('navToggle').setAttribute('aria-expanded', 'false');
    $('nav').classList.remove('open');
  }

  function route() {
    var hash = location.hash || '#/';
    var path = hash.replace(/^#\/?/, '').split('/')[0];
    var known = NAV.some(function (n) { return n[2] === path; });
    if (!known) path = '';
    renderShell(path);
    var html = '';
    if (path === '') html = viewDashboard();
    else if (path === 'planner') html = viewPlanner();
    else if (path === 'goals') html = viewGoals();
    else if (path === 'debt') html = viewDebt();
    else if (path === 'spending') html = viewSpending();
    else if (path === 'transactions') html = viewTransactions();
    else if (path === 'guide') html = viewGuide();
    $('view').innerHTML = html;
    window.scrollTo(0, 0);
    bindPage(path);
  }

  /* ---------- Dashboard ---------- */

  function viewDashboard() {
    var spent = currentSpentByCat();
    var spentT = currentSpentTotal();
    var income = state.income;
    var saved = income - spentT;
    var remaining = saved - state.savings;
    var healthPct = planTotal() > 0 ? spentT / planTotal() : 0;
    var healthLabel = healthPct <= 0.8 ? 'Comfortable — spending well inside the plan' :
      healthPct <= 1 ? 'On track — spending close to the plan' :
      'Over plan — spending has passed the monthly budget';
    var donutItems = D.CATEGORIES.map(function (c) {
      return { label: c.name, value: spent[c.id] || 0, color: c.color };
    }).filter(function (it) { return it.value > 0; });
    var over = D.CATEGORIES.filter(function (c) { return (spent[c.id] || 0) > (state.plan[c.id] || 0); });
    var overNote = over.length
      ? '<p class="alert">Over budget so far: ' + over.map(function (c) {
          return esc(c.name) + ' ' + money(spent[c.id]) + ' of ' + money(state.plan[c.id]);
        }).join(' · ') + '.</p>'
      : '<p class="ok-note">Every category is inside its planned budget this month.</p>';
    var bills = D.BILLS.slice().sort(function (a, b) {
      return Number(a.due.replace('Dec ', '')) - Number(b.due.replace('Dec ', ''));
    }).map(function (b) {
      return '<li><span class="bill-dot" style="background:' + cat(b.category).color + '"></span>' +
        '<span class="bill-name">' + esc(b.name) + '</span>' +
        '<span class="bill-due">' + esc(b.due) + '</span>' +
        '<strong>' + money2(b.amount) + '</strong></li>';
    }).join('');
    var options = D.CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '">' + esc(c.name) + '</option>';
    }).join('');
    return '' +
      '<section class="hero">' +
        '<h1>' + esc(D.HOUSEHOLD.name) + '</h1>' +
        '<p>' + esc(D.HOUSEHOLD.members) + ' · ' + esc(D.HOUSEHOLD.monthLabel) + '</p>' +
        '<p class="hero-note">' + esc(D.HOUSEHOLD.incomeNote) + '</p>' +
      '</section>' +
      '<section class="cards">' +
        '<div class="card"><span class="card-label">Income</span><strong class="card-value">' + money(income) + '</strong><span class="card-sub">take-home pay</span></div>' +
        '<div class="card"><span class="card-label">Spent</span><strong class="card-value">' + money(spentT) + '</strong><span class="card-sub">of ' + money(planTotal()) + ' planned</span></div>' +
        '<div class="card"><span class="card-label">Saved</span><strong class="card-value good">' + money(saved) + '</strong><span class="card-sub">' + money(state.savings) + ' moved to savings</span></div>' +
        '<div class="card"><span class="card-label">Remaining</span><strong class="card-value">' + money(remaining) + '</strong><span class="card-sub">unassigned buffer</span></div>' +
      '</section>' +
      '<div class="grid-2">' +
        '<section class="panel"><h2>Where November went</h2>' + C.donut(donutItems, spentT, 260) +
          '<ul class="legend">' + donutItems.map(function (it) {
            return '<li><span class="swatch" style="background:' + it.color + '"></span>' + esc(it.label) +
              ' <strong>' + money(it.value) + '</strong> · ' + Math.round(it.value / spentT * 100) + '%</li>';
          }).join('') + '</ul></section>' +
        '<section class="panel"><h2>Budget health</h2>' +
          C.progressBar(Math.min(healthPct, 1), healthPct > 1 ? '#c65b4e' : '#2e6f5e') +
          '<p><strong>' + Math.round(healthPct * 100) + '%</strong> of the planned budget spent. ' + healthLabel + '.</p>' +
          overNote +
          '<h3>Upcoming bills</h3><ul class="bills">' + bills + '</ul></section>' +
      '</div>' +
      '<section class="panel"><h2>Quick-add an expense</h2>' +
        '<p class="muted">Adds straight to November and updates every total on this page.</p>' +
        '<form id="quickAdd" class="form-row">' +
          '<label>Merchant <input name="merchant" required maxlength="60" placeholder="e.g. GreenMart Groceries"></label>' +
          '<label>Category <select name="category">' + options + '</select></label>' +
          '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label>' +
          '<label>Date <input name="date" type="date" value="' + TODAY + '" required></label>' +
          '<button type="submit" class="btn">Add expense</button>' +
        '</form><p id="quickMsg" class="ok-note" aria-live="polite"></p></section>';
  }

  /* ---------- Planner ---------- */

  function viewPlanner() {
    var planned = planTotal();
    var rows = D.CATEGORIES.map(function (c) {
      var v = state.plan[c.id] || 0;
      var lastMonth = monthSpent(CURRENT_MONTH)[c.id] || 0;
      var over = lastMonth > v;
      return '<div class="plan-row">' +
        '<label class="plan-name" for="plan-' + c.id + '"><span class="swatch" style="background:' + c.color + '"></span>' + esc(c.name) +
        (over ? ' <span class="tag-over">spent ' + money(lastMonth) + ' in Nov</span>' : '') + '</label>' +
        '<input type="range" min="0" max="2000" step="5" value="' + v + '" data-cat="' + c.id + '" class="plan-slider" aria-label="' + esc(c.name) + ' budget slider">' +
        '<input type="number" id="plan-' + c.id + '" min="0" step="5" value="' + v + '" data-cat="' + c.id + '" class="plan-input" aria-label="' + esc(c.name) + ' budget amount">' +
      '</div>';
    }).join('');
    return '' +
      '<section class="page-head"><h1>Monthly Budget Planner</h1>' +
      '<p>Set what each category may cost next month. The sliders and the numbers stay in step, and the totals below update as you type.</p></section>' +
      '<section class="panel"><form id="plannerForm">' +
        '<div class="form-row"><label>Monthly take-home pay ($) <input id="incomeInput" type="number" min="0" step="10" value="' + state.income + '"></label>' +
        '<label>Monthly savings transfer ($) <input id="savingsInput" type="number" min="0" step="10" value="' + state.savings + '"></label></div>' +
        rows +
        '<div class="totals" id="plannerTotals"></div>' +
        '<p id="plannerWarn" class="alert" hidden></p>' +
        '<div class="form-row"><button type="submit" class="btn">Save this plan</button>' +
        '<button type="button" class="btn btn-ghost" id="plannerReset">Back to the sample plan</button></div>' +
        '<p id="plannerMsg" class="ok-note" aria-live="polite"></p>' +
      '</form></section>' +
      '<section class="panel"><h2>How the plan is split</h2><p>Planned spending <strong id="planSplitSpent"></strong> · savings transfer <strong>' + money(state.savings) + '</strong> · buffer <strong id="planSplitBuffer"></strong> of the <strong>' + money(state.income) + '</strong> take-home pay.</p>' +
      '<p class="muted">A good starting split is the 50/30/20 rule: about half the pay on needs, under a third on wants, and a fifth saved or put toward debt. This household plans roughly 58% needs, 19% wants and 18% saved — close, with childcare pushing needs up. See the Money Guide for the details.</p></section>';
  }

  function plannerTotals() {
    var planned = planTotal();
    var buffer = state.income - planned - state.savings;
    var el = $('plannerTotals');
    if (!el) return;
    el.innerHTML = '<div><span>Planned spending</span><strong>' + money(planned) + '</strong></div>' +
      '<div><span>Savings transfer</span><strong>' + money(state.savings) + '</strong></div>' +
      '<div><span>Left unassigned</span><strong class="' + (buffer < 0 ? 'bad' : 'good') + '">' + money(buffer) + '</strong></div>';
    var warn = $('plannerWarn');
    if (buffer < 0) {
      warn.hidden = false;
      warn.textContent = 'Over by ' + money(-buffer) + ': the plan spends more than the take-home pay. Lower a category or the savings transfer.';
    } else {
      warn.hidden = true;
    }
    var sp = $('planSplitSpent'); if (sp) sp.textContent = money(planned);
    var bf = $('planSplitBuffer'); if (bf) bf.textContent = money(buffer);
  }

  /* ---------- Goals ---------- */

  function viewGoals() {
    var cards = state.goals.map(function (g) {
      var pct = g.target > 0 ? g.current / g.target : 0;
      var left = Math.max(0, g.target - g.current);
      var months = monthsUntil(g.deadline);
      var need = months > 0 && left > 0 ? left / months : 0;
      var done = g.current >= g.target;
      return '<article class="goal-card panel">' +
        '<h2>' + esc(g.name) + '</h2>' +
        '<p class="goal-amounts"><strong>' + money(g.current) + '</strong> of ' + money(g.target) +
        ' · <span class="' + (done ? 'good' : '') + '">' + Math.round(pct * 100) + '%</span></p>' +
        C.progressBar(pct, done ? '#2e6f5e' : '#4f7fa8') +
        '<p>' + esc(g.note) + '</p>' +
        '<p class="muted">Target date: ' + fmtDate(g.deadline) + ' (' + months + ' months away). ' +
        (done ? 'Funded — well done.' : 'Needs <strong>' + money(need) + ' a month</strong> to arrive on time.') + '</p>' +
        '<form class="form-row goal-form" data-goal="' + g.id + '">' +
          '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label>' +
          '<button type="submit" name="action" value="add" class="btn">Contribute</button>' +
          '<button type="submit" name="action" value="take" class="btn btn-ghost">Withdraw</button>' +
        '</form></article>';
    }).join('');
    var totalSaved = state.goals.reduce(function (a, g) { return a + g.current; }, 0);
    var totalTarget = state.goals.reduce(function (a, g) { return a + g.target; }, 0);
    return '' +
      '<section class="page-head"><h1>Savings Goals</h1>' +
      '<p>' + money(totalSaved) + ' saved across ' + state.goals.length + ' goals, toward ' + money(totalTarget) + ' in total. Every contribution updates the progress bars and the monthly amount still needed.</p></section>' +
      '<div class="grid-2">' + cards + '</div>' +
      '<section class="panel"><h2>Add a savings goal</h2>' +
      '<form id="goalAdd" class="form-row">' +
        '<label>Goal name <input name="name" required maxlength="60" placeholder="e.g. New washing machine"></label>' +
        '<label>Target ($) <input name="target" type="number" min="1" step="1" required placeholder="1000"></label>' +
        '<label>Already saved ($) <input name="current" type="number" min="0" step="1" value="0"></label>' +
        '<label>Target date <input name="deadline" type="date" value="2027-06-30" required></label>' +
        '<button type="submit" class="btn">Add goal</button></form>' +
      '<p id="goalMsg" class="ok-note" aria-live="polite"></p></section>';
  }

  /* ---------- Debt ---------- */

  function simulatePayoff(debts, extra, strategy) {
    var list = debts.map(function (d) {
      return { id: d.id, name: d.name, balance: d.balance, apr: d.apr, minimum: d.minimum };
    });
    list.sort(function (a, b) {
      return strategy === 'avalanche' ? b.apr - a.apr : a.balance - b.balance;
    });
    var order = list.map(function (d) { return d.name; });
    var mins = list.reduce(function (a, d) { return a + Math.min(d.minimum, d.balance); }, 0);
    var monthly = mins + extra;
    var points = [{ balance: list.reduce(function (a, d) { return a + d.balance; }, 0) }];
    var totalInterest = 0, months = 0;
    while (points[points.length - 1].balance > 0.005 && months < 600) {
      months++;
      var budget = monthly;
      list.forEach(function (d) {
        if (d.balance <= 0) return;
        var interest = d.balance * d.apr / 1200;
        d.balance += interest;
        totalInterest += interest;
      });
      list.forEach(function (d) {
        if (d.balance <= 0 || budget <= 0) return;
        var pay = Math.min(d.minimum, d.balance, budget);
        d.balance -= pay; budget -= pay;
      });
      list.forEach(function (d) {
        if (d.balance <= 0 || budget <= 0) return;
        var pay = Math.min(d.balance, budget);
        d.balance -= pay; budget -= pay;
      });
      points.push({ balance: list.reduce(function (a, d) { return a + d.balance; }, 0) });
    }
    var shown = points;
    if (points.length > 48) {
      var step = Math.ceil(points.length / 48);
      shown = points.filter(function (p, i) { return i % step === 0 || i === points.length - 1; });
    }
    return { months: months, interest: totalInterest, order: order, points: shown, monthly: monthly, free: months < 600 };
  }

  function viewDebt() {
    var total = D.DEBTS.reduce(function (a, d) { return a + d.balance; }, 0);
    var mins = D.DEBTS.reduce(function (a, d) { return a + d.minimum; }, 0);
    var rows = D.DEBTS.map(function (d) {
      return '<tr><td>' + esc(d.name) + '<br><span class="muted">' + esc(d.note) + '</span></td>' +
        '<td>' + money2(d.balance) + '</td><td>' + d.apr.toFixed(1) + '%</td><td>' + money2(d.minimum) + '</td></tr>';
    }).join('');
    return '' +
      '<section class="page-head"><h1>Debt Payoff</h1>' +
      '<p>' + money(total) + ' owed across ' + D.DEBTS.length + ' debts, with ' + money(mins) + ' a month in minimum payments. Pick a strategy, add an extra payment, and see exactly when the household is debt-free.</p></section>' +
      '<section class="panel"><table class="table"><thead><tr><th>Debt</th><th>Balance</th><th>APR</th><th>Minimum / mo</th></tr></thead><tbody>' + rows + '</tbody></table></section>' +
      '<section class="panel"><h2>Payoff calculator</h2>' +
        '<form id="debtForm" class="form-row">' +
        '<label>Extra payment each month ($) <input id="debtExtra" type="number" min="0" step="10" value="' + state.debtExtra + '"></label>' +
        '<label>Strategy <select id="debtStrategy">' +
          '<option value="snowball"' + (state.debtStrategy === 'snowball' ? ' selected' : '') + '>Snowball — smallest balance first</option>' +
          '<option value="avalanche"' + (state.debtStrategy === 'avalanche' ? ' selected' : '') + '>Avalanche — highest APR first</option>' +
        '</select></label></form>' +
        '<div id="debtResult"></div></section>' +
      '<section class="panel"><h2>Which strategy, and why</h2>' +
      '<p><strong>Snowball</strong> clears the credit card first ($2,340). Small early wins keep motivation up, and the card is also the most expensive debt here, so snowball and avalanche nearly agree for this household. <strong>Avalanche</strong> attacks the 22.9% card first too, then the 9.5% loan, then the 5.8% student loan — it always saves the most interest, but the wins come later. Either beats paying minimums only: at minimums alone these debts take over 9 years and cost more than $4,800 in interest.</p></section>';
  }

  function renderDebtResult() {
    var el = $('debtResult');
    if (!el) return;
    var extra = Number($('debtExtra').value) || 0;
    var strategy = $('debtStrategy').value;
    state.debtExtra = extra; state.debtStrategy = strategy; saveState();
    var r = simulatePayoff(D.DEBTS, extra, strategy);
    var finish = new Date(2026, 10 + r.months, 27);
    var finishLabel = finish.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    el.innerHTML = '' +
      '<div class="cards">' +
        '<div class="card"><span class="card-label">Debt-free in</span><strong class="card-value">' + r.months + ' months</strong><span class="card-sub">' + (r.free ? 'around ' + finishLabel : 'longer than 50 years at this pace') + '</span></div>' +
        '<div class="card"><span class="card-label">Total interest</span><strong class="card-value">' + money(r.interest) + '</strong><span class="card-sub">on ' + money(D.DEBTS.reduce(function (a, d) { return a + d.balance; }, 0)) + ' of debt</span></div>' +
        '<div class="card"><span class="card-label">Monthly payment</span><strong class="card-value">' + money(r.monthly) + '</strong><span class="card-sub">minimums + ' + money(extra) + ' extra</span></div>' +
      '</div>' +
      '<p>Payoff order: <strong>' + r.order.map(esc).join(' → ') + '</strong>.</p>' +
      '<h3>Balance over time</h3>' + C.payoffTimeline(r.points, {});
  }

  /* ---------- Spending ---------- */

  var spendingMonth = CURRENT_MONTH;
  var spendingCat = null;

  function viewSpending() {
    var m = monthSpent(spendingMonth);
    var total = spentTotal(spendingMonth);
    var items = D.CATEGORIES.map(function (c) {
      return { label: c.name, value: m[c.id] || 0, color: c.color, plan: state.plan[c.id], id: c.id };
    }).sort(function (a, b) { return b.value - a.value; });
    var opts = D.MONTHS.map(function (mo) {
      return '<option value="' + mo.id + '"' + (mo.id === spendingMonth ? ' selected' : '') + '>' + mo.label + '</option>';
    }).join('');
    var merchants = {};
    state.transactions.forEach(function (t) {
      if (t.date.indexOf(spendingMonth) !== 0) return;
      merchants[t.merchant] = (merchants[t.merchant] || 0) + Number(t.amount);
    });
    var top = Object.keys(merchants).map(function (name) { return { name: name, total: merchants[name] }; })
      .sort(function (a, b) { return b.total - a.total; }).slice(0, 8);
    var topHtml = spendingMonth === CURRENT_MONTH
      ? '<ol class="top-list">' + top.map(function (t) {
          return '<li><span>' + esc(t.name) + '</span><strong>' + money2(t.total) + '</strong></li>';
        }).join('') + '</ol>'
      : '<p class="muted">Merchant-by-merchant detail is kept for November 2026, the current month. Pick November above to see it.</p>';
    var detail = '';
    if (spendingCat) {
      var c = cat(spendingCat);
      var spent = m[spendingCat] || 0;
      var planned = state.plan[spendingCat] || 0;
      var txs = state.transactions.filter(function (t) { return t.category === spendingCat && t.date.indexOf(spendingMonth) === 0; });
      var monthLabel = 'November 2026';
      D.MONTHS.forEach(function (mo) { if (mo.id === spendingMonth) monthLabel = mo.label; });
      detail = '<section class="panel" id="catDetail"><h2>' + esc(c.name) + ' in ' + esc(monthLabel) + '</h2>' +
        '<p>Spent <strong>' + money(spent) + '</strong> of <strong>' + money(planned) + '</strong> planned (' +
        (planned > 0 ? Math.round(spent / planned * 100) + '%' : 'no plan set') + '). ' +
        (spent > planned ? 'Over plan by ' + money(spent - planned) + '.' : 'Inside the plan by ' + money(planned - spent) + '.') + '</p>' +
        (txs.length ? '<ul class="bills">' + txs.map(function (t) {
          return '<li><span class="bill-name">' + esc(t.merchant) + ' · ' + fmtDate(t.date) + '</span><strong>' + money2(t.amount) + '</strong></li>';
        }).join('') + '</ul>' : '<p class="muted">No single transactions recorded for this category this month.</p>') + '</section>';
    }
    return '' +
      '<section class="page-head"><h1>Spending Breakdown</h1>' +
      '<p>Compare three months side by side, see which categories run hot, and tap any bar to open its transactions.</p></section>' +
      '<section class="panel"><div class="form-row"><label>Month <select id="spendMonth">' + opts + '</select></label>' +
      '<p class="muted">Total spent: <strong>' + money(total) + '</strong> of ' + money(planTotal()) + ' planned.</p></div>' +
      '<div class="bars-wrap">' + C.bars(items, { plan: true }) + '</div>' +
      '<p class="muted">Tap a category name below to see its detail.</p>' +
      '<div class="chip-row">' + items.map(function (it) {
        return '<button type="button" class="chip' + (spendingCat === it.id ? ' active' : '') + '" data-cat="' + it.id + '">' + esc(it.label) + '</button>';
      }).join('') + '</div></section>' + detail +
      '<section class="panel"><h2>Top merchants — November 2026</h2>' + topHtml + '</section>';
  }

  /* ---------- Transactions ---------- */

  var txFilter = 'all';
  var txSearch = '';
  var editingId = null;

  function viewTransactions() {
    var rows = filteredTx();
    var total = rows.reduce(function (a, t) { return a + Number(t.amount); }, 0);
    var opts = '<option value="all">All categories</option>' + D.CATEGORIES.map(function (c) {
      return '<option value="' + c.id + '"' + (txFilter === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    var body = rows.map(function (t) {
      return '<tr><td>' + fmtDate(t.date) + '</td><td>' + esc(t.merchant) + '<br><span class="muted">' + esc(t.note || '') + '</span></td>' +
        '<td><span class="swatch" style="background:' + cat(t.category).color + '"></span> ' + esc(cat(t.category).name) + '</td>' +
        '<td class="num">' + money2(t.amount) + '</td>' +
        '<td><button type="button" class="btn btn-small" data-edit="' + t.id + '">Edit</button> ' +
        '<button type="button" class="btn btn-small btn-ghost" data-del="' + t.id + '">Delete</button></td></tr>';
    }).join('');
    var editForm = '';
    if (editingId) {
      var t = state.transactions.filter(function (x) { return x.id === editingId; })[0];
      if (t) {
        editForm = '<section class="panel"><h2>Edit transaction</h2><form id="txEdit" class="form-row">' +
          '<label>Merchant <input name="merchant" required maxlength="60" value="' + esc(t.merchant) + '"></label>' +
          '<label>Category <select name="category">' + D.CATEGORIES.map(function (c) {
            return '<option value="' + c.id + '"' + (c.id === t.category ? ' selected' : '') + '>' + esc(c.name) + '</option>';
          }).join('') + '</select></label>' +
          '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required value="' + Number(t.amount).toFixed(2) + '"></label>' +
          '<label>Date <input name="date" type="date" required value="' + t.date + '"></label>' +
          '<label>Note <input name="note" maxlength="120" value="' + esc(t.note || '') + '"></label>' +
          '<button type="submit" class="btn">Save changes</button> ' +
          '<button type="button" class="btn btn-ghost" id="txEditCancel">Cancel</button></form></section>';
      }
    }
    return '' +
      '<section class="page-head"><h1>Transactions</h1>' +
      '<p>Every dollar the Marlowe household spent in November 2026 — ' + state.transactions.length + ' entries, ' + money(total) + ' shown. Add, edit or delete any row; the dashboard, planner and spending pages all update.</p></section>' +
      '<section class="panel"><h2>Add a transaction</h2>' +
      '<form id="txAdd" class="form-row">' +
        '<label>Merchant <input name="merchant" required maxlength="60" placeholder="e.g. GreenMart Groceries"></label>' +
        '<label>Category <select name="category">' + D.CATEGORIES.map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select></label>' +
        '<label>Amount ($) <input name="amount" type="number" min="0.01" step="0.01" required placeholder="0.00"></label>' +
        '<label>Date <input name="date" type="date" value="' + TODAY + '" required></label>' +
        '<label>Note <input name="note" maxlength="120" placeholder="What was it for?"></label>' +
        '<button type="submit" class="btn">Add transaction</button></form>' +
      '<p id="txMsg" class="ok-note" aria-live="polite"></p></section>' +
      editForm +
      '<section class="panel"><div class="form-row"><label>Category <select id="txCat">' + opts + '</select></label>' +
      '<label>Search <input id="txSearch" type="search" placeholder="Search merchant or note" value="' + esc(txSearch) + '"></label></div>' +
      '<p class="muted">Showing ' + rows.length + ' of ' + state.transactions.length + ' transactions · total ' + money(total) + '</p>' +
      '<div class="table-scroll"><table class="table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th>Amount</th><th></th></tr></thead><tbody>' +
      (body || '<tr><td colspan="5">No transactions match this filter.</td></tr>') + '</tbody></table></div></section>';
  }

  function filteredTx() {
    var q = txSearch.trim().toLowerCase();
    return state.transactions.filter(function (t) {
      if (txFilter !== 'all' && t.category !== txFilter) return false;
      if (q && (t.merchant + ' ' + (t.note || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }

  /* ---------- Guide ---------- */

  function viewGuide() {
    var articles = [
      ['The 50/30/20 rule', 'Split take-home pay into three buckets: about 50% for needs (rent, groceries, utilities, transport, childcare), 30% for wants (dining out, streaming, fun money) and 20% for savings and extra debt payments. It is a starting point, not a law — a household with $950 of childcare, like the Marlowes, will run needs higher, and that is fine. The point is a ratio you can check in a minute, not a perfect budget.'],
      ['Build the emergency fund first', 'Before extra debt payments or investing, save one month of essential spending, then build toward three to six months. The Marlowes keep $9,200 toward a $15,000 target — about six months of their $1,850 rent plus groceries and bills. Keep it in a separate savings account you can reach in a day but do not see every time you open your banking app.'],
      ['The envelope method, without envelopes', 'Give every dollar a job before the month starts: housing $1,850, groceries $720, and so on. When a category is empty, stop spending in it or move money from another category on purpose — never silently. This site is the digital version: the planner sets the envelopes, the dashboard shows what is left in each.'],
      ['Pay yourself first', 'Move savings on payday, before spending starts. The Marlowes transfer $1,200 the day pay lands, so saving is a bill, not whatever happens to be left. If $1,200 is too much to start, begin with $100 and raise it by $25 every month you manage it — the habit matters more than the first amount.'],
      ['Kill expensive debt with snowball or avalanche', 'List every debt with its balance, APR and minimum. Avalanche (highest APR first) saves the most interest; snowball (smallest balance first) gives the quickest wins. For the Marlowes both point at the 22.9% credit card first. Either way, keep paying every minimum, then throw every spare dollar at the one debt at the top of the list.'],
      ['Review once a month, for twenty minutes', 'Sit down on the last Sunday of the month with this site open: compare planned against spent, move money between categories where life happened, and check one goal. A budget that is reviewed monthly survives; one written in January and never opened again does not. The Marlowes\u2019 November review found dining $27 over plan — a small, fixable number, not a failure.']
    ];
    return '' +
      '<section class="page-head"><h1>Money Guide</h1>' +
      '<p>Short, practical guides for running a household budget — written for the Marlowe household\u2019s real numbers, so every example is one you can check on the other pages.</p></section>' +
      '<div class="guide-grid">' + articles.map(function (a) {
        return '<article class="panel"><h2>' + esc(a[0]) + '</h2><p>' + esc(a[1]) + '</p></article>';
      }).join('') + '</div>';
  }

  /* ---------- events ---------- */

  function bindPage(path) {
    if (path === '') {
      var q = $('quickAdd');
      if (q) q.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(q);
        var tx = {
          id: 'u' + Date.now(),
          date: String(fd.get('date')),
          merchant: String(fd.get('merchant')).trim(),
          category: String(fd.get('category')),
          amount: Math.round(Number(fd.get('amount')) * 100) / 100,
          note: 'Added from the dashboard'
        };
        if (!tx.merchant || !(tx.amount > 0)) return;
        state.transactions.push(tx);
        saveState();
        route();
        var m = $('quickMsg');
        if (m) m.textContent = 'Added ' + money2(tx.amount) + ' at ' + tx.merchant + ' — totals updated.';
      });
    }
    if (path === 'planner') {
      plannerTotals();
      document.querySelectorAll('#plannerForm [data-cat]').forEach(function (input) {
        input.addEventListener('input', function () {
          var v = Math.max(0, Number(input.value) || 0);
          state.plan[input.getAttribute('data-cat')] = v;
          document.querySelectorAll('#plannerForm [data-cat="' + input.getAttribute('data-cat') + '"]').forEach(function (other) {
            if (other !== input) other.value = v;
          });
          plannerTotals();
        });
      });
      $('incomeInput').addEventListener('input', function () {
        state.income = Math.max(0, Number(this.value) || 0); plannerTotals();
      });
      $('savingsInput').addEventListener('input', function () {
        state.savings = Math.max(0, Number(this.value) || 0); plannerTotals();
      });
      $('plannerForm').addEventListener('submit', function (e) {
        e.preventDefault();
        saveState();
        $('plannerMsg').textContent = 'Plan saved. It is stored in this browser and used on every page.';
        route();
      });
      $('plannerReset').addEventListener('click', function () {
        state.plan = clone(D.PLAN);
        state.income = D.HOUSEHOLD.income;
        state.savings = D.HOUSEHOLD.savingsTransfer;
        saveState();
        route();
      });
    }
    if (path === 'goals') {
      document.querySelectorAll('.goal-form').forEach(function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var action = e.submitter ? e.submitter.value : 'add';
          var amount = Math.round(Number(new FormData(form).get('amount')) * 100) / 100;
          if (!(amount > 0)) return;
          var g = state.goals.filter(function (x) { return x.id === form.getAttribute('data-goal'); })[0];
          if (!g) return;
          g.current = Math.max(0, Math.round((g.current + (action === 'add' ? amount : -amount)) * 100) / 100);
          saveState();
          route();
        });
      });
      $('goalAdd').addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(this);
        state.goals.push({
          id: 'g' + Date.now(),
          name: String(fd.get('name')).trim(),
          target: Math.round(Number(fd.get('target')) * 100) / 100,
          current: Math.round(Number(fd.get('current') || 0) * 100) / 100,
          deadline: String(fd.get('deadline')),
          note: 'Added by the household.'
        });
        saveState();
        route();
      });
    }
    if (path === 'debt') {
      renderDebtResult();
      $('debtExtra').addEventListener('input', renderDebtResult);
      $('debtStrategy').addEventListener('change', renderDebtResult);
    }
    if (path === 'spending') {
      $('spendMonth').addEventListener('change', function () {
        spendingMonth = this.value;
        route();
      });
      document.querySelectorAll('.chip').forEach(function (chip) {
        chip.addEventListener('click', function () {
          spendingCat = spendingCat === chip.getAttribute('data-cat') ? null : chip.getAttribute('data-cat');
          route();
          var d = $('catDetail');
          if (d) d.scrollIntoView({ block: 'start' });
        });
      });
    }
    if (path === 'transactions') {
      $('txCat').addEventListener('change', function () { txFilter = this.value; route(); });
      $('txSearch').addEventListener('input', function () {
        txSearch = this.value;
        var pos = this.selectionStart;
        route();
        var box = $('txSearch');
        if (box) { box.focus(); box.setSelectionRange(pos, pos); }
      });
      $('txAdd').addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(this);
        state.transactions.push({
          id: 'u' + Date.now(),
          date: String(fd.get('date')),
          merchant: String(fd.get('merchant')).trim(),
          category: String(fd.get('category')),
          amount: Math.round(Number(fd.get('amount')) * 100) / 100,
          note: String(fd.get('note') || '').trim()
        });
        saveState();
        route();
        var m = $('txMsg');
        if (m) m.textContent = 'Transaction added.';
      });
      var edit = $('txEdit');
      if (edit) {
        edit.addEventListener('submit', function (e) {
          e.preventDefault();
          var fd = new FormData(edit);
          var t = state.transactions.filter(function (x) { return x.id === editingId; })[0];
          if (t) {
            t.merchant = String(fd.get('merchant')).trim();
            t.category = String(fd.get('category'));
            t.amount = Math.round(Number(fd.get('amount')) * 100) / 100;
            t.date = String(fd.get('date'));
            t.note = String(fd.get('note') || '').trim();
            saveState();
          }
          editingId = null;
          route();
        });
        $('txEditCancel').addEventListener('click', function () { editingId = null; route(); });
      }
      document.querySelectorAll('[data-del]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.transactions = state.transactions.filter(function (t) { return t.id !== btn.getAttribute('data-del'); });
          saveState();
          route();
        });
      });
      document.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          editingId = btn.getAttribute('data-edit');
          route();
        });
      });
    }
  }

  /* ---------- boot ---------- */

  document.addEventListener('DOMContentLoaded', function () {
    $('navToggle').addEventListener('click', function () {
      var nav = $('nav');
      var open = nav.classList.toggle('open');
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $('resetData').addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      state = defaultState();
      spendingMonth = CURRENT_MONTH;
      spendingCat = null;
      txFilter = 'all';
      txSearch = '';
      editingId = null;
      route();
    });
    window.addEventListener('hashchange', route);
    route();
  });
})();
