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
  const isKev = Boolean(item.inKev);
  const isRansomware = item.ransomwareUse === "Known";
  const isEmergencyWindow = isKev && windowDays > 0 && windowDays <= 7;
  const isImminentDue = isKev && daysUntilDue >= 0 && daysUntilDue <= 5;
  const isOverdue = isKev && hasDue && daysUntilDue < 0;
  const isNewKev = isKev && daysSinceAdded <= 14;
  const hasCriticalImpact = CRITICAL_IMPACT_REGEX.test(
    `${item.vulnerabilityName || ""} ${item.shortDescription || ""} ${item.advisoryContext || ""}`
  );

  if (
    isRansomware ||
    isEmergencyWindow ||
    isImminentDue ||
    percentile >= 0.95 ||
    epss >= 0.5 ||
    (isNewKev && hasCriticalImpact)
  ) {
    const reason = isRansomware
      ? "Used in Ransomware"
      : isEmergencyWindow
      ? "Emergency CISA Deadline (<=7d)"
      : isImminentDue
      ? "Patch Due Within 5 Days"
      : isNewKev && hasCriticalImpact
      ? "New Critical Zero-Day"
      : "Top 5% Exploit Risk (EPSS)";
    return { tier: 3, level: "critical", label: "CRITICAL — ACT NOW", reason, isOverdue };
  }

  if (isKev || percentile >= 0.85 || epss >= 0.15 || hasCriticalImpact) {
    const reason = isKev
      ? isOverdue
        ? "Confirmed Exploited (Federal Deadline Passed)"
        : "Confirmed Actively Exploited (CISA KEV)"
      : percentile >= 0.85 || epss >= 0.15
      ? "Elevated Exploit Likelihood (EPSS)"
      : "High-Impact System Flaw";
    return { tier: 2, level: "high", label: "HIGH PRIORITY", reason, isOverdue };
  }

  return {
    tier: 1,
    level: "elevated",
    label: "MONITOR / STANDARD PATCH",
    reason: "No active exploitation confirmed in CISA KEV yet",
    isOverdue: false
  };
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
    const escaped = tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${escaped}\\b`, "i").test(text)) {
      matchedTools.add(tool);
    }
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
      `1. Inventory & Scope: Identify all internet-facing and internal instances of ${matchedList.join(", ")} and verify running versions.`,
      ...affectedCves.map((c, idx) => `${idx + 2}. Patch ${c.cve}: ${c.requiredAction}${c.dueDate ? ` (CISA Deadline: ${c.dueDate})` : ""}`),
      "Mitigate Before Patching: If an immediate reboot/maintenance window isn't possible, restrict management interfaces to VPN/jump hosts and enable virtual patching on your WAF/IPS.",
      "Hunt & Verify: Audit authentication logs, newly created admin accounts, and unusual outbound traffic from affected hosts over the last 14 days, then re-scan to confirm the patch applied."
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

export function buildMarkdownBrief({ sourceUrl = "", stackImpact, enrichedCves = [], cwes = [], mitre = [] }) {
  const lines = [
    "# Threat Brief & Remediation Plan",
    sourceUrl ? `**Source:** ${sourceUrl}` : "**Source:** Pasted Security Advisory",
    `**Impact Verdict:** ${stackImpact.headline}`,
    "",
    "## Action Playbook",
    ...stackImpact.playbook.map((step) => `- ${step}`),
    ""
  ];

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
