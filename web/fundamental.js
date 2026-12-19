const section = document.getElementById("view-fundamental");
const tickerPicker = section.querySelector("#fundamental-ticker-picker");
const tickerInput = section.querySelector("#fundamental-ticker");
const tickerMenu = section.querySelector("#fundamental-tickers");
const groupPicker = section.querySelector("#fundamental-group-picker");
const groupTrigger = groupPicker.querySelector("summary");
const directory = {
  "Danantara": {
    "codes": "BBRI BMRI BBNI BBTN TLKM JSMR SMGR KRAS ADHI PTPP WIKA WSKT GIAA GMFI",
    "source": 3
  },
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
  ["ShifuWok", "https://shifuwok.com/grup"],
  ["Data kepemilikan langsung BEI · 30 Nov 2026", "https://idx-stocks-ownership.vercel.app/investor/danantara-asset-management"]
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
const financialFilings = {
  "BRPT": "https://financialfilings.com/companies/barito-pacific-tbk/",
  "TPIA": "https://financialfilings.com/companies/pt-chandra-asri-petrochemical-tbk/",
  "BREN": "https://financialfilings.com/companies/pt-barito-renewables-energy-tbk/",
  "CUAN": "https://financialfilings.com/companies/pt-petrindo-jaya-kreasi-tbk/",
  "PTRO": "https://financialfilings.com/companies/petrosea-tbk/",
  "CDIA": "https://financialfilings.com/companies/pt-chandra-daya-investasi-tbk/",
  "BNBR": "https://financialfilings.com/filings/bakrie-brothers-tbk/annual-report/2026/57426804/",
  "BUMI": "https://financialfilings.com/companies/pt-bumi-resources-tbk/",
  "BRMS": "https://financialfilings.com/companies/bumi-resources-minerals-tbk/",
  "ENRG": "https://financialfilings.com/companies/energi-mega-persada-tbk/",
  "UNSP": "https://financialfilings.com/companies/bakrie-sumatera-plantations-tbk/",
  "VKTR": "https://financialfilings.com/companies/pt-vktr-teknologi-mobilitas-tbk/",
  "VIVA": "https://financialfilings.com/companies/pt-visi-media-asia-tbk/",
  "MDIA": "https://financialfilings.com/companies/pt-intermedia-capital-tbk/",
  "ALII": "https://financialfilings.com/companies/pt-ancara-logistics-indonesia-tbk/",
  "JGLE": "https://financialfilings.com/companies/pt-graha-andrasentra-propertindo-tbk/",
  "ELTY": "https://financialfilings.com/companies/bakrieland-development-tbk/",
  "DEWA": "https://financialfilings.com/companies/darma-henwa-tbk/",
  "BTEL": "https://financialfilings.com/companies/bakrie-telecom-tbk/",
  "JARR": "https://financialfilings.com/companies/pt-jhonlin-agro-raya-tbk/",
  "PGUN": "https://financialfilings.com/companies/pt-pradiksi-gunatama-tbk/",
  "TEBE": "https://financialfilings.com/companies/pt-dana-brata-luhur-tbk/",
  "PACK": "https://financialfilings.com/companies/pt-abadi-nusantara-hijau-investama-tbk/",
  "BYAN": "https://financialfilings.com/companies/bayan-resources-tbk/",
  "BBCA": "https://financialfilings.com/companies/pt-bank-central-asia-tbk/",
  "BELI": "https://financialfilings.com/companies/pt-global-digital-niaga-tbk/",
  "TOWR": "https://financialfilings.com/companies/sarana-menara-nusantara-tbk/",
  "IBST": "https://financialfilings.com/companies/inti-bangun-sejahtera-tbk/",
  "DATA": "https://financialfilings.com/filings/pt-remala-abadi-tbk/annual-report/2026/57421734/",
  "RANC": "https://financialfilings.com/companies/supra-boga-lestari-tbk/",
  "SSIA": "https://financialfilings.com/companies/pt-surya-semesta-internusa-tbk/",
  "HEAL": "https://financialfilings.com/companies/pt-medikaloka-hermina-tbk/",
  "DNET": "https://financialfilings.com/companies/pt-indoritel-makmur-internasional-tbk/",
  "ICBP": "https://financialfilings.com/companies/pt-indofood-cbp-sukses-makmur-tbk/",
  "PANI": "https://financialfilings.com/companies/pt-pantai-indah-kapuk-dua-tbk/",
  "INDF": "https://financialfilings.com/companies/indofood-sukses-makmur-tbk/",
  "LSIP": "https://financialfilings.com/companies/pp-london-sumatra-indonesia-tbk/",
  "SIMP": "https://financialfilings.com/companies/salim-ivomas-pratama-tbk/",
  "IMAS": "https://financialfilings.com/companies/indomobil-sukses-internasional-tbk/",
  "IMJS": "https://financialfilings.com/companies/pt-indomobil-multi-jasa-tbk/",
  "DCII": "https://financialfilings.com/companies/pt-dci-indonesia-tbk/",
  "AMMN": "https://financialfilings.com/companies/pt-amman-mineral-internasional-tbk/",
  "MEDC": "https://financialfilings.com/companies/pt-medco-energi-internasional-tbk/",
  "BINA": "https://financialfilings.com/companies/pt-bank-ina-perdana-tbk/",
  "ROTI": "https://financialfilings.com/companies/pt-nippon-indosari-corpindo-tbk/",
  "FAST": "https://financialfilings.com/companies/pt-fast-food-indonesia-tbk/",
  "ASII": "https://financialfilings.com/companies/astra-international-tbk/",
  "UNTR": "https://financialfilings.com/companies/united-tractors-tbk/",
  "AALI": "https://financialfilings.com/companies/astra-agro-lestari-tbk/",
  "AUTO": "https://financialfilings.com/companies/astra-otoparts-tbk/",
  "ASGR": "https://financialfilings.com/companies/astra-graphia-tbk/",
  "ACST": "https://financialfilings.com/companies/pt-acset-indonusa-tbk/",
  "DSSA": "https://financialfilings.com/companies/dian-swastatika-sentosa-tbk/",
  "SMMA": "https://financialfilings.com/companies/pt-sinar-mas-multiartha-tbk/",
  "INKP": "https://financialfilings.com/companies/indah-kiat-pulp-paper-tbk/",
  "GEMS": "https://financialfilings.com/companies/golden-energy-mines-tbk/",
  "EXCL": "https://financialfilings.com/companies/pt-xlsmart-telecom-sejahtera-tbk/",
  "SMAR": "https://financialfilings.com/filings/pt-sinar-mas-agro-resources-and-technology-tbk/annual-report/2025/57463357/",
  "TKIM": "https://financialfilings.com/companies/pabrik-kertas-tjiwi-kimia-tbk/",
  "BSIM": "https://financialfilings.com/companies/bank-sinarmas-tbk/",
  "BSDE": "https://financialfilings.com/companies/pt-bumi-serpong-damai-tbk/",
  "DUTI": "https://financialfilings.com/companies/duta-pertiwi-tbk/",
  "SMDM": "https://financialfilings.com/companies/suryamas-dutamakmur-tbk/",
  "LIFE": "https://financialfilings.com/companies/pt-msig-life-insurance-indonesia-tbk/",
  "DMAS": "https://financialfilings.com/companies/pt-puradelta-lestari-tbk/",
  "EMAS": "https://financialfilings.com/companies/pt-merdeka-gold-resources-tbk/",
  "MDKA": "https://financialfilings.com/companies/pt-merdeka-copper-gold-tbk/",
  "MBMA": "https://financialfilings.com/companies/pt-merdeka-battery-materials-tbk/",
  "TBIG": "https://financialfilings.com/companies/pt-tower-bersama-infrastructure-tbk/",
  "SRTG": "https://financialfilings.com/companies/pt-saratoga-investama-sedaya-tbk/",
  "MPMX": "https://financialfilings.com/companies/pt-mitra-pinasthika-mustika-tbk/",
  "AGII": "https://financialfilings.com/companies/pt-samator-indo-gas-tbk/",
  "PALM": "https://financialfilings.com/companies/pt-provident-investasi-bersama-tbk/",
  "NRCA": "https://financialfilings.com/companies/pt-nusa-raya-cipta-tbk/",
  "AADI": "https://financialfilings.com/companies/pt-adaro-andalan-indonesia-tbk/",
  "ADRO": "https://financialfilings.com/companies/alamtri-resources-indonesia-tbk/",
  "ADMR": "https://financialfilings.com/companies/pt-alamtri-minerals-indonesia-tbk/",
  "MEGA": "https://financialfilings.com/companies/bank-mega-tbk/",
  "BBHI": "https://financialfilings.com/companies/pt-allo-bank-indonesia-tbk/",
  "NCKL": "https://financialfilings.com/filings/pt-trimegah-bangun-persada-tbk/annual-report/2024/57528800/",
  "CITA": "https://financialfilings.com/companies/cita-mineral-investindo-tbk/",
  "TAPG": "https://financialfilings.com/companies/pt-triputra-agro-persada-tbk/",
  "DSNG": "https://financialfilings.com/companies/pt-dharma-satya-nusantara-tbk/",
  "DRMA": "https://financialfilings.com/companies/pt-dharma-polimetal-tbk/",
  "ASSA": "https://financialfilings.com/companies/adi-sarana-armada-tbk/",
  "ASLC": "https://financialfilings.com/filings/pt-autopedia-sukses-lestari-tbk/annual-report/2026/57420926/",
  "KMTR": "https://financialfilings.com/companies/pt-kirana-megatara-tbk/",
  "MLPT": "https://financialfilings.com/companies/pt-multipolar-technology-tbk/",
  "LPKR": "https://financialfilings.com/companies/lippo-karawaci-tbk/",
  "LPCK": "https://financialfilings.com/filings/lippo-cikarang-tbk/annual-report/2026/57430386/",
  "MPPA": "https://financialfilings.com/companies/matahari-putra-prima-tbk/",
  "MLPL": "https://financialfilings.com/companies/multipolar-tbk/",
  "LPLI": "https://financialfilings.com/companies/star-pacific-tbk/",
  "NOBU": "https://financialfilings.com/companies/pt-bank-nationalnobu-tbk/",
  "EMTK": "https://financialfilings.com/companies/elang-mahkota-teknologi-tbk/",
  "BUKA": "https://financialfilings.com/companies/pt-bukalapakcom-tbk/",
  "SCMA": "https://financialfilings.com/companies/surya-citra-media-tbk/",
  "SAME": "https://financialfilings.com/companies/sarana-meditama-metropolitan-tbk/",
  "CASS": "https://financialfilings.com/companies/cahaya-aero-services-tbk/",
  "SUPA": "https://financialfilings.com/companies/pt-super-bank-indonesia-tbk/",
  "PNBN": "https://financialfilings.com/companies/bank-pan-indonesia-tbk/",
  "PNLF": "https://financialfilings.com/companies/panin-financial-tbk/",
  "PNIN": "https://financialfilings.com/companies/paninvest-tbk/",
  "PNBS": "https://financialfilings.com/companies/pt-bank-panin-dubai-syariah-tbk/financials/",
  "CFIN": "https://financialfilings.com/companies/clipan-finance-indonesia-tbk/",
  "PANS": "https://financialfilings.com/companies/panin-sekuritas-tbk/",
  "INDY": "https://financialfilings.com/companies/indika-energy-tbk/",
  "MSIN": "https://financialfilings.com/companies/pt-mnc-digital-entertainment-tbk/",
  "KPIG": "https://financialfilings.com/companies/mnc-tourism-indonesia-tbk/",
  "BHIT": "https://financialfilings.com/companies/pt-mnc-asia-holding-tbk/",
  "BABP": "https://financialfilings.com/companies/pt-bank-mnc-internasional-tbk/",
  "BMTR": "https://financialfilings.com/companies/pt-global-mediacom-tbk/",
  "BCAP": "https://financialfilings.com/companies/mnc-kapital-indonesia-tbk/",
  "IPTV": "https://financialfilings.com/companies/pt-mnc-vision-networks-tbk/",
  "MSKY": "https://financialfilings.com/companies/mnc-sky-vision-tbk/",
  "RAAM": "https://financialfilings.com/companies/pt-tripar-multivision-plus-tbk/",
  "MPRO": "https://financialfilings.com/filings/pt-maha-properti-indonesia-tbk/annual-report/2026/57423378/",
  "SRAJ": "https://financialfilings.com/companies/sejahteraraya-anugrahjaya-tbk/",
  "MAYA": "https://financialfilings.com/companies/pt-bank-mayapada-internasional-tbk/",
  "TRJA": "https://financialfilings.com/filings/pt-transkon-jaya-tbk/annual-report/2026/57424737/",
  "MYOH": "https://financialfilings.com/companies/samindo-resources-tbk/",
  "RISE": "https://financialfilings.com/filings/pt-jaya-sukses-makmur-sentosa-tbk/annual-report/2026/59755196/",
  "BLES": "https://financialfilings.com/companies/pt-superior-prima-sukses-tbk/",
  "PEVE": "https://financialfilings.com/companies/pt-penta-valent-tbk/",
  "CLEO": "https://financialfilings.com/companies/pt-sariguna-primatirta-tbk/",
  "AVIA": "https://financialfilings.com/companies/pt-avia-avian-tbk/",
  "DEPO": "https://financialfilings.com/companies/pt-caturkarda-depo-bangunan-tbk/",
  "IFSH": "https://financialfilings.com/companies/pt-ifishdeco-tbk/",
  "MAPB": "https://financialfilings.com/companies/pt-map-boga-adiperkasa-tbk/",
  "MAPI": "https://financialfilings.com/companies/pt-mitra-adiperkasa-tbk/",
  "CBDK": "https://financialfilings.com/companies/pt-bangun-kosambi-sukses-tbk/",
  "AMRT": "https://financialfilings.com/companies/pt-sumber-alfaria-trijaya-tbk/",
  "MIDI": "https://financialfilings.com/companies/midi-utama-indonesia-tbk/",
  "KLBF": "https://financialfilings.com/companies/kalbe-farma-tbk/",
  "EPMT": "https://financialfilings.com/companies/enseval-putera-megatrading-tbk/",
  "ERAA": "https://financialfilings.com/companies/erajaya-swasembada-tbk/",
  "ERAL": "https://financialfilings.com/companies/pt-sinar-eka-selaras-tbk/",
  "TBLA": "https://financialfilings.com/companies/tunas-baru-lampung-tbk/",
  "BUDI": "https://financialfilings.com/companies/pt-budi-starch-sweetener-tbk/",
  "ARTO": "https://financialfilings.com/filings/pt-bank-jago-tbk/annual-report/2026/59744988/",
  "GOTO": "https://financialfilings.com/companies/pt-goto-gojek-tokopedia-tbk/",
  "BACH": "https://financialfilings.com/filings/pt-bach-multi-global-tbk/interim-quarterly-report/2026/74795123/",
  "MNCN": "https://financialfilings.com/companies/media-nusantara-citra-tbk/",
  "SUPR": "https://financialfilings.com/companies/solusi-tunas-pratama-tbk/",
  "MORA": "https://financialfilings.com/companies/pt-ekamas-mora-republik-tbk/",
  "META": "https://financialfilings.com/filings/nusantara-infrastructure-tbk/annual-report/2026/57423154/",
  "BBRI": "https://financialfilings.com/companies/pt-bank-rakyat-indonesia-persero-tbk/",
  "BMRI": "https://financialfilings.com/companies/pt-bank-mandiri-persero-tbk/",
  "BBNI": "https://financialfilings.com/companies/pt-bank-negara-indonesia-persero-tbk/",
  "BBTN": "https://financialfilings.com/companies/pt-bank-tabungan-negara-persero-tbk/",
  "TLKM": "https://financialfilings.com/companies/perusahaan-perseroan-persero-pt-telekomunikasi-indonesia-tbk/",
  "JSMR": "https://financialfilings.com/companies/pt-jasa-marga-tbk/",
  "SMGR": "https://financialfilings.com/companies/semen-indonesia-persero-tbk/",
  "KRAS": "https://financialfilings.com/companies/krakatau-steel-persero-tbk/",
  "ADHI": "https://financialfilings.com/companies/pt-adhi-karya-persero-tbk/",
  "PTPP": "https://financialfilings.com/companies/pp-persero-tbk/",
  "WIKA": "https://financialfilings.com/companies/pt-wijaya-karya-persero-tbk/",
  "WSKT": "https://financialfilings.com/companies/pt-waskita-karya-persero-tbk/",
  "GIAA": "https://financialfilings.com/companies/garuda-indonesia-persero-tbk/",
  "GMFI": "https://financialfilings.com/companies/pt-garuda-maintenance-facility-aero-asia-tbk/",
  "AGRO": "https://financialfilings.com/companies/pt-bank-raya-indonesia-tbk/",
  "AGRS": "https://financialfilings.com/companies/pt-bank-ibk-indonesia-tbk/",
  "AMAR": "https://financialfilings.com/companies/pt-bank-amar-indonesia-tbk/financials/",
  "BACA": "https://financialfilings.com/companies/pt-bank-capital-indonesia-tbk/",
  "BANK": "https://financialfilings.com/companies/pt-bank-aladin-syariah-tbk/",
  "BBKP": "https://financialfilings.com/companies/pt-bank-kb-indonesia-tbk/",
  "BBMD": "https://financialfilings.com/companies/pt-bank-mestika-dharma-tbk/",
  "BBSI": "https://financialfilings.com/companies/pt-krom-bank-indonesia-tbk/",
  "BBYB": "https://financialfilings.com/companies/pt-bank-neo-commerce-tbk/",
  "BCIC": "https://financialfilings.com/companies/pt-bank-jtrust-indonesia-tbk/",
  "BDMN": "https://financialfilings.com/companies/pt-bank-danamon-indonesia-tbk/",
  "BEKS": "https://financialfilings.com/companies/pt-bank-pembangunan-daerah-banten-tbk/",
  "BGTG": "https://financialfilings.com/companies/pt-bank-ganesha-tbk/financials/",
  "BJBR": "https://financialfilings.com/companies/bank-pembangunan-daerah-jawa-barat-dan-banten-tbk/financials/",
  "BJTM": "https://financialfilings.com/companies/bank-pembangunan-daerah-jawa-timur-tbk/",
  "BKSW": "https://financialfilings.com/companies/pt-bank-qnb-indonesia-tbk/",
  "BMAS": "https://financialfilings.com/companies/pt-bank-maspion-indonesia-tbk/",
  "BNBA": "https://financialfilings.com/companies/bank-bumi-arta-tbk/",
  "BNGA": "https://financialfilings.com/companies/pt-bank-cimb-niaga-tbk/",
  "BNII": "https://financialfilings.com/companies/pt-bank-maybank-indonesia-tbk/",
  "BNLI": "https://financialfilings.com/companies/bank-permata-tbk/",
  "BRIS": "https://financialfilings.com/companies/pt-bank-syariah-indonesia-persero-tbk/",
  "BSWD": "https://financialfilings.com/companies/bank-of-india-indonesia-tbk/",
  "BTPN": "https://financialfilings.com/companies/pt-bank-smbc-indonesia-tbk/",
  "BTPS": "https://financialfilings.com/companies/pt-bank-btpn-syariah-tbk/",
  "BVIC": "https://financialfilings.com/companies/bank-victoria-international-tbk/",
  "DNAR": "https://financialfilings.com/companies/pt-bank-oke-indonesia-tbk/",
  "INPC": "https://financialfilings.com/companies/bank-artha-graha-internasional-tbk/",
  "MASB": "https://financialfilings.com/companies/pt-bank-multiarta-sentosa-tbk/",
  "MCOR": "https://financialfilings.com/companies/pt-bank-china-construction-bank-indonesia-tbk/",
  "NISP": "https://financialfilings.com/companies/pt-bank-ocbc-nisp-tbk/",
  "SDRA": "https://financialfilings.com/companies/pt-bank-woori-saudara-indonesia-1906-tbk/",
  "AKRA": "https://financialfilings.com/companies/pt-akr-corporindo-tbk/",
  "BULL": "https://financialfilings.com/companies/pt-buana-lintas-lautan-tbk/",
  "CGAS": "https://financialfilings.com/filings/pt-citra-nusantara-gemilang-tbk/annual-report/2026/57421572/",
  "GTSI": "https://financialfilings.com/companies/pt-gts-internasional-tbk/",
  "HITS": "https://financialfilings.com/companies/humpuss-intermoda-transportasi-tbk/",
  "HUMI": "https://financialfilings.com/filings/pt-humpuss-maritim-internasional-tbk/annual-report/2026/57429178/",
  "INPS": "https://financialfilings.com/companies/pt-indah-prakasa-sentosa-tbk/",
  "KOPI": "https://financialfilings.com/companies/pt-mitra-energi-persada-tbk/financials/",
  "LEAD": "https://financialfilings.com/companies/pt-logindo-samudramakmur-tbk/financials/",
  "MTFN": "https://financialfilings.com/filings/capitalinc-investment-tbk/annual-report/2026/49390568/",
  "PGAS": "https://financialfilings.com/companies/pt-perusahaan-gas-negara-tbk/",
  "RAJA": "https://financialfilings.com/companies/rukun-raharja-tbk/",
  "RATU": "https://financialfilings.com/filings/pt-raharja-energi-cepu-tbk/annual-report/2026/57423950/",
  "SHIP": "https://financialfilings.com/filings/pt-sillo-maritime-perdana-tbk/annual-report/2026/57424155/",
  "SOCI": "https://financialfilings.com/companies/pt-soechi-lines-tbk/financials/",
  "SURE": "https://financialfilings.com/companies/pt-super-energy-tbk/",
  "AIMS": "https://financialfilings.com/filings/pt-artha-mahiya-investama-tbk/annual-report/2026/49985968/",
  "ABMM": "https://financialfilings.com/companies/pt-abm-investama-tbk-1/",
  "ANTM": "https://financialfilings.com/companies/aneka-tambang-persero-tbk-pt/",
  "ARCI": "https://financialfilings.com/companies/pt-archi-indonesia-tbk/",
  "ARII": "https://financialfilings.com/companies/atlas-resources-tbk/",
  "BOSS": "https://financialfilings.com/companies/pt-borneo-olah-sarana-sukses-tbk/",
  "BSSR": "https://financialfilings.com/companies/baramulti-suksessarana-tbk/",
  "COAL": "https://financialfilings.com/companies/pt-black-diamond-resources-tbk/",
  "DAAZ": "https://financialfilings.com/companies/pt-daaz-bara-lestari-tbk/",
  "DKFT": "https://financialfilings.com/companies/central-omega-resources-tbk/",
  "FIRE": "https://financialfilings.com/filings/pt-alfa-energi-investama-tbk/annual-report/2026/57422005/",
  "GTBO": "https://financialfilings.com/filings/garda-tujuh-buana-tbk/annual-report/2026/59435840/",
  "HRUM": "https://financialfilings.com/companies/harum-energy-tbk/",
  "IATA": "https://financialfilings.com/companies/pt-mnc-energy-investments-tbk/financials/",
  "INCO": "https://financialfilings.com/companies/vale-indonesia-tbk/",
  "ITMG": "https://financialfilings.com/companies/indo-tambangraya-megah-tbk/",
  "KKGI": "https://financialfilings.com/companies/resource-alam-indonesia-tbk/",
  "MBAP": "https://financialfilings.com/companies/pt-mitrabara-adiperdana-tbk/",
  "MCOL": "https://financialfilings.com/companies/pt-prima-andalan-mandiri-tbk/",
  "NICE": "https://financialfilings.com/companies/pt-adhi-kartiko-pratama-tbk/",
  "NICL": "https://financialfilings.com/companies/pt-pam-mineral-tbk/",
  "PSAB": "https://financialfilings.com/companies/j-resources-asia-pasifik-tbk/",
  "PTBA": "https://financialfilings.com/companies/pt-bukit-asam-persero-tbk/",
  "SMGA": "https://financialfilings.com/companies/pt-sumber-mineral-global-abadi-tbk/",
  "SMMT": "https://financialfilings.com/companies/golden-eagle-energy-tbk/",
  "SQMI": "https://financialfilings.com/companies/wilton-makmur-indonesia-tbk/",
  "TINS": "https://financialfilings.com/companies/pt-timah-tbk/",
  "TOBA": "https://financialfilings.com/companies/pt-tbs-energi-utama-tbk/",
  "ZINC": "https://financialfilings.com/companies/pt-kapuas-prima-coal-tbk/",
  "AMFG": "https://financialfilings.com/companies/asahimas-flat-glass-tbk/",
  "ARNA": "https://financialfilings.com/companies/arwana-citramulia-tbk/",
  "IMPC": "https://financialfilings.com/companies/pt-impack-pratama-industri-tbk/",
  "MLIA": "https://financialfilings.com/companies/mulia-industrindo-tbk/",
  "SPTO": "https://financialfilings.com/companies/pt-surya-pertiwi-tbk/",
  "SCCO": "https://financialfilings.com/companies/pt-supreme-cable-manufacturing-commerce-tbk/",
  "KBLI": "https://financialfilings.com/companies/kmi-wire-and-cable-tbk/",
  "VOKS": "https://financialfilings.com/companies/voksel-electric-tbk/",
  "DYAN": "https://financialfilings.com/companies/pt-dyandra-media-international-tbk/",
  "SKRN": "https://financialfilings.com/companies/pt-superkrane-mitra-utama-tbk/",
  "SMIL": "https://financialfilings.com/companies/pt-sarana-mitra-luas-tbk/",
  "KBLM": "https://financialfilings.com/companies/kabelindo-murni-tbk/",
  "CCSI": "https://financialfilings.com/companies/pt-communication-cable-systems-indonesia-tbk/financials/",
  "JECC": "https://financialfilings.com/filings/jembo-cable-company-tbk/annual-report/2026/57422586/",
  "PIPA": "https://financialfilings.com/companies/pt-multi-makmur-lemindo-tbk/",
  "HOPE": "https://financialfilings.com/companies/pt-harapan-duta-pertiwi-tbk/",
  "PTMP": "https://financialfilings.com/companies/pt-mitra-pack-tbk/",
  "SINI": "https://financialfilings.com/companies/pt-singaraja-putra-tbk/",
  "AMIN": "https://financialfilings.com/companies/pt-ateliers-mecaniques-d-indonesie-tbk/",
  "ICON": "https://financialfilings.com/companies/island-concepts-indonesia-tbk/",
  "KONI": "https://financialfilings.com/companies/perdana-bangun-pusaka-tbk/",
  "LABA": "https://financialfilings.com/companies/pt-green-power-group-tbk/",
  "PADA": "https://financialfilings.com/companies/pt-personel-alih-daya-tbk/",
  "SOSS": "https://financialfilings.com/companies/pt-shield-on-service-tbk/",
  "WIDI": "https://financialfilings.com/companies/pt-widiant-jaya-krenindo-tbk/",
  "KUAS": "https://financialfilings.com/companies/pt-ace-oldfields-tbk/",
  "MARK": "https://financialfilings.com/filings/pt-mark-dynamics-indonesia-tbk/annual-report/2026/59744973/",
  "BINO": "https://financialfilings.com/companies/pt-perma-plasindo-tbk/",
  "BLUE": "https://financialfilings.com/companies/pt-berkah-prima-perkasa-tbk/",
  "CTTH": "https://financialfilings.com/companies/citatah-tbk/",
  "FOLK": "https://financialfilings.com/companies/pt-multi-garam-utama-tbk/",
  "IKBI": "https://financialfilings.com/companies/sumi-indo-kabel-tbk/",
  "INTA": "https://financialfilings.com/companies/intraco-penta-tbk/",
  "NTBK": "https://financialfilings.com/companies/pt-nusatama-berkah-tbk/",
  "TIRA": "https://financialfilings.com/companies/tira-austenite-tbk/",
  "MTDL": "https://financialfilings.com/companies/metrodata-electronics-tbk/",
  "WGSH": "https://financialfilings.com/companies/pt-wira-global-solusi-tbk/",
  "ATIC": "https://financialfilings.com/companies/pt-anabatic-technologies-tbk/",
  "AXIO": "https://financialfilings.com/companies/pt-tera-data-indonusa-tbk/",
  "MSTI": "https://financialfilings.com/companies/pt-mastersystem-infotama-tbk/financials/",
  "EDGE": "https://financialfilings.com/companies/pt-indointernet-tbk/",
  "CYBR": "https://financialfilings.com/companies/pt-itsec-asia-tbk/",
  "WIFI": "https://financialfilings.com/companies/pt-solusi-sinergi-digital-tbk/financials/",
  "AWAN": "https://financialfilings.com/companies/pt-era-digital-media-tbk/",
  "JATI": "https://financialfilings.com/companies/pt-informasi-teknologi-indonesia-tbk/",
  "GLVA": "https://financialfilings.com/companies/pt-galva-technologies-tbk/",
  "DMMX": "https://financialfilings.com/companies/pt-digital-mediatama-maxima-tbk/",
  "PTSN": "https://financialfilings.com/companies/sat-nusapersada-tbk/",
  "KIOS": "https://financialfilings.com/companies/pt-kioson-komersial-indonesia-tbk/",
  "HDIT": "https://financialfilings.com/companies/pt-hensel-davest-indonesia-tbk/financials/",
  "MENN": "https://financialfilings.com/companies/pt-menn-teknologi-indonesia-tbk/",
  "LUCK": "https://financialfilings.com/companies/pt-sentral-mitra-informatika-tbk/financials/",
  "IRSX": "https://financialfilings.com/companies/pt-folago-global-nusantara-tbk/",
  "WIRG": "https://financialfilings.com/companies/pt-wir-asia-tbk/",
  "MPIX": "https://financialfilings.com/filings/pt-mitra-pedagang-indonesia-tbk/annual-report/2026/57423296/",
  "TOSK": "https://financialfilings.com/filings/pt-topindo-solusi-komunika-tbk/annual-report/2026/57424697/",
  "MCAS": "https://financialfilings.com/companies/pt-m-cash-integrasi-tbk/",
  "NINE": "https://financialfilings.com/filings/pt-techno9-indonesia-tbk/annual-report/2026/49394314/",
  "TFAS": "https://financialfilings.com/filings/pt-telefast-indonesia-tbk/annual-report/2026/57424576/",
  "TRON": "https://financialfilings.com/filings/pt-teknologi-karya-digital-nusa-tbk/annual-report/2026/57424740/",
  "AREA": "https://financialfilings.com/filings/pt-dunia-virtual-online-tbk/annual-report/2026/57425555/",
  "UVCR": "https://financialfilings.com/filings/pt-trimegah-karya-pratama-tbk/annual-report/2026/57435581/",
  "ZYRX": "https://financialfilings.com/filings/pt-zyrexindo-mandiri-buana-tbk/annual-report/2026/59747800/",
  "RUNS": "https://financialfilings.com/filings/pt-global-sukses-solusi-tbk/annual-report/2026/49392071/",
  "DIVA": "https://financialfilings.com/filings/pt-distribusi-voucher-nusantara-tbk/annual-report/2026/57427904/",
  "ENVY": "https://financialfilings.com/filings/pt-envy-technologies-indonesia-tbk/annual-report/2025/57451835/",
  "CASH": "https://financialfilings.com/filings/pt-cashlez-worldwide-indonesia-tbk/annual-report/2026/59404343/",
  "NFCX": "https://financialfilings.com/filings/pt-nfc-indonesia-tbk/annual-report/2026/57431850/",
  "KREN": "https://financialfilings.com/filings/pt-quantum-clovera-investama-tbk/annual-report/2026/57430199/",
  "BIRD": "https://financialfilings.com/companies/pt-blue-bird-tbk/financials/",
  "CMPP": "https://financialfilings.com/filings/pt-airasia-indonesia-tbk/annual-report/2026/57427551/",
  "CMNP": "https://financialfilings.com/filings/citra-marga-nusaphala-persada-tbk/annual-report/2026/57427540/",
  "WEHA": "https://financialfilings.com/companies/pt-weha-transportasi-indonesia-tbk/financials/",
  "HAIS": "https://financialfilings.com/companies/pt-hasnur-internasional-shipping-tbk/financials/",
  "JAYA": "https://financialfilings.com/companies/pt-armada-berjaya-trans-tbk/financials/",
  "LRNA": "https://financialfilings.com/companies/pt-eka-sari-lorena-transport-tbk/financials/",
  "BLTA": "https://financialfilings.com/filings/berlian-laju-tanker-tbk/annual-report/2026/57426633/",
  "GTRA": "https://financialfilings.com/filings/pt-grahaprima-suksesmandiri-tbk/annual-report/2026/57422220/",
  "NELY": "https://financialfilings.com/filings/pelayaran-nelly-dwi-putri-tbk/annual-report/2026/57423469/",
  "PJHB": "https://financialfilings.com/filings/pt-pelayaran-jaya-hidup-baru-tbk/annual-report/2026/57423714/",
  "SMDR": "https://financialfilings.com/filings/samudera-indonesia-tbk/annual-report/2026/57434447/",
  "TMAS": "https://financialfilings.com/filings/pt-temas-tbk/annual-report/2026/57435207/",
  "AKSI": "https://financialfilings.com/filings/pt-mineral-sumberdaya-mandiri-tbk/annual-report/2026/57425322/",
  "BLOG": "https://financialfilings.com/filings/pt-trimitra-trans-persada-tbk/annual-report/2026/57426624/",
  "BPTR": "https://financialfilings.com/filings/pt-batavia-prosperindo-trans-tbk/annual-report/2026/57426945/",
  "ELPI": "https://financialfilings.com/filings/pt-pelayaran-nasional-ekalya-purnamasari-tbk/annual-report/2026/57428209/",
  "HELI": "https://financialfilings.com/filings/pt-jaya-trishindo-tbk/annual-report/2026/57429088/",
  "KJEN": "https://financialfilings.com/filings/pt-krida-jaringan-nusantara-tbk/annual-report/2026/57430046/",
  "KLAS": "https://financialfilings.com/filings/pt-pelayaran-kurnia-lautan-semesta-tbk/annual-report/2026/57430070/",
  "LOPI": "https://financialfilings.com/filings/pt-logisticsplus-international-tbk/annual-report/2026/57430371/",
  "MIRA": "https://financialfilings.com/filings/mitra-international-resources-tbk/annual-report/2026/57431041/",
  "MITI": "https://financialfilings.com/filings/mitra-investindo-tbk/annual-report/2026/57431092/",
  "MPXL": "https://financialfilings.com/filings/pt-mpx-logistics-international-tbk/annual-report/2026/57431428/",
  "PPGL": "https://financialfilings.com/filings/pt-prima-globalindo-logistik-tbk/annual-report/2026/57423817/",
  "PURA": "https://financialfilings.com/filings/pt-putra-rajawali-kencana-tbk/annual-report/2026/57433677/",
  "RCCC": "https://financialfilings.com/filings/pt-utama-radar-cahaya-tbk/annual-report/2026/57433821/",
  "SAPX": "https://financialfilings.com/filings/pt-satria-antaran-prima-tbk/annual-report/2026/57434106/",
  "SDMU": "https://financialfilings.com/filings/sidomulyo-selaras-tbk/annual-report/2026/57434173/",
  "TAXI": "https://financialfilings.com/filings/express-transindo-utama-tbk/annual-report/2026/49376599/",
  "TNCA": "https://financialfilings.com/filings/pt-trimuda-nuansa-citra-tbk/annual-report/2026/57435226/",
  "TRUK": "https://financialfilings.com/filings/pt-guna-timur-raya-tbk/annual-report/2026/57435400/"
};
const issuerDirectory = "https://financialfilings.com/companies/countries/indonesia/";
const knownGroups = new Map([["BRPT","prajogo-pangestu"],["TPIA","prajogo-pangestu"],["BREN","prajogo-pangestu"],["CUAN","prajogo-pangestu"],["PTRO","prajogo-pangestu"],["CDIA","prajogo-pangestu"],["BNBR","bakrie"],["BUMI","bakrie"],["BRMS","bakrie"],["ENRG","bakrie"],["UNSP","bakrie"],["VKTR","bakrie"],["VIVA","bakrie"],["MDIA","bakrie"],["ALII","bakrie"],["JGLE","bakrie"],["ELTY","bakrie"],["DEWA","bakrie"],["BTEL","bakrie"],["JARR","haji-isam"],["PGUN","haji-isam"],["TEBE","haji-isam"],["PACK","haji-isam"],["BYAN","haji-isam"],["RANS","haji-isam"]]);
const reportTickers = new Set([...knownGroups.keys(), ...links.keys(), ...Object.keys(financialFilings)]);
const reports = new Map();
let visibleReports = [];
const money = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 4});
const epsNumber = new Intl.NumberFormat("id-ID", {maximumFractionDigits: 7});
const month = new Intl.DateTimeFormat("id-ID", {month: "short", year: "numeric", timeZone: "UTC"});
const metricGroups = [
  ["Laba rugi", ["Pendapatan", "Laba kotor", "Margin laba kotor (%)", "Laba konsolidasi", "Laba pemilik entitas induk", "Laba kepentingan nonpengendali", "EPS dasar (per saham)"]],
  ["Neraca", ["Total aset", "Total liabilitas", "Ekuitas saham biasa", "Total ekuitas", "Kas dan setara kas", "Utang berbunga", "Utang bersih"]],
  ["Arus kas", ["Arus kas operasi", "Belanja modal", "Arus kas investasi", "Arus kas pendanaan", "Arus kas bebas (FCF)"]]
];
const annualRequests = new Map();

