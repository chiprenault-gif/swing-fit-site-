/* Swing Fit launch sign-up: the one configuration point.
   The sign-up is ON (owner approved 25 Dec 2026). To switch it off, set enabled to false: the home page then
   shows its normal "Coming soon" badge and nothing else changes.

   The provider values below are copied from the official public MailerLite embedded-form code for
   "Swing Fit - Launch Notifications". Never put an API key, password or subscriber data in this file. */
window.SWINGFIT_SIGNUP = {
  enabled: true,
  supportEmail: "support@swing-fit.com.au",
  provider: {
    name: "MailerLite",
    action: "",                 /* form endpoint from the embed code (must be https) */
    emailField: "fields[email]",/* name of the email field in the embed code */
    hiddenFields: {},           /* hidden fields the embed code requires, copied exactly */
    beta: {                     /* optional beta preference; shown only when verified is true */
      verified: false,
      field: "",
      value: ""
    },
    scriptSrc: "",              /* only if the official embed needs a script; loaded on first open */
    /* MailerLite embedded form (option A, D-017). The provider draws its own form inside the panel.
       Its script is loaded only after the visitor presses "Notify me at launch", never on page load.
       Both values are public (they appear in the official embed code). Leave accountId empty to use the
       own-form endpoint above instead. */
    embed: {
      accountId: "2885562",
      formId: "oRDbEu",
      scriptSrc: "https://assets.mailerlite.com/js/universal.js"
    },
    timeoutMs: 15000
  }
};
