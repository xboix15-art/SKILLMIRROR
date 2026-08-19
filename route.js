import { NextResponse } from "next/server";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";

export const runtime = "nodejs";

const SYSTEM = `
You are SkillMirror, a focused AI career intelligence assistant.
The user selected a target job. Analyze ONLY in relation to that job.
Do not discuss unrelated careers, politics, medical issues, or generic topics.
Be supportive and practical, never insulting or fatalistic.
Return valid JSON only with this exact shape:
{
  "score": number 0-100,
  "summary": "short supportive summary",
  "strong": ["skill", "..."],
  "improve": ["skill", "..."],
  "missing": ["skill", "..."],
  "roadmap": [
    {"title":"step title","detail":"specific action"}
  ]
}
Use realistic job requirements. Never claim the score is a scientific measurement.
`;

async function extractText(file) {
  if (!file) return "";
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = (file.name || "").toLowerCase();
  if (name.endsWith(".pdf")) {
    const parsed = await pdfParse(buffer);
    return parsed.text.slice(0, 20000);
  }
  if (name.endsWith(".docx")) {
    const parsed = await mammoth.extractRawText({ buffer });
    return parsed.value.slice(0, 20000);
  }
  return buffer.toString("utf8").slice(0, 20000);
}

export async function POST(request) {
  try {
    const form = await request.formData();
    const target = String(form.get("target") || "").trim();
    const question = String(form.get("question") || "").trim();
    const file = form.get("resume");
    const resumeText = file && typeof file.arrayBuffer === "function" ? await extractText(file) : "";

    if (!target) return NextResponse.json({ error: "Choose a target career first." }, { status: 400 });
    if (!resumeText && !question) return NextResponse.json({ error: "Upload a resume or enter a question." }, { status: 400 });

    if (!process.env.AI_API_KEY) {
      return NextResponse.json({
        score: 64,
        summary: "Demo mode: connect an AI API key to make this analysis dynamic.",
        strong: ["Communication", "Problem solving"],
        improve: ["SQL", "Data visualization"],
        missing: ["Power BI", "Portfolio projects"],
        roadmap: [
          { title: "Strengthen SQL", detail: "Practice joins, CTEs, window functions and 20 real analysis questions." },
          { title: "Build visualization skills", detail: "Create two dashboards and explain the decisions behind each chart." },
          { title: "Ship a portfolio project", detail: "Use a real dataset and publish a clear case study with business insights." }
        ]
      });
    }

    const user = `
Target job: ${target}
User question/context: ${question || "No additional question."}
Resume text:
${resumeText || "No resume supplied."}
`;

    const response = await fetch(process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.AI_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-4o-mini",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: user }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) return NextResponse.json({ error: data?.error?.message || "AI provider error." }, { status: 502 });

    const content = data.choices?.[0]?.message?.content;
    if (!content) return NextResponse.json({ error: "AI returned no analysis." }, { status: 502 });

    return NextResponse.json(JSON.parse(content));
  } catch (error) {
    return NextResponse.json({ error: error.message || "Analysis failed." }, { status: 500 });
  }
}