function createFinancialLink(href, name) {
  const link = document.createElement("a");
  link.href = href;
  link.textContent = name;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  return link;
}

function addTextCell(row, tag, text) {
  const cell = document.createElement(tag);
  cell.textContent = text;
  row.append(cell);
  return cell;
}

function createAnnualHighlight(record) {
  const rows = [[4, "Laba bersih"], [6, "EPS"], [14, "Arus kas operasi"]];
  const hasData = [0, 1, 2].map(i => Object.values(record.data).some(row => Number.isFinite(row[i])));
  const latest = hasData.indexOf(true);
  if (latest === -1) return null;
  const previous = latest + 1;
  const currencies = record.currencies ?? Array(3).fill(record.unit.split(" ")[0]);
  const comparable = hasData[previous] && record.periods?.[latest] && record.periods?.[previous] &&
    record.periods[latest].slice(0, 2) === record.periods[previous].slice(0, 2) &&
    currencies[latest] === currencies[previous] && record.bases?.[latest] &&
    record.bases[latest] === record.bases[previous] &&
    !record.note?.startsWith("Perubahan tahunan tidak ditampilkan");
  const bar = document.createElement("div");
  bar.className = "annual-highlight";
  let hasComparison = false;
  for (const [key, label] of rows) {
    const value = record.data[key]?.[latest];
    if (!Number.isFinite(value)) continue;
    const prior = record.data[key]?.[previous];
    const item = document.createElement("span");
    item.textContent = label + " " + (key === 6 ? epsNumber : money).format(value) + (key === 6 ? " " + currencies[latest] : "");
    if (comparable && !record.yoyExclusions?.[key]?.includes(latest) && Number.isFinite(prior) && prior !== value) {
      const change = document.createElement("strong");
      if (prior < 0 && value > 0) change.textContent = "berbalik positif ▲";
      else if (prior > 0 && value < 0) change.textContent = "berbalik negatif ▼";
      else if (prior !== 0) {
        const percent = Number(((value - prior) / Math.abs(prior) * 100).toFixed(2));
        if (percent !== 0) change.textContent = (percent > 0 ? "+" : "") + money.format(percent) + (percent > 0 ? "% ▲" : "% ▼");
      }
      if (change.textContent) {
        hasComparison = true;
        change.className = value > prior ? "annual-up" : "annual-down";
        item.append(" ", change);
      }
    }
    bar.append(item);
  }
  if (!bar.childElementCount) return null;
  const caption = document.createElement("span");
  caption.className = "annual-highlight-period";
  caption.textContent = "Laporan tahunan FY" + (2025 - latest) + (hasComparison ? " vs FY" + (2025 - previous) : "");
  bar.prepend(caption);
  return bar;
}

