// Configure your domain here
const DOMAIN_NAME = CONFIG.domain;

// Update page metadata
document.getElementById("page-title").textContent = CONFIG.seoTitle;
document.getElementById("page-description").content = CONFIG.seoDescription;
document.getElementById("og-title").content = CONFIG.seoTitle;
document.getElementById("og-description").content = CONFIG.seoDescription;
document.getElementById("og-image").content = CONFIG.socialShareImage;
document.getElementById("favicon").href = CONFIG.favicon;

// Update hero section
document.getElementById("domain-name").textContent = CONFIG.domain;
document.getElementById("badge-text").textContent = CONFIG.badgeText;
document.getElementById("headline-tail").textContent = CONFIG.headlineText;
document.getElementById("description-text").textContent = CONFIG.descriptionText;

// Update features list
const featuresList = document.getElementById("features-list");
featuresList.innerHTML = "";
CONFIG.features.forEach((feature) => {
  const li = document.createElement("li");
  li.innerHTML = `
    <span class="check" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
    </span>
    <span>${feature}</span>
  `;
  featuresList.appendChild(li);
});

// Update form header
document.getElementById("form-title").textContent = CONFIG.formHeaderTitle;
document.getElementById("form-subtitle").textContent = CONFIG.formHeaderSubtitle;

// Update success messages
document.getElementById("success-title").textContent = CONFIG.successTitle;

// Update shield note
document.getElementById("shield-text").textContent = CONFIG.shieldNote;

const form = document.getElementById("offer-form");
const submitBtn = document.getElementById("submit-btn");
const successEl = document.getElementById("success");
const formErrorEl = document.getElementById("form-error");
const formErrorMsg = document.getElementById("form-error-msg");

function setFieldError(name, msg) {
  const el = form.querySelector(`[data-error-for="${name}"]`);
  const input = form.querySelector(`[name="${name}"]`);
  if (el) el.textContent = msg || "";
  if (input) {
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
}

function clearErrors() {
  ["name", "email", "contact", "offerPrice", "note"].forEach((n) => setFieldError(n, ""));
  formErrorEl.hidden = true;
}

function validate(data) {
  const errs = {};
  if (!data.name || data.name.length < 2) errs.name = "Name must be at least 2 characters";
  else if (data.name.length > 100) errs.name = "Name is too long";

  if (!data.email) errs.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errs.email = "Please enter a valid email address";
  else if (data.email.length > 255) errs.email = "Email is too long";

  if (!data.contact || data.contact.length < 3) errs.contact = "Please provide a contact method";
  else if (data.contact.length > 200) errs.contact = "Contact is too long";

  const price = Number(data.offerPrice);
  if (!data.offerPrice) errs.offerPrice = "Offer is required";
  else if (Number.isNaN(price)) errs.offerPrice = "Offer must be a number";
  else if (price <= 0) errs.offerPrice = "Offer must be greater than 0";
  else if (price < 10) errs.offerPrice = "Minimum offer is $10";
  else if (price > 10_000_000) errs.offerPrice = "Please contact us directly for offers over $10M";

  if (data.note && data.note.length > 2000) errs.note = "Note must be under 2000 characters";

  return errs;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearErrors();
  const fd = new FormData(form);

  // Honeypot
  if (String(fd.get("website") || "")) {
    showSuccess({ name: String(fd.get("name") || "friend") });
    return;
  }

  const data = {
    name: String(fd.get("name") || "").trim(),
    email: String(fd.get("email") || "").trim(),
    contact: String(fd.get("contact") || "").trim(),
    offerPrice: String(fd.get("offerPrice") || "").trim(),
    note: String(fd.get("note") || "").trim(),
  };

  const errs = validate(data);
  if (Object.keys(errs).length) {
    Object.entries(errs).forEach(([k, v]) => setFieldError(k, v));
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";

  try {
    // Send to Formspree using form-urlencoded format
    const formBody = new URLSearchParams();
    formBody.append("name", data.name);
    formBody.append("email", data.email);
    formBody.append("contact", data.contact);
    formBody.append("offerPrice", data.offerPrice);
    if (data.note) formBody.append("note", data.note);

    const response = await fetch(CONFIG.formspreeUrl, {
      method: "POST",
      headers: {
        "Accept": "application/json",
      },
      body: formBody,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Failed to submit offer");
    }

    showSuccess({ ...data, offerPrice: Number(data.offerPrice) });
  } catch (err) {
    console.error("Submission error:", err);
    formErrorMsg.textContent = err && err.message ? err.message : "Something went wrong. Please try again.";
    formErrorEl.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit offer";
  }
});

document.getElementById("form-error-retry").addEventListener("click", () => {
  formErrorEl.hidden = true;
});

function showSuccess(data) {
  form.hidden = true;
  successEl.hidden = false;
  document.querySelector(".card-header").hidden = true;
  const firstName = (data.name || "").split(" ")[0];
  document.getElementById("success-msg").textContent =
    `${CONFIG.successMessage}`;

  const summary = document.getElementById("summary");
  summary.innerHTML = "";
  const rows = [
    ["Domain", CONFIG.domain, false],
    ["Name", data.name, false],
    ["Email", data.email, false],
    ["Contact", data.contact, false],
    ["Offer", `$${Number(data.offerPrice).toLocaleString()}`, true],
  ];
  if (data.note) rows.push(["Note", data.note, false]);
  rows.forEach(([label, value, highlight]) => {
    const row = document.createElement("div");
    row.className = "summary-row" + (highlight ? " highlight" : "");
    row.innerHTML = `<dt>${label}</dt><dd>${escapeHtml(String(value))}</dd>`;
    summary.appendChild(row);
  });
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

// Ensure initial state: form visible, success hidden
document.addEventListener("DOMContentLoaded", () => {
  form.hidden = false;
  successEl.hidden = true;
});
