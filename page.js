"use client";

import { useEffect, useMemo, useState } from "react";

const categories = [
  {
    title: "AI & Data",
    subtitle: "Build with intelligence",
    jobs: ["Data Analyst", "Data Scientist", "ML Engineer"]
  },
  {
    title: "Software",
    subtitle: "Create the digital world",
    jobs: ["Full-Stack Developer", "Backend Developer", "Cloud Engineer"]
  },
  {
    title: "Cyber & Cloud",
    subtitle: "Protect & scale systems",
    jobs: ["Cybersecurity Analyst", "DevOps Engineer", "Cloud Architect"]
  }
];

const ladder = [
  ["01", "Discover", "Tell SkillMirror where you want to go."],
  ["02", "Mirror", "Upload your resume and reveal your current skills."],
  ["03", "Gap", "See what is strong, missing, or needs improvement."],
  ["04", "Climb", "Get a focused roadmap, projects and interview prep."]
];

const quotes = [
  "Your future is not a guess. It is a skill gap you can close.",
  "Don't learn everything. Learn what moves you forward.",
  "The mirror shows where you are. The ladder shows where you can go."
];

function getLocalProfile() {
  try { return JSON.parse(localStorage.getItem("skillmirror-profile") || "null"); }
  catch { return null; }
}