function createAnnualTable(record, titleId) {
  const container = document.createElement("div");
  container.className = "annual-scroll";
  container.tabIndex = 0;
  container.setAttribute("role", "region");
  container.setAttribute("aria-labelledby", titleId);
  const table = document.createElement("table");
  table.className = "qtable annual-table";
  container.append(table);
  const header = table.createTHead().insertRow();
  addTextCell(header, "th", "Metrik").scope = "col";
  const currencies = record.currencies ?? Array(3).fill(record.unit?.split(" ")[0]);
  for (const [index, year] of [2025, 2024, 2023].entries()) {
    const heading = addTextCell(header, "th", "FY" + year);
    heading.scope = "col";
    heading.className = "num";
    const period = record.periods?.[index];
    const date = period && new Date(period.slice(3) + "-" + period.slice(0, 2) + "-01T00:00:00Z");
    const caption = document.createElement("small");
    caption.textContent = [date && month.format(date), currencies[index]].filter(Boolean).join(" · ");
    if (caption.textContent) heading.append(caption);
  }
  let metric = 0;
  for (const [label, metrics] of metricGroups) {
    const body = table.createTBody();
    let shown = 0;
    const groupHeading = body.insertRow();
    groupHeading.className = "annual-group";
    const groupLabel = addTextCell(groupHeading, "th", label);
    groupLabel.scope = "rowgroup";
    groupLabel.colSpan = 4;
    for (const name of metrics) {
      const index = metric++;
      const values = record.data[index] ?? [];
      if (!values.some(Number.isFinite)) continue;
      shown++;
      const row = body.insertRow();
      const label = index === 9 && record.equityScope === "parent" ? "Ekuitas pemilik entitas induk" : name;
      addTextCell(row, "th", label).scope = "row";
      for (let i = 0; i < 3; i++) {
        const value = values[i];
        const previous = values[i + 1];
        const cell = addTextCell(row, "td", Number.isFinite(value) ? (index === 6 ? epsNumber : money).format(value) : "");
        cell.className = "num";
        if (record.yoyExclusions?.[index]?.includes(i) || record.note?.startsWith("Perubahan tahunan tidak ditampilkan") || !Number.isFinite(value) || !Number.isFinite(previous) || value === previous ||
            !record.periods?.[i] || !record.periods?.[i + 1] || record.periods[i].slice(0, 2) !== record.periods[i + 1].slice(0, 2) ||
            currencies[i] !== currencies[i + 1] || !record.bases?.[i] || record.bases[i] !== record.bases[i + 1]) continue;
        const delta = document.createElement("small");
        delta.className = value > previous ? "annual-up" : "annual-down";
        const isMargin = index === 2;
        if (!isMargin && previous < 0 && value > 0) delta.textContent = "berbalik positif ▲";
        else if (!isMargin && previous > 0 && value < 0) delta.textContent = "berbalik negatif ▼";
        else if (isMargin || previous !== 0) {
          const change = isMargin ? value - previous : (value - previous) / Math.abs(previous) * 100;
          const rounded = Number(change.toFixed(2));
          if (!rounded) continue;
          delta.textContent = (rounded > 0 ? "+" : "") + money.format(rounded) +
            (isMargin ? " pp" : "%") + (rounded > 0 ? " ▲" : " ▼");
        } else continue;
        cell.append(delta);
      }
    }
    if (!shown) body.remove();
  }
  for (const [label, values] of [["Basis laporan", record.bases], ["Rilis laporan", record.release]]) {
    if (!values?.some(Boolean)) continue;
    const row = (table.tFoot ?? table.createTFoot()).insertRow();
    addTextCell(row, "th", label).scope = "row";
    for (const value of values) addTextCell(row, "td", value ?? "").className = "num";
  }
  return container;
}

