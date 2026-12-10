"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";

import {
  CORNERS,
  DEFAULT_DESIGN,
  FRAMES,
  FRAME_TEXT_MAX,
  PATTERNS,
  THEMES,
  designIssue,
  frameHasText,
  luminance,
  type DesignIssue,
  type QrDesign,
} from "@/lib/qrDesign";
import { CreateHeader } from "./CreateHeader";
import { QrPreview, ShapeSvg } from "./QrPreview";
import { cornerTile, patternTile } from "./qrArt";
import {
  CORNER_LABEL,
  DEFAULT_DRAFT,
  PATTERN_LABEL,
  SWATCH_SAMPLE,
  effectiveDesign,
  useHexText,
  useLogoUpload,
  type DesignDraft,
} from "./StepDesign";
import {
  IcoAi,
  IcoArrowRightBold,
  IcoBadgeTick,
  IcoBenefitCheck,
  IcoBranded,
  IcoChevron,
  IcoCornersRow,
  IcoCustom,
  IcoEnlarge,
  IcoInfo,
  IcoPalette,
  IcoPatternRow,
  IcoRemove,
  IcoReplace,
  IcoReset,
  IcoScanOk,
  IcoScanWarn,
  IcoTipClose,
  IcoUpload,
} from "./designIcons";

/**
 * Step 3 on a phone — create_customize_mobile_stacked.html (JB, 2026-12-09,
 * Monday 5790366810), the "inline" variant: the Preview QR shortcut sits in
 * the sticky footer above Continue to Download.
 *
 * Everything that decides what the code looks like is the desktop step's
 * (JB: reuse the desktop engine): the same `DesignDraft` kept by the wizard,
 * the same renderer for the preview, the thumbnails, the enlarged view and
 * the downloads, the same `designIssue` behind the scan-quality pill and the
 * blocked Continue, and the same logo upload. Only the layout is this file's.
 *
 * Sizing follows the file: the content is a 10px em root that shrinks as
 * 2.083vw from 480px down, so every size below is in em; the file's `rem`
 * (its html root, 1.5625vw below 640px) is written as `min(px, vw)`.
 */

/** Their `.ttl / .dsg / .opt / .pvw` em root. */
const ROOT = "text-[10px] max-[480px]:text-[2.083vw]";

/* ---- Small parts ---------------------------------------------------------------- */

/** Their `.bdg`: the blue tick on whatever is selected. */
function Badge({ className }: { className: string }) {
  return (
    <span className={`absolute hidden items-center justify-center rounded-full bg-primary group-has-[input:checked]:flex ${className}`}>
      <IcoBadgeTick className="h-[60%] w-[60%]" />
    </span>
  );
}

/** Their `.til .itm`: a selectable tile around a hidden radio. */
const tile =
  "group relative box-border rounded-[1em] border border-cd-btn-line bg-white hover:border-cd-hover-line has-[input:checked]:border-primary has-[input:checked]:bg-cz-tile-on has-[input:checked]:shadow-[0_0_0_1px_var(--color-primary)] has-[input:focus-visible]:shadow-[0_0_0_3px_var(--color-cz-focus)]";
const tileLabel = "box-border flex h-full w-full cursor-pointer flex-col items-center justify-center";
const tileBadge = "-top-[0.7em] -right-[0.7em] h-[2em] w-[2em] shadow-[0_0_0_2px_#ffffff]";
const radio = "absolute h-px w-px opacity-0";
/** Their `.til .cap`. */
const cap = "mt-[0.4em] max-w-full overflow-hidden text-[1.15em] font-semibold text-ellipsis whitespace-nowrap text-body";

/** Their `.grp`: a rule above every group but the first. */
function Group({ children, first = false, className = "" }: { children: ReactNode; first?: boolean; className?: string }) {
  return <div className={`${first ? "pt-[1em]" : "mt-[1.2em] border-t border-cz-rule pt-[1.2em]"} ${className}`}>{children}</div>;
}

/** Their `.grp .lbl`: bold label, the bracketed part regular. */
function Lbl({ children, note, as: Tag = "h4", className = "" }: { children: ReactNode; note: string; as?: "h4" | "span"; className?: string }) {
  return (
    <Tag className={`text-[1.5em] leading-[1.3em] font-bold text-ink ${className}`}>
      {children} <span className="font-normal text-body">{note}</span>
    </Tag>
  );
}

/** The mockup's `.frmTxt input` / `.adv input[type=text]`: Inter2Third at ≥16px. */
const textInput =
  "box-border h-[1.75em] min-w-0 flex-[1_1_0] rounded-[5px] border border-cz-input-line bg-white/[0.01] px-[0.5em] font-[Inter2Third,Inter,'Helvetica_Neue',Arial,sans-serif] text-[length:max(16px,2.4em)] leading-[1.75em] text-ink shadow-[0_5px_10px_-5px_rgba(0,0,0,0.1)] outline-none focus:border-primary";

/** Unmocked: why Continue is off, as on desktop. */
function IssueNote({ issue }: { issue: DesignIssue }) {
  return (
    <p role="alert" className="mt-[1em] rounded-[0.8em] border border-cz-remove/30 bg-cz-remove/5 px-[1em] py-[0.7em] text-[1.25em] leading-[1.45em] text-cz-remove">
      {issue.message}
    </p>
  );
}

