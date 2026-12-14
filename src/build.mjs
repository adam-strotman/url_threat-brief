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
.nav-inner { flex-wrap: wrap; }
.suite-nav{display:flex;align-items:center;gap:4px;background:var(--surface-hover,#f1f5f9);border:1px solid var(--border,#e2e8f0);padding:3px;border-radius:999px}.suite-link{text-decoration:none;color:var(--text-muted,#475569);font-size:.82rem;font-weight:600;padding:5px 12px;border-radius:999px;transition:background .15s,color .15s}.suite-link:hover{color:var(--text,#0f172a)}.suite-link.active{background:var(--surface,#fff);color:var(--primary,#2563eb);box-shadow:0 1px 2px rgba(15,23,42,.08)}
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

.playbook-list { margin: 0; padding-left: 24px; list-style-position: outside; }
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


.verdict-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.engine-chip { font-size: 0.72rem; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: var(--surface); border: 1px solid var(--border); color: var(--text-muted); }

.summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
.summary-box { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; }
.summary-lbl { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); margin-bottom: 4px; }
.summary-val { font-size: 0.92rem; font-weight: 700; color: var(--text); }

.insight-card { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 16px; margin-bottom: 16px; }
.insight-title { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--primary); margin-bottom: 4px; }
.insight-card p { margin: 0; font-size: 0.92rem; color: var(--text); }

.step-list { display: flex; flex-direction: column; gap: 8px; margin-bottom: 18px; }
.step-card { display: flex; align-items: flex-start; gap: 12px; background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; font-size: 0.89rem; }
.step-num { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; background: var(--primary-soft); color: var(--primary); font-size: 0.76rem; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; margin-top: 1px; }

details.tech-drawer { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 12px 14px; margin-bottom: 10px; }
details.tech-drawer summary { cursor: pointer; font-weight: 600; font-size: 0.88rem; color: var(--text); }
.drawer-body { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border); }

@media print {
  .navbar, .no-print { display: none !important; }
  .workspace { grid-template-columns: 1fr; }
  body { background: #fff; color: #000; }
}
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
      <nav class="suite-nav" aria-label="Security Suite">
        <a href="https://stack-threat-digest.pages.dev" class="suite-link">ThreatDigest</a>
        <a href="https://url-threat-brief.pages.dev" class="suite-link active">ThreatBrief</a>
        <a href="https://agent-gate-d7o.pages.dev" class="suite-link">AgentGate</a>
      </nav>
      <div class="nav-actions">
        <button id="copySlackBtn" type="button" class="btn-ghost" disabled>Copy Slack Update</button>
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
fs.copyFileSync(path.resolve("src/app.js"), path.join(distDir, "app.js"));
fs.writeFileSync(path.join(distDir, "index.html"), indexHtml, "utf8");
console.log("Build complete: dist/ generated with strict CSP, SSVC scoring, and v2 UI.");
