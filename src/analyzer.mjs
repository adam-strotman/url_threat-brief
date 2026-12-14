const CVE_REGEX = /\bCVE-(?:1999|20\d{2})-\d{4,7}\b/gi;
const CWE_REGEX = /\bCWE-\d{1,4}\b/gi;
const CRITICAL_IMPACT_REGEX = /\b(remote code execution|rce|arbitrary code|command injection|authentication bypass|auth bypass|unauthenticated|pre-auth|deserialization|privilege escalation|elevation of privilege|out-of-bounds|use-after-free|buffer overflow|heap overflow|memory corruption|zero-day)\b/i;

const MITRE_RULES = [
  { id: "T1190", name: "Exploit Public-Facing Application", pattern: /\b(rce|remote code execution|unauthenticated|pre-auth|sql injection|command injection|ssrf|path traversal|edge device|vpn|firewall|web server|iis)\b/i },
  { id: "T1078", name: "Valid Accounts / Auth Bypass", pattern: /\b(authentication bypass|auth bypass|default credential|hardcoded credential|session hijack|token theft|mfa bypass|oauth)\b/i },
  { id: "T1059", name: "Command and Scripting Interpreter", pattern: /\b(powershell|bash|cmd\.exe|shell script|arbitrary command|os command|jndi|deserialization)\b/i },
  { id: "T1068", name: "Exploitation for Privilege Escalation", pattern: /\b(privilege escalation|lpe|elevation of privilege|root access|system privileges|kernel flaw)\b/i },
  { id: "T1003", name: "OS Credential Dumping", pattern: /\b(lsass|credential dump|active directory|ntds\.dit|password hash|secret key|private key)\b/i },
  { id: "T1505.003", name: "Server Software Component: Web Shell", pattern: /\b(web shell|webshell|backdoor|persistent implant)\b/i },
  { id: "T1486", name: "Data Encrypted for Impact (Ransomware)", pattern: /\b(ransomware|lockbit|clop|blackcat|alphv|akira|play ransomware|extortion)\b/i }
];

