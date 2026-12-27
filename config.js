const CONFIG = {
  /* Where replies are saved: the web app URL from Google Apps Script.
     It starts with https://script.google.com/macros/s/ and ends with /exec
     While it is empty, every guest is offered WhatsApp instead. */
  replyEndpoint: "",

  /* The fallback: the WhatsApp number in international format, digits only.
     No plus sign, spaces or leading zeros. Romanian example: 40 followed by 9 digits.
     While it is empty, WhatsApp asks the guest to choose a contact instead. */
  whatsappNumber: ""
};