function createAnnualReport(ticker) {
  const card = document.createElement("article");
  card.className = "card fundamental-annual";
  card.dataset.fundamentalTicker = ticker;
  card.dataset.fundamentalGroup = knownGroups.get(ticker) ?? "";
  card.innerHTML = '<header class="card-head"><h2 class="label"></h2></header><div class="card-body"><p></p><div data-annual-table></div><footer class="annual-sources"></footer></div>';
  const title = card.querySelector("h2");
  title.id = "fundamental-" + ticker.toLowerCase() + "-title";
  title.textContent = ticker + " · Laporan tahunan";
  card.setAttribute("aria-labelledby", title.id);
  const url = financialFilings[ticker];
  card.querySelector(".annual-sources").append(createFinancialLink(url ?? issuerDirectory,
    url ? "FinancialFilings ↗" : "Direktori FinancialFilings ↗"));
  appendMembershipSources(card, links.get(ticker));
  return card;
}

function loadAnnualReport(card) {
  const ticker = card.dataset.fundamentalTicker;
  if (!Object.hasOwn(financialFilings, ticker)) {
    populate(card);
    return;
  }
  if (annualRequests.has(ticker)) return;
  card.querySelector('.card-body > p').textContent = 'Memuat laporan FinancialFilings…';
  const request = fetch(new URL('./fundamental-data/' + encodeURIComponent(ticker) + '.json', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Annual report unavailable');
      return response.json();
    })
    .then(payload => {
      if (payload.schema !== 1 || payload.ticker !== ticker || !payload.report?.data || typeof payload.report.unit !== 'string')
        throw new Error('Invalid annual report');
      populate(card, payload.report);
    })
    .catch(() => {
      annualRequests.delete(ticker);
      card.querySelector('.card-body > p').textContent = 'Gagal memuat data FinancialFilings. Pilih ulang ticker atau grup untuk mencoba lagi.';
    });
  annualRequests.set(ticker, request);
}

