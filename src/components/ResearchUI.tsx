"use client";

import { useState, useEffect, useRef } from "react";
import { Navbar } from "./Navbar";
import { Hero } from "./Hero";
import { AgentTrace } from "./AgentTrace";
import { IntelligenceReport } from "./IntelligenceReport";
import { createClient } from "@/lib/supabase/client";
import type { AgentState } from "@/lib/types";

const DEMO_STORAGE_KEY = "meridian_demo_count";
const DEMO_MAX = 3;

function getDemoCount(): number {
  try {
    return parseInt(localStorage.getItem(DEMO_STORAGE_KEY) ?? "0", 10) || 0;
  } catch {
    return 0;
  }
}

function incrementDemoCount(): number {
  try {
    const next = getDemoCount() + 1;
    localStorage.setItem(DEMO_STORAGE_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

type AppState = "idle" | "analyzing" | "done";

export function ResearchUI() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<AgentState | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [companyQuery, setCompanyQuery] = useState("");
  const [showDemoGate, setShowDemoGate] = useState(false);
  const [demoUsed, setDemoUsed] = useState(0);

  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readerRef = useRef<ReadableStreamDefaultReader<Uint8Array> | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDemoUsed(getDemoCount());
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handleAnalyze = async (company: string, isDemoMode = false) => {
    // Check auth — or allow demo runs (up to DEMO_MAX)
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();


    if (!user) {
      // Allow demo runs (both from hero search and Try Demo button)
      const count = getDemoCount();
      if (count >= DEMO_MAX) {
        setShowDemoGate(true);
        return;
      }
      const next = incrementDemoCount();
      setDemoUsed(next);
    }


    setAppState("analyzing");
    setCompanyQuery(company);
    setLogs(["◈ MERIDIAN — Initializing research pipeline..."]);
    setResult(null);
    setElapsedMs(0);

    startTimeRef.current = Date.now();
    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - (startTimeRef.current ?? Date.now()));
    }, 100);

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company }),
      });

      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        const err = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(err.error || "Request failed");
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No stream body");
      readerRef.current = reader;

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";

        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const dataStr = part.slice(6).trim();

          if (dataStr === "[DONE]") {
            if (timerRef.current) clearInterval(timerRef.current);
            setAppState("done");
            // Smooth scroll to results after state settles
            setTimeout(() => {
              resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 400);
            continue;
          }

          try {
            const parsed = JSON.parse(dataStr);
            if (parsed.type === "log") {
              setLogs((prev) => [...prev, parsed.message]);
            } else if (parsed.type === "result") {
              const agentState = parsed.data as AgentState;
              setResult(agentState);
              saveReport(agentState);
            } else if (parsed.type === "error") {
              setLogs((prev) => [...prev, `❌ ${parsed.message}`]);
            }
          } catch {
            /* ignore parse errors */
          }
        }
      }
    } catch (error) {
      if (timerRef.current) clearInterval(timerRef.current);
      setLogs((prev) => [
        ...prev,
        `⊗ FAULT — ${error instanceof Error ? error.message : "Unknown error"}`,
      ]);
      setAppState("done");
    }
  };

  // Auto-save result to Supabase when analysis completes
  const saveReport = async (state: AgentState) => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return; // not logged in — skip silently
      const info = state.companyInfo ?? {};
      await supabase.from("reports").insert({
        user_id: user.id,
        company_input: state.companyInput ?? "",
        company_name: info.name ?? null,
        ticker: info.ticker ?? null,
        sector: info.sector ?? null,
        exchange: info.exchange ?? null,
        country: info.country ?? null,
        is_public: info.isPublic ?? null,
        verdict: state.verdict ?? null,
        confidence: state.confidence ?? null,
        headline: state.headline ?? null,
        invest_thesis: state.investThesis ?? null,
        time_horizon: state.timeHorizon ?? null,
        scores: state.scores ?? null,
        financial_analysis: state.financialAnalysis ?? null,
        competitive_analysis: state.competitiveAnalysis ?? null,
        synthesis: state.synthesis ?? null,
        web_analysis: state.webAnalysis ?? null,
        report: state.report ?? null,
      });
    } catch {
      // non-critical — fail silently
    }
  };

  const handleAbort = () => {
    readerRef.current?.cancel().catch(() => {});
    if (timerRef.current) clearInterval(timerRef.current);
    setLogs((prev) => [...prev, "⚠️ Analysis aborted by user."]);
    setAppState("done");
  };

  const scores = result?.scores;
  const synthesis = result?.synthesis;
  const companyInfo = result?.companyInfo;
  const displayName =
    companyInfo?.name ?? result?.companyInput ?? companyQuery ?? "Research in Progress";

  const demoRemaining = Math.max(0, DEMO_MAX - demoUsed);

  // ── ANALYZING: Full-screen workspace ─────────────────────────────────────
  if (appState === "analyzing") {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          background: "#0A0C10",
          overflow: "hidden",
        }}
      >
        {/* Navbar */}
        <Navbar isAnalyzing={true} hasResults={false} />

        {/* Full-screen workspace below nav */}
        <div
          style={{
            marginTop: "64px",
            flex: 1,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <AgentTrace
            logs={logs}
            isLoading={true}
            elapsedMs={elapsedMs}
            companyName={displayName}
            onAbort={handleAbort}
          />
        </div>
      </div>
    );
  }

  // ── IDLE: Home page ───────────────────────────────────────────────────────
  if (appState === "idle") {
    return (
      <div style={{ minHeight: "100vh", background: "#0A0C10", display: "flex", flexDirection: "column" }}>
        <Navbar
          isAnalyzing={false}
          hasResults={false}
          onDemo={() => handleAnalyze("Apple", true)}
        />
        <Hero onAnalyze={(c) => handleAnalyze(c, false)} isLoading={false} />

        {/* Demo gate modal */}
        {showDemoGate && (
          <DemoGateModal
            demoMax={DEMO_MAX}
            onClose={() => setShowDemoGate(false)}
          />
        )}

        {/* Demo counter chip — shown when user has used demo and is not logged in */}
        {demoUsed > 0 && demoUsed < DEMO_MAX && (
          <div
            style={{
              position: "fixed",
              bottom: "24px",
              right: "24px",
              zIndex: 200,
              background: "rgba(18,20,20,0.92)",
              backdropFilter: "blur(12px)",
              border: "1px solid rgba(218,199,105,0.3)",
              borderRadius: "4px",
              padding: "10px 16px",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontFamily: "'Inter', sans-serif",
            }}
          >
            <span
              className="material-symbols-outlined"
              style={{ fontSize: "18px", color: "#dac769", fontVariationSettings: "'FILL' 0" }}
            >
              info
            </span>
            <span style={{ fontSize: "12px", color: "#c6c6cb", letterSpacing: "0.02em" }}>
              <span style={{ color: "#dac769", fontWeight: 700 }}>{demoRemaining}</span> free
              {demoRemaining === 1 ? " analysis" : " analyses"} remaining —{" "}
              <a
                href="/login"
                style={{ color: "#dac769", textDecoration: "underline", cursor: "pointer" }}
              >
                Sign in for unlimited
              </a>
            </span>
          </div>
        )}
      </div>
    );
  }

  // ── DONE: Intelligence Report page ──────────────────────────────────────
  return (
    <IntelligenceReport
      result={result!}
      logs={logs}
      onNewSearch={() => {
        setAppState("idle");
        setResult(null);
        setLogs([]);
        setCompanyQuery("");
      }}
    />
  );
}

