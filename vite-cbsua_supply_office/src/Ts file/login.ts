import { isInstitutionalEmail } from './accounts.ts';

export function initializeLogin() {
  if (document.body.dataset.loginInitialized === 'true') return;
  document.body.dataset.loginInitialized = 'true';

  document.querySelectorAll('input[type="password"]').forEach(input => {
    ['copy', 'cut', 'paste', 'drop'].forEach(eventName => {
      input.addEventListener(eventName, event => event.preventDefault());
    });
  });

  const passInput = document.getElementById('password');
  const loginForm = document.getElementById('loginForm');
  const errorMessage = document.getElementById('loginErr');
  const usernameInput = document.getElementById('username');
  const loginHeading = document.getElementById('loginHeading');
  const registrationForm = document.getElementById('registrationForm');
  const loginLayout = document.querySelector('.login-layout');
  const showRegistration = document.getElementById('showRegistration');
  const showLogin = document.getElementById('showLogin');
  const confirmPassword = document.getElementById('confirmPassword');
  const registrationPassword = document.getElementById('registerPassword');
  const registrationErr = document.getElementById('registrationErr');
  const registrationSuccess = document.getElementById('registrationSuccess');
  const selfServiceChangePasswordForm = document.getElementById('selfServiceChangePasswordForm');
  const selfServiceChangePasswordErr = document.getElementById('selfServiceChangePasswordErr');
  const selfChangeUsername = document.getElementById('selfChangeUsername');
  const currentAccountPassword = document.getElementById('currentAccountPassword');
  const selfChangeEmailFeedback = document.getElementById('selfChangeEmailFeedback');
  const sendSelfChangeEmailCode = document.getElementById('sendSelfChangeEmailCode');
  const selfChangeEmailCodePanel = document.getElementById('selfChangeEmailCodePanel');
  const selfChangeEmailCode = document.getElementById('selfChangeEmailCode');
  const verifySelfChangeEmailCode = document.getElementById('verifySelfChangeEmailCode');
  const selfServiceNewPassword = document.getElementById('selfServiceNewPassword');
  const confirmSelfServiceNewPassword = document.getElementById('confirmSelfServiceNewPassword');
  const forgotCurrentPassword = document.getElementById('forgotCurrentPassword');
  const cancelSelfServiceChangePassword = document.getElementById('cancelSelfServiceChangePassword');
  const resetPasswordRequestForm = document.getElementById('resetPasswordRequestForm');
  const resetPasswordRequestErr = document.getElementById('resetPasswordRequestErr');
  const showResetPassword = document.getElementById('showResetPassword');
  const cancelResetPassword = document.getElementById('cancelResetPassword');
  const changePasswordForm = document.getElementById('changePasswordForm');
  const cancelChangePassword = document.getElementById('cancelChangePassword');
  const newAccountPassword = document.getElementById('newAccountPassword');
  const confirmNewAccountPassword = document.getElementById('confirmNewAccountPassword');
  const changePasswordErr = document.getElementById('changePasswordErr');
  const changePasswordUsername = document.getElementById('changePasswordUsername');
  const approvedResetEmailFeedback = document.getElementById('approvedResetEmailFeedback');
  const sendApprovedResetEmailCode = document.getElementById('sendApprovedResetEmailCode');
  const approvedResetEmailCodePanel = document.getElementById('approvedResetEmailCodePanel');
  const approvedResetEmailCode = document.getElementById('approvedResetEmailCode');
  const verifyApprovedResetEmailCode = document.getElementById('verifyApprovedResetEmailCode');
  let approvedResetUsername = '';
  let selfChangeEmailVerified = false;
  let approvedResetEmailVerified = false;

  const officeSelect = document.getElementById('registerOffice');
  const positionSelect = document.getElementById('registerPosition');
  const institutionalEmail = document.getElementById('institutionalEmail');
  const institutionalEmailVerifiedMark = document.getElementById('institutionalEmailVerifiedMark');
  const institutionalEmailFeedback = document.getElementById('institutionalEmailFeedback');
  const sendEmailVerification = document.getElementById('sendEmailVerification');
  const emailVerificationPanel = document.getElementById('emailVerificationPanel');
  const emailVerificationCode = document.getElementById('emailVerificationCode');
  const verifyEmailCode = document.getElementById('verifyEmailCode');
  let verifiedEmail = '';

  function setPasswordVerificationFeedback(element, message, tone = 'neutral') {
    element.textContent = message;
    element.className = `text-xs mb-2 ${
      tone === 'error' ? 'text-red-600' : tone === 'success' ? 'text-blue-600' : 'text-cbsua-muted'
    }`;
  }

  function resetSelfChangeEmailVerification() {
    selfChangeEmailVerified = false;
    selfChangeEmailCode.value = '';
    selfChangeEmailCode.disabled = false;
    selfChangeEmailCodePanel.classList.add('hidden');
    sendSelfChangeEmailCode.disabled = false;
    sendSelfChangeEmailCode.textContent = 'Send verification code';
    verifySelfChangeEmailCode.disabled = false;
    setPasswordVerificationFeedback(
      selfChangeEmailFeedback,
      'Verify the institutional email registered to your account before changing your password.'
    );
  }

  function resetApprovedResetEmailVerification() {
    approvedResetEmailVerified = false;
    approvedResetEmailCode.value = '';
    approvedResetEmailCode.disabled = false;
    approvedResetEmailCodePanel.classList.add('hidden');
    sendApprovedResetEmailCode.disabled = false;
    sendApprovedResetEmailCode.textContent = 'Send verification code';
    verifyApprovedResetEmailCode.disabled = false;
    setPasswordVerificationFeedback(
      approvedResetEmailFeedback,
      'Verify the institutional email registered to your account before continuing.'
    );
  }

  if (officeSelect) {
    [...officeSelect.options].forEach(option => {
      if (!option.value) return;
      option.value = option.textContent.trim();
    });
  }
  function refreshRegistrationPositions() {
    if (!officeSelect || !positionSelect) return;
    const previousPosition = positionSelect.value;
    const positions = officeSelect.value
      ? window.IMS.accounts.getAllowedPositionsForOffice(officeSelect.value)
      : [];
    positionSelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = officeSelect.value ? 'Select your position' : 'Select your office first';
    positionSelect.append(placeholder);
    positions.forEach(position => {
      const option = document.createElement('option');
      option.value = position;
      option.textContent = position;
      positionSelect.append(option);
    });
    positionSelect.value = positions.includes(previousPosition) ? previousPosition : '';
  }
  officeSelect?.addEventListener('change', refreshRegistrationPositions);
  refreshRegistrationPositions();

  function renderEmailVerification() {
    const email = institutionalEmail?.value.trim().toLowerCase() || '';
    const isVerified = Boolean(email && email === verifiedEmail);
    institutionalEmailVerifiedMark?.classList.toggle('hidden', !isVerified);
    if (sendEmailVerification) {
      sendEmailVerification.disabled = !isInstitutionalEmail(email) || isVerified;
      sendEmailVerification.textContent = isVerified ? 'Email verified' : 'Send verification code';
    }
    if (isVerified) {
      institutionalEmailFeedback.textContent = 'This email address is verified.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-blue-600';
    } else if (isInstitutionalEmail(email)) {
      institutionalEmailFeedback.textContent = 'Domain accepted. Send a code to verify that you own this address.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-cbsua-muted';
    } else {
      institutionalEmailFeedback.textContent = 'Use your @cbsua.edu.ph address and verify it with the emailed code.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-cbsua-muted';
    }
  }

  institutionalEmail?.addEventListener('input', () => {
    if (institutionalEmail.value.trim().toLowerCase() !== verifiedEmail) {
      verifiedEmail = '';
      emailVerificationCode.value = '';
      emailVerificationPanel.classList.add('hidden');
    }
    renderEmailVerification();
  });
  emailVerificationCode?.addEventListener('input', () => {
    emailVerificationCode.value = emailVerificationCode.value.replace(/\D/g, '').slice(0, 6);
  });
  sendEmailVerification?.addEventListener('click', async () => {
    const email = institutionalEmail.value.trim().toLowerCase();
    if (!isInstitutionalEmail(email)) {
      institutionalEmailFeedback.textContent = 'Enter a valid address ending in @cbsua.edu.ph.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-red-600';
      return;
    }
    sendEmailVerification.disabled = true;
    sendEmailVerification.textContent = 'Sending code…';
    try {
      const result = await window.IMS.accounts.sendEmailVerification(email);
      if (result.verified) {
        verifiedEmail = email;
        emailVerificationPanel.classList.add('hidden');
        renderEmailVerification();
        return;
      }
      emailVerificationPanel.classList.remove('hidden');
      institutionalEmailFeedback.textContent = 'If this address can be used, a verification code has been sent. Check your inbox and spam folder.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-cbsua-muted';
      emailVerificationCode.focus();
    } catch (error) {
      institutionalEmailFeedback.textContent = error.message || 'The verification code could not be sent.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-red-600';
    } finally {
      renderEmailVerification();
    }
  });
  verifyEmailCode?.addEventListener('click', async () => {
    const email = institutionalEmail.value.trim().toLowerCase();
    if (!/^\d{6}$/.test(emailVerificationCode.value)) {
      institutionalEmailFeedback.textContent = 'Enter the six-digit code sent to your email.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-red-600';
      return;
    }
    verifyEmailCode.disabled = true;
    try {
      await window.IMS.accounts.verifyEmailCode(email, emailVerificationCode.value);
      verifiedEmail = email;
      emailVerificationPanel.classList.add('hidden');
      renderEmailVerification();
    } catch (error) {
      institutionalEmailFeedback.textContent = error.message || 'The email could not be verified.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-red-600';
    } finally {
      verifyEmailCode.disabled = false;
    }
  });
  renderEmailVerification();

  function setChangePasswordMode(enabled, username) {
    if (enabled) registrationSuccess.classList.add('hidden');
    approvedResetUsername = enabled ? username : '';
    loginLayout?.classList.toggle('is-changing-password', enabled);
    loginLayout?.classList.remove('is-registering');
    loginForm?.classList.toggle('hidden', enabled);
    registrationForm?.classList.toggle('hidden', true);
    selfServiceChangePasswordForm?.classList.toggle('hidden', true);
    resetPasswordRequestForm?.classList.toggle('hidden', true);
    changePasswordForm?.classList.toggle('hidden', !enabled);
    loginHeading?.classList.toggle('hidden', enabled);
    if (enabled) {
      changePasswordForm.reset();
      changePasswordErr.classList.add('hidden');
      resetApprovedResetEmailVerification();
      changePasswordUsername.textContent = `@${username}`;
      sendApprovedResetEmailCode.focus();
    }
  }

  function setResetPasswordMode(requesting) {
    if (requesting) registrationSuccess.classList.add('hidden');
    loginLayout?.classList.remove('is-changing-password');
    loginForm?.classList.toggle('hidden', requesting);
    registrationForm?.classList.toggle('hidden', true);
    selfServiceChangePasswordForm?.classList.toggle('hidden', true);
    resetPasswordRequestForm?.classList.toggle('hidden', !requesting);
    changePasswordForm?.classList.toggle('hidden', true);
    loginHeading?.classList.toggle('hidden', requesting);
    if (requesting) document.getElementById('resetUsername')?.focus();
  }

  function setSelfServiceChangePasswordMode(enabled) {
    if (enabled) registrationSuccess.classList.add('hidden');
    loginLayout?.classList.toggle('is-changing-password', enabled);
    loginLayout?.classList.remove('is-registering');
    loginForm?.classList.toggle('hidden', enabled);
    registrationForm?.classList.toggle('hidden', true);
    selfServiceChangePasswordForm?.classList.toggle('hidden', !enabled);
    resetPasswordRequestForm?.classList.toggle('hidden', true);
    changePasswordForm?.classList.toggle('hidden', true);
    loginHeading?.classList.toggle('hidden', enabled);
    if (enabled) {
      resetSelfChangeEmailVerification();
      if (selfChangeUsername.value) currentAccountPassword.focus();
      else selfChangeUsername.focus();
    } else {
      resetSelfChangeEmailVerification();
    }
  }

  selfChangeUsername?.addEventListener('input', resetSelfChangeEmailVerification);
  currentAccountPassword?.addEventListener('input', resetSelfChangeEmailVerification);
  selfChangeEmailCode?.addEventListener('input', () => {
    selfChangeEmailCode.value = selfChangeEmailCode.value.replace(/\D/g, '').slice(0, 6);
  });
  sendSelfChangeEmailCode?.addEventListener('click', async () => {
    const username = selfChangeUsername.value.trim().toLowerCase();
    const currentPassword = currentAccountPassword.value;
    if (!username || !currentPassword) {
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        'Enter your username and current password before requesting a code.',
        'error'
      );
      return;
    }

    sendSelfChangeEmailCode.disabled = true;
    sendSelfChangeEmailCode.textContent = 'Sending code...';
    try {
      const result = await window.IMS.accounts.sendPasswordChangeEmailCode(username, currentPassword);
      sendSelfChangeEmailCode.textContent = 'Resend verification code';
      selfChangeEmailCodePanel.classList.remove('hidden');
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        `A code was sent to ${result.maskedEmail}. It expires in 10 minutes.`
      );
      selfChangeEmailCode.focus();
    } catch (error) {
      sendSelfChangeEmailCode.textContent = 'Send verification code';
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        error.message || 'The verification code could not be sent.',
        'error'
      );
    } finally {
      sendSelfChangeEmailCode.disabled = false;
    }
  });
  verifySelfChangeEmailCode?.addEventListener('click', async () => {
    const username = selfChangeUsername.value.trim().toLowerCase();
    const currentPassword = currentAccountPassword.value;
    const code = selfChangeEmailCode.value.trim();
    if (!/^\d{6}$/.test(code)) {
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        'Enter the six-digit code sent to your institutional email.',
        'error'
      );
      return;
    }
    verifySelfChangeEmailCode.disabled = true;
    try {
      await window.IMS.accounts.verifyPasswordChangeEmailCode(username, currentPassword, code);
      selfChangeEmailVerified = true;
      selfChangeEmailCode.disabled = true;
      sendSelfChangeEmailCode.disabled = true;
      sendSelfChangeEmailCode.textContent = 'Email verified';
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        'Institutional email verified. You can now change your password.',
        'success'
      );
    } catch (error) {
      setPasswordVerificationFeedback(
        selfChangeEmailFeedback,
        error.message || 'The institutional email could not be verified.',
        'error'
      );
      verifySelfChangeEmailCode.disabled = false;
    }
  });

  approvedResetEmailCode?.addEventListener('input', () => {
    approvedResetEmailCode.value = approvedResetEmailCode.value.replace(/\D/g, '').slice(0, 6);
  });
  sendApprovedResetEmailCode?.addEventListener('click', async () => {
    sendApprovedResetEmailCode.disabled = true;
    sendApprovedResetEmailCode.textContent = 'Sending code...';
    try {
      const result = await window.IMS.accounts.sendApprovedPasswordResetEmailCode(approvedResetUsername);
      sendApprovedResetEmailCode.textContent = 'Resend verification code';
      approvedResetEmailCodePanel.classList.remove('hidden');
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        `A code was sent to ${result.maskedEmail}. It expires in 10 minutes.`
      );
      approvedResetEmailCode.focus();
    } catch (error) {
      sendApprovedResetEmailCode.textContent = 'Send verification code';
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        error.message || 'The verification code could not be sent.',
        'error'
      );
    } finally {
      sendApprovedResetEmailCode.disabled = false;
    }
  });
  verifyApprovedResetEmailCode?.addEventListener('click', async () => {
    const code = approvedResetEmailCode.value.trim();
    if (!/^\d{6}$/.test(code)) {
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        'Enter the six-digit code sent to your institutional email.',
        'error'
      );
      return;
    }
    verifyApprovedResetEmailCode.disabled = true;
    try {
      await window.IMS.accounts.verifyApprovedPasswordResetEmailCode(approvedResetUsername, code);
      approvedResetEmailVerified = true;
      approvedResetEmailCode.disabled = true;
      sendApprovedResetEmailCode.disabled = true;
      sendApprovedResetEmailCode.textContent = 'Email verified';
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        'Institutional email verified. You can now set a new password.',
        'success'
      );
      newAccountPassword.focus();
    } catch (error) {
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        error.message || 'The institutional email could not be verified.',
        'error'
      );
      verifyApprovedResetEmailCode.disabled = false;
    }
  });

  showResetPassword?.addEventListener('click', () => {
    selfServiceChangePasswordForm.reset();
    resetSelfChangeEmailVerification();
    selfServiceChangePasswordErr.classList.add('hidden');
    selfChangeUsername.value = document.getElementById('username').value.trim().toLowerCase();
    setSelfServiceChangePasswordMode(true);
  });
  cancelSelfServiceChangePassword?.addEventListener('click', () => {
    selfServiceChangePasswordForm.reset();
    setSelfServiceChangePasswordMode(false);
  });
  forgotCurrentPassword?.addEventListener('click', () => {
    resetPasswordRequestForm.reset();
    resetPasswordRequestErr.classList.add('hidden');
    document.getElementById('resetUsername').value = selfChangeUsername.value.trim().toLowerCase();
    selfServiceChangePasswordForm.reset();
    resetSelfChangeEmailVerification();
    setResetPasswordMode(true);
  });
  cancelResetPassword?.addEventListener('click', () => setResetPasswordMode(false));

  resetPasswordRequestForm?.addEventListener('submit', async event => {
    event.preventDefault();
    resetPasswordRequestErr.classList.add('hidden');
    const username = document.getElementById('resetUsername').value.trim().toLowerCase();
    try {
      const requests = await window.IMS.accounts.getPasswordResetRequests(username);
      const latestRequest = requests.find(request =>
        request.username.toLowerCase() === username
        && ['staff', 'end-user'].includes(request.role)
      );
      if (latestRequest?.status === 'Approved') {
        setChangePasswordMode(true, username);
        return;
      }
      if (latestRequest?.status === 'Pending') {
        resetPasswordRequestErr.textContent = 'Your password change request is awaiting administrator approval.';
        resetPasswordRequestErr.classList.remove('hidden');
        return;
      }

      await window.IMS.accounts.requestPasswordReset(username);
      resetPasswordRequestForm.reset();
      registrationSuccess.textContent = 'Password change request sent to the administrator for approval.';
      registrationSuccess.classList.remove('hidden');
      setResetPasswordMode(false);
    } catch (error) {
      resetPasswordRequestErr.textContent = error.message || 'The password change request could not be submitted.';
      resetPasswordRequestErr.classList.remove('hidden');
    }
  });

  cancelChangePassword?.addEventListener('click', () => {
    changePasswordForm.reset();
    resetApprovedResetEmailVerification();
    setChangePasswordMode(false);
  });

  confirmSelfServiceNewPassword?.addEventListener('input', () => {
    confirmSelfServiceNewPassword.setCustomValidity(
      confirmSelfServiceNewPassword.value !== selfServiceNewPassword.value
        ? 'Passwords do not match.'
        : ''
    );
  });
  selfServiceNewPassword?.addEventListener('input', () => {
    if (confirmSelfServiceNewPassword.value) {
      confirmSelfServiceNewPassword.setCustomValidity(
        confirmSelfServiceNewPassword.value !== selfServiceNewPassword.value
          ? 'Passwords do not match.'
          : ''
      );
    }
  });
  selfServiceChangePasswordForm?.addEventListener('submit', async event => {
    event.preventDefault();
    selfServiceChangePasswordErr.classList.add('hidden');
    if (!selfChangeEmailVerified) {
      selfServiceChangePasswordErr.textContent = 'Verify your institutional email before changing your password.';
      selfServiceChangePasswordErr.classList.remove('hidden');
      return;
    }
    if (selfServiceNewPassword.value !== confirmSelfServiceNewPassword.value) {
      selfServiceChangePasswordErr.textContent = 'Passwords do not match.';
      selfServiceChangePasswordErr.classList.remove('hidden');
      return;
    }
    const username = selfChangeUsername.value.trim().toLowerCase();
    const submitButton = selfServiceChangePasswordForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      await window.IMS.accounts.changePassword(
        username,
        currentAccountPassword.value,
        selfServiceNewPassword.value
      );
      selfServiceChangePasswordForm.reset();
      resetSelfChangeEmailVerification();
      setSelfServiceChangePasswordMode(false);
      document.getElementById('username').value = username;
      registrationSuccess.className = 'text-green-700 text-sm mt-3 text-center';
      registrationSuccess.textContent = 'Password changed. Sign in with your new password.';
      registrationSuccess.classList.remove('hidden');
    } catch (error) {
      selfServiceChangePasswordErr.textContent = error.message || 'The password could not be changed.';
      selfServiceChangePasswordErr.classList.remove('hidden');
    } finally {
      submitButton.disabled = false;
    }
  });

  confirmNewAccountPassword?.addEventListener('input', () => {
    confirmNewAccountPassword.setCustomValidity(
      confirmNewAccountPassword.value !== newAccountPassword.value ? 'Passwords do not match.' : ''
    );
  });
  newAccountPassword?.addEventListener('input', () => {
    if (confirmNewAccountPassword.value) {
      confirmNewAccountPassword.setCustomValidity(
        confirmNewAccountPassword.value !== newAccountPassword.value ? 'Passwords do not match.' : ''
      );
    }
  });

  changePasswordForm?.addEventListener('submit', event => {
    event.preventDefault();
    changePasswordErr.classList.add('hidden');
    if (!approvedResetEmailVerified) {
      setPasswordVerificationFeedback(
        approvedResetEmailFeedback,
        'Verify your institutional email before changing your password.',
        'error'
      );
      return;
    }
    if (newAccountPassword.value !== confirmNewAccountPassword.value) {
      changePasswordErr.textContent = 'Passwords do not match.';
      changePasswordErr.classList.remove('hidden');
      return;
    }
    const username = approvedResetUsername;
    window.IMS.accounts.resetPassword(username, newAccountPassword.value)
      .then(() => {
        changePasswordForm.reset();
        resetApprovedResetEmailVerification();
        setChangePasswordMode(false);
        document.getElementById('username').value = username;
        registrationSuccess.className = 'text-green-700 text-sm mt-3 text-center';
        registrationSuccess.textContent = 'Password changed successfully. Please log in with your new password.';
        registrationSuccess.classList.remove('hidden');
      })
      .catch(error => {
        changePasswordErr.textContent = error.message || 'The password could not be changed.';
        changePasswordErr.classList.remove('hidden');
      });
  });

  function setAccountMode(registering) {
    loginLayout?.classList.toggle('is-registering', registering);
    loginLayout?.classList.remove('is-changing-password');
    loginForm?.classList.toggle('hidden', registering);
    registrationForm?.classList.toggle('hidden', !registering);
    showRegistration?.classList.toggle('hidden', registering);
    loginHeading?.classList.toggle('hidden', registering);
    if (registering) officeSelect?.focus();
  }

  showRegistration?.addEventListener('click', () => setAccountMode(true));
  showLogin?.addEventListener('click', () => setAccountMode(false));

  confirmPassword?.addEventListener('input', () => {
    confirmPassword.setCustomValidity(
      confirmPassword.value !== registrationPassword.value ? 'Passwords do not match.' : ''
    );
  });
  registrationPassword?.addEventListener('input', () => {
    if (confirmPassword.value) {
      confirmPassword.setCustomValidity(
        confirmPassword.value !== registrationPassword.value ? 'Passwords do not match.' : ''
      );
    }
  });

  registrationForm?.addEventListener('submit', event => {
    event.preventDefault();
    registrationErr.classList.add('hidden');
    registrationSuccess.classList.add('hidden');

    if (registrationPassword.value !== confirmPassword.value) {
      registrationErr.textContent = 'Passwords do not match.';
      registrationErr.classList.remove('hidden');
      return;
    }

    const email = institutionalEmail.value.trim().toLowerCase();
    if (verifiedEmail !== email) {
      institutionalEmailFeedback.textContent = 'Verify your @cbsua.edu.ph email address before creating the account.';
      institutionalEmailFeedback.className = 'mt-1 text-xs text-red-600';
      institutionalEmail.focus();
      return;
    }

    const registration = {
      firstName: document.getElementById('firstName').value.trim(),
      middleName: document.getElementById('middleName').value.trim(),
      surname: document.getElementById('surname').value.trim(),
      employeeId: document.getElementById('registerEmployeeId').value.trim(),
      username: document.getElementById('registerUsername').value.trim(),
      office: document.getElementById('registerOffice').value,
      position: document.getElementById('registerPosition').value.trim(),
      email,
      acceptedTerms: document.getElementById('acceptTerms').checked,
      website: document.getElementById('registrationWebsite').value.trim(),
      password: registrationPassword.value
    };

    window.IMS.accounts.register(registration)
      .then(() => {
        registrationForm.reset();
        verifiedEmail = '';
        emailVerificationPanel.classList.add('hidden');
        emailVerificationCode.value = '';
        renderEmailVerification();
        registrationSuccess.textContent = 'Account created successfully. You can now log in.';
        registrationSuccess.classList.remove('hidden');
        setAccountMode(false);
      })
      .catch(error => {
        registrationErr.textContent = error.message || 'The account could not be created.';
        registrationErr.classList.remove('hidden');
      });
  });

  loginForm?.addEventListener('submit', event => {
    event.preventDefault();
    const username = usernameInput.value.trim().toLowerCase();
    const password = passInput.value;
    errorMessage.classList.add('hidden');
    window.IMS.accounts.login(null, username, password, document.getElementById('rememberMe').checked)
      .then(result => {
        const home = result.user.role === 'admin'
          ? 'dashboard.html'
          : result.user.role === 'end-user'
            ? 'end_user_dashboard.html'
            : 'inventory.html';
        window.location.href = `/src/html/${home}`;
      })
      .catch(error => {
        console.error('Login request failed.', error);
        errorMessage.textContent = error.message || 'Username or password is incorrect for the selected workspace.';
        errorMessage.classList.remove('hidden');
      });
  });
}