const CWE_GLOSSARY = {
  "CWE-78": { title: "OS Command Injection", plain: "Attacker input is passed directly into a system shell, allowing arbitrary OS commands to run on the server." },
  "CWE-79": { title: "Cross-Site Scripting (XSS)", plain: "Untrusted input executes malicious JavaScript inside a victim's browser session." },
  "CWE-89": { title: "SQL Injection", plain: "Malicious input alters backend database queries, exposing or modifying sensitive records." },
  "CWE-22": { title: "Path Traversal", plain: "Manipulated file paths (../) let attackers read or overwrite restricted files outside the web root." },
  "CWE-287": { title: "Improper Authentication", plain: "Attackers can bypass login checks or impersonate legitimate users without valid credentials." },
  "CWE-306": { title: "Missing Authentication for Critical Function", plain: "Sensitive administrative endpoints are exposed without requiring any login." },
  "CWE-502": { title: "Deserialization of Untrusted Data", plain: "Crafted serialized objects trigger arbitrary code execution when unpacked by the application." },
  "CWE-918": { title: "Server-Side Request Forgery (SSRF)", plain: "The server can be tricked into making internal HTTP requests to cloud metadata or internal services." },
  "CWE-787": { title: "Out-of-bounds Write", plain: "Memory corruption flaw allowing attackers to overwrite adjacent memory and hijack execution." },
  "CWE-125": { title: "Out-of-bounds Read", plain: "The program reads data past the end of a buffer, leaking sensitive memory or crashing the service." },
  "CWE-416": { title: "Use After Free", plain: "Dangling memory pointers allow attackers to corrupt program flow or execute arbitrary code." },
  "CWE-119": { title: "Buffer Overflow / Memory Bounds", plain: "Writing outside allocated memory boundaries allows attackers to crash or take over the process." },
  "CWE-269": { title: "Improper Privilege Management", plain: "A low-privileged user can gain administrator or SYSTEM-level control." },
  "CWE-434": { title: "Unrestricted File Upload", plain: "Attackers can upload executable scripts (like web shells) directly to the server." },
  "CWE-798": { title: "Hard-coded Credentials", plain: "Built-in default passwords or keys allow unauthorized remote access." }
};

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSafePublicUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl).trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.startsWith("10.") ||
      host.startsWith("192.168.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host === "169.254.169.254"
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function extractCves(text) {
  if (!text) return [];
  const matches = String(text).match(CVE_REGEX) || [];
  return [...new Set(matches.map((c) => c.toUpperCase()))].sort();
}

export function extractCwes(text) {
  if (!text) return [];
  const matches = String(text).match(CWE_REGEX) || [];
  return [...new Set(matches.map((c) => c.toUpperCase()))].sort();
}

export function mapMitreTechniques(text) {
  const input = String(text || "");
  if (!input.trim()) return [];
  return MITRE_RULES
    .filter((rule) => rule.pattern.test(input))
    .map(({ id, name }) => ({
      id,
      name,
      url: `https://attack.mitre.org/techniques/${id.replace(".", "/")}/`
    }));
}

export function translateCwes(cwes = []) {
  return [...new Set(cwes.map((c) => String(c).toUpperCase().trim()))].map((id) => {
    const hit = CWE_GLOSSARY[id];
    return hit
      ? { id, title: hit.title, plain: hit.plain }
      : { id, title: "Software Weakness", plain: "Review the vendor advisory for specific root-cause component details." };
  });
}

export function parseCvssVector(vector = "") {
  const v = String(vector || "").toUpperCase();
  if (!v) return [];
  const traits = [];
  if (v.includes("AV:N")) traits.push({ label: "Internet-Facing Attack", tone: "critical" });
  else if (v.includes("AV:A")) traits.push({ label: "Local Network Only", tone: "high" });
  else if (v.includes("AV:L")) traits.push({ label: "Requires Local Access", tone: "elevated" });

  if (v.includes("PR:N")) traits.push({ label: "No Login Required", tone: "critical" });
  else if (v.includes("PR:L")) traits.push({ label: "Low-Priv Account Needed", tone: "high" });
  else if (v.includes("PR:H")) traits.push({ label: "Admin Account Needed", tone: "elevated" });

  if (v.includes("UI:N")) traits.push({ label: "Zero-Click (No User Action)", tone: "critical" });
  else if (v.includes("UI:R") || v.includes("UI:A")) traits.push({ label: "Requires User Interaction", tone: "elevated" });

  if (v.includes("AC:L")) traits.push({ label: "Low Attack Complexity", tone: "high" });
  if (v.includes("C:H/I:H/A:H") || v.includes("VC:H/VI:H/VA:H")) {
    traits.push({ label: "Full System Takeover Impact", tone: "critical" });
  }
  return traits;
}

export function scoreCveUrgency(item, nowMs = Date.now()) {
  const dueMs = Date.parse(item.dueDate || "");
  const addedMs = Date.parse(item.dateAdded || "");
  const hasDue = !Number.isNaN(dueMs);
  const hasAdded = !Number.isNaN(addedMs);

  const daysUntilDue = hasDue ? (dueMs - nowMs) / 86400000 : 999;
  const windowDays = hasDue && hasAdded ? (dueMs - addedMs) / 86400000 : 999;
  const daysSinceAdded = hasAdded ? (nowMs - addedMs) / 86400000 : 999;

  const epss = Number(item.epssScore || 0);
  const percentile = Number(item.epssPercentile || 0);
  const cvss = Number(item.cvss || 0);
  const isKev = Boolean(item.inKev);
  const isRansomware = item.ransomwareUse === "Known";
  const isEmergencyWindow = isKev && windowDays > 0 && windowDays <= 7;
  const isImminentDue = isKev && daysUntilDue >= 0 && daysUntilDue <= 5;
  const isOverdue = isKev && hasDue && daysUntilDue < 0;
  const isNewKev = isKev && daysSinceAdded <= 14;
  const hasPoc = (item.pocCount || 0) > 0;
  const hasCriticalImpact = CRITICAL_IMPACT_REGEX.test(
    `${item.vulnerabilityName || ""} ${item.shortDescription || ""} ${item.advisoryContext || ""}`
  );

  if (
    isRansomware ||
    isEmergencyWindow ||
    isImminentDue ||
    percentile >= 0.95 ||
    epss >= 0.5 ||
    (isNewKev && hasCriticalImpact) ||
    (cvss >= 9.0 && hasPoc)
  ) {
    const reason = isRansomware
      ? "Used in Ransomware"
      : isEmergencyWindow
      ? "Emergency CISA Deadline (<=7d)"
      : isImminentDue
      ? "Patch Due Within 5 Days"
      : isNewKev && hasCriticalImpact
      ? "New Critical Zero-Day"
      : cvss >= 9.0 && hasPoc
      ? "Critical CVSS (9.0+) with Public PoC Exploit"
      : "Top 5% Exploit Risk (EPSS)";
    return { tier: 3, level: "critical", label: "CRITICAL — ACT NOW", reason, isOverdue };
  }

  if (isKev || percentile >= 0.85 || epss >= 0.15 || cvss >= 7.5 || hasPoc || hasCriticalImpact) {
    const reason = isKev
      ? isOverdue
        ? "Confirmed Exploited (Federal Deadline Passed)"
        : "Confirmed Actively Exploited (CISA KEV)"
      : hasPoc
      ? "Public Proof-of-Concept Exploit Available on GitHub"
      : cvss >= 7.5
      ? `High Severity (CVSS ${cvss})`
      : percentile >= 0.85 || epss >= 0.15
      ? "Elevated Exploit Likelihood (EPSS)"
      : "High-Impact System Flaw";
    return { tier: 2, level: "high", label: "HIGH PRIORITY", reason, isOverdue };
  }

  return {
    tier: 1,
    level: "elevated",
    label: "MONITOR / STANDARD PATCH",
    reason: "No active exploitation or public PoC confirmed yet",
    isOverdue: false
  };
}

export function buildHuntingChecklist(enrichedCves = [], mitre = []) {
  const checks = [];
  const mitreIds = new Set(mitre.map((m) => m.id));
  const combined = enrichedCves.map((c) => `${c.shortDescription || ""} ${c.cvssVector || ""}`).join(" ");

  if (mitreIds.has("T1190") || /AV:N/i.test(combined)) {
    checks.push("Perimeter & Web Logs: Search WAF, reverse-proxy, and web server logs for HTTP 500 spikes, unusual POST payloads, path traversal (../), or unexpected outbound connections from exposed servers.");
  }
  if (mitreIds.has("T1078") || /PR:N|auth bypass/i.test(combined)) {
    checks.push("Identity & Auth Logs: Audit admin login history for logins from unfamiliar IPs, newly created local/SSO admin accounts, or MFA/session anomalies over the past 14 days.");
  }
  if (mitreIds.has("T1068") || /privilege escalation|elevation of privilege/i.test(combined)) {
    checks.push("Endpoint / EDR Telemetry: Hunt for low-privileged processes spawning unexpected SYSTEM/root shells (cmd.exe, powershell.exe, /bin/sh) or modifying sensitive system binaries.");
  }
  if (mitreIds.has("T1505.003") || /web shell|file upload/i.test(combined)) {
    checks.push("File Integrity: Check web root and upload directories for recently modified or newly dropped executable scripts (.aspx, .jsp, .php).");
  }
  if (checks.length === 0) {
    checks.push("Version & Exposure Audit: Run an authenticated vulnerability scan or asset inventory query to confirm exact installed versions and verify whether the affected service is reachable from the internet.");
  }
  return checks;
}

const TOOL_ECOSYSTEM = {
  ".net": [".net", "asp.net", "aspnet", "dotnet", "iis", "clr", "nuget", "blazor", "c#"],
  "windows": ["windows", "iis", "active directory", "exchange", "sharepoint", "win32k", "ntlm", "kerberos", "defender", "microsoft", "entra", "ms-rpc", "smb"],
  "linux": ["linux", "ubuntu", "debian", "rhel", "red hat", "centos", "kernel", "systemd", "openssh", "glibc", "sudo", "bash"],
  "macos": ["macos", "apple", "safari", "webkit", "darwin", "xcode"],
  "chrome": ["chrome", "chromium", "v8", "blink"],
  "microsoft": ["microsoft", "windows", "office", "365", "azure", "exchange", "iis", "sharepoint", "teams"],
  "fortinet": ["fortinet", "fortios", "fortigate", "fortimanager", "fortianalyzer", "fortiproxy", "fortiweb"],
  "palo alto": ["palo alto", "pan-os", "globalprotect", "cortex", "prisma"],
  "cisco": ["cisco", "ios xe", "asa", "ftd", "anyconnect", "webex", "meraki", "nx-os"],
  "okta": ["okta", "auth0", "sso"],
  "vmware": ["vmware", "esxi", "vcenter", "vsphere", "horizon", "nsx", "broadcom"],
  "ivanti": ["ivanti", "connect secure", "policy secure", "epmm", "avalanche", "pulse secure"],
  "docker": ["docker", "containerd", "runc", "moby"],
  "kubernetes": ["kubernetes", "k8s", "kubelet", "ingress-nginx", "etcd", "helm"],
  "aws": ["aws", "amazon web services", "ec2", "s3", "iam", "lambda", "eks", "cloudfront"],
  "nginx": ["nginx", "openresty", "ingress-nginx"],
  "apache": ["apache", "httpd", "tomcat", "struts", "log4j"]
};

function findEcosystemMatch(text, tool) {
  const key = tool.toLowerCase();
  const terms = TOOL_ECOSYSTEM[key] || [tool];
  for (const term of terms) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\export function evaluateStackImpact");
    if (new RegExp("(^|[^a-z0-9])" + escaped + "(?=$|[^a-z0-9])", "i").test(text)) {
      return term.toLowerCase() === key ? tool : `${tool} (via ${term.toUpperCase()})`;
    }
  }
  return null;
}

