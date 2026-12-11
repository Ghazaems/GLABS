const section = document.getElementById("view-fundamental");
const tickerPicker = section.querySelector("#fundamental-ticker-picker");
const tickerInput = section.querySelector("#fundamental-ticker");
const tickerMenu = section.querySelector("#fundamental-tickers");
const groupPicker = section.querySelector("#fundamental-group-picker");
const groupTrigger = groupPicker.querySelector("summary");
const groupOptions = [...groupPicker.querySelectorAll("[data-group]")];
const status = section.querySelector("#fundamental-status");
const reports = [...section.querySelectorAll("[data-fundamental-ticker]")];
const tickerOptions = reports.map((report) => {
  const ticker = report.dataset.fundamentalTicker;
  const option = document.createElement("li");
  option.id = "fundamental-option-" + ticker;
  option.setAttribute("role", "option");
  option.setAttribute("aria-selected", "false");
  option.textContent = ticker;
  tickerMenu.append(option);
  return option;
});

let group = "";
let activeOption;

function renderFundamentalReports() {
  const ticker = tickerInput.value.trim().toUpperCase();
  let visibleCount = 0;

  for (const report of reports) {
    const matches = ticker
      ? report.dataset.fundamentalTicker === ticker
      : Boolean(group) && report.dataset.fundamentalGroup === group;
    report.hidden = !matches;
    visibleCount += Number(matches);
  }

  status.hidden = visibleCount > 0;
  status.textContent = ticker
    ? "Laporan untuk ticker ini belum tersedia."
    : "Masukkan ticker atau pilih grup untuk melihat laporan.";
}

function setGroup(value) {
  group = value;
  for (const option of groupOptions) {
    const selected = option.dataset.group === group;
    option.setAttribute("aria-pressed", String(selected));
    if (selected) groupTrigger.querySelector('#fundamental-group-value').textContent = option.textContent;
  }
}

function highlightTicker(option) {
  activeOption?.setAttribute("aria-selected", "false");
  activeOption = option;
  if (option) {
    option.setAttribute("aria-selected", "true");
    tickerInput.setAttribute("aria-activedescendant", option.id);
    option.scrollIntoView({ block: "nearest" });
  } else {
    tickerInput.removeAttribute("aria-activedescendant");
  }
}

function showTickerMenu(show) {
  const query = tickerInput.value.trim().toUpperCase();
  for (const option of tickerOptions) option.hidden = !option.textContent.startsWith(query);
  tickerMenu.hidden = !show || tickerOptions.every((option) => option.hidden);
  tickerInput.setAttribute("aria-expanded", String(!tickerMenu.hidden));
  if (tickerMenu.hidden || activeOption?.hidden) highlightTicker();
}

function selectTicker(option) {
  tickerInput.value = option.textContent;
  setGroup("");
  tickerInput.focus();
  showTickerMenu(false);
  renderFundamentalReports();
}

tickerInput.addEventListener("focus", () => showTickerMenu(true));
tickerInput.addEventListener("click", () => showTickerMenu(true));
tickerInput.addEventListener("input", () => {
  setGroup("");
  highlightTicker();
  showTickerMenu(true);
  renderFundamentalReports();
});
tickerInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !tickerMenu.hidden) {
    event.preventDefault();
    showTickerMenu(false);
    return;
  }
  if (event.key === "Enter" && !tickerMenu.hidden) {
    event.preventDefault();
    const option = activeOption || tickerOptions.find((item) => !item.hidden);
    selectTicker(option);
    return;
  }
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  showTickerMenu(true);
  if (tickerMenu.hidden) return;
  event.preventDefault();
  const visible = tickerOptions.filter((option) => !option.hidden);
  const current = visible.indexOf(activeOption);
  const next = event.key === "ArrowDown"
    ? (current + 1) % visible.length
    : (current <= 0 ? visible.length - 1 : current - 1);
  highlightTicker(visible[next]);
});
tickerMenu.addEventListener("mousedown", (event) => event.preventDefault());
tickerMenu.addEventListener("click", (event) => {
  const option = event.target.closest('[role="option"]');
  if (option) selectTicker(option);
});
tickerPicker.addEventListener("focusout", (event) => {
  if (!tickerPicker.contains(event.relatedTarget)) showTickerMenu(false);
});

groupPicker.addEventListener("click", (event) => {
  const option = event.target.closest("[data-group]");
  if (!option) return;
  setGroup(option.dataset.group);
  tickerInput.value = "";
  groupPicker.open = false;
  groupTrigger.focus();
  renderFundamentalReports();
});
groupPicker.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && groupPicker.open) {
    event.preventDefault();
    groupPicker.open = false;
    groupTrigger.focus();
  }
});
groupPicker.addEventListener("focusout", (event) => {
  if (!groupPicker.contains(event.relatedTarget)) groupPicker.open = false;
});
document.addEventListener("pointerdown", (event) => {
  if (!tickerPicker.contains(event.target)) showTickerMenu(false);
  if (!groupPicker.contains(event.target)) groupPicker.open = false;
});

setGroup("");
renderFundamentalReports();
