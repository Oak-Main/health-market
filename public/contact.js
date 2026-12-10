// Keep draft text on this device until the visitor chooses their email app.
const fields = document.getElementById('draft-fields');
const link = document.getElementById('draft-link');
// The CDN may rewrite the HTML mailto link before its email decoder runs.
const recipient = 'mailto:admin@oakandmain.dev';
link.href = recipient;
fields.hidden = false;
fields.addEventListener('input', () => {
  const subject = document.getElementById('subject').value;
  const body = document.getElementById('message').value.replace(/\r?\n/g, '\r\n');
  link.href = recipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
});
