const SCRIPT_URL =
  "https://script.google.com/macros/s/AKfycbw5ZbX4oHjWk6G1C0-eIk2_8pcLvR4N17wxTWyBscWEVBxSKzyoHF3jvWvkNwB8tQbAeg/exec";

const STORAGE_KEY = "survey:submissions";
const MAX_STORED_SUBMISSIONS = 100;
const REQUEST_TIMEOUT = 15000;
const TOAST_TIMEOUT = 7000;

const TOAST_VARIANTS = {
  success: {
    title: "Анкета отправлена",
    text: "Копия сохранена в истории этого браузера.",
    isError: false,
  },
  unsaved: {
    title: "Анкета отправлена",
    text: "Сохранить копию в этом браузере не удалось.",
    isError: false,
  },
  error: {
    title: "Не удалось отправить анкету",
    text: "Проверьте подключение к интернету и попробуйте ещё раз.",
    isError: true,
  },
};

const form = document.querySelector("#survey-form");
const submitButton = form.querySelector('button[type="submit"]');
const textControls = form.querySelectorAll('input[type="text"], textarea');

const historyDialog = document.querySelector("#history");
const historyOpen = document.querySelector("#history-open");
const historyClose = document.querySelector("#history-close");
const historyEmpty = document.querySelector("#history-empty");
const historyList = document.querySelector("#history-list");
const historyTemplate = document.querySelector("#history-item");

const toast = document.querySelector("#toast");
const toastTitle = document.querySelector("#toast-title");
const toastText = document.querySelector("#toast-text");

const dateFormatter = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "long",
  timeStyle: "short",
});

let toastTimer;

const readSubmissions = () => {
  try {
    const submissions = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(submissions) ? submissions : [];
  } catch {
    return [];
  }
};

const writeSubmissions = (submissions) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions));
    return true;
  } catch {
    return false;
  }
};

const saveSubmission = (submission) => {
  const submissions = readSubmissions();

  return writeSubmissions(
    [submission, ...submissions].slice(0, MAX_STORED_SUBMISSIONS),
  );
};

const createId = () =>
  crypto.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const collectSubmission = () => {
  const formData = new FormData(form);

  return {
    id: createId(),
    submittedAt: new Date().toISOString(),
    lastName: formData.get("lastName"),
    firstName: formData.get("firstName"),
    middleName: formData.get("middleName"),
    education: formData.get("education"),
    services: formData.getAll("services").join(", "),
    browser: formData.get("browser"),
    wishes: formData.get("wishes"),
  };
};

const sendSubmission = async (submission) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);

  try {
    await fetch(SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(submission),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

const setSubmitting = (isSubmitting) => {
  submitButton.disabled = isSubmitting;
  submitButton.textContent = isSubmitting ? "Отправляем..." : "Отправить";
};

const trimTextControls = () => {
  textControls.forEach((control) => {
    control.value = control.value.trim();
  });
};

const hideToast = () => {
  clearTimeout(toastTimer);
  toast.classList.remove("toast--visible");
};

const showToast = (variant) => {
  const { title, text, isError } = TOAST_VARIANTS[variant];

  toastTitle.textContent = title;
  toastText.textContent = text;
  toast.classList.toggle("toast--error", isError);
  toast.classList.add("toast--visible");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, TOAST_TIMEOUT);
};

const createHistoryItem = (submission) => {
  const item = historyTemplate.content.firstElementChild.cloneNode(true);
  const date = item.querySelector(".history__date");
  const submittedAt = new Date(submission.submittedAt);

  item.querySelector(".history__name").textContent = [
    submission.lastName,
    submission.firstName,
    submission.middleName,
  ]
    .filter(Boolean)
    .join(" ");

  if (Number.isNaN(submittedAt.getTime())) {
    date.remove();
  } else {
    date.dateTime = submittedAt.toISOString();
    date.textContent = dateFormatter.format(submittedAt);
  }

  item.querySelectorAll("[data-field]").forEach((node) => {
    node.textContent = submission[node.dataset.field] || "—";
  });

  return item;
};

const renderHistory = () => {
  const submissions = readSubmissions();
  const hasSubmissions = submissions.length > 0;

  historyList.replaceChildren(...submissions.map(createHistoryItem));
  historyEmpty.hidden = hasSubmissions;
};

const openHistory = () => {
  renderHistory();

  if (!historyDialog.open) {
    historyDialog.showModal();
  }
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  trimTextControls();

  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const submission = collectSubmission();

  setSubmitting(true);

  try {
    await sendSubmission(submission);
    form.reset();

    const isSaved = saveSubmission(submission);

    renderHistory();
    showToast(isSaved ? "success" : "unsaved");
  } catch {
    showToast("error");
  } finally {
    setSubmitting(false);
  }
});

historyOpen.addEventListener("click", openHistory);
historyClose.addEventListener("click", () => historyDialog.close());

historyDialog.addEventListener("click", (event) => {
  if (event.target === historyDialog) {
    historyDialog.close();
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === STORAGE_KEY || event.key === null) {
    renderHistory();
  }
});

renderHistory();