function ColorField({
  label,
  id,
  aria,
  value,
  onChange,
  invalid,
}: {
  label: string;
  id: string;
  aria: string;
  value: string;
  onChange: (hex: string) => void;
  invalid: boolean;
}) {
  const { text, bad, change, blur } = useHexText(value, onChange);
  return (
    <div className="flex items-center gap-[0.8em] [&+&]:mt-[1em]">
      <label htmlFor={id} className="flex-[0_0_30%] text-[1.3em] font-semibold text-body">
        {label}
      </label>
      <div className="flex min-w-0 flex-[1_1_0] items-center gap-[8px]">
        <input
          type="color"
          aria-label={aria}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="box-border h-[42px] w-[42px] flex-none cursor-pointer appearance-none rounded-[10px] border border-cz-input-line bg-white p-[3px] [&::-webkit-color-swatch]:rounded-[6px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        <input
          id={id}
          type="text"
          value={text}
          maxLength={7}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={bad || invalid || undefined}
          onChange={(e) => change(e.target.value)}
          onBlur={blur}
          className={`${textInput} uppercase ${bad || invalid ? "border-cz-remove" : ""}`}
        />
      </div>
    </div>
  );
}

/* ---- Scan quality ------------------------------------------------------------------ */

const TIP_OK = "Your QR code design meets our recommended settings for reliable scanning. Always test your QR code before printing or sharing.";
const TIP_WARN_COLORS =
  "Your current colors fall below our recommended contrast. Use a darker code on a lighter background, and always test your QR code before printing or sharing.";

/**
 * The pill's words for the design's actual verdict (JB: "must reflect actual
 * validation results"). The file covers the two colour cases; the pattern
 * and frame-text cases come from `designIssue` too, worded by JB (2026-12-10).
 */
function scanCopy(design: QrDesign, issue: DesignIssue | null) {
  if (!issue) return { warn: false, msg: "Looks good to scan", tip: TIP_OK };
  if (issue.field === "fg" || issue.field === "bg") {
    const inverted = luminance(design.fg) >= luminance(design.bg);
    return { warn: true, msg: inverted ? "Light code on dark, may not scan" : "Low contrast, may not scan", tip: TIP_WARN_COLORS };
  }
  const tip = `${issue.message} Always test your QR code before printing or sharing.`;
  return { warn: true, msg: issue.field === "pattern" ? "Corner style may not scan reliably" : "Frame text may be difficult to read", tip };
}

function ScanPill({ warn, msg, children, block = false }: { warn: boolean; msg: string; children?: ReactNode; block?: boolean }) {
  return (
    <span
      className={`${block ? "mt-[1.2em] flex" : "inline-flex"} max-w-full items-center gap-[0.5em] rounded-full border py-[0.4em] pr-[0.6em] pl-[0.9em] ${
        warn ? "border-cm-warn-line bg-cm-warn" : "border-cm-ok-line bg-cm-ok"
      }`}
    >
      <span className={`flex flex-none items-center justify-center ${warn ? "text-cm-warn-ico" : "text-cm-ok-ico"}`}>
        {warn ? <IcoScanWarn className="block h-[1.5em] w-[1.5em]" /> : <IcoScanOk className="block h-[1.5em] w-[1.5em]" />}
      </span>
      <span className={`min-w-0 text-[1.2em] leading-[1.3em] font-semibold ${warn ? "text-cm-warn-ink" : "text-cm-ok-ink"}`}>{msg}</span>
      {children}
    </span>
  );
}

/**
 * The pill's info icon and its tooltip. Closed by default; the close icon, a
 * tap outside or Escape close it. Positioned against the card heading (their
 * `.pvw .hd`), right-aligned, so it never leaves the screen.
 */
function ScanTip({ warn, tip }: { warn: boolean; tip: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <span ref={ref} className="static inline-flex">
      <a
        href="#"
        aria-label="About scan quality"
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          setOpen((o) => !o);
        }}
        className={`-my-[0.6em] -mr-[0.5em] -ml-[0.2em] flex h-[2.8em] w-[2.8em] items-center justify-center ${warn ? "text-cm-warn-ico" : "text-cm-ok-ink"}`}
      >
        <IcoInfo className="block h-[1.6em] w-[1.6em]" />
      </a>
      {open && (
        <span
          role="tooltip"
          className="absolute top-[calc(100%+0.9em)] right-0 z-[11] box-border w-[min(20em,calc(100vw-4.4em))] rounded-[0.9em] bg-cm-tip px-[1.1em] py-[1em] text-left text-[1.25em] leading-[1.5em] font-normal whitespace-normal text-cm-tip-ink shadow-[0.2em_0.6em_1em_-0.2em_rgba(0,0,0,0.35)] before:absolute before:right-[0.85em] before:bottom-full before:border-[0.45em] before:border-transparent before:border-b-cm-tip before:content-['']"
        >
          <span className="mb-[0.3em] block text-[1.05em] font-semibold text-white">QR Scan Quality</span>
          <a
            href="#"
            aria-label="Close"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
            }}
            className="absolute top-[0.5em] right-[0.5em] flex h-[2em] w-[2em] items-center justify-center rounded-full text-cm-tip-ink"
          >
            <IcoTipClose className="h-[1.1em] w-[1.1em]" />
          </a>
          <span>{tip}</span>
        </span>
      )}
    </span>
  );
}

