/* Contact form: sends the message straight from the page through Web3Forms (https://web3forms.com),
   because GitHub Pages can't send email by itself. The access key in contact.html decides whose inbox it goes to. */
(function () {
  // only used for the "send it from your email app" link when sending fails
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
    ['name', 'email', 'company', 'message'].forEach(function (k) { d[k] = form.elements[k].value.trim(); });
    if (form.elements.botcheck.checked) return; // hidden field: only spam bots tick it

    var subject = 'Portfolio message from ' + d.name + (d.company ? ' (' + d.company + ')' : '');
    button.disabled = true;
    button.textContent = 'SENDING…';
    show('', '');
    var slow = setTimeout(function () { show('good', 'Still sending. Please keep this page open.'); }, 5000);

    // plain form data (not JSON) so the browser doesn't need a permission request first, which a bot check can block
    form.elements.subject.value = subject;
    form.elements.replyto.value = d.email; // hitting Reply writes to the visitor
    fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined,
      body: new FormData(form)
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        clearTimeout(slow);
        if (String(r.success) !== 'true') throw new Error(r.message || 'Not sent');
        form.reset();
        show('good', 'Thank you! Your message was sent. I will reply to ' + d.email + '.');
      })
      .catch(function (err) {
        clearTimeout(slow);
        // blocked before it got there: send the form the classic way, which comes back to the thank-you page
        if (err instanceof TypeError) { form.submit(); return; }
        show('bad', 'Sorry, your message could not be sent.');
        console.warn('Contact form:', err.message);
        offerEmail(subject, d);
      })
      .then(function () {
        button.disabled = false;
        button.textContent = 'SUBMIT';
        note.focus();
      });
  });
})();
