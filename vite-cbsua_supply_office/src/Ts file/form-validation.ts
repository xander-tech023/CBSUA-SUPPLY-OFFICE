document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll<HTMLFormElement>('form').forEach(form => {
    form.noValidate = true;
  });

  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  const minimumDate = today.toISOString().slice(0, 10);
  document.querySelectorAll<HTMLInputElement>('input[type="date"][required]').forEach(input => {
    input.min = minimumDate;
    if (input.value && input.value < minimumDate) input.value = minimumDate;
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.defaultPrevented || event.isComposing
      || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const currentField = event.target;
    if (!(currentField instanceof HTMLInputElement) || !currentField.form
      || ['button', 'checkbox', 'file', 'hidden', 'image', 'radio', 'reset', 'submit'].includes(currentField.type)) {
      return;
    }
    const fields = [...currentField.form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input:not([type="hidden"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="image"]), select, textarea'
    )].filter(field => !field.disabled && field.getClientRects().length > 0);
    const nextField = fields[fields.indexOf(currentField) + 1];
    if (!nextField) return;
    event.preventDefault();
    nextField.focus();
  });

  document.addEventListener('invalid', event => {
    event.preventDefault();
  }, true);
});
