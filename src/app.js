import {
  escapeHtml,
  isSafePublicUrl,
  extractCves,
  extractCwes,
  mapMitreTechniques,
  translateCwes,
  parseCvssVector,
  scoreCveUrgency,
  buildHuntingChecklist,
  evaluateStackImpact,
  buildSlackSummary,
  buildMarkdownBrief
} from "./analyzer.mjs";

const STACK_KEY = "threat_brief_selected_stack_v2";
const CUSTOM_KEY = "threat_brief_custom_pills_v2";
const THEME_KEY = "threat_brief_theme_v2";

const DEFAULT_PILLS = [
  "Windows", ".NET", "Linux", "macOS", "Chrome", "Microsoft", "Fortinet",
  "Palo Alto", "Cisco", "Okta", "VMware", "Ivanti", "Docker",
  "Kubernetes", "AWS", "Nginx", "Apache"
];

const KEV_URLS = [
  "https://raw.githubusercontent.com/cisagov/kev-data/develop/known_exploited_vulnerabilities.json",
  "https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json"
];
const EPSS_API = "https://api.first.org/data/v1/epss";
const CVE_ORG_API = "https://cveawg.mitre.org/api/cve/";
const GITHUB_POC_API = "https://api.github.com/search/repositories?sort=stars&per_page=3&q=";

const SAMPLE_ADVISORY = `CISA has added CVE-2024-21762 (Fortinet FortiOS) and CVE-2024-3400 (Palo Alto Networks PAN-OS) to the Known Exploited Vulnerabilities catalog.
CVE-2024-21762 is an out-of-bounds write vulnerability (CWE-787) in Fortinet FortiOS SSL-VPN that allows unauthenticated remote attackers to execute arbitrary code via crafted HTTP requests.
CVE-2024-3400 is an OS command injection vulnerability (CWE-78) in PAN-OS GlobalProtect that allows unauthenticated remote code execution with root privileges. Defenders should patch immediately and restrict management interfaces.`;

let selectedTools = new Set();
let allPills = [];
let cachedKevMap = null;
let latestMarkdown = "";
let latestSlack = "";
let latestRun = null;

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
    ? `${selectedTools.size} selected`
    : "None selected";

  bar.innerHTML = allPills.map((tool) => {
    const active = selectedTools.has(tool) ? " active" : "";
    return `<button type="button" class="pill-btn${active}" data-tool="${escapeHtml(tool)}">${escapeHtml(tool)}</button>`;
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

    const versions = (affected.versions || [])
      .slice(0, 4)
      .map((v) => {
        const range = v.lessThan
          ? `${v.version || "*"} to < ${v.lessThan}`
          : v.lessThanOrEqual
          ? `${v.version || "*"} to <= ${v.lessThanOrEqual}`
          : v.version || "unspecified";
        return `${range} (${v.status || "affected"})`;
      });

    const cwes = (cna.problemTypes || [])
      .flatMap((pt) => pt.descriptions || [])
      .map((d) => d.cweId)
      .filter(Boolean);

    const refs = (cna.references || [])
      .map((r) => r.url)
      .filter((u) => /^https?:\/\//i.test(u))
      .slice(0, 3);

    let cvss = null;
    let cvssVector = "";
    for (const m of cna.metrics || []) {
      const obj = m.cvssV4_0 || m.cvssV3_1 || m.cvssV3_0;
      if (obj?.baseScore) {
        cvss = obj.baseScore;
        cvssVector = obj.vectorString || "";
        break;
      }
    }
    return { desc, vendor, product, versions, cwes, refs, cvss, cvssVector };
  } catch {
    return null;
  }
}

async function fetchGithubPocs(cveId) {
  try {
    const resp = await fetch(GITHUB_POC_API + encodeURIComponent(cveId));
    if (!resp.ok) return { count: 0, repos: [] };
    const data = await resp.json();
    const repos = (data.items || []).slice(0, 3).map((r) => ({
      name: r.full_name,
      url: r.html_url,
      stars: r.stargazers_count || 0
    }));
    return { count: Number(data.total_count || 0), repos };
  } catch {
    return { count: 0, repos: [] };
  }
}

async function fetchAiAnalysis({ text, cves, stack }) {
  try {
    const resp = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, cves, stack })
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    return data?.aiAvailable ? data.analysis : null;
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
    aiAnalysis: latestRun.aiAnalysis,
    enrichedCves: latestRun.enrichedCves,
    cwes: latestRun.cwes,
    mitre: latestRun.mitre,
    hunting: latestRun.hunting
  });
  latestSlack = buildSlackSummary({ stackImpact, enrichedCves: latestRun.enrichedCves });
  latestMarkdown = buildMarkdownBrief({
    sourceUrl: latestRun.sourceInput,
    stackImpact,
    enrichedCves: latestRun.enrichedCves,
    cwes: latestRun.cwes,
    mitre: latestRun.mitre,
    hunting: latestRun.hunting
  });
}