// ── Demo Gate Modal ──────────────────────────────────────────────────────────
function DemoGateModal({
  demoMax,
  onClose,
}: {
  demoMax: number;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-gate-title"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(10,12,16,0.82)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        padding: "24px",
      }}
    >
      <div
        style={{
          background: "#161B22",
          border: "1px solid rgba(218,199,105,0.25)",
          borderRadius: "4px",
          padding: "48px 40px 40px",
          maxWidth: "440px",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
          position: "relative",
          boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
        }}
      >
        {/* Close */}
        <button
          aria-label="Close"
          onClick={onClose}
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            background: "none",
            border: "none",
            cursor: "pointer",
            color: "#909095",
            padding: "4px",
            lineHeight: 1,
            transition: "color 0.2s ease",
          }}
          onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#e2e2e2")}
          onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "#909095")}
        >
          <span className="material-symbols-outlined" style={{ fontSize: "20px" }}>close</span>
        </button>

        {/* Icon */}
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "4px",
            background: "rgba(218,199,105,0.08)",
            border: "1px solid rgba(218,199,105,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#dac769",
          }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: "26px", fontVariationSettings: "'FILL' 0" }}>
            lock
          </span>
        </div>

        {/* Copy */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <h2
            id="demo-gate-title"
            style={{
              fontFamily: "'Playfair Display', serif",
              fontWeight: 700,
              fontSize: "22px",
              color: "#e2e2e2",
              margin: 0,
              lineHeight: 1.3,
            }}
          >
            You&apos;ve used all {demoMax} free analyses.
          </h2>
          <p
            style={{
              fontFamily: "'Inter', sans-serif",
              fontSize: "14px",
              lineHeight: "22px",
              color: "#909095",
              margin: 0,
            }}
          >
            Create a free account to unlock unlimited research, save reports, and access the full intelligence suite.
          </p>
        </div>

        {/* CTAs */}
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <a
            href="/login"
            style={{
              display: "block",
              textAlign: "center",
              padding: "14px 24px",
              background: "#dac769",
              color: "#0A0C10",
              borderRadius: "2px",
              textDecoration: "none",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 700,
              fontSize: "12px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              transition: "background 0.2s ease",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "#e8d473")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "#dac769")}
          >
            Create Free Account
          </a>
          <button
            onClick={onClose}
            style={{
              display: "block",
              width: "100%",
              padding: "13px 24px",
              background: "transparent",
              color: "#909095",
              border: "1px solid rgba(69,71,75,0.5)",
              borderRadius: "2px",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 600,
              fontSize: "12px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              transition: "color 0.2s ease, border-color 0.2s ease",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "#c6c6cb";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(69,71,75,0.9)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.color = "#909095";
              (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(69,71,75,0.5)";
            }}
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
