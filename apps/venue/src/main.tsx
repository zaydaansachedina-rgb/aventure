import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("Root element #root not found");

/**
 * Paint a readable failure into #root.
 *
 * index.css styles `body` with the cream background, and the stylesheet loads
 * independently of the JavaScript bundle. So when a module throws during import
 * (missing Supabase env vars being the usual cause, since src/lib/supabase.ts
 * validates at module scope), the page renders as a fully-styled BEIGE SCREEN
 * WITH NOTHING ON IT. React never mounted, so there is no error boundary and no
 * UI, and the only trace is a console line nobody thinks to open.
 *
 * That symptom is indistinguishable from "the app is broken" and it cost real
 * debugging time on the first deploy. Anything that stops the app booting now
 * says so on the screen.
 *
 * Inline styles on purpose: if the failure were the stylesheet itself, Tailwind
 * classes here would render invisible text on an unstyled page.
 */
function renderBootFailure(error: unknown) {
  const detail = error instanceof Error ? error.message : String(error);
  rootEl!.innerHTML = "";

  const wrap = document.createElement("div");
  wrap.style.cssText =
    "min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;" +
    "font-family:ui-sans-serif,system-ui,sans-serif;color:#2A2521;";

  const card = document.createElement("div");
  card.style.cssText =
    "max-width:34rem;width:100%;background:#FFFFFF;border:1px solid #ECE4D8;" +
    "border-radius:8px;padding:24px;";

  const h = document.createElement("h1");
  h.textContent = "The venue app could not start";
  h.style.cssText = "margin:0 0 8px;font-size:20px;font-weight:700;";

  const p = document.createElement("p");
  p.textContent =
    "This is a configuration problem, not a problem with your venue or your data. Nothing was lost.";
  p.style.cssText = "margin:0 0 16px;font-size:14px;color:#7A6E68;";

  const pre = document.createElement("pre");
  // textContent, never innerHTML: the message can contain untrusted text.
  pre.textContent = detail;
  pre.style.cssText =
    "margin:0 0 16px;padding:12px;background:#FBF6EE;border-radius:6px;" +
    "font-size:12px;white-space:pre-wrap;word-break:break-word;";

  const hint = document.createElement("p");
  hint.textContent =
    "If you are deploying: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in the host's environment settings, then trigger a NEW BUILD. Vite bakes these in at build time, so a redeploy of an existing build will not pick them up.";
  hint.style.cssText = "margin:0;font-size:13px;color:#7A6E68;";

  card.append(h, p, pre, hint);
  wrap.append(card);
  rootEl!.append(wrap);
}

// Dynamic import so a module-scope throw inside the app (or anything it pulls
// in) is catchable here rather than killing the bundle before this file runs.
import("./App.js")
  .then(({ App }) => {
    createRoot(rootEl).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((error) => {
    console.error("[aventure/venue] boot failed:", error);
    renderBootFailure(error);
  });
