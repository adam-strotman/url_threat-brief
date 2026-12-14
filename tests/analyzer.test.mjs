import test from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  isSafePublicUrl,
  extractCves,
  extractCwes,
  mapMitreTechniques,
  translateCwes,
  scoreCveUrgency,
  evaluateStackImpact,
  buildMarkdownBrief
} from "../src/analyzer.mjs";

const NOW = Date.parse("2026-12-11T12:00:00Z");

test("security: escapeHtml neutralizes XSS payloads", () => {
  const clean = escapeHtml(`<img src=x onerror="alert('xss')"> & 'quotes'`);
  assert.equal(clean.includes("<"), false);
  assert.equal(clean.includes("&quot;"), true);
});

test("security: isSafePublicUrl blocks javascript:, file:, and private IP SSRF targets", () => {
  assert.equal(isSafePublicUrl("https://www.cisa.gov/news-events/alerts"), true);
  assert.equal(isSafePublicUrl("javascript:alert(1)"), false);
  assert.equal(isSafePublicUrl("file:///etc/passwd"), false);
  assert.equal(isSafePublicUrl("http://169.254.169.254/latest/meta-data/"), false);
  assert.equal(isSafePublicUrl("https://127.0.0.1/admin"), false);
});

test("extraction: extractCves deduplicates and uppercases valid CVEs", () => {
  const cves = extractCves("Tracking cve-2026-105519 and CVE-2024-21762 plus duplicate CVE-2026-105519.");
  assert.deepEqual(cves, ["CVE-2024-21762", "CVE-2026-105519"]);
});

test("extraction: extractCwes and translateCwes provide plain-English explanations", () => {
  const cwes = translateCwes(extractCwes("Root cause is cwe-78 and CWE-9999."));
  assert.equal(cwes[0].title, "OS Command Injection");
  assert.equal(cwes[1].title, "Software Weakness");
});

test("mitre: mapMitreTechniques detects RCE and Auth Bypass patterns", () => {
  const tech = mapMitreTechniques("Unauthenticated remote code execution via authentication bypass on edge firewall.");
  const ids = tech.map((t) => t.id);
  assert.equal(ids.includes("T1190"), true);
  assert.equal(ids.includes("T1078"), true);
});

test("stress: brand-new zero-day with 0% EPSS and 3-day CISA deadline is CRITICAL", () => {
  const res = scoreCveUrgency({
    inKev: true,
    dateAdded: "2026-12-10",
    dueDate: "2026-12-13",
    epssScore: 0.0,
    epssPercentile: 0.0,
    ransomwareUse: "Unknown",
    shortDescription: "Windows IIS remote code execution."
  }, NOW);
  assert.equal(res.level, "critical");
  assert.equal(res.tier, 3);
});

test("stress: 60-day-old overdue KEV with low EPSS does NOT falsely trigger CRITICAL", () => {
  const res = scoreCveUrgency({
    inKev: true,
    dateAdded: "2026-10-01",
    dueDate: "2026-10-22",
    epssScore: 0.02,
    epssPercentile: 0.45,
    ransomwareUse: "Unknown",
    shortDescription: "Minor local information disclosure."
  }, NOW);
  assert.equal(res.level, "high");
  assert.equal(res.isOverdue, true);
});

test("stress: ransomware-linked KEV is always CRITICAL regardless of EPSS", () => {
  const res = scoreCveUrgency({
    inKev: true,
    dateAdded: "2026-11-01",
    dueDate: "2026-11-22",
    epssScore: 0.01,
    epssPercentile: 0.2,
    ransomwareUse: "Known"
  }, NOW);
  assert.equal(res.level, "critical");
});

test("stack: evaluateStackImpact flags direct hit and builds playbook", () => {
  const impact = evaluateStackImpact({
    text: "Fortinet FortiOS SSL-VPN heap overflow CVE-2024-21762 exploited in the wild.",
    userStack: ["Okta", "Fortinet", "Windows"],
    enrichedCves: [{
      cve: "CVE-2024-21762",
      inKev: true,
      vendorProject: "Fortinet",
      product: "FortiOS",
      dueDate: "2024-02-16",
      requiredAction: "Apply vendor patch immediately.",
      urgency: { level: "critical" }
    }]
  });
  assert.equal(impact.isDirectHit, true);
  assert.deepEqual(impact.matchedTools, ["Fortinet"]);
  assert.equal(impact.bannerLevel, "critical");
});

test("export: buildMarkdownBrief generates clean Markdown output", () => {
  const md = buildMarkdownBrief({
    sourceUrl: "https://www.cisa.gov/alerts",
    stackImpact: { headline: "DIRECT STACK HIT", playbook: ["Step 1"] },
    enrichedCves: [{
      cve: "CVE-2024-21762",
      vendorProject: "Fortinet",
      product: "FortiOS",
      epssScore: 0.94,
      epssPercentile: 0.99,
      dueDate: "2024-02-16",
      requiredAction: "Patch now.",
      urgency: { label: "CRITICAL — ACT NOW" }
    }],
    cwes: [{ id: "CWE-787", title: "Out-of-bounds Write", plain: "Memory corruption." }],
    mitre: [{ id: "T1190", name: "Exploit Public-Facing Application" }]
  });
  assert.equal(md.includes("# Threat Brief & Remediation Plan"), true);
  assert.equal(md.includes("CVE-2024-21762"), true);
});

import { parseCvssVector, buildHuntingChecklist } from "../src/analyzer.mjs";

test("cvss: parseCvssVector translates raw vector into plain-English risk traits", () => {
  const traits = parseCvssVector("CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H");
  const labels = traits.map((x) => x.label);
  assert.equal(labels.includes("Internet-Facing Attack"), true);
  assert.equal(labels.includes("No Login Required"), true);
  assert.equal(labels.includes("Zero-Click (No User Action)"), true);
});

test("hunting: buildHuntingChecklist generates perimeter checks for network RCE", () => {
  const checks = buildHuntingChecklist([{ cvssVector: "AV:N/PR:N" }], [{ id: "T1190" }]);
  assert.equal(checks.some((c) => c.includes("Perimeter & Web Logs")), true);
});
