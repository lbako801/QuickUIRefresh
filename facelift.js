//  1. samples theme colors from legacy CSS (translates most current company themes to css variables)
//  2. adds bc-modern to body (this is the piece that actually activates the "new" css stuff)
//  3. rebuilds tab nav from legacy spaced table structure
//  4. rebuilds home page grid from nested tables
//  5. marks form/data tables and hides empty spacer rows

(function () {
  'use strict';

// theme sampling for legacy colors
  function sampleThemeColors() {
    var root = document.documentElement.style;
    function bg(sel) { var el = document.querySelector(sel); return el ? getComputedStyle(el).backgroundColor : null; }
    function fg(sel) { var el = document.querySelector(sel); return el ? getComputedStyle(el).color : null; }
    function set(name, val) {
      if (val && val !== 'rgba(0, 0, 0, 0)' && val !== 'transparent') root.setProperty(name, val);
    }
    function parseRGB(color) {
      if (!color) return null;
      var m = color.match(/\d+/g);
      return (m && m.length >= 3) ? [+m[0], +m[1], +m[2]] : null;
    }
    function mix(c, target, amount) {
      return 'rgb(' +
        Math.round(c[0] + (target - c[0]) * amount) + ',' +
        Math.round(c[1] + (target - c[1]) * amount) + ',' +
        Math.round(c[2] + (target - c[2]) * amount) + ')';
    }

    // header colors
    var headerBg = bg('td.headerlogo');
    set('--bc-header-bg', headerBg);
    set('--bc-header-text', fg('td.headerlogo'));
    set('--bc-header-link', fg('td.header a.external'));

    var c = parseRGB(headerBg);
    if (c) {
      set('--bc-primary', headerBg);
      set('--bc-primary-hover', mix(c, 0, 0.2));
      set('--bc-primary-light', mix(c, 255, 0.92));
      set('--bc-primary-subtle', mix(c, 255, 0.85));
      set('--bc-primary-ring', 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0.15)');
    }

    // sampling for tabs
    var activeSelectors = ['td.tabhome', 'td.taborders', 'td.tabapplicants',
      'td.tabcategories', 'td.tabinvoices', 'td.tabdisputes',
      'td.tabcompanies', 'td.tabcontacts', 'td.tabclients'];
    for (var i = 0; i < activeSelectors.length; i++) {
      var abg = bg(activeSelectors[i]);
      if (abg && abg !== 'rgba(0, 0, 0, 0)') {
        set('--bc-tab-active-bg', abg);
        set('--bc-tab-active-text', fg(activeSelectors[i] + ' a') || fg(activeSelectors[i]));
        break;
      }
    }
    set('--bc-tab-bg', bg('td.tab'));
    set('--bc-tab-text', fg('td.tab a') || fg('td.tab'));

    var subRow = document.querySelector('tr[class*="subtab"]');
    if (subRow) {
      set('--bc-subtab-bg', getComputedStyle(subRow).backgroundColor);
      set('--bc-subtab-text', fg('tr[class*="subtab"] a'));
    }

    // labels, search, general
    set('--bc-label-bg', bg('td.label'));
    set('--bc-label-text', fg('td.label'));
    set('--bc-search-bg', bg('td.search'));
    set('--bc-search-text', fg('td.search'));
    set('--bc-general-bg', bg('td.general'));

    // stat colors
    ['new', 'pending', 'notconfirmed', 'partial', 'confirmed', 'unknown'].forEach(function (cls) {
      set('--bc-status-' + cls + '-bg', bg('td.' + cls));
      set('--bc-status-' + cls + '-text', fg('td.' + cls));
    });

    // hyperlink color (from a content link, not header/tab links)
    var link = document.querySelector('a:not(.external):not(.tablink)');
    if (link) set('--bc-link', getComputedStyle(link).color);
  }

  function init() {
    // Sample BEFORE adding bc-modern — reads colors from legacy theme CSS
    sampleThemeColors();
    document.body.classList.add('bc-modern');

    // tabs fix for spacing
    document.querySelectorAll('table.header').forEach(function (table) {
      if (table.querySelector('td.headerlogo')) return;
      var tabs = [];
      table.querySelectorAll('tr:first-child > td').forEach(function (cell) {
        var link = cell.querySelector('a');
        if (!link) return;
        var text = link.textContent.trim();
        if (!text) return;
        tabs.push({
          text: text,
          href: link.getAttribute('href') || '#',
          active: cell.className.indexOf('tab') === 0 && cell.className !== 'tab',
          target: link.getAttribute('target') || ''
        });
      });
      var subtabHTML = '';
      var subRow = table.querySelector('tr[class*="subtab"]');
      if (subRow) {
        var links = [];
        subRow.querySelectorAll('a').forEach(function (a) {
          links.push('<a class="bc-subnav-link" href="' + (a.getAttribute('href') || '#') + '"' +
            (a.getAttribute('target') ? ' target="' + a.getAttribute('target') + '"' : '') +
            '>' + a.textContent.trim() + '</a>');
        });
        if (links.length) subtabHTML = '<div class="bc-subnav">' + links.join('') + '</div>';
      }
      if (!tabs.length) return;
      var html = '<div class="bc-nav-inner"><div class="bc-tabs">';
      tabs.forEach(function (t) {
        html += '<a class="bc-tab' + (t.active ? ' bc-tab-active' : '') + '" href="' + t.href + '"' +
          (t.target ? ' target="' + t.target + '"' : '') + '>' + t.text + '</a>';
      });
      html += '</div></div>';
      var nav = document.createElement('nav');
      nav.className = 'bc-nav';
      nav.innerHTML = html + subtabHTML;
      table.parentNode.insertBefore(nav, table);
      table.remove();
    });

// home table, replaces 3 tables with a grid 
    var sections = [];
    document.querySelectorAll('td.tabhome').forEach(function (cell) {
      if (!cell.closest('table.header') && !cell.closest('nav')) sections.push(cell);
    });
    if (sections.length) {
      var tables = [];
      sections.forEach(function (cell) {
        var t = cell.closest('table');
        if (t && tables.indexOf(t) === -1) tables.push(t);
      });
      var grid = document.createElement('div');
      grid.className = 'bc-home-grid';
      tables.forEach(function (table) {
        var rows = table.querySelectorAll('tr');
        var card = null, isStat = false;
        rows.forEach(function (row, i) {
          var hdr = row.querySelector('td.tabhome');
          if (hdr) {
            if (card) grid.appendChild(card);
            card = document.createElement('div');
            card.className = 'bc-home-card';
            var title = hdr.textContent.trim();
            var next = rows[i + 1];
            isStat = !!(next && next.querySelectorAll('td').length >= 2 &&
              !next.querySelector('td.tabhome') && !next.querySelector('a'));
            if (isStat) {
              card.classList.add('bc-home-summary');
              card.innerHTML = '<h3 class="bc-summary-title">' + title + '</h3><div class="bc-stat-list"></div>';
            } else {
              card.innerHTML = '<b>' + title + '</b>';
            }
          } else if (card) {
            if (!row.textContent.replace(/\s/g, '').replace(/\u00a0/g, '')) return;
            var cells = row.querySelectorAll('td');
            if (isStat && cells.length >= 2) {
              var lbl = cells[0].textContent.trim(), val = cells[1].innerHTML.trim();
              if (lbl && lbl !== '\u00a0') {
                var sl = card.querySelector('.bc-stat-list');
                if (sl) sl.insertAdjacentHTML('beforeend',
                  '<div class="bc-stat-row"><span class="bc-stat-label">' + lbl +
                  '</span><span class="bc-stat-value">' + val + '</span></div>');
              }
            } else {
              cells.forEach(function (c) {
                var h = c.innerHTML.trim();
                if (h && h !== '&nbsp;') card.insertAdjacentHTML('beforeend', '<div>' + h + '</div>');
              });
            }
          }
        });
        if (card) grid.appendChild(card);
      });
      var wrapper = tables[0].parentElement.closest('table');
      if (wrapper) { wrapper.parentNode.insertBefore(grid, wrapper); wrapper.remove(); }
      else { tables[0].parentNode.insertBefore(grid, tables[0]); tables.forEach(function (t) { t.remove(); }); }
    }

    // marking tables and hides spaces
    document.querySelectorAll('td.label, td.disputelabel').forEach(function (cell) {
      var t = cell.closest('table');
      if (t && !t.classList.contains('bc-form') && t.querySelector('td.general')) t.classList.add('bc-form');
    });
    document.querySelectorAll('td.columnlabel, td.labelsapplicants').forEach(function (cell) {
      var t = cell.closest('table');
      if (t && !t.classList.contains('bc-data')) t.classList.add('bc-data');
    });
    document.querySelectorAll('.bc-form tr, .bc-data tr').forEach(function (row) {
      if (!row.textContent.replace(/\s/g, '').replace(/\u00a0/g, '') &&
          !row.querySelector('input, select, textarea, a, img, button')) {
        row.classList.add('bc-spacer-row');
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();