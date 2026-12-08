const formControlSelector = 'input, select, textarea';
let validationMessageId = 0;

function getValidationMessage(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  const validity = field.validity;
  if (validity.valueMissing) return 'Please fill out this field.';
  if (validity.typeMismatch) {
    return field instanceof HTMLInputElement && field.type === 'email'
      ? 'Enter a valid email address.'
      : 'Enter a value in the required format.';
  }
  if (validity.patternMismatch) return 'Check the required format.';
  if (validity.tooShort) return `Enter at least ${field.minLength} characters.`;
  if (validity.tooLong) return `Use no more than ${field.maxLength} characters.`;
  if (validity.rangeUnderflow) return `Enter a value of at least ${field.min}.`;
  if (validity.rangeOverflow) return `Enter a value no greater than ${field.max}.`;
  if (validity.stepMismatch) return 'Enter a valid value.';
  if (validity.badInput) return 'Enter a valid value.';
  if (validity.customError) return field.validationMessage;
  return 'Check this field.';
}

function isFormControl(target: EventTarget | null): target is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement {
  return target instanceof HTMLInputElement
    || target instanceof HTMLSelectElement
    || target instanceof HTMLTextAreaElement;
}

function clearValidationMessage(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  const message = field.parentElement?.querySelector(`[data-validation-for="${field.id}"]`);
  if (!message) return;
  message.remove();
  const describedBy = (field.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter(id => id && id !== message.id);
  if (describedBy.length) field.setAttribute('aria-describedby', describedBy.join(' '));
  else field.removeAttribute('aria-describedby');
  field.removeAttribute('aria-invalid');
  field.classList.remove('border-red-500');
}

function showValidationMessage(field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) {
  if (field.disabled
    || (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && field.readOnly
    || field.validity.valid) {
    clearValidationMessage(field);
    return;
  }

  let message = field.parentElement?.querySelector<HTMLElement>(`[data-validation-for="${field.id}"]`);
  if (!message) {
    if (!field.id) field.id = `validation-field-${++validationMessageId}`;
    message = document.createElement('p');
    message.id = `validation-message-${++validationMessageId}`;
    message.dataset.validationFor = field.id;
    message.className = 'mt-1 text-xs text-red-600';
    message.setAttribute('role', 'alert');
    field.insertAdjacentElement('afterend', message);
  }
  message.textContent = getValidationMessage(field);
  field.setAttribute('aria-invalid', 'true');
  field.classList.add('border-red-500');
  const describedBy = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  describedBy.add(message.id);
  field.setAttribute('aria-describedby', [...describedBy].join(' '));
}

document.addEventListener('DOMContentLoaded', () => {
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
    if (!isFormControl(event.target)) return;
    event.preventDefault();
    showValidationMessage(event.target);
  }, true);

  const updateValidationMessage = (event: Event) => {
    if (!isFormControl(event.target)) return;
    if (event.target.validity.valid) clearValidationMessage(event.target);
    else if (event.target.hasAttribute('aria-invalid')) showValidationMessage(event.target);
  };
  document.addEventListener('input', updateValidationMessage);
  document.addEventListener('change', updateValidationMessage);
  document.addEventListener('reset', event => {
    if (!(event.target instanceof HTMLFormElement)) return;
    const form = event.target;
    window.setTimeout(() => {
      form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(formControlSelector)
        .forEach(clearValidationMessage);
    });
  });
});
