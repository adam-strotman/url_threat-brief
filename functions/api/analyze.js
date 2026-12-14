export async function onRequestGet(context) {
  return Response.json({
    ok: true,
    model: "@cf/meta/llama-4-scout-17b-16e-instruct",
    hasAiBinding: Boolean(context.env && context.env.AI)
  });
}

export async function onRequestPost(context) {
  try {
    if (!context.env || !context.env.AI) {
      return Response.json({
        aiAvailable: false,
        reason: "Missing AI binding in Cloudflare Pages Production settings."
      });
    }

    const body = await context.request.json();
    const text = String(body?.text || "").slice(0, 6000);
    const stack = Array.isArray(body?.stack) ? body.stack.slice(0, 25) : [];
    const cves = Array.isArray(body?.cves) ? body.cves.slice(0, 5) : [];

    const prompt = `You are a senior cybersecurity incident responder briefing an IT manager.
Analyze the advisory below and determine whether any of the user's technologies are directly OR indirectly associated with this vulnerability or outage (for example: ASP.NET / IIS / CLR belong to .NET and Windows; Exchange / Active Directory belong to Windows; PAN-OS belongs to Palo Alto; Linux kernel / systemd / OpenSSH affect Linux and Docker/Kubernetes hosts).

User's Tech Stack: ${stack.length ? stack.join(", ") : "None selected"}
Detected CVEs: ${cves.map((c) => `${c.cve} (${c.vendorProject} ${c.product}, KEV: ${c.inKev ? "Yes" : "No"})`).join("; ") || "None"}

Advisory Text:
${text}

Respond ONLY with valid JSON matching this exact structure (no markdown fences):
{
  "impacted": true,
  "associatedTools": [".NET (ASP.NET Forms authentication affected)", "Windows (IIS web server affected)"],
  "bottomLine": "1-2 plain-English sentences explaining what is broken and whether the user is affected.",
  "whyItMatters": "1-2 plain-English sentences explaining the real-world business or outage risk.",
  "immediateSteps": ["Clear step 1", "Clear step 2", "Clear step 3"]
}`;

    const aiResp = await context.env.AI.run("@cf/meta/llama-4-scout-17b-16e-instruct", {
      messages: [
        { role: "system", content: "Return strictly valid JSON only. No markdown. Use clear, plain English." },
        { role: "user", content: prompt }
      ],
      max_tokens: 600
    });

    let parsed = null;
    if (aiResp && typeof aiResp.response === "object" && aiResp.response !== null) {
      parsed = aiResp.response;
    } else {
      const raw = String(aiResp?.response || "").trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) parsed = JSON.parse(jsonMatch[0]);
    }

    if (!parsed) {
      return Response.json({ aiAvailable: false, reason: "Llama 4 did not return valid JSON." });
    }

    return Response.json({
      aiAvailable: true,
      model: "@cf/meta/llama-4-scout-17b-16e-instruct",
      analysis: {
        impacted: Boolean(parsed.impacted),
        associatedTools: Array.isArray(parsed.associatedTools) ? parsed.associatedTools.slice(0, 8) : [],
        bottomLine: String(parsed.bottomLine || ""),
        whyItMatters: String(parsed.whyItMatters || ""),
        immediateSteps: Array.isArray(parsed.immediateSteps) ? parsed.immediateSteps.slice(0, 5) : []
      }
    });
  } catch (err) {
    return Response.json({ aiAvailable: false, reason: String(err?.message || err) });
  }
}