/* ---- Enlarged preview ------------------------------------------------------------- */

/**
 * Their `.big`. While open the page behind cannot scroll — iOS ignores
 * `overflow: hidden` on the body, so the body is pinned in place instead —
 * and closing puts the customer back exactly where they were.
 */
function Enlarged({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  const closeRef = useRef<HTMLAnchorElement>(null);
  useLayoutEffect(() => {
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, width: b.width, overflowY: b.overflowY };
    b.position = "fixed";
    b.top = `-${y}px`;
    b.width = "100%";
    b.overflowY = "scroll";
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      Object.assign(b, prev);
      window.scrollTo({ top: y, behavior: "instant" });
      opener?.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Enlarged QR code preview"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 box-border flex items-center justify-center bg-[rgba(14,19,17,0.62)] px-[1.6em] py-[2em]"
    >
      <div className="box-border max-h-full w-full max-w-[40em] overflow-y-auto rounded-[2em] bg-white px-[1.6em] pt-[1.4em] pb-[1.6em] shadow-[0_3em_6em_-2em_rgba(14,19,17,0.5)]">
        <div className="flex items-center justify-between gap-[1em]">
          <h3 className="text-[1.7em] font-extrabold text-ink">Your QR Code</h3>
          <a
            ref={closeRef}
            href="#"
            aria-label="Close preview"
            onClick={(e) => {
              e.preventDefault();
              onClose();
            }}
            className="-mr-[0.4em] box-border flex h-[4em] w-[4em] items-center justify-center rounded-[1em] border border-cd-btn-line text-body"
          >
            <IcoRemove className="h-[1.8em] w-[1.8em]" />
          </a>
        </div>
        {children}
        <div className="mt-[1.4em]">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onClose();
            }}
            className="flex w-full items-center justify-center rounded-[0.7em] bg-primary px-[2.2em] py-[1em] text-[15px] leading-[1em] font-medium text-white hover:bg-primary-press"
          >
            Back to Customizing
          </a>
        </div>
      </div>
    </div>
  );
}

/* ---- The step --------------------------------------------------------------------- */

