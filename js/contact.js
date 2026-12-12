const emailLocalPart = "aylinisayeva2009";
const emailDomain = "gmail.com";
const emailAddress = `${emailLocalPart}@${emailDomain}`;
const emailAddressDisplay = document.querySelector("#email-address");
const copyAddressButton = document.querySelector("#copy-address");
const copyFeedback = document.querySelector("#copy-feedback");
const sendEmailLink = document.querySelector("#send-email");
let feedbackTimer;

// Assemble the address here so the full address is absent from the HTML source.
emailAddressDisplay.textContent = emailLocalPart;
emailAddressDisplay.append("@", document.createElement("wbr"), emailDomain);
sendEmailLink.href = `mailto:${emailAddress}`;
sendEmailLink.hidden = false;
copyAddressButton.disabled = false;

function showCopyFeedback(message) {
  window.clearTimeout(feedbackTimer);
  copyFeedback.textContent = message;
  feedbackTimer = window.setTimeout(() => {
    copyFeedback.textContent = "";
  }, 2000);
}

function copyWithSelection() {
  const temporaryField = document.createElement("textarea");
  temporaryField.value = emailAddress;
  temporaryField.setAttribute("readonly", "");
  temporaryField.setAttribute("aria-hidden", "true");
  temporaryField.style.position = "fixed";
  temporaryField.style.opacity = "0";
  document.body.append(temporaryField);

  try {
    temporaryField.select();
    return document.execCommand("copy");
  } catch (error) {
    console.error("The fallback copy command failed.", error);
    return false;
  } finally {
    temporaryField.remove();
  }
}

async function copyEmailAddress() {
  let copied = false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(emailAddress);
      copied = true;
    } catch (error) {
      console.error("Clipboard access failed; trying the selection fallback.", error);
    }
  }

  if (!copied) {
    copied = copyWithSelection();
  }

  showCopyFeedback(copied ? "COPIED ✓" : "COPY FAILED — SELECT ADDRESS");
}

copyAddressButton.addEventListener("click", copyEmailAddress);
