(function () {
  var KEY = 'patentTrackPatents';
  var MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  var STAGE_CLASS = { Drafting: 'draft', Filed: 'filed', Published: 'pub', Examination: 'exam', Granted: 'granted' };
  var STAGE_PROGRESS = { Drafting: 10, Filed: 30, Published: 45, Examination: 65, Granted: 100 };

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ }
  }

  function parseDate(text) {
    var m = text.match(/^(\d{1,2}) (\w{3}) (\d{4})$/);
    return m && MONTHS[m[2]] !== undefined ? new Date(+m[3], MONTHS[m[2]], +m[1]) : null;
  }
  function updateDeadlines() {
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    document.querySelectorAll('table tbody tr').forEach(function (row) {
      var due = null, urgencyCell = null;
      Array.prototype.forEach.call(row.cells, function (cell) {
        var d = parseDate(cell.textContent.trim());
        if (d) due = d;
        if (cell.classList.contains('critical') || cell.classList.contains('soon') || cell.classList.contains('safe')) urgencyCell = cell;
      });
      if (!due || !urgencyCell) return;
      var days = Math.ceil((due - today) / 86400000);
      var level = days <= 30 ? 'critical' : (days <= 90 ? 'soon' : 'safe');
      var label = { critical: 'Critical', soon: 'Soon', safe: 'On track' }[level];
      urgencyCell.classList.remove('critical', 'soon', 'safe');
      urgencyCell.classList.add(level);
      urgencyCell.textContent = label + (days < 0 ? ' (overdue by ' + (-days) + ' days)' : ' (' + days + ' days left)');
    });
  }

  function setupForm() {
    var form = document.querySelector('form');
    if (!form || !document.getElementById('title')) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var places = [];
      form.querySelectorAll('input[name="j"]:checked').forEach(function (box) { places.push(box.value); });
      var list = load();
      list.push({
        title: document.getElementById('title').value,
        inventor: document.getElementById('inv').value,
        stage: document.getElementById('stage').value,
        places: places.join(', ') || 'None yet'
      });
      save(list);
      form.reset();
      var note = document.getElementById('saved-note');
      if (!note) {
        note = document.createElement('p');
        note.id = 'saved-note';
        note.setAttribute('role', 'status');
        form.parentNode.insertBefore(note, form);
      }
      note.textContent = 'Saved. Open the Patents page to see it in the table.';
    });
  }

  function cell(row, text) {
    var td = row.insertCell();
    td.textContent = text;
    return td;
  }
  function setupRecords() {
    var table = document.querySelector('#records table');
    if (!table) return;
    var body = table.tBodies[0];

    load().forEach(function (p, i) {
      var row = body.insertRow();
      cell(row, 'PPM-' + String(7 + i).padStart(3, '0'));
      cell(row, p.title);
      cell(row, p.inventor);
      var tag = document.createElement('span');
      tag.className = 'tag ' + (STAGE_CLASS[p.stage] || 'draft');
      tag.textContent = p.stage;
      row.insertCell().appendChild(tag);
      cell(row, p.places);
      var bar = document.createElement('progress');
      bar.max = 100;
      bar.value = STAGE_PROGRESS[p.stage] || 10;
      row.insertCell().appendChild(bar);
    });
    if (table.tFoot) table.tFoot.rows[0].cells[0].textContent = 'Total: ' + body.rows.length + ' patents';

    var label = document.createElement('label');
    label.setAttribute('for', 'search');
    label.textContent = 'Search patents';
    var box = document.createElement('input');
    box.type = 'text';
    box.id = 'search';
    box.placeholder = 'Type a title, inventor, status or jurisdiction';
    table.parentNode.insertBefore(label, table);
    table.parentNode.insertBefore(box, table);
    box.addEventListener('input', function () {
      var q = box.value.toLowerCase();
      Array.prototype.forEach.call(body.rows, function (r) {
        r.hidden = r.textContent.toLowerCase().indexOf(q) === -1;
      });
    });
  }

  updateDeadlines();
  setupForm();
  setupRecords();
})();