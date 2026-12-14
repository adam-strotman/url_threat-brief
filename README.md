# ThreatBrief — URL-to-Threat-Brief & Stack Patch Advisor

Live URL: https://url-threat-brief.pages.dev/

A zero-dependency, browser-local security triage tool that turns any public security advisory URL or pasted text into a verified, stack-aware remediation playbook.

## Features
* **Live CISA KEV & FIRST EPSS Verification:** Automatically extracts CVEs and enriches them with live active-exploitation status, patch deadlines, and 30-day exploitation probability.
* **SSVC-Aligned Zero-Day Scoring:** Escalates ransomware-linked flaws, emergency CISA deadlines (≤ 7 days), and brand-new critical zero-days even when EPSS scores are still calibrating.
* **Interactive Tech Stack Matching:** Clickable tool pills saved in `localStorage` immediately flag whether an advisory is a **Direct Stack Hit**.
* **Plain-English Root Cause & MITRE Mapping:** Translates top CWE IDs into plain English and links matched behaviors to MITRE ATT&CK.
* **One-Click Export:** Copy a formatted Markdown brief for Slack/Jira/Email or print directly to PDF.
* **Security-Hardened:** Zero third-party npm packages, 10 automated `node:test` security & stress tests, and strict Cloudflare Pages CSP headers.

## Local Development (Node.js 20+)
```bash
npm run build
npm run preview