export default function Home() {
  const [quote, setQuote] = useState(0);
  const [target, setTarget] = useState("Data Analyst");
  const [file, setFile] = useState(null);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [chat, setChat] = useState([]);
  const [accountOpen, setAccountOpen] = useState(false);
  const [saved, setSaved] = useState([]);
  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    const id = setInterval(() => setQuote(q => (q + 1) % quotes.length), 5000);
    setSaved(JSON.parse(localStorage.getItem("skillmirror-history") || "[]"));
    const p = getLocalProfile();
    if (p?.name) setProfileName(p.name);
    return () => clearInterval(id);
  }, []);

  const readiness = useMemo(() => {
    if (!result?.score) return null;
    return Math.max(0, Math.min(100, Number(result.score)));
  }, [result]);

  async function analyze() {
    if (!file && !question.trim()) {
      alert("Upload a resume or tell SkillMirror what you want to become.");
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const fd = new FormData();
      if (file) fd.append("resume", file);
      fd.append("target", target);
      fd.append("question", question);
      const res = await fetch("/api/analyze", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setResult(data);
      const item = { id: Date.now(), target, score: data.score, created: new Date().toLocaleString(), result: data };
      const next = [item, ...JSON.parse(localStorage.getItem("skillmirror-history") || "[]")].slice(0, 8);
      localStorage.setItem("skillmirror-history", JSON.stringify(next));
      setSaved(next);
    } catch (e) {
      alert(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function ask() {
    if (!question.trim()) return;
    setBusy(true);
    const userQuestion = question;
    setChat(c => [...c, { role: "user", text: userQuestion }]);
    setQuestion("");
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target, question: userQuestion, context: result })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Chat failed.");
      setChat(c => [...c, { role: "assistant", text: data.answer }]);
    } catch (e) {
      setChat(c => [...c, { role: "assistant", text: e.message }]);
    } finally {
      setBusy(false);
    }
  }

  function saveName() {
    localStorage.setItem("skillmirror-profile", JSON.stringify({ name: profileName }));
    setAccountOpen(false);
  }

  return (
    <main>
      <nav className="nav">
        <div className="brand"><span className="brandMark">S</span> SKILL<span>MIRROR</span></div>
        <button className="accountBtn" onClick={() => setAccountOpen(true)}>
          <span className="avatar">{profileName ? profileName[0].toUpperCase() : "?"}</span>
          {profileName || "Account"}
        </button>
      </nav>

      <section className="hero">
        <div className="gridGlow" />
        <div className="heroInner">
          <div className="eyebrow">AI CAREER INTELLIGENCE</div>
          <h1>WELCOME TO<br /><span>THE FUTURE</span></h1>
          <p className="heroText">
            Your career should not be a mystery. <b>SkillMirror</b> shows where you stand,
            what you are missing, and the exact skills that can take you closer to your destination.
          </p>

          <div className="quoteTicker">
            <span>✦</span>
            <div key={quote} className="quoteAnim">“{quotes[quote]}”</div>
          </div>

          <div className="heroActions">
            <button className="primary" onClick={() => document.getElementById("mirror").scrollIntoView({ behavior: "smooth" })}>
              ENTER THE MIRROR <span>↗</span>
            </button>
            <button className="ghost" onClick={() => document.getElementById("ladder").scrollIntoView({ behavior: "smooth" })}>
              HOW IT WORKS
            </button>
          </div>
        </div>
      </section>

      <section className="section" id="mirror">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">01 / CHOOSE YOUR DIRECTION</div>
            <h2>Where are you <span>heading?</span></h2>
          </div>
          <p>Pick a destination. SkillMirror keeps every answer focused on that career.</p>
        </div>

        <div className="cards">
          {categories.map((c) => (
            <div className="category" key={c.title}>
              <div className="categoryTop">
                <div><h3>{c.title}</h3><p>{c.subtitle}</p></div>
                <span>✦</span>
              </div>
              {c.jobs.map(job => (
                <button className={"job " + (target === job ? "selected" : "")} key={job} onClick={() => setTarget(job)}>
                  <span>{job}</span><span>→</span>
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="analysisBox">
          <div className="analysisIntro">
            <div className="eyebrow">02 / REFLECT</div>
            <h2>Show me your <span>starting point.</span></h2>
            <p>Upload a resume, paste your skills, or simply ask a career question. The AI stays locked to your chosen destination.</p>
          </div>
          <div className="uploadPanel">
            <label className="upload">
              <input type="file" accept=".pdf,.docx,.txt" onChange={e => setFile(e.target.files?.[0] || null)} />
              <div className="uploadIcon">↑</div>
              <strong>{file ? file.name : "UPLOAD RESUME"}</strong>
              <small>PDF, DOCX or TXT</small>
            </label>
            <div className="divider"><span>OR</span></div>
            <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder={`Tell SkillMirror anything about your ${target} goal...`} />
            <button className="primary wide" onClick={analyze} disabled={busy}>
              {busy ? "ANALYSING..." : `ANALYSE FOR ${target.toUpperCase()}`}
            </button>
          </div>
        </div>
      </section>

      {result && (
        <section className="section resultSection">
          <div className="sectionHead">
            <div>
              <div className="eyebrow">03 / YOUR MIRROR</div>
              <h2>Here is where you <span>stand.</span></h2>
            </div>
          </div>

          <div className="resultGrid">
            <div className="scoreCard">
              <div className="scoreRing" style={{"--score": `${readiness}%`}}>
                <div><strong>{readiness}</strong><small>/100</small></div>
              </div>
              <p>Career Readiness</p>
              <small>{result.summary}</small>
            </div>

            <div className="skillCard">
              <h3>Skill Gap</h3>
              <div className="skillColumns">
                <SkillList title="STRONG" items={result.strong} />
                <SkillList title="IMPROVE" items={result.improve} />
                <SkillList title="MISSING" items={result.missing} />
              </div>
            </div>
          </div>

          <div className="roadmap">
            <div className="roadmapHead"><h3>Your next moves</h3><span>{target}</span></div>
            {(result.roadmap || []).map((r, i) => (
              <div className="roadmapRow" key={i}>
                <div className="stepNum">0{i+1}</div>
                <div><b>{r.title}</b><p>{r.detail}</p></div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="section ladderSection" id="ladder">
        <div className="sectionHead">
          <div>
            <div className="eyebrow">THE CAREER LADDER</div>
            <h2>Don't climb <span>blind.</span></h2>
          </div>
          <p>One clear path from your current skills to the career you want.</p>
        </div>
        <div className="ladder">
          {ladder.map(([n, title, text]) => (
            <div className="ladderItem" key={n}>
              <span className="ladderNo">{n}</span>
              <div><h3>{title}</h3><p>{text}</p></div>
              {n !== "04" && <span className="ladderArrow">↘</span>}
            </div>
          ))}
        </div>
      </section>

      <section className="chatSection">
        <div className="chatWrap">
          <div className="eyebrow">YOUR CAREER COPILOT</div>
          <h2>Ask. Learn. <span>Move.</span></h2>
          <p>SkillMirror is supportive, but never random. It only answers questions connected to your chosen career path.</p>
          <div className="chatWindow">
            {chat.length === 0 && <div className="emptyChat">“Tell me what is holding you back. We'll work on it together.”</div>}
            {chat.map((m, i) => <div className={"bubble " + m.role} key={i}>{m.text}</div>)}
          </div>
          <div className="chatInput">
            <input value={question} onChange={e => setQuestion(e.target.value)} onKeyDown={e => e.key === "Enter" && ask()} placeholder={`Ask about becoming a ${target}...`} />
            <button onClick={ask} disabled={busy}>→</button>
          </div>
        </div>
      </section>

      <footer>
        <div className="brand"><span className="brandMark">S</span> SKILL<span>MIRROR</span></div>
        <div className="footerQuote">“The mirror shows where you are. The ladder shows where you can go.”</div>
        <small>© 2026 SkillMirror — Career intelligence for the next generation.</small>
      </footer>

      {accountOpen && (
        <div className="modalBack" onClick={() => setAccountOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setAccountOpen(false)}>×</button>
            <div className="eyebrow">YOUR ACCOUNT</div>
            <h2>Keep your <span>journey.</span></h2>
            <p>Your recent analyses are stored locally in this MVP so you can review them on the same device.</p>
            <input className="nameInput" value={profileName} onChange={e => setProfileName(e.target.value)} placeholder="Your name" />
            <button className="primary wide" onClick={saveName}>SAVE PROFILE</button>
            <div className="history">
              <h3>Recent analyses</h3>
              {saved.length === 0 ? <p>No analyses yet.</p> : saved.map(x => <div className="historyRow" key={x.id}><span>{x.target}</span><b>{x.score}/100</b></div>)}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

function SkillList({ title, items = [] }) {
  return <div><h4>{title}</h4>{items.length ? items.map((x, i) => <div className="skill" key={i}>{x}</div>) : <div className="muted">None identified</div>}</div>;
}