function populate(card, record) {
  const info = card.querySelector(".card-body > p");
  const holder = card.querySelector("[data-annual-table]");
  holder.replaceChildren();
  const ticker = card.dataset.fundamentalTicker;
  if (!record) {
    if (ticker === "RANS") {
      info.textContent = "RANS tercatat pada 10 Juli 2026. Riwayat FY2023–FY2025 belum ditemukan di FinancialFilings. ";
      info.append(createFinancialLink("https://www.e-ipo.co.id/id/ipo/354/rans-pt-rans-entertainmen-indonesia-tbk", "e-IPO ↗"));
    } else {
      info.textContent = "Laporan FY2023–FY2025 belum terverifikasi.";
    }
    return;
  }
  const scale = {billions: "miliar", millions: "juta", thousands: "ribu"};
  info.textContent = "FY2023–FY2025 · " + scale[record.unit.split(" ")[1]] +
    ", kecuali EPS dan persentase.";
  const highlight = createAnnualHighlight(record);
  if (highlight) holder.append(highlight);
  holder.append(createAnnualTable(record, card.querySelector("h2").id));
  if (record.note) {
    const note = document.createElement("p");
    note.className = "annual-note";
    note.textContent = record.note;
    if (ticker === "SMGR") {
      note.append(" ", createFinancialLink("https://financialfilings.com/filings/semen-indonesia-persero-tbk/annual-report/2025/57463434/", "Laporan FY2024 dan pembanding FY2023 ↗"));
    }
    holder.append(note);
  }
}

function appendMembershipSources(card, memberships) {
  if (!memberships) return;
  const note = document.createElement("div");
  note.className = "annual-note";
  for (const {name,source,affiliate} of memberships) {
    const a = document.createElement("a");
    a.href = sources[source][1];
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Pemetaan grup: " + name + (affiliate ? " (afiliasi)" : "") + " · " + sources[source][0] + " ↗";
    note.append(a, document.createElement("br"));
  }
  card.querySelector(".annual-sources").append(note);
}
const tickerOptions = Array.from(reportTickers, (ticker) => {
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
  const selectedTickers = ticker
    ? (reportTickers.has(ticker) ? [ticker] : [])
    : group
      ? [...reportTickers].filter(code => knownGroups.get(code) === group ||
        links.get(code)?.some(item => item.name === group))
      : [];

  for (const card of visibleReports) card.remove();
  visibleReports = selectedTickers.map(code => {
    let card = reports.get(code);
    if (!card) {
      card = createAnnualReport(code);
      reports.set(code, card);
    }
    loadAnnualReport(card);
    return card;
  });
  section.append(...visibleReports);

  status.hidden = visibleReports.length > 0;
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
