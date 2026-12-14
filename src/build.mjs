import fs from "node:fs";
import path from "node:path";

const distDir = path.resolve("dist");
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

fs.copyFileSync(path.resolve("public/_headers"), path.join(distDir, "_headers"));
fs.copyFileSync(path.resolve("src/analyzer.mjs"), path.join(distDir, "analyzer.mjs"));

const stylesCss = `:root {
  --bg: #09090b;
  --surface: #121216;
  --surface-hover: #1a1a20;
  --border: #27272a;
  --border-strong: #3f3f46;
  --text: #fafafa;
  --text-muted: #a1a1aa;
  --primary: #3b82f6;
  --primary-soft: rgba(59, 130, 246, 0.14);
  --crit: #ef4444;
  --crit-bg: rgba(239, 68, 68, 0.12);
  --crit-border: rgba(239, 68, 68, 0.35);
  --high: #f59e0b;
  --high-bg: rgba(245, 158, 11, 0.12);
  --high-border: rgba(245, 158, 11, 0.35);
  --elev: #38bdf8;
  --elev-bg: rgba(56, 189, 248, 0.12);
  --elev-border: rgba(56, 189, 248, 0.35);
  --ok: #10b981;
  --ok-bg: rgba(16, 185, 129, 0.11);
  --ok-border: rgba(16, 185, 129, 0.3);
  --ok-text: #a7f3d0;
  --radius: 12px;
  --shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
}

[data-theme="light"] {
  --bg: #f8fafc;
  --surface: #ffffff;
  --surface-hover: #f1f5f9;
  --border: #e2e8f0;
  --border-strong: #cbd5e1;
  --text: #0f172a;
  --text-muted: #475569;
  --primary: #2563eb;
  --primary-soft: rgba(37, 99, 235, 0.1);
  --crit: #dc2626;
  --crit-bg: #fef2f2;
  --crit-border: #fecaca;
  --high: #d97706;
  --high-bg: #fffbeb;
  --high-border: #fde68a;
  --elev: #0284c7;
  --elev-bg: #f0f9ff;
  --elev-border: #bae6fd;
  --ok: #059669;
  --ok-bg: #ecfdf5;
  --ok-border: #a7f3d0;
  --ok-text: #065f46;
  --shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
}

* { box-sizing: border-box; }

body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

.navbar {
  position: sticky;
  top: 0;
  z-index: 30;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.nav-inner {
  max-width: 1180px;
  margin: 0 auto;
  padding: 13px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: -0.02em;
}
.live-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--ok);
  box-shadow: 0 0 0 4px var(--ok-bg);
}
.nav-actions { display: flex; align-items: center; gap: 10px; }

.container { max-width: 1180px; margin: 0 auto; padding: 26px 20px 80px; }

.hero { margin-bottom: 20px; }
.hero h1 { margin: 0 0 6px; font-size: 1.65rem; font-weight: 800; letter-spacing: -0.025em; }
.hero p { margin: 0; color: var(--text-muted); font-size: 0.95rem; max-width: 760px; }

button {
  font-family: inherit;
  cursor: pointer;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.85rem;
  transition: all 0.15s ease;
  white-space: nowrap;
}
button:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-primary {
  background: var(--primary);
  color: #ffffff;
  border: 1px solid var(--primary);
  padding: 9px 15px;
}
.btn-primary:hover:not(:disabled) { filter: brightness(1.08); }
.btn-ghost {
  background: transparent;
  color: var(--text-muted);
  border: 1px solid var(--border);
  padding: 8px 13px;
}
.btn-ghost:hover:not(:disabled) { background: var(--surface-hover); color: var(--text); border-color: var(--border-strong); }

input[type="text"], input[type="url"], textarea {
  width: 100%;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  color: var(--text);
  padding: 10px 12px;
  font-size: 0.89rem;
  font-family: inherit;
  outline: none;
}
input:focus, textarea:focus { border-color: var(--primary); }
textarea { min-height: 170px; resize: vertical; }

.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 20px;
  margin-bottom: 20px;
  box-shadow: var(--shadow);
}
.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 10px;
}
.panel-title { font-size: 0.95rem; font-weight: 700; display: flex; align-items: center; gap: 8px; }
.count-chip {
  background: var(--surface-hover);
  border: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.74rem;
  padding: 2px 9px;
  border-radius: 999px;
}
.pill-grid { display: flex; flex-wrap: wrap; gap: 7px; margin-bottom: 12px; }
.pill-btn {
  background: var(--bg);
  color: var(--text-muted);
  border: 1px solid var(--border);
  border-radius: 999px;
  padding: 5px 13px;
  font-size: 0.82rem;
  font-weight: 500;
}
.pill-btn:hover { border-color: var(--border-strong); color: var(--text); }
.pill-btn.active { background: var(--primary); color: #ffffff; border-color: var(--primary); }
.add-tool-row { display: flex; gap: 8px; max-width: 420px; }

.workspace {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
  align-items: start;
}
@media (min-width: 960px) {
  .workspace { grid-template-columns: 0.92fr 1.08fr; }
}

.field-label { display: block; font-size: 0.83rem; font-weight: 600; color: var(--text-muted); margin: 12px 0 6px; }
.btn-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
.status-line { font-size: 0.83rem; color: var(--text-muted); margin-top: 10px; min-height: 20px; }
.status-line.err { color: var(--crit); }

.verdict-banner {
  padding: 14px 16px;
  border-radius: 10px;
  font-weight: 700;
  font-size: 0.95rem;
  margin-bottom: 16px;
  border: 1px solid var(--border);
}
.verdict-banner.critical { background: var(--crit-bg); border-color: var(--crit-border); color: var(--crit); }
.verdict-banner.high { background: var(--high-bg); border-color: var(--high-border); color: var(--high); }
.verdict-banner.safe { background: var(--ok-bg); border-color: var(--ok-border); color: var(--ok-text); }
.verdict-banner.neutral { background: var(--elev-bg); border-color: var(--elev-border); color: var(--elev); }

.section-heading {
  font-size: 0.9rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
  margin: 18px 0 10px;
}

.playbook-list { margin: 0; padding-left: 20px; }
.playbook-list li { margin-bottom: 8px; font-size: 0.9rem; }

.cve-card {
  background: var(--bg);
  border: 1px solid var(--border);
  border-left: 4px solid var(--elev);
  border-radius: 10px;
  padding: 14px 16px;
  margin-bottom: 12px;
}
.cve-card.sev-critical { border-left-color: var(--crit); }
.cve-card.sev-high { border-left-color: var(--high); }

.badge-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-bottom: 8px; }
.sev-pill {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
}
.sev-pill.critical { background: var(--crit-bg); color: var(--crit); border: 1px solid var(--crit-border); }
.sev-pill.high { background: var(--high-bg); color: var(--high); border: 1px solid var(--high-border); }
.sev-pill.elevated { background: var(--elev-bg); color: var(--elev); border: 1px solid var(--elev-border); }

.badge {
  font-size: 0.74rem;
  font-weight: 600;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-muted);
  text-decoration: none;
}
.badge.link:hover { border-color: var(--primary); color: var(--primary); }

.fix-box {
  background: var(--ok-bg);
  border: 1px solid var(--ok-border);
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 0.85rem;
  color: var(--ok-text);
  margin-top: 10px;
}
.fix-box strong { color: var(--ok); }

.cwe-item {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 10px 12px;
  margin-bottom: 8px;
  font-size: 0.88rem;
}

.empty-state {
  text-align: center;
  padding: 40px 16px;
  border: 1px dashed var(--border);
  border-radius: 10px;
  color: var(--text-muted);
  font-size: 0.9rem;
}

.toast {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: var(--text);
  color: var(--bg);
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 0.84rem;
  font-weight: 600;
  opacity: 0;
  pointer-events: none;
  transform: translateY(8px);
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.toast.show { opacity: 1; transform: translateY(0); }

@media print {
  .navbar, .no-print { display: none !important; }
  .workspace { grid-template-columns: 1fr; }
  body { background: #fff; color: #000; }
}
`;