export function evaluateStackImpact({ text = "", enrichedCves = [], userStack = [] }) {
  const cleanStack = [...new Set(
    (Array.isArray(userStack) ? userStack : [])
      .map((s) => String(s || "").trim())
      .filter((s) => s.length >= 2 && s.length <= 50)
  )];

  if (cleanStack.length === 0) {
    return {
      hasStackConfigured: false,
      isDirectHit: false,
      matchedTools: [],
      affectedCves: [],
      bannerLevel: "neutral",
      headline: "Select your tools above to check if this advisory impacts your environment.",
      playbook: [
        "Click the technologies you run in the 'Your Tech Stack' bar above to get a tailored patch plan.",
        "Review any CRITICAL or CISA KEV vulnerabilities listed below immediately."
      ]
    };
  }

  const matchedTools = new Set();
  const affectedCves = [];

  for (const tool of cleanStack) {
    const hit = findEcosystemMatch(text, tool);
    if (hit) matchedTools.add(hit);
  }

  for (const item of enrichedCves) {
    const metaBlob = `${item.vendorProject || ""} ${item.product || ""} ${item.vulnerabilityName || ""}`;
    const cveHits = cleanStack.filter((tool) => {
      const escaped = tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return new RegExp(`\\b${escaped}\\b`, "i").test(metaBlob);
    });
    if (cveHits.length > 0) {
      cveHits.forEach((t) => matchedTools.add(t));
      affectedCves.push({
        cve: item.cve,
        tools: cveHits,
        inKev: Boolean(item.inKev),
        dueDate: item.dueDate || null,
        requiredAction: item.requiredAction || "Apply vendor security update immediately."
      });
    }
  }

  const matchedList = [...matchedTools];
  const isDirectHit = matchedList.length > 0;
  const hasCritical = enrichedCves.some((c) => c.urgency?.level === "critical");

  if (isDirectHit) {
    const playbook = [
      `Inventory & Scope: Identify all internet-facing and internal instances of ${matchedList.join(", ")} and compare installed versions against the affected version range below.`,
      ...affectedCves.map((c) => `Patch ${c.cve}: ${c.requiredAction}${c.dueDate ? ` (CISA Deadline: ${c.dueDate})` : ""}`),
      "Mitigate Before Patching: If an immediate maintenance window isn't possible, restrict management interfaces to VPN/jump hosts and enable virtual patching on your WAF/IPS.",
      "Verify Remediation: Re-scan affected hosts after patching and run the log-hunting checks below to rule out prior compromise."
    ];

    return {
      hasStackConfigured: true,
      isDirectHit: true,
      matchedTools: matchedList,
      affectedCves,
      bannerLevel: hasCritical ? "critical" : "high",
      headline: hasCritical
        ? `DIRECT STACK HIT (CRITICAL) — Affects ${matchedList.join(", ")}`
        : `DIRECT STACK HIT — Affects ${matchedList.join(", ")}`,
      playbook
    };
  }

  return {
    hasStackConfigured: true,
    isDirectHit: false,
    matchedTools: [],
    affectedCves: [],
    bannerLevel: "safe",
    headline: `NO DIRECT STACK HIT — Not detected in your saved tools (${cleanStack.slice(0, 5).join(", ")}${cleanStack.length > 5 ? "..." : ""})`,
    playbook: [
      "No direct overlap found with your selected technologies.",
      "Double-check whether any third-party managed services, SaaS vendors, or nested libraries expose the affected component.",
      "Log this advisory as reviewed for routine compliance tracking."
    ]
  };
}