function renderBrief({ stackImpact, aiAnalysis, enrichedCves, cwes, mitre, hunting }) {
  const out = document.getElementById("resultsContainer");
  const topCve = enrichedCves[0];
  const anyKev = enrichedCves.some((c) => c.inKev);
  const totalPocs = enrichedCves.reduce((acc, c) => acc + (c.pocCount || 0), 0);

  // Merge AI association verdict with local ecosystem verdict
  const isImpacted = aiAnalysis ? aiAnalysis.impacted : stackImpact.isDirectHit;
  const bannerLevel = !stackImpact.hasStackConfigured
    ? "neutral"
    : isImpacted
    ? (topCve?.urgency?.level === "critical" ? "critical" : "high")
    : "safe";

  const matchedLabel = aiAnalysis?.associatedTools?.length
    ? aiAnalysis.associatedTools.join(", ")
    : stackImpact.matchedTools.join(", ");

  const headline = !stackImpact.hasStackConfigured
    ? "Select your tools above to check your exposure"
    : isImpacted
    ? `Action Needed — Impacts ${matchedLabel || "Your Selected Stack"}`
    : "Low Exposure — No Direct Overlap With Your Selected Stack";

  const bottomLine = aiAnalysis?.bottomLine
    || (topCve?.shortDescription
      ? `${topCve.vendorProject} ${topCve.product}: ${topCve.shortDescription}`
      : "Review the extracted advisory details and recommended patch steps below.");

  const whyItMatters = aiAnalysis?.whyItMatters
    || (topCve?.urgency?.reason
      ? `Flagged because of: ${topCve.urgency.reason}. ${anyKev ? "Attackers are actively exploiting this flaw in the wild." : "Check affected versions and schedule updates."}`
      : "Verify whether any exposed systems or third-party services run the affected software.");

  const steps = aiAnalysis?.immediateSteps?.length ? aiAnalysis.immediateSteps : stackImpact.playbook;
  const stepsHtml = steps
    .map((s, idx) => `<div class="step-card"><span class="step-num">${idx + 1}</span><span>${escapeHtml(String(s).replace(/^\d+\.\s*/, ""))}</span></div>`)
    .join("");

  const huntingHtml = hunting.map((h) => `<li>${escapeHtml(h)}</li>`).join("");

  const cveHtml = enrichedCves.length
    ? enrichedCves.map((c) => {
        const epssText = c.epssScore !== null && c.epssScore >= 0.01
          ? `${(c.epssScore * 100).toFixed(1)}% (${Math.round((c.epssPercentile || 0) * 100)}th pct)`
          : "Pending / Calibrating";
        const cvssBadge = c.cvss ? ` <span class="badge">CVSS ${escapeHtml(c.cvss)}</span>` : "";
        const traitsHtml = (c.cvssTraits || [])
          .map((t) => `<span class="sev-pill ${t.tone}">${escapeHtml(t.label)}</span>`)
          .join("");
        const versionsHtml = (c.versions || []).length
          ? `<div class="status-line"><strong>Affected Versions:</strong> ${c.versions.map((v) => escapeHtml(v)).join(" • ")}</div>`
          : "";
        const pocHtml = c.pocCount > 0
          ? `<div class="status-line"><strong>GitHub PoC Radar:</strong> ${c.pocCount} public repo(s) — ${c.pocRepos.map((r) => `<a class="badge link" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.name)} (★${r.stars}) ↗</a>`).join(" ")}</div>`
          : `<div class="status-line"><strong>GitHub PoC Radar:</strong> No public PoC repos indexed yet.</div>`;
        const refsHtml = (c.refs || []).length
          ? `<div class="badge-row" style="margin-top:10px;">${c.refs.map((u, idx) => `<a class="badge link" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Vendor Link ${idx + 1} ↗</a>`).join("")}</div>`
          : "";

        return `<article class="cve-card sev-${c.urgency.level}">
          <div class="badge-row">
            <span class="sev-pill ${c.urgency.level}">${escapeHtml(c.urgency.label)}</span>
            <a class="badge link" href="https://www.cve.org/CVERecord?id=${encodeURIComponent(c.cve)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.cve)} ↗</a>
            ${c.inKev ? '<span class="badge">CISA KEV</span>' : ""}
            ${c.ransomwareUse === "Known" ? '<span class="badge">Ransomware</span>' : ""}
          </div>
          <div><strong>${escapeHtml(c.vendorProject)} — ${escapeHtml(c.product)}</strong>${cvssBadge}</div>
          ${traitsHtml ? `<div class="badge-row" style="margin-top:8px;">${traitsHtml}</div>` : ""}
          ${versionsHtml}
          <div class="status-line">
            <strong>Signal:</strong> ${escapeHtml(c.urgency.reason)} •
            <strong>30-Day EPSS:</strong> ${escapeHtml(epssText)}
            ${c.dueDate ? ` • <strong>Patch Due:</strong> ${escapeHtml(c.dueDate)}` : ""}
          </div>
          ${pocHtml}
          <div class="fix-box"><strong>Recommended Fix:</strong> ${escapeHtml(c.requiredAction)}</div>
          ${refsHtml}
        </article>`;
      }).join("")
    : '<p class="status-line">No explicit CVE identifiers detected.</p>';

  const cweHtml = cwes.length
    ? cwes.map((w) => `<div class="cwe-item"><strong>${escapeHtml(w.id)} — ${escapeHtml(w.title)}:</strong> ${escapeHtml(w.plain)}</div>`).join("")
    : '<p class="status-line">No CWE root-cause IDs found.</p>';

  const mitreHtml = mitre.length
    ? mitre.map((m) => `<a class="badge link" href="${escapeHtml(m.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.id)}: ${escapeHtml(m.name)} ↗</a>`).join(" ")
    : '<p class="status-line">No MITRE ATT&amp;CK patterns matched.</p>';

  out.innerHTML = `
    <div class="verdict-banner ${bannerLevel}">
      <div class="verdict-top">
        <span>${escapeHtml(headline)}</span>
        <span class="engine-chip">${aiAnalysis ? "AI Association Analysis" : "Ecosystem Analysis"}</span>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-box">
        <div class="summary-lbl">Urgency</div>
        <div class="summary-val">${escapeHtml(topCve ? topCve.urgency.label : "REVIEW")}</div>
      </div>
      <div class="summary-box">
        <div class="summary-lbl">Stack Impact</div>
        <div class="summary-val">${!stackImpact.hasStackConfigured ? "Not Set" : isImpacted ? "Impacted" : "No Overlap"}</div>
      </div>
      <div class="summary-box">
        <div class="summary-lbl">Exploit Activity</div>
        <div class="summary-val">${anyKev ? "Active (CISA KEV)" : totalPocs > 0 ? `${totalPocs} Public PoC(s)` : "No Active Exploit"}</div>
      </div>
    </div>

    <div class="insight-card">
      <div class="insight-title">The Bottom Line</div>
      <p>${escapeHtml(bottomLine)}</p>
      <div class="insight-title" style="margin-top:12px;">Why It Matters</div>
      <p>${escapeHtml(whyItMatters)}</p>
    </div>

    <h3 class="section-heading">What You Should Do Next</h3>
    <div class="step-list">${stepsHtml}</div>

    <details class="tech-drawer" open>
      <summary>Verified CVE Intelligence &amp; Exploit Radar (${enrichedCves.length})</summary>
      <div class="drawer-body">${cveHtml}</div>
    </details>

    <details class="tech-drawer">
      <summary>Detection &amp; Log Hunting Checklist</summary>
      <div class="drawer-body"><ul class="playbook-list">${huntingHtml}</ul></div>
    </details>

    <details class="tech-drawer">
      <summary>Root Cause (CWE) &amp; MITRE ATT&amp;CK Mapping</summary>
      <div class="drawer-body">
        ${cweHtml}
        <div class="badge-row" style="margin-top:10px;">${mitreHtml}</div>
      </div>
    </details>
  `;
}

