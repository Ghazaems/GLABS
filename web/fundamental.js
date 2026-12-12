const section = document.getElementById("view-fundamental");
const tickerPicker = section.querySelector("#fundamental-ticker-picker");
const tickerInput = section.querySelector("#fundamental-ticker");
const tickerMenu = section.querySelector("#fundamental-tickers");
const groupPicker = section.querySelector("#fundamental-group-picker");
const groupTrigger = groupPicker.querySelector("summary");
const directory = {
  "Djarum / Hartono": {
    "codes": "BBCA BELI TOWR SUPR IBST DATA RANC BACH *SSIA *HEAL",
    "source": 0
  },
  "Salim": {
    "codes": "DNET ICBP PANI BUMI INDF LSIP SIMP IMAS IMJS META *DCII *AMMN *MEDC *BINA *ROTI *FAST",
    "source": 0
  },
  "Astra": {
    "codes": "ASII UNTR AALI AUTO ASGR ACST",
    "source": 0
  },
  "Sinar Mas": {
    "codes": "DSSA MORA SMMA INKP GEMS EXCL SMAR TKIM BSIM BSDE DUTI SMDM *LIFE *DMAS",
    "source": 0
  },
  "Saratoga": {
    "codes": "EMAS MDKA MBMA TBIG SRTG MPMX *AGII *PALM *NRCA",
    "source": 0
  },
  "Adaro / AlamTri": {
    "codes": "AADI ADRO ADMR",
    "source": 0
  },
  "CT Corp": {
    "codes": "MEGA BBHI",
    "source": 0
  },
  "Harita": {
    "codes": "NCKL CITA",
    "source": 0
  },
  "Triputra": {
    "codes": "TAPG DSNG DRMA ASSA ASLC *KMTR",
    "source": 0
  },
  "Lippo": {
    "codes": "MLPT LPKR LPCK MPPA MLPL LPLI *NOBU",
    "source": 0
  },
  "Emtek": {
    "codes": "EMTK BUKA SCMA SAME CASS *SUPA",
    "source": 0
  },
  "Panin": {
    "codes": "PNBN PNLF PNIN PNBS CFIN *PANS",
    "source": 0
  },
  "Indika": {
    "codes": "INDY",
    "source": 0
  },
  "MNC": {
    "codes": "MSIN KPIG BHIT MNCN BABP BMTR BCAP IPTV MSKY *RAAM",
    "source": 0
  },
  "Mayapada": {
    "codes": "MPRO SRAJ MAYA",
    "source": 1
  },
  "Low Tuck Kwong": {
    "codes": "BYAN TRJA MYOH",
    "source": 1
  },
  "Hermanto Tanoko": {
    "codes": "RISE BLES PEVE CLEO",
    "source": 1,
    "extra": "AVIA DEPO IFSH"
  },
  "MAP": {
    "codes": "MAPB MAPI",
    "source": 1
  },
  "Agung Sedayu / Aguan": {
    "codes": "PANI CBDK",
    "source": 2
  },
  "Medco / Panigoro": {
    "codes": "MEDC *AMMN",
    "source": 2
  },
  "Sumber Alfaria": {
    "codes": "AMRT MIDI",
    "source": 2
  },
  "Kalbe / Enseval": {
    "codes": "KLBF EPMT",
    "source": 2
  },
  "Erajaya": {
    "codes": "ERAA ERAL",
    "source": 2
  },
  "Sungai Budi": {
    "codes": "TBLA BUDI",
    "source": 2
  },
  "Northstar & mitra": {
    "codes": "*ARTO *GOTO",
    "source": 2
  }
};
const sources = [
  ["Pustaka Saham · 3 Nov 2026", "https://pustakasaham.com/konglomerasi/cari-emiten"],
  ["KAF Sekuritas · Nov 2026", "https://www.kafsekuritas.co.id/id/post/saham-konglomerat-di-daftar-hsc-2026-peta-13-grup-dan-seberapa-jauh-dari-batas-keluar-92-5-data-p"],
  ["ShifuWok", "https://shifuwok.com/grup"]
];
const links = new Map();
for (const [name, {codes, source, extra = ""}] of Object.entries(directory)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.group = name;
  button.textContent = name;
  groupPicker.querySelector(".fundamental-menu").append(button);
  for (const code of (codes + " " + extra).trim().split(" ")) {
    const ticker = code.replace("*", "");
    if (!links.has(ticker)) links.set(ticker, []);
    links.get(ticker).push({name, source: extra.split(" ").includes(ticker) ? 2 : source, affiliate: code.startsWith("*")});
  }
}
const groupOptions = [...groupPicker.querySelectorAll("[data-group]")];
const status = section.querySelector("#fundamental-status");
const reports = [...section.querySelectorAll("[data-fundamental-ticker]")];
const disclaimer = document.createElement("p");
disclaimer.className = "annual-note";
disclaimer.textContent = "Peta grup dari sumber publik mencakup afiliasi dan investasi minoritas. Satu saham bisa muncul di beberapa grup. Cakupan belum lengkap dan belum diverifikasi langsung ke IDX.";
status.before(disclaimer);
const template = reports[0];
const known = new Set(reports.map(r => r.dataset.fundamentalTicker));
const money = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 4});
let annual;
function populate(card, snapshot) {
  const ticker = card.dataset.fundamentalTicker;
  const info = card.querySelector("p");
  const record = snapshot[ticker];
  if (!record) {
    info.textContent = "FY2023–FY2025 · - · Laporan belum terverifikasi.";
    return;
  }
  const {unit, data, url} = record;
  const scale = {billions:"miliar", millions:"juta", thousands:"ribu"};
  const [currency, size] = unit.split(" ");
  info.textContent = "FY2023–FY2025 · " + scale[size] + " " + currency + ", kecuali EPS dan persentase. Angka sumber dibulatkan. Tanda - berarti data tidak tersedia.";
  const link = template.querySelector("header a").cloneNode(true);
  link.href = url;
  card.querySelector("header").append(link);
  const table = template.querySelector(".annual-scroll").cloneNode(true);
  table.setAttribute("aria-labelledby", "fundamental-" + ticker + "-title");
  table.querySelector("table").removeAttribute("aria-describedby");
  table.querySelectorAll('th[scope="row"]').forEach((label, index) => {
    if (index === 6) label.textContent = "EPS dasar (" + currency + "/saham)";
    if (index === 9) label.textContent = "Ekuitas saham biasa";
    label.parentNode.querySelectorAll("td").forEach((cell, year) => {
      const value = data[index]?.[year];
      const previous = data[index]?.[year+1];
      cell.textContent = Number.isFinite(value) ? money.format(value) : "-";
      if (!Number.isFinite(value) || !(previous > 0) || value === previous) return;
      const delta = document.createElement("small");
      delta.className = value > previous ? "annual-up" : "annual-down";
      delta.textContent = (value > previous ? "+" : "") + money.format(+((value/previous-1)*100).toFixed(2)) + (value > previous ? "% ▲" : "% ▼");
      cell.append(delta);
    });
  });
  card.querySelector(".card-body").append(table);
}
for (const ticker of links.keys()) {
  if (known.has(ticker)) continue;
  const card = document.createElement("article");
  card.className = "card fundamental-annual";
  card.dataset.fundamentalTicker = ticker;
  card.hidden = true;
  card.innerHTML = '<header class="card-head"><h2 class="label"></h2></header><div class="card-body"><p>Memuat laporan…</p></div>';
  const title = card.querySelector("h2");
  title.id = "fundamental-" + ticker + "-title";
  card.setAttribute("aria-labelledby", title.id);
  title.textContent = ticker + " · Laporan tahunan";
  reports.at(-1).after(card);
  reports.push(card);
}
for (const card of reports) {
  const memberships = links.get(card.dataset.fundamentalTicker);
  if (!memberships) continue;
  const note = document.createElement("div");
  note.className = "annual-note";
  for (const {name,source,affiliate} of memberships) {
    const a = document.createElement("a");
    a.href = sources[source][1];
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = name + (affiliate ? " (afiliasi)" : "") + " · " + sources[source][0] + " ↗";
    note.append(a, document.createElement("br"));
  }
  card.querySelector(".card-body").prepend(note);
}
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
      : Boolean(group) && (report.dataset.fundamentalGroup === group ||
        links.get(report.dataset.fundamentalTicker)?.some(item => item.name === group));
    if (matches && !report.dataset.fundamentalGroup && !report.dataset.loaded) {
      report.dataset.loaded = "1";
      annual ??= fetch("fundamental-annual.json").then(response => {
        if (!response.ok) throw new Error("Laporan gagal dimuat");
        return response.json();
      });
      annual.then(snapshot => populate(report, snapshot)).catch(() => {
        annual = null;
        delete report.dataset.loaded;
        report.querySelector("p").textContent = "Laporan gagal dimuat. Pilih ulang untuk mencoba lagi.";
      });
    }
    report.hidden = !matches;
    if (matches) visibleCount++;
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