export function buildSlackSummary({ stackImpact, enrichedCves = [] }) {
  const top = enrichedCves[0];
  const cveSummary = top
    ? `${top.cve} (${top.vendorProject} ${top.product}) — ${top.urgency.label}`
    : "Security Advisory Review";
  const pocLine = top?.pocCount > 0 ? `Public PoC Exploits: ${top.pocCount} repo(s) found on GitHub` : "Public PoC Exploits: None indexed yet";
  return [
    `*Security Triage Alert:* ${cveSummary}`,
    `*Stack Impact:* ${stackImpact.headline}`,
    `*Threat Signal:* ${top ? top.urgency.reason : "Manual review"} | ${pocLine}`,
    `*Next Step:* ${String(stackImpact.playbook[0] || "Review advisory details.").replace(/^\d+\.\s*/, "")}`
  ].join("\n");
}

export function buildMarkdownBrief({ sourceUrl = "", stackImpact, enrichedCves = [], cwes = [], mitre = [], hunting = [] }) {
  const lines = [
    "# Threat Brief & Remediation Plan",
    sourceUrl ? `**Source:** ${sourceUrl}` : "**Source:** Pasted Security Advisory",
    `**Impact Verdict:** ${stackImpact.headline}`,
    "",
    "## Action Playbook",
    ...stackImpact.playbook.map((step, i) => `${i + 1}. ${String(step).replace(/^\d+\.\s*/, "")}`),
    ""
  ];

  if (hunting.length) {
    lines.push("## Detection & Log Hunting Checklist");
    lines.push(...hunting.map((h) => `- ${h}`), "");
  }

  if (enrichedCves.length) {
    lines.push("## Verified CVEs");
    for (const c of enrichedCves) {
      const epss = c.epssScore !== null && c.epssScore >= 0.01
        ? `${(c.epssScore * 100).toFixed(1)}% (${Math.round((c.epssPercentile || 0) * 100)}th pct)`
        : "Pending / Calibrating";
      lines.push(`- **${c.cve}** (${c.urgency.label}) — ${c.vendorProject} ${c.product} | EPSS: ${epss}${c.dueDate ? ` | Due: ${c.dueDate}` : ""}`);
      lines.push(`  - *Fix:* ${c.requiredAction}`);
    }
    lines.push("");
  }

  if (cwes.length) {
    lines.push("## Root Cause (Plain English)");
    for (const w of cwes) {
      lines.push(`- **${w.id} (${w.title}):** ${w.plain}`);
    }
    lines.push("");
  }

  if (mitre.length) {
    lines.push("## Mapped MITRE ATT&CK Techniques");
    lines.push(mitre.map((m) => `- ${m.id}: ${m.name}`).join("\n"));
  }

  return lines.join("\n").trim();
}