/** Their step strip (`.top`): done steps link back, the current one is solid. */
function Steps({ type, onChoose, onEdit }: { type: string; onChoose: () => void; onEdit: () => void }) {
  const tick = (
    <svg viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className="block h-[1.1em] w-[1.1em]">
      <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const stp =
    "flex flex-[1_1_auto] items-center justify-start gap-[0.61em] text-left text-[8px] no-underline max-[480px]:text-[1.67vw] after:mr-[0.4em] after:ml-[1em] after:block after:h-[0.25em] after:min-w-[1.2em] after:flex-1 after:bg-cm-step-rule after:content-['']";
  const num = "box-border flex h-[2.55em] w-[2.55em] shrink-0 items-center justify-center rounded-full text-[1.8em] font-bold";
  const ln1 = "m-0 text-[1.8em] leading-[1.2em] whitespace-nowrap";
  const back = (fn: () => void) => (e: MouseEvent) => {
    e.preventDefault();
    fn();
  };
  return (
    <div className="flex justify-start">
      <a href="/create" onClick={back(onChoose)} className={stp}>
        <span className={`${num} bg-cm-step-done text-primary`}>{tick}</span>
        <h5 className={`${ln1} font-medium text-muted`}>Choose</h5>
      </a>
      <a href={`/create?type=${encodeURIComponent(type)}`} onClick={back(onEdit)} className={stp}>
        <span className={`${num} bg-cm-step-done text-primary`}>{tick}</span>
        <h5 className={`${ln1} font-medium text-muted`}>Add&nbsp;Content</h5>
      </a>
      <div aria-current="step" className="flex flex-[0_0_auto] items-center justify-start gap-[0.61em] text-left text-[8px] max-[480px]:text-[1.67vw]">
        <span className={`${num} bg-primary text-white`}>3</span>
        <h5 className={`${ln1} font-bold text-primary`}>Customize</h5>
      </div>
    </div>
  );
}

export function MobileStepDesign({
  type,
  value,
  draft,
  setDraft,
  entitled,
  activation,
  busy,
  error,
  onChoose,
  onBack,
  onContinue,
}: {
  type: string;
  /** What the code encodes — the real content from step 2. */
  value: string;
  draft: DesignDraft;
  setDraft: (u: (d: DesignDraft) => DesignDraft) => void;
  /** Already paid: "Subscription required to download." is dropped. */
  entitled: boolean;
  /**
   * The file's two activation lines: a new dynamic code goes live at
   * checkout, a static one works as soon as it is downloaded. `null` (an
   * existing dynamic code being edited, already live) shows neither.
   */
  activation: "dynamic" | "static" | null;
  busy: boolean;
  error: string | null;
  onChoose: () => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const d = draft.design;
  const design = effectiveDesign(draft);
  const issue = designIssue(design);
  const scan = scanCopy(design, issue);
  const setDesign = (patch: Partial<QrDesign>) => setDraft((x) => ({ ...x, design: { ...x.design, ...patch } }));
  // A hand-picked colour clears the theme highlight (their advanced inputs).
  const setColor = (k: "fg" | "bg" | "fr", hex: string) => setDesign({ [k]: hex, theme: null });

  // Advanced Colors, Pattern and Corners start collapsed (JB).
  const [advOpen, setAdvOpen] = useState(false);
  const [patOpen, setPatOpen] = useState(false);
  const [crnOpen, setCrnOpen] = useState(false);
  const [big, setBig] = useState(false);
  const { uploading, logoError, fileRef, pickLogo, removeLogo, clearLogo, thumb } = useLogoUpload(type, draft, setDraft);

  const reset = () => {
    setAdvOpen(false);
    setPatOpen(false);
    setCrnOpen(false);
    clearLogo();
    setDraft(() => DEFAULT_DRAFT);
  };

  /**
   * Their `body.crKb`: while a text field has focus the sticky footer goes
   * back into the page, so it cannot sit on top of the field being typed in
   * or ride up on the keyboard.
   */
  const [typing, setTyping] = useState(false);
  const onFocusChange = () =>
    setTimeout(() => {
      const a = document.activeElement;
      setTyping(a instanceof HTMLInputElement && a.type === "text");
    }, 0);

  /**
   * The Preview QR shortcut hides while the finished preview is on screen and
   * comes back once it scrolls away (JB). "On screen" means a third of the
   * card is visible above the sticky footer, which would otherwise hide it.
   */
  const pvRef = useRef<HTMLDivElement>(null);
  const ftrRef = useRef<HTMLDivElement>(null);
  const [pvSeen, setPvSeen] = useState(false);
  useEffect(() => {
    const el = pvRef.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const footer = ftrRef.current?.offsetHeight ?? 0;
    const io = new IntersectionObserver(([e]) => setPvSeen(e.isIntersecting), {
      threshold: 0.35,
      rootMargin: `0px 0px -${footer}px 0px`,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const blocked = !!issue || uploading || busy;

  /** The design as the preview shows it, at whatever width it is drawn. */
  const code = (size: number, className: string, title?: string) => (
    <QrPreview value={value} design={design} size={size} shadow title={title} className={className} />
  );
  const plc =
    activation &&
    `${activation === "dynamic" ? "Dynamic QR codes activate after checkout." : "Static QR codes work as soon as you download them."}${
      entitled ? "" : " Subscription required to download."
    }`;

  return (
    <div className="min-h-dvh bg-white" onFocus={onFocusChange} onBlur={onFocusChange}>
      <CreateHeader logoOnly cust />
      <section className="bg-white pt-[min(20px,3.125vw)] leading-[normal]">
        <div className="mx-auto max-w-[528px] px-[min(20px,3.125vw)]">
          <Steps type={type} onChoose={onChoose} onEdit={onBack} />

            {/* ---- ttl ---- */}
            <div className={`${ROOT} mt-[1.8em] block text-center`}>
              <div>
                <h2 className="text-[2.6em] leading-[1.2em] font-extrabold tracking-[-0.02em] text-ink">Customize Your QR Code</h2>
                <p className="mx-auto mt-[0.35em] max-w-[26em] text-[1.4em] leading-[1.5em] text-muted">
                  Choose a design style, then personalize your QR code with frames, colors, patterns and more.
                </p>
              </div>
            </div>

            {/* ---- dsg: Custom is the working option; Branded waits for its
                templates (JB, as on desktop) and AI is Coming Soon. ---- */}
            <ul className={`${ROOT} mt-[1.4em] grid grid-cols-3 gap-[0.8em]`}>
              {[
                { v: "custom", ico: <IcoCustom className="block h-[2.8em] w-[2.8em]" />, t: "Custom Designs", s: "Frames, colors, patterns and corners.", on: true },
                { v: "branded", ico: <IcoBranded className="block h-[2.8em] w-[2.8em]" />, t: "Branded Designs", s: "Professional templates with your logo and brand colors.", on: false },
                { v: "ai", ico: <IcoAi className="block h-[2.8em] w-[2.8em]" />, t: "AI Designs", s: "Generate unique QR artwork with AI.", on: false, soon: true },
              ].map((c) => (
                <li
                  key={c.v}
                  className="group relative rounded-[1.4em] border border-cd-card-line bg-white shadow-[0_1px_2px_0_rgba(14,19,17,0.04)] has-[input:enabled]:hover:border-cd-hover-line has-[input:checked]:border-primary has-[input:checked]:bg-cz-card-on has-[input:checked]:shadow-[0_0_0_1px_var(--color-primary)] has-[input:focus-visible]:shadow-[0_0_0_3px_var(--color-cz-focus)]"
                >
                  <label className={`box-border flex min-h-full flex-wrap items-start gap-x-[0.6em] px-[0.8em] pt-[1em] pb-[1.1em] ${c.on ? "cursor-pointer" : "cursor-default"}`}>
                    <input type="radio" name="cuDsg" value={c.v} defaultChecked={c.v === "custom"} disabled={!c.on} className={radio} />
                    <span className={`flex h-[3em] w-[3em] flex-none items-center justify-center text-ink ${c.on ? "" : "opacity-55"}`}>{c.ico}</span>
                    <span className="min-w-0 flex-[1_1_0] pr-[1.6em]">
                      <span
                        className={`flex min-h-[1.85em] flex-wrap content-center items-center gap-x-[0.38em] gap-y-[0.3em] text-[1.3em] leading-[1.2em] font-bold ${
                          c.on ? "text-ink group-has-[input:checked]:text-primary-dark" : "text-muted"
                        }`}
                      >
                        {c.t}
                        {c.soon && (
                          <span className="rounded-full bg-cz-tag px-[0.6em] py-[0.2em] text-[0.77em] font-semibold whitespace-nowrap text-cz-tag-ink">Coming Soon</span>
                        )}
                      </span>
                    </span>
                    <span className={`mt-[0.55em] block flex-[1_0_100%] text-[1.1em] leading-[1.35em] text-muted ${c.on ? "" : "opacity-55"}`}>{c.s}</span>
                    <Badge className="top-[0.6em] right-[0.6em] h-[1.6em] w-[1.6em]" />
                  </label>
                </li>
              ))}
            </ul>

            {/* ---- opt ---- */}
            <div className={`${ROOT} mt-[1.4em] overflow-hidden rounded-[1.6em] border border-cd-card-line bg-white px-[1.4em] pt-[1.4em] pb-[1em] shadow-[0_1px_2px_0_rgba(14,19,17,0.04)]`}>
              <div className="flex flex-wrap items-center justify-between gap-x-[1em] gap-y-[0.6em]">
                <h3 className="text-[2em] font-extrabold tracking-[-0.01em] text-ink">Design Options</h3>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    reset();
                  }}
                  className="box-border inline-flex min-h-[2.83em] items-center gap-[0.5em] rounded-full border border-cd-btn-line bg-white px-[1em] py-[0.5em] text-[1.2em] font-semibold whitespace-nowrap text-ink hover:border-cd-hover-line hover:text-primary [&>svg]:h-[1.17em] [&>svg]:w-[1.17em] [&>svg]:flex-none"
                >
                  <IcoReset />
                  Reset to Default
                </a>
              </div>

              {/* ---- Frame: all nine in a 3 × 3 grid ---- */}
              <Group first>
                <h4 className="text-[1.5em] leading-[1.3em] font-bold text-ink">Frame</h4>
                <div className="mt-[0.8em] block">
                  <div className="pt-[0.7em]">
                    <ul className="grid grid-cols-3 gap-[0.8em]">
                      {FRAMES.map((fr) => (
                        <li key={fr.key} className={`${tile} aspect-[4/2.7]`}>
                          <label className={`${tileLabel} px-[0.4em] py-[0.6em]`}>
                            <input
                              type="radio"
                              name="cuFrm"
                              value={fr.key}
                              checked={d.frame === fr.key}
                              onChange={() => setDesign({ frame: fr.key })}
                              className={radio}
                              aria-label={fr.label}
                            />
                            {/* Each frame in its default colours and label: the
                                mockup's main.js keeps the frame thumbnails out
                                of the colour and frame-text updates, so a light
                                or inverted pick cannot wash the tiles out.
                                (Desktop predates that change and still follows
                                the design — JB: leave desktop unchanged.) */}
                            <QrPreview value={value} design={{ ...DEFAULT_DESIGN, frame: fr.key }} size={40} shadow className="w-[38%] flex-none" />
                            {fr.key === "none" && <span className={cap}>No Frame</span>}
                            <Badge className={tileBadge} />
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {frameHasText(d.frame) && (
                  <div className="mt-[1.2em] flex items-center gap-[1em] max-[480px]:flex-wrap">
                    <label htmlFor="cuFrmTxt" className="m-0 text-[1.3em] font-semibold text-body max-[480px]:flex-[1_0_100%]">
                      Frame text
                    </label>
                    <input
                      id="cuFrmTxt"
                      name="cuFrmTxt"
                      type="text"
                      maxLength={FRAME_TEXT_MAX}
                      autoComplete="off"
                      value={d.text}
                      onChange={(e) => setDesign({ text: e.target.value.slice(0, FRAME_TEXT_MAX) })}
                      className={`${textInput} w-auto`}
                    />
                    <span className="m-0 text-[1.2em] text-faint">{`${d.text.length}/${FRAME_TEXT_MAX}`}</span>
                  </div>
                )}
              </Group>

              {/* ---- Colors: seven themes, four to a row ---- */}
              <Group>
                <div className="flex items-center justify-between gap-[1em]">
                  <div className="min-w-0">
                    <Lbl note="(Theme)">Colors</Lbl>
                  </div>
                  <a
                    href="#"
                    aria-expanded={advOpen}
                    onClick={(e) => {
                      e.preventDefault();
                      setAdvOpen((o) => !o);
                    }}
                    className={`m-0 box-border inline-flex min-h-[2.72em] flex-none items-center gap-[0.48em] rounded-full border bg-white px-[0.88em] py-[0.48em] text-[1.25em] font-semibold whitespace-nowrap hover:border-cd-hover-line hover:text-primary ${
                      advOpen ? "border-cd-hover-line text-primary" : "border-cd-btn-line text-ink"
                    }`}
                  >
                    <IcoPalette className="h-[1.2em] w-[1.2em] flex-none" />
                    Advanced Colors
                    <IcoChevron className={`h-[1.04em] w-[1.04em] flex-none ${advOpen ? "rotate-180" : ""}`} />
                  </a>
                </div>
                <ul className="mt-[1.2em] grid grid-cols-4 gap-[0.8em]">
                  {THEMES.map((t) => (
                    <li key={t.key} className={`${tile} aspect-[4/2.7] min-w-0`}>
                      <label className={`${tileLabel} px-[0.2em] py-[0.4em]`}>
                        <input
                          type="radio"
                          name="cuClr"
                          value={t.key}
                          checked={d.theme === t.key}
                          onChange={() => setDesign({ fg: t.fg, bg: t.bg, fr: t.fr, theme: t.key })}
                          className={radio}
                        />
                        <QrPreview value={SWATCH_SAMPLE} design={{ ...DEFAULT_DESIGN, fg: t.fg, bg: t.bg }} plain size={26} className="w-[34%]" />
                        <span className={cap}>{t.label}</span>
                        <Badge className={tileBadge} />
                      </label>
                    </li>
                  ))}
                </ul>
                {advOpen && (
                  <div className="mt-[1.2em] rounded-[1.2em] border border-cz-adv-line bg-cz-adv p-[1.2em]">
                    <div className="block">
                      <ColorField label="Foreground" id="cuFgHex" aria="Foreground color" value={d.fg} onChange={(h) => setColor("fg", h)} invalid={issue?.field === "fg"} />
                      <ColorField label="Background" id="cuBgHex" aria="Background color" value={d.bg} onChange={(h) => setColor("bg", h)} invalid={false} />
                      <ColorField label="Frame" id="cuFrHex" aria="Frame color" value={d.fr} onChange={(h) => setColor("fr", h)} invalid={issue?.field === "fr"} />
                    </div>
                    <p className="mt-[1em] text-[1.2em] leading-[1.5em] text-muted">
                      Keep a dark code on a light background for the most reliable scans. Light or low-contrast combinations may not scan on every phone, so always test the final download.
                    </p>
                  </div>
                )}
                {issue && issue.field !== "pattern" && <IssueNote issue={issue} />}
              </Group>

              {/* ---- Pattern and Corners: collapsed rows ---- */}
              {(
                [
                  {
                    key: "pat",
                    open: patOpen,
                    toggle: () => setPatOpen((o) => !o),
                    ico: <IcoPatternRow className="block h-[2.2em] w-[2.2em]" />,
                    label: "Pattern",
                    note: "(QR Style)",
                    body: PATTERNS.map((p) => (
                      <li key={p} className={`${tile} aspect-square w-[17.6%] flex-[0_0_17.6%]`}>
                        <label className={tileLabel}>
                          <input type="radio" name="cuPat" value={p} checked={d.pattern === p} onChange={() => setDesign({ pattern: p })} className={radio} />
                          <ShapeSvg shapes={patternTile(p, 5, "#0e1311")} w={5} h={5} className="block h-auto w-[46%]" label={PATTERN_LABEL[p]} />
                          <Badge className={tileBadge} />
                        </label>
                      </li>
                    )),
                  },
                  {
                    key: "crn",
                    open: crnOpen,
                    toggle: () => setCrnOpen((o) => !o),
                    ico: <IcoCornersRow className="block h-[2.2em] w-[2.2em]" />,
                    label: "Corners",
                    note: "(Eye Style)",
                    body: CORNERS.map((c) => (
                      <li key={c} className={`${tile} aspect-square w-[17.6%] flex-[0_0_17.6%]`}>
                        <label className={tileLabel}>
                          <input type="radio" name="cuCrn" value={c} checked={d.corners === c} onChange={() => setDesign({ corners: c })} className={radio} />
                          <ShapeSvg shapes={cornerTile(c, 7, "#0e1311")} w={7} h={7} className="block h-auto w-[46%]" label={CORNER_LABEL[c]} />
                          <Badge className={tileBadge} />
                        </label>
                      </li>
                    )),
                  },
                ] as const
              ).map((row) => (
                <Group key={row.key}>
                  <a
                    href="#"
                    aria-expanded={row.open}
                    onClick={(e) => {
                      e.preventDefault();
                      row.toggle();
                    }}
                    className="-my-[1em] flex min-h-[3.6em] items-center gap-[1em] p-0 text-ink no-underline"
                  >
                    <span className="flex h-[3em] w-[3em] flex-none items-center justify-center text-ink">{row.ico}</span>
                    <span className="min-w-0 flex-[1_1_0]">
                      <Lbl as="span" note={row.note} className="block">
                        {row.label}
                      </Lbl>
                    </span>
                    <span className="-mr-[0.8em] flex h-[3.2em] w-[3.2em] flex-none items-center justify-center text-ink">
                      <IcoChevron className={`block h-[2em] w-[2em] transition-transform duration-150 ease-out ${row.open ? "rotate-180" : ""}`} />
                    </span>
                  </a>
                  {row.open && (
                    <div className="pt-[1.2em]">
                      <ul className="flex gap-[3%]">{row.body}</ul>
                    </div>
                  )}
                </Group>
              ))}
              {issue?.field === "pattern" && <IssueNote issue={issue} />}

              {/* ---- Logo: the toggle opens the upload under it ---- */}
              <Group>
                <div className="flex items-center gap-[1.2em]">
                  <label className="relative ml-[0.2em] box-border block h-[2.6em] w-[4.4em] flex-none cursor-pointer rounded-full bg-cd-btn-line p-[0.3em] has-[input:checked]:bg-primary has-[input:focus-visible]:shadow-[0_0_0_3px_var(--color-cz-focus)]">
                    <input
                      type="checkbox"
                      name="cuLgo"
                      value="1"
                      role="switch"
                      aria-label="Add a logo"
                      checked={draft.logoOn}
                      onChange={(e) => setDraft((x) => ({ ...x, logoOn: e.target.checked }))}
                      className="peer absolute h-px w-px opacity-0"
                    />
                    <i className="block h-[2em] w-[2em] rounded-full bg-white shadow-[0_1px_2px_rgba(14,19,17,0.2)] transition-[margin] duration-150 ease-out peer-checked:ml-[1.8em]" />
                  </label>
                  <div className="min-w-0 flex-[1_1_0]">
                    <Lbl note="(Optional)">Logo</Lbl>
                    <p className="mt-[0.2em] text-[1.2em] leading-[1.45em] text-muted">Add your logo, icon or image to the center of your QR code.</p>
                  </div>
                </div>
                {draft.logoOn && (
                  <div className="mt-[1.2em]">
                    {thumb ? (
                      <div className="flex items-center gap-[1.4em]">
                        {/* eslint-disable-next-line @next/next/no-img-element -- a picked file / bucket URL, not an app asset */}
                        <img src={thumb} alt="Logo preview" className="box-border block h-[5.2em] w-[5.2em] flex-none rounded-[1em] border border-cz-thumb-line bg-white object-contain p-[0.4em]" />
                        <div className="min-w-0">
                          <p className="overflow-hidden text-[1.4em] font-semibold text-ellipsis whitespace-nowrap text-ink">{uploading ? "Uploading…" : draft.logoName}</p>
                          <div className="mt-[0.3em] flex items-center gap-[1.6em]">
                            <label htmlFor="cuLgoFile" className="inline-flex cursor-pointer items-center gap-[0.38em] text-[1.3em] font-semibold text-primary [&>svg]:h-[1.08em] [&>svg]:w-[1.08em]">
                              <IcoReplace />
                              Replace
                            </label>
                            <a
                              href="#"
                              onClick={(e) => {
                                e.preventDefault();
                                removeLogo();
                              }}
                              className="inline-flex items-center gap-[0.38em] text-[1.3em] font-semibold text-cz-remove [&>svg]:h-[1.08em] [&>svg]:w-[1.08em]"
                            >
                              <IcoRemove />
                              Remove
                            </a>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <label htmlFor="cuLgoFile" className="relative block cursor-pointer rounded-[1.2em] border-2 border-dashed border-cz-upload-line px-[1.2em] py-[1.6em] text-center hover:border-cd-hover-line hover:bg-cd-hover">
                        <IcoUpload className="mx-auto block h-[2.6em] w-[2.6em] text-faint" />
                        <span className="mt-[0.6em] block text-[1.35em] font-semibold text-body">
                          <b className="font-semibold text-primary">Tap to upload</b> your logo
                        </span>
                        <span className="mt-[0.33em] block text-[1.2em] text-faint">PNG, JPG or SVG &middot; Max 2 MB &middot; Square images work best</span>
                      </label>
                    )}
                    <input
                      ref={fileRef}
                      id="cuLgoFile"
                      type="file"
                      name="cuLgoFile"
                      accept="image/png,image/jpeg,image/svg+xml"
                      onChange={(e) => pickLogo(e.target.files?.[0])}
                      className="absolute h-px w-px opacity-0"
                    />
                    {logoError && (
                      <p role="alert" className="mt-[0.8em] text-[1.25em] text-cz-remove">
                        {logoError}
                      </p>
                    )}
                    <p className="mt-[1em] flex items-start text-[1.2em] leading-[1.5em] text-muted">
                      <IcoInfo className="mt-[0.17em] mr-[0.58em] h-[1.25em] w-[1.25em] flex-none text-faint" />
                      A logo covers part of the code, so keep it small and scan-test your final download with a phone before printing.
                    </p>
                  </div>
                )}
              </Group>
            </div>

            {/* ---- pvw ---- */}
            <div className={`${ROOT} mt-[1.4em] block w-full`}>
              <div ref={pvRef} className="static overflow-hidden rounded-[1.6em] border border-cd-card-line bg-white p-[1.2em] shadow-[0_1px_2px_0_rgba(14,19,17,0.04)]">
                <div className="relative flex flex-wrap items-center justify-between gap-x-[1em] gap-y-[0.8em]">
                  <h3 className="text-[1.8em] font-extrabold tracking-[-0.01em] text-ink">Your QR Code</h3>
                  <ScanPill warn={scan.warn} msg={scan.msg}>
                    <ScanTip warn={scan.warn} tip={scan.tip} />
                  </ScanPill>
                </div>
                <div className="mt-[1em] flex items-center gap-[1.6em]">
                  <div className="flex min-w-0 flex-[0_0_38%] flex-col items-center gap-[0.8em]">
                    <div className="box-border w-[64%]">{code(84, "w-full", "Your QR code")}</div>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setBig(true);
                      }}
                      className="box-border flex min-h-[2.88em] w-[82%] items-center justify-center gap-[0.48em] rounded-[0.8em] bg-cm-enlarge px-[0.7em] py-[0.48em] text-[1.25em] font-bold tracking-[-0.01em] whitespace-nowrap text-ink no-underline"
                    >
                      <IcoEnlarge className="h-[1.2em] w-[1.2em] flex-none" />
                      Tap to enlarge
                    </a>
                  </div>
                  <div className="flex min-w-0 flex-[1_1_0] items-center self-stretch border-l border-line pl-[1.6em]">
                    <ul className="flex flex-col gap-[1.2em] p-0">
                      {["High-contrast design for reliable scanning", "Customize anytime in your account", "Download in PNG, JPG or SVG after checkout"].map((b) => (
                        <li key={b} className="flex max-w-[16em] items-start gap-[0.6em] text-[1.3em] leading-[1.35em] text-ink">
                          <IcoBenefitCheck className="mt-[0.1em] block h-[1.3em] w-[1.3em] flex-none text-cm-ok-ico" />
                          {b}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {plc && (
                  <p className="mt-[1em] flex items-start gap-[0.5em] text-left text-[1.13em] leading-[1.4em] tracking-[-0.02em] text-body">
                    <IcoInfo className="mt-[0.1em] block h-[1.2em] w-[1.2em] flex-none text-muted" />
                    {plc}
                  </p>
                )}
                {big && (
                  <Enlarged onClose={() => setBig(false)}>
                    <div className="mt-[1.2em] flex justify-center rounded-[1.6em] border border-cz-stage-line bg-[linear-gradient(180deg,#ebf6fa_0%,#eef6fa_60%,#f7fafd_100%)] px-[1.6em] py-[2em]">
                      {code(243, "w-full max-w-[24.3em]")}
                    </div>
                    <ScanPill warn={scan.warn} msg={scan.msg} block />
                  </Enlarged>
                )}
              </div>
            </div>

          {/* ---- ftr: sticky; the shortcut sits in it, above the CTA ---- */}
          <div
            ref={ftrRef}
            className={`${typing ? "static" : "sticky"} bottom-0 z-[16] -mx-[min(20px,3.125vw)] mt-[min(20px,3.125vw)] flex flex-col items-end gap-[min(14px,2.1875vw)] border-t border-cz-rule bg-white px-[min(20px,3.125vw)] pt-[min(14px,2.1875vw)] pb-[calc(min(14px,2.1875vw)+env(safe-area-inset-bottom,0px))]`}
          >
            {!big && !pvSeen && (
              <a
                href="#"
                aria-label="Preview QR code"
                onClick={(e) => {
                  e.preventDefault();
                  setBig(true);
                }}
                className="inline-flex items-center gap-[0.8em] rounded-full border border-cm-chip-line bg-white px-[1.6em] py-[0.4em] text-[10px] no-underline shadow-[0.2em_0.6em_1em_-0.2em_rgba(0,0,0,0.155)]"
              >
                <span className="flex h-[4em] w-[4em] flex-none items-center justify-center overflow-hidden rounded-[min(4px,0.625vw)] border border-cz-stage-line bg-cz-tile-on text-[0.85em]">
                  {code(24, "w-[23.8px] flex-none")}
                </span>
                <span className="text-[1.3em] font-bold whitespace-nowrap text-primary-dark">Preview QR</span>
              </a>
            )}
            {error && (
              <p role="alert" className="self-stretch text-center text-[13px] text-cz-remove">
                {error}
              </p>
            )}
            <a
              href="#"
              aria-disabled={blocked || undefined}
              onClick={(e) => {
                e.preventDefault();
                if (!blocked) onContinue();
              }}
              className={`flex items-center justify-center gap-[0.6em] self-stretch rounded-[0.7em] px-[2.2em] py-[1.05em] text-[16px] leading-[1em] font-semibold text-white transition-colors ${
                blocked ? "cursor-not-allowed bg-primary/50" : "bg-primary hover:bg-primary-press"
              }`}
            >
              {busy ? "Saving…" : "Continue to Download"}
              <IcoArrowRightBold className="h-[1.15em] w-[1.15em]" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
