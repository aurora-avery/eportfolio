/* Contact form: sends the message straight from the page through FormSubmit (https://formsubmit.co).
   GitHub Pages can't send email by itself. The address below is the only one to change. */
(function () {
  var TO = 'auroraa.develops@gmail.com';

  var form = document.getElementById('contact-form');
  var note = document.getElementById('contact-status');
  var button = form.querySelector('button');

  function show(kind, text) {
    note.className = 'form-status ' + kind;
    note.textContent = text;
  }

  // if the service can't be reached, offer the visitor's own email app with the message filled in
  function offerEmail(subject, d) {
    var a = document.createElement('a');
    a.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(d.message + '\n\n' + d.name + '\n' + d.email + (d.company ? '\n' + d.company : ''));
    a.textContent = 'send it from your email app';
    note.append(' You can ', a, ' instead. Nothing you typed was lost.');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {};
    ['name', 'email', 'company', 'message', '_honey'].forEach(function (k) { d[k] = form.elements[k].value.trim(); });
    if (d._honey) return; // hidden field: only spam bots fill it in

    var subject = 'Portfolio message from ' + d.name + (d.company ? ' (' + d.company + ')' : '');
    button.disabled = true;
    button.textContent = 'SENDING…';
    show('', '');

    fetch('https://formsubmit.co/ajax/' + TO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
      body: JSON.stringify({
        name: d.name,
        email: d.email,
        company: d.company || 'Not given',
        message: d.message,
        _replyto: d.email, // hitting Reply writes to the visitor
        _subject: subject,
        _template: 'table'
      })
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (String(r.success) !== 'true') throw new Error(r.message || 'Not sent');
        form.reset();
        show('good', 'Thank you! Your message was sent. I will reply to ' + d.email + '.');
      })
      .catch(function (err) {
        show('bad', /activat/i.test(err.message) ? 'This form is waiting to be switched on.' : 'Sorry, your message could not be sent.');
        offerEmail(subject, d);
      })
      .then(function () {
        button.disabled = false;
        button.textContent = 'SUBMIT';
        note.focus();
      });
  });
})();
