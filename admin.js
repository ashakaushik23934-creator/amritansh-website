(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var token = '';
  try { token = sessionStorage.getItem('admin-token') || ''; } catch (e) { /* storage blocked */ }

  function api(path, method) {
    return fetch(path, { method: method || 'GET', headers: { Authorization: 'Bearer ' + token } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (b) { if (!r.ok) { var e = new Error(b.message || 'Error'); e.status = r.status; throw e; } return b; });
    });
  }
  function el(tag, text) { var e = document.createElement(tag); if (text) e.textContent = text; return e; }
  function when(iso) { var d = new Date(iso); return isNaN(d) ? iso : d.toLocaleString('en-IN'); }

  function row(list, b1, small, body, onDelete) {
    var li = el('li'), who = el('div'), del = el('button', 'Delete');
    who.className = 'who'; del.className = 'del'; del.type = 'button';
    who.appendChild(el('b', b1)); who.appendChild(el('small', small));
    if (body) who.appendChild(el('div', body));
    del.addEventListener('click', function () { if (del.dataset.sure) { onDelete(); } else { del.dataset.sure = '1'; del.textContent = 'Sure?'; } });
    li.appendChild(who); li.appendChild(del); list.appendChild(li);
  }
  function load() {
    $('msg').textContent = '';
    return Promise.all([api('/api/messages?limit=100'), api('/api/visitors?limit=50')]).then(function (res) {
      var m = res[0], v = res[1];
      try { sessionStorage.setItem('admin-token', token); } catch (e) { /* ignore */ }
      $('data').hidden = false;
      $('mcount').textContent = '(' + m.total + ')'; $('vcount').textContent = '(' + v.signed + ')';
      var ml = $('messages'), vl = $('visitors'); ml.textContent = ''; vl.textContent = '';
      if (!m.messages.length) ml.appendChild(el('li', 'No messages yet.'));
      m.messages.forEach(function (x) {
        row(ml, x.name + '  <' + x.email + '>', when(x.created_at), x.message, function () { api('/api/messages/' + x.id, 'DELETE').then(load); });
      });
      if (!v.visitors.length) vl.appendChild(el('li', 'No entries yet.'));
      v.visitors.forEach(function (x) {
        row(vl, x.name + (x.city ? ', ' + x.city : ''), when(x.created_at), x.message, function () { api('/api/visitors/' + x.id, 'DELETE').then(load); });
      });
    }).catch(function (e) {
      $('data').hidden = true;
      $('msg').textContent = e.status === 401 ? 'Wrong token.' : e.status === 404 ? 'Admin is switched off: set ADMIN_TOKEN on the server.' : 'Could not load: ' + e.message;
    });
  }
  $('login').addEventListener('submit', function (e) { e.preventDefault(); token = $('token').value.trim(); if (token) load(); });
  if (token) load();
})();
