const section = document.getElementById("view-fundamental");
const tickerInput = section.querySelector("#fundamental-ticker");
const groupSelect = section.querySelector("#fundamental-group");
const status = section.querySelector("#fundamental-status");
const reports = [...section.querySelectorAll("[data-fundamental-ticker]")];

function renderFundamentalReports() {
  const ticker = tickerInput.value.trim().toUpperCase();
  const group = groupSelect.value;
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

tickerInput.addEventListener("input", () => {
  groupSelect.value = "";
  renderFundamentalReports();
});

groupSelect.addEventListener("change", () => {
  tickerInput.value = "";
  renderFundamentalReports();
});

renderFundamentalReports();
