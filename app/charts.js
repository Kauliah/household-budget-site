/* Lentera Household Budget — hand-rolled SVG charts.
   No chart library: every chart is built here from plain numbers into an
   SVG string, so the site stays small and needs no network at all. */
(function () {
  'use strict';

  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function money(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  /* Donut: one slice per category, with a hole in the middle that carries
     the total. Slices are drawn as SVG arc paths from the 12 o'clock
     position, clockwise. */
  function donut(items, total, size) {
    size = size || 260;
    var cx = size / 2, cy = size / 2, r = size / 2 - 14, hole = r * 0.62;
    var start = -Math.PI / 2, out = '';
    var acc = 0;
    items.forEach(function (item) {
      var frac = total > 0 ? item.value / total : 0;
      var a0 = start + acc * Math.PI * 2;
      var a1 = a0 + frac * Math.PI * 2;
      acc += frac;
      if (frac <= 0) return;
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
      var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
      var ix0 = cx + hole * Math.cos(a1), iy0 = cy + hole * Math.sin(a1);
      var ix1 = cx + hole * Math.cos(a0), iy1 = cy + hole * Math.sin(a0);
      out += '<path d="M ' + x0.toFixed(1) + ' ' + y0.toFixed(1) +
        ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
        ' L ' + ix0.toFixed(1) + ' ' + iy0.toFixed(1) +
        ' A ' + hole.toFixed(1) + ' ' + hole.toFixed(1) + ' 0 ' + large + ' 0 ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1) +
        ' Z" fill="' + item.color + '"><title>' + esc(item.label) + ': ' + money(item.value) +
        '</title></path>';
    });
    return '<svg class="chart-svg" viewBox="0 0 ' + size + ' ' + size +
      '" role="img" aria-label="Donut chart of spending by category">' + out +
      '<text x="' + cx + '" y="' + (cy - 6) + '" text-anchor="middle" class="donut-total">' +
      money(total) + '</text>' +
      '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="donut-label">spent in Nov</text>' +
      '</svg>';
  }

  /* Horizontal bars: one row per category, bar length against the biggest
     value, with the amount printed at the end of each bar. */
  function bars(items, opts) {
    opts = opts || {};
    var width = opts.width || 640, rowH = opts.rowH || 34, labelW = opts.labelW || 118;
    var max = 0;
    items.forEach(function (it) { if (it.value > max) max = it.value; });
    var height = items.length * rowH + 8;
    var out = '';
    items.forEach(function (item, i) {
      var y = 8 + i * rowH;
      var barW = max > 0 ? (item.value / max) * (width - labelW - 86) : 0;
      var over = opts.plan && item.plan != null && item.value > item.plan;
      out += '<text x="0" y="' + (y + 15) + '" class="bar-label">' + esc(item.label) + '</text>' +
        '<rect x="' + labelW + '" y="' + y + '" width="' + Math.max(barW, 2).toFixed(1) +
        '" height="20" rx="4" fill="' + (over ? '#c65b4e' : item.color) + '">' +
        '<title>' + esc(item.label) + ': ' + money(item.value) +
        (item.plan != null ? ' of ' + money(item.plan) + ' planned' : '') + '</title></rect>' +
        '<text x="' + (labelW + barW + 8) + '" y="' + (y + 15) + '" class="bar-value">' +
        money(item.value) + (over ? '  over' : '') + '</text>';
    });
    return '<svg class="chart-svg bars-svg" viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-label="Bar chart of spending by category">' + out + '</svg>';
  }

  /* Payoff timeline: one bar per month until the household is debt-free,
     showing the shrinking total balance month by month. */
  function payoffTimeline(points, opts) {
    opts = opts || {};
    var width = opts.width || 640, height = opts.height || 190;
    var padL = 8, padB = 22, padT = 14;
    var max = 0;
    points.forEach(function (p) { if (p.balance > max) max = p.balance; });
    var n = points.length;
    var slot = (width - padL * 2) / n;
    var barW = Math.max(3, Math.min(18, slot - 4));
    var out = '';
    points.forEach(function (p, i) {
      var h = max > 0 ? (p.balance / max) * (height - padT - padB) : 0;
      var x = padL + i * slot + (slot - barW) / 2;
      var y = padT + (height - padT - padB - h);
      out += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) +
        '" height="' + h.toFixed(1) + '" rx="2" fill="' + (i === n - 1 ? '#2e6f5e' : '#4f7fa8') + '">' +
        '<title>Month ' + (i + 1) + ': ' + money(p.balance) + ' left</title></rect>';
    });
    var labelEvery = Math.max(1, Math.ceil(n / 8));
    points.forEach(function (p, i) {
      if (i % labelEvery === 0 || i === n - 1) {
        var x = padL + i * slot + slot / 2;
        out += '<text x="' + x.toFixed(1) + '" y="' + (height - 6) +
          '" text-anchor="middle" class="bar-label">M' + (i + 1) + '</text>';
      }
    });
    return '<svg class="chart-svg" viewBox="0 0 ' + width + ' ' + height +
      '" role="img" aria-label="Debt balance shrinking month by month">' + out + '</svg>';
  }

  /* A thin progress bar used for savings goals and the budget health meter. */
  function progressBar(frac, color) {
    var pct = Math.max(0, Math.min(100, frac * 100));
    return '<div class="progress" role="progressbar" aria-valuenow="' + Math.round(pct) +
      '" aria-valuemin="0" aria-valuemax="100"><span style="width:' + pct.toFixed(1) +
      '%;background:' + color + '"></span></div>';
  }

  window.LenteraCharts = {
    donut: donut,
    bars: bars,
    payoffTimeline: payoffTimeline,
    progressBar: progressBar,
    money: money,
    esc: esc
  };
})();