function init() {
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
  const copyMdBtn = document.getElementById("copyMdBtn");
  const copySlackBtn = document.getElementById("copySlackBtn");
  const printBtn = document.getElementById("printBtn");

  document.getElementById("loadSampleBtn").addEventListener("click", () => {
    urlInput.value = "";
    textInput.value = SAMPLE_ADVISORY;
    statusEl.className = "status-line";
    statusEl.textContent = "Loaded sample advisory. Click Analyze & Build Patch Plan.";
  });

  copyMdBtn.addEventListener("click", async () => {
    if (!latestMarkdown) return;
    await navigator.clipboard.writeText(latestMarkdown);
    showToast("Copied full Markdown brief");
  });

  copySlackBtn.addEventListener("click", async () => {
    if (!latestSlack) return;
    await navigator.clipboard.writeText(latestSlack);
    showToast("Copied Slack/Teams executive update");
  });

  printBtn.addEventListener("click", () => window.print());

  document.getElementById("analyzeBtn").addEventListener("click", async () => {
    try {
      statusEl.className = "status-line";
      statusEl.textContent = "Analyzing advisory, verifying CVEs, and evaluating stack associations...";
      let rawText = textInput.value.trim();
      const rawUrl = urlInput.value.trim();

      if (rawUrl) {
        const directCves = extractCves(rawUrl);
        const isCveOrgUrl = /cve\.org\/CVERecord/i.test(rawUrl);

        if (directCves.length > 0 && (!/^https?:\/\//i.test(rawUrl) || isCveOrgUrl)) {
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
        throw new Error("Paste an advisory or enter a CVE ID / public URL first.");
      }

      const cves = extractCves(rawText);
      const cweIds = extractCwes(rawText);
      const topCves = cves.slice(0, 5);

      const [kevMap, epssMap, cveRecords, pocResults] = await Promise.all([
        loadKevMap(),
        loadEpssMap(cves),
        Promise.all(topCves.map((id) => fetchCveRecord(id))),
        Promise.all(topCves.slice(0, 3).map((id) => fetchGithubPocs(id)))
      ]);
      const cveOrgMap = new Map(topCves.map((id, i) => [id, cveRecords[i]]));
      const pocMap = new Map(topCves.slice(0, 3).map((id, i) => [id, pocResults[i]]));

      let combinedText = rawText;
      const enrichedCves = cves.map((cve) => {
        const kev = kevMap.get(cve);
        const epss = epssMap.get(cve);
        const org = cveOrgMap.get(cve);
        const poc = pocMap.get(cve) || { count: 0, repos: [] };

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
          versions: org?.versions || [],
          refs: org?.refs || [],
          cvss: org?.cvss || null,
          cvssVector: org?.cvssVector || "",
          cvssTraits: parseCvssVector(org?.cvssVector || ""),
          pocCount: poc.count,
          pocRepos: poc.repos,
          dateAdded: kev?.dateAdded || "",
          dueDate: kev?.dueDate || null,
          requiredAction: kev?.requiredAction || "Review the vendor reference links below and apply the latest security update.",
          ransomwareUse: kev?.knownRansomwareCampaignUse || "Unknown",
          epssScore: epss ? Number(epss.epss) : null,
          epssPercentile: epss ? Number(epss.percentile) : null,
          advisoryContext: (org?.desc || rawText).slice(0, 1500)
        };
        item.urgency = scoreCveUrgency(item);
        return item;
      }).sort((a, b) => b.urgency.tier - a.urgency.tier || (b.epssPercentile || 0) - (a.epssPercentile || 0));

      const aiAnalysis = await fetchAiAnalysis({
        text: combinedText,
        cves: enrichedCves,
        stack: [...selectedTools]
      });

      const finalMitre = mapMitreTechniques(combinedText);
      const hunting = buildHuntingChecklist(enrichedCves, finalMitre);
      const cwes = translateCwes(cweIds);

      latestRun = { sourceInput: rawUrl, combinedText, enrichedCves, cwes, mitre: finalMitre, hunting, aiAnalysis };
      refreshCurrentBrief();

      copyMdBtn.disabled = false;
      copySlackBtn.disabled = false;
      printBtn.disabled = false;
      statusEl.textContent = aiAnalysis
        ? "Analysis complete (AI-verified stack associations)."
        : "Analysis complete (" + enrichedCves.length + " CVE(s) verified).";
    } catch (err) {
      statusEl.className = "status-line err";
      statusEl.textContent = "Error: " + err.message;
    }
  });
}

init();