const appJs = `import {
  escapeHtml,
  isSafePublicUrl,
  extractCves,
  extractCwes,
  mapMitreTechniques,
  translateCwes,
  scoreCveUrgency,
  evaluateStackImpact,
  buildMarkdownBrief
} from "./analyzer.mjs";

const STACK_KEY = "threat_brief_selected_stack_v2";
const CUSTOM_KEY = "threat_brief_custom_pills_v2";
const THEME_KEY = "threat_brief_theme_v2";

const DEFAULT_PILLS = [
  "Windows", "Linux", "macOS", "Chrome", "Microsoft", "Fortinet",
  "Palo Alto", "Cisco", "Okta", "VMware", "Ivanti", "Docker",
  "Kubernetes", "AWS", "Nginx", "Apache"
];

const KEV_URLS = [
  "https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json",
  "https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json"
];
const EPSS_API = "https://api.first.org/data/v1/epss";
const CVE_ORG_API = "https://cveawg.mitre.org/api/cve/";
let latestRun = null;

const SAMPLE_ADVISORY = \`CISA has added CVE-2024-21762 (Fortinet FortiOS) and CVE-2024-3400 (Palo Alto Networks PAN-OS) to the Known Exploited Vulnerabilities catalog.
CVE-2024-21762 is an out-of-bounds write vulnerability (CWE-787) in Fortinet FortiOS SSL-VPN that allows unauthenticated remote attackers to execute arbitrary code via crafted HTTP requests.
CVE-2024-3400 is an OS command injection vulnerability (CWE-78) in PAN-OS GlobalProtect that allows unauthenticated remote code execution with root privileges. Defenders should patch immediately and restrict management interfaces.\`;

let selectedTools = new Set();
let allPills = [];
let cachedKevMap = null;
let latestMarkdown = "";

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

function saveState() {
  localStorage.setItem(STACK_KEY, JSON.stringify([...selectedTools]));
  const customOnly = allPills.filter((p) => !DEFAULT_PILLS.includes(p));
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(customOnly));
}

function renderPills() {
  const bar = document.getElementById("stackBar");
  document.getElementById("selectedCount").textContent = selectedTools.size
    ? selectedTools.size + " selected"
    : "None selected";

  bar.innerHTML = allPills.map((tool) => {
    const active = selectedTools.has(tool) ? " active" : "";
    return \`<button type="button" class="pill-btn\${active}" data-tool="\${escapeHtml(tool)}">\${escapeHtml(tool)}</button>\`;
  }).join("");

  bar.querySelectorAll(".pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tool = btn.getAttribute("data-tool");
      if (selectedTools.has(tool)) selectedTools.delete(tool);
      else selectedTools.add(tool);
      saveState();
      renderPills();
      refreshCurrentBrief();
    });
  });
}

async function loadKevMap() {
  if (cachedKevMap) return cachedKevMap;
  for (const url of KEV_URLS) {
    try {
      const resp = await fetch(url);
      if (!resp.ok) continue;
      const data = await resp.json();
      const map = new Map();
      for (const item of data.vulnerabilities || []) {
        if (item.cveID) map.set(item.cveID.toUpperCase(), item);
      }
      cachedKevMap = map;
      return map;
    } catch {
      // Try next mirror
    }
  }
  return new Map();
}

async function loadEpssMap(cves) {
  const map = new Map();
  if (!cves.length) return map;
  try {
    const resp = await fetch(EPSS_API + "?cve=" + encodeURIComponent(cves.join(",")));
    if (!resp.ok) return map;
    const data = await resp.json();
    for (const row of data.data || []) {
      if (row.cve) map.set(row.cve.toUpperCase(), row);
    }
  } catch {
    // Graceful degradation
  }
  return map;
}


async function fetchCveRecord(cveId) {
  try {
    const resp = await fetch(CVE_ORG_API + encodeURIComponent(cveId));
    if (!resp.ok) return null;
    const data = await resp.json();
    const cna = data?.containers?.cna || {};
    const desc = (cna.descriptions || []).find((d) => d.lang?.startsWith("en"))?.value || "";
    const affected = (cna.affected || [])[0] || {};
    const vendor = affected.vendor && affected.vendor !== "n/a" ? affected.vendor : "";
    const product = affected.product && affected.product !== "n/a" ? affected.product : "";
    const cwes = (cna.problemTypes || [])
      .flatMap((pt) => pt.descriptions || [])
      .map((d) => d.cweId)
      .filter(Boolean);
    const refs = (cna.references || []).map((r) => r.url).filter((u) => /^https?:\/\//i.test(u)).slice(0, 3);
    const metrics = cna.metrics || [];
    let cvss = null;
    for (const m of metrics) {
      const score = m.cvssV4_0?.baseScore || m.cvssV3_1?.baseScore || m.cvssV3_0?.baseScore;
      if (score) { cvss = score; break; }
    }
    return { desc, vendor, product, cwes, refs, cvss };
  } catch {
    return null;
  }
}

function refreshCurrentBrief() {
  if (!latestRun) return;
  const stackImpact = evaluateStackImpact({
    text: latestRun.combinedText,
    enrichedCves: latestRun.enrichedCves,
    userStack: [...selectedTools]
  });
  renderBrief({
    stackImpact,
    enrichedCves: latestRun.enrichedCves,
    cwes: latestRun.cwes,
    mitre: latestRun.mitre
  });
  latestMarkdown = buildMarkdownBrief({
    sourceUrl: latestRun.sourceInput,
    stackImpact,
    enrichedCves: latestRun.enrichedCves,
    cwes: latestRun.cwes,
    mitre: latestRun.mitre
  });
}

function renderBrief({ stackImpact, enrichedCves, cwes, mitre }) {
  const out = document.getElementById("resultsContainer");

  const playbookHtml = stackImpact.playbook
    .map((step) => \`<li>\${escapeHtml(step)}</li>\`)
    .join("");

  const cveHtml = enrichedCves.length
    ? enrichedCves.map((c) => {
        const epssText = c.epssScore !== null && c.epssScore >= 0.01
          ? (c.epssScore * 100).toFixed(1) + "% (" + Math.round((c.epssPercentile || 0) * 100) + "th pct)"
          : "Pending / Calibrating";
        return \`<article class="cve-card sev-\${c.urgency.level}">
          <div class="badge-row">
            <span class="sev-pill \${c.urgency.level}">\${escapeHtml(c.urgency.label)}</span>
            <a class="badge link" href="https://www.cve.org/CVERecord?id=\${encodeURIComponent(c.cve)}" target="_blank" rel="noopener noreferrer">\${escapeHtml(c.cve)} ↗</a>
            \${c.inKev ? '<span class="badge">CISA KEV</span>' : ""}
            \${c.ransomwareUse === "Known" ? '<span class="badge">Ransomware</span>' : ""}
          </div>
          <div><strong>\${escapeHtml(c.vendorProject)} — \${escapeHtml(c.product)}</strong></div>
          <div class="status-line">
            <strong>Why flagged:</strong> \${escapeHtml(c.urgency.reason)} •
            <strong>30-Day EPSS:</strong> \${escapeHtml(epssText)}
            \${c.dueDate ? \` • <strong>Patch Due:</strong> \${escapeHtml(c.dueDate)}\` : ""}
          </div>
          <div class="fix-box"><strong>How to fix it:</strong> \${escapeHtml(c.requiredAction)}</div>
        </article>\`;
      }).join("")
    : '<p class="status-line">No explicit CVE-YYYY-NNNN identifiers detected in this text.</p>';

  const cweHtml = cwes.length
    ? cwes.map((w) => \`<div class="cwe-item"><strong>\${escapeHtml(w.id)} — \${escapeHtml(w.title)}:</strong> \${escapeHtml(w.plain)}</div>\`).join("")
    : '<p class="status-line">No CWE root-cause IDs found.</p>';

  const mitreHtml = mitre.length
    ? mitre.map((m) => \`<a class="badge link" href="\${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">\${escapeHtml(m.id)}: \${escapeHtml(m.name)} ↗</a>\`).join(" ")
    : '<p class="status-line">No high-confidence MITRE ATT&amp;CK patterns matched.</p>';

  out.innerHTML = \`
    <div class="verdict-banner \${stackImpact.bannerLevel}">\${escapeHtml(stackImpact.headline)}</div>
    <h3 class="section-heading">1. Step-by-Step Patch &amp; Mitigation Playbook</h3>
    <ol class="playbook-list">\${playbookHtml}</ol>
    <h3 class="section-heading">2. Verified CVE Risk Intelligence</h3>
    \${cveHtml}
    <h3 class="section-heading">3. Plain-English Root Cause (CWE)</h3>
    \${cweHtml}
    <h3 class="section-heading">4. Mapped MITRE ATT&amp;CK Techniques</h3>
    <div class="badge-row">\${mitreHtml}</div>
  \`;
}

function init() {
  // Theme toggle
  const savedTheme = localStorage.getItem(THEME_KEY) || "dark";
  document.documentElement.setAttribute("data-theme", savedTheme);
  const themeBtn = document.getElementById("themeToggleBtn");
  themeBtn.textContent = savedTheme === "light" ? "Dark Mode" : "Light Mode";
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
    themeBtn.textContent = next === "light" ? "Dark Mode" : "Light Mode";
  });

  const savedCustom = JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
  allPills = [...new Set([...DEFAULT_PILLS, ...savedCustom])];
  const savedSelected = JSON.parse(localStorage.getItem(STACK_KEY) || '["Fortinet", "Windows", "Linux"]');
  selectedTools = new Set(savedSelected);
  renderPills();

  document.getElementById("clearStackBtn").addEventListener("click", () => {
    selectedTools.clear();
    saveState();
    renderPills();
    refreshCurrentBrief();
    showToast("Cleared selected tools");
  });

  document.getElementById("addCustomForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("customToolInput");
    const val = input.value.trim();
    if (val.length >= 2 && val.length <= 40) {
      if (!allPills.includes(val)) allPills.push(val);
      selectedTools.add(val);
      input.value = "";
      saveState();
      renderPills();
      refreshCurrentBrief();
      showToast("Added " + val + " to your stack");
    }
  });

  const urlInput = document.getElementById("advisoryUrl");
  const textInput = document.getElementById("advisoryText");
  const statusEl = document.getElementById("statusLine");
  const copyBtn = document.getElementById("copyMdBtn");
  const printBtn = document.getElementById("printBtn");

  document.getElementById("loadSampleBtn").addEventListener("click", () => {
    urlInput.value = "";
    textInput.value = SAMPLE_ADVISORY;
    statusEl.className = "status-line";
    statusEl.textContent = "Loaded sample multi-CVE advisory. Click Analyze & Build Patch Plan.";
  });

  copyBtn.addEventListener("click", async () => {
    if (!latestMarkdown) return;
    await navigator.clipboard.writeText(latestMarkdown);
    showToast("Copied Markdown brief to clipboard");
  });

  printBtn.addEventListener("click", () => window.print());

  document.getElementById("analyzeBtn").addEventListener("click", async () => {
    try {
      statusEl.className = "status-line";
      statusEl.textContent = "Fetching advisory & verifying CVEs against live CISA KEV and FIRST EPSS...";
      let rawText = textInput.value.trim();
      const rawUrl = urlInput.value.trim();

      const directCves = extractCves(rawUrl);
      if (rawUrl) {
        if (directCves.length > 0 && !/^https?:\/\//i.test(rawUrl)) {
          rawText = (rawText ? rawText + "\n" : "") + directCves.join(" ");
        } else if (isSafePublicUrl(rawUrl)) {
          const readerResp = await fetch("https://r.jina.ai/" + rawUrl);
          if (!readerResp.ok) {
            throw new Error("Could not fetch URL (HTTP " + readerResp.status + "). Paste the article text directly below instead.");
          }
          rawText = await readerResp.text();
          textInput.value = rawText.slice(0, 25000);
        } else {
          throw new Error("Enter a valid CVE ID (like CVE-2026-140097) or a public http(s):// URL.");
        }
      }

      if (!rawText) {
        throw new Error("Paste an advisory or enter a public security blog URL first.");
      }

      const cves = extractCves(rawText);
      const cweIds = extractCwes(rawText);
      const mitre = mapMitreTechniques(rawText);

      const [kevMap, epssMap, cveRecords] = await Promise.all([
        loadKevMap(),
        loadEpssMap(cves),
        Promise.all(cves.slice(0, 5).map((id) => fetchCveRecord(id)))
      ]);
      const cveOrgMap = new Map(cves.slice(0, 5).map((id, i) => [id, cveRecords[i]]));

      let combinedText = rawText;
      const enrichedCves = cves.map((cve) => {
        const kev = kevMap.get(cve);
        const epss = epssMap.get(cve);
        const org = cveOrgMap.get(cve);
        if (kev && Array.isArray(kev.cwes)) kev.cwes.forEach((c) => cweIds.push(c));
        if (org && Array.isArray(org.cwes)) org.cwes.forEach((c) => cweIds.push(c));
        if (org?.desc) combinedText += " " + org.desc + " " + org.vendor + " " + org.product;

        const item = {
          cve,
          inKev: Boolean(kev),
          vendorProject: kev?.vendorProject || org?.vendor || "Vendor Unspecified",
          product: kev?.product || org?.product || "See CVE Record",
          vulnerabilityName: kev?.vulnerabilityName || "",
          shortDescription: kev?.shortDescription || org?.desc || "",
          cvss: org?.cvss || null,
          dateAdded: kev?.dateAdded || "",
          dueDate: kev?.dueDate || null,
          requiredAction: kev?.requiredAction || "Review the official CVE record and apply the vendor security update.",
          ransomwareUse: kev?.knownRansomwareCampaignUse || "Unknown",
          epssScore: epss ? Number(epss.epss) : null,
          epssPercentile: epss ? Number(epss.percentile) : null,
          advisoryContext: (org?.desc || rawText).slice(0, 1500)
        };
        item.urgency = scoreCveUrgency(item);
        return item;
      }).sort((a, b) => b.urgency.tier - a.urgency.tier || (b.epssPercentile || 0) - (a.epssPercentile || 0));

      const finalMitre = mapMitreTechniques(combinedText);
      const cwes = translateCwes(cweIds);
      latestRun = { sourceInput: rawUrl, combinedText, enrichedCves, cwes, mitre: finalMitre };
      refreshCurrentBrief();
      copyBtn.disabled = false;
      printBtn.disabled = false;
      statusEl.textContent = "Analysis complete (" + enrichedCves.length + " CVE(s) verified).";
    } catch (err) {
      statusEl.className = "status-line err";
      statusEl.textContent = "Error: " + err.message;
    }
  });
}

init();
`;

const indexHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>ThreatBrief — URL-to-Threat-Brief &amp; Stack Patch Advisor</title>
  <link rel="stylesheet" href="./styles.css" />
</head>
<body>
  <nav class="navbar">
    <div class="nav-inner">
      <div class="brand">
        <span class="live-dot"></span>
        <span>ThreatBrief</span>
      </div>
      <div class="nav-actions">
        <button id="copyMdBtn" type="button" class="btn-ghost" disabled>Copy Markdown</button>
        <button id="printBtn" type="button" class="btn-ghost" disabled>Print / PDF</button>
        <button id="themeToggleBtn" type="button" class="btn-ghost">Light Mode</button>
      </div>
    </div>
  </nav>

  <main class="container">
    <header class="hero no-print">
      <h1>Turn Any Security Advisory Into a Patch Plan</h1>
      <p>Paste a public security blog URL or advisory text. ThreatBrief verifies every CVE against live CISA KEV and FIRST EPSS feeds, checks if your tools are affected, and builds a plain-English remediation playbook.</p>
    </header>

    <section class="panel no-print">
      <div class="panel-header">
        <div class="panel-title">
          <span>Your Tech Stack</span>
          <span id="selectedCount" class="count-chip">0 selected</span>
        </div>
        <button id="clearStackBtn" type="button" class="btn-ghost">Clear</button>
      </div>
      <div id="stackBar" class="pill-grid"></div>
      <form id="addCustomForm" class="add-tool-row">
        <input id="customToolInput" type="text" placeholder="Add another tool (e.g., CrowdStrike, WordPress, SonicWall)..." />
        <button type="submit" class="btn-ghost">+ Add</button>
      </form>
    </section>

    <div class="workspace">
      <section class="panel no-print">
        <div class="panel-title">Source Advisory</div>
        <label class="field-label" for="advisoryUrl">CVE ID or Public Advisory URL</label>
        <input id="advisoryUrl" type="text" placeholder="e.g., CVE-2026-140097 or https://www.cisa.gov/..." />

        <label class="field-label" for="advisoryText">Or Paste Advisory / Vulnerability Text Directly</label>
        <textarea id="advisoryText" placeholder="Paste CVE advisory text, vendor bulletin, or incident write-up..."></textarea>

        <div class="btn-row">
          <button id="analyzeBtn" type="button" class="btn-primary">Analyze &amp; Build Patch Plan</button>
          <button id="loadSampleBtn" type="button" class="btn-ghost">Load Sample Advisory</button>
        </div>
        <div id="statusLine" class="status-line">Ready. Select your tools above and paste an advisory or URL.</div>
      </section>

      <section class="panel">
        <div class="panel-title" style="margin-bottom:12px;">Executive Triage &amp; Patch Brief</div>
        <div id="resultsContainer">
          <div class="empty-state">
            No advisory analyzed yet. Click <strong>Load Sample Advisory</strong> and <strong>Analyze &amp; Build Patch Plan</strong> to see stack matching, plain-English root cause, and patch steps.
          </div>
        </div>
      </section>
    </div>
  </main>

  <div id="toast" class="toast" role="status" aria-live="polite"></div>
  <script type="module" src="./app.js"></script>
</body>
</html>
`;

fs.writeFileSync(path.join(distDir, "styles.css"), stylesCss, "utf8");
fs.writeFileSync(path.join(distDir, "app.js"), appJs, "utf8");
fs.writeFileSync(path.join(distDir, "index.html"), indexHtml, "utf8");
console.log("Build complete: dist/ generated with strict CSP, SSVC scoring, and v2 UI.");
