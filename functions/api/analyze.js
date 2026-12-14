export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const text = String(body?.text || "").slice(0, 8000);
    const stack = Array.isArray(body?.stack) ? body.stack.slice(0, 25) : [];
    const cves = Array.isArray(body?.cves) ? body.cves.slice(0, 5) : [];

    if (!context.env.AI) {
      return Response.json({ aiAvailable: false });
    }

    const prompt = `You are a senior cybersecurity incident responder briefing a non-technical IT manager.
Analyze the advisory below and determine whether any of the user's technologies are directly OR indirectly associated with this vulnerability or outage (for example, IIS/Exchange/Active Directory belong to Windows; PAN-OS belongs to Palo Alto; Linux kernel/systemd/OpenSSH affect Linux and Docker/Kubernetes hosts).

User's Tech Stack: ${stack.length ? stack.join(", ") : "None selected"}
Detected CVEs: ${cves.map((c) => `${c.cve} (${c.vendorProject} ${c.product}, KEV: ${c.inKev ? "Yes" : "No"})`).join("; ") || "None"}

Advisory Text:
${text}

Respond ONLY with valid JSON matching this exact structure (no markdown, no extra text):
{
  "impacted": true or false,
  "associatedTools": ["Tool1 (reason)", "Tool2 (reason)"],
  "bottomLine": "1-2 plain-English sentences explaining what is broken and whether the user is affected.",
  "whyItMatters": "1-2 plain-English sentences explaining the real-world business or outage risk.",
  "immediateSteps": ["Clear step 1", "Clear step 2", "Clear step 3"]
}`;

    const aiResp = await context.env.AI.run("@cf/meta/llama-3.1-8b-instruct", {
      messages: [
        { role: "system", content: "Return strictly valid JSON only. Use clear, plain English." },
        { role: "user", content: prompt }
      ],
      max_tokens: 550
    });

    const raw = String(aiResp?.response || "").trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return Response.json({ aiAvailable: false });
    }

    const parsed = JSON.parse(jsonMatch[0]);
    return Response.json({
      aiAvailable: true,
      analysis: {
        impacted: Boolean(parsed.impacted),
        associatedTools: Array.isArray(parsed.associatedTools) ? parsed.associatedTools.slice(0, 8) : [],
        bottomLine: String(parsed.bottomLine || ""),
        whyItMatters: String(parsed.whyItMatters || ""),
        immediateSteps: Array.isArray(parsed.immediateSteps) ? parsed.immediateSteps.slice(0, 5) : []
      }
    });
  } catch {
    return Response.json({ aiAvailable: false });
  }
}
