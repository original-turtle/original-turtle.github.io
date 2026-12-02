const SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbw5ZbX4oHjWk6G1C0-eIk2_8pcLvR4N17wxTWyBscWEVBxSKzyoHF3jvWvkNwB8tQbAeg/exec";
const SHEET_URL =
  "https://docs.google.com/spreadsheets/d/181QPqGbND6iRaF3rUWwH-t15mO3pSctJwWa4KF-sJn0/edit";

const form = document.querySelector("#survey-form");
const submitButton = form.querySelector('button[type="submit"]');
const toast = document.querySelector("#toast");
const toastTitle = toast.querySelector(".toast__title");
const toastText = toast.querySelector(".toast__text");
const toastLink = document.querySelector("#toast-link");
const toastClose = document.querySelector("#toast-close");

let toastTimer;

const showToast = (isError = false) => {
  toastTitle.textContent = isError
    ? "Не удалось отправить запрос"
    : "Запрос отправлен";

  toastText.textContent = isError
    ? "Проверьте подключение и попробуйте ещё раз."
    : "Проверьте появление новой записи в Google Таблице.";

  toastLink.hidden = isError;
  toast.classList.toggle("toast--error", isError);
  toast.classList.add("toast--visible");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 7000);
};

const hideToast = () => {
  clearTimeout(toastTimer);
  toast.classList.remove("toast--visible");
};

const setSubmitting = (isSubmitting) => {
  submitButton.disabled = isSubmitting;
  submitButton.textContent = isSubmitting ? "Отправляем..." : "Отправить";
};

toastLink.href = SHEET_URL;

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const formData = new FormData(form);

  const payload = {
    lastName: formData.get("lastName").trim(),
    firstName: formData.get("firstName").trim(),
    middleName: formData.get("middleName").trim(),
    education: formData.get("education"),
    services: formData.getAll("services").join(", "),
    browser: formData.get("browser"),
    wishes: formData.get("wishes").trim(),
  };

  setSubmitting(true);

  try {
    await fetch(SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    form.reset();
    showToast();
  } catch {
    showToast(true);
  } finally {
    setSubmitting(false);
  }
});

toastClose.addEventListener("click", hideToast);
