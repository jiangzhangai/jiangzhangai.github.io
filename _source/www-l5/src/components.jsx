import React from "react";
import { NOTES_URL, PROFILE, PUBLISHED } from "./data.jsx";

const LangContext = React.createContext("en");
const TYPE_STEP = 200; // Milliseconds per character of the Chinese passage.
const EN_STEP = 50; // Per letter of the English passage: about the same time to read.
// Seal with ordinary type beside it goes at half that speed: each column brings two slips.
const stepOf = (text) => (text.includes("\n") ? 2 * TYPE_STEP : TYPE_STEP);

function useT() {
  const lang = React.useContext(LangContext);
  return (en, zh) => (lang === "zh" ? zh : en);
}

function Header({ dark, onToggle, onLang }) {
  const t = useT();
  return (
    <header className="site-header">
      <div className="header-tools">
        <button className="lang-button" onClick={onLang} aria-label={t("切换到中文", "Switch to English")}>
          <span className="ring-char">{t("E", "中")}</span>
        </button>
        <button className="theme-button" onClick={onToggle} aria-label={t("Toggle light and dark theme", "切换明暗主题")}>
          <span className={`taiji ${dark ? "is-dark" : ""}`} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

// The spine is a bookshelf: one cell per project, read from projects.json.
function Bookshelf({ onPiece, onSpine, onNotes, piecesEN }) {
  const t = useT();
  const [shelf, setShelf] = React.useState(null);
  const [open, setOpen] = React.useState(null);
  // An English name lies across the text, so it steps aside once its piece plays; the ring stays lit.
  const [playing, setPlaying] = React.useState(null);
  const lang = React.useContext(LangContext);
  const ref = React.useRef(null);

  React.useEffect(() => {
    // Always check for a newer list, so a change to the shelf reaches returning readers.
    fetch("/projects.json", { cache: "no-cache" }).then((response) => response.json()).then(setShelf).catch(() => setShelf(null));
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const close = (event) => { if (event.type === "keydown" ? event.key === "Escape" : !event.composedPath().includes(ref.current)) setOpen(null); };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    // A name can run past the bottom of a short screen.
    ref.current.querySelector(".shelf-name").scrollIntoView({ block: "nearest" });
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", close); };
  }, [open]);

  if (!shelf) return null;

  // Book pages live on this site and open in place; products are other sites and open in a new tab.
  const play = (owner, piece, glyphs) => {
    onPiece(piece, glyphs);
    if (piecesEN && piecesEN[piece]) setPlaying(owner);
  };
  // A book under a cell may play as a piece of its own; those not yet carried are shown dim (styles.css).
  const entry = (item, owner) => (
    <div className={`shelf-entry ${item.status === "soon" ? "is-soon" : ""}`} key={item.zh} onClick={item.piece && item !== owner ? (event) => { event.stopPropagation(); play(owner, item.piece, item.glyphs); } : undefined}>
      {item.status === "live"
        ? <a href={item.url} {...(item.url.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}><b>{t(item.en, item.zh)}</b></a>
        : <b>{t(item.en, item.zh)}</b>}
    </div>
  );

  const closeUnlessLink = (event) => { if (!event.target.closest("a")) setOpen(null); };
  // Anywhere on the spine but a cell or its name.
  const tapSpine = (event) => {
    if (event.target.closest(".shelf-cell, .shelf-name")) return;
    setOpen(null);
    setPlaying(null);
    onSpine();
  };

  // A name stands in the spine, running down under its cell: a book's full name, or AI's product. The cell closes it again.
  // A piece's name stays open when clicked, and the piece plays on the slips.
  // In English a ring shows its letter (charEn); one letter is set like the language ring's E, two (AI) smaller.
  const ringChar = (item) => (lang === "zh" ? item.char : item.charEn || item.char);
  const cell = (item) => (
    <li key={item.char}>
      <button className={`shelf-cell ${ringChar(item).length > 1 ? (/^[一-鿿]+$/.test(ringChar(item)) ? "is-two" : "is-latin") : /^[A-Z]$/.test(ringChar(item)) ? "is-letter" : ""} ${open === item ? "is-open" : ""}`}
        aria-label={`${ringChar(item)} ${t(item.en, item.zh)}`}
        aria-expanded={open === item}
        onClick={() => { setPlaying(null); setOpen(open === item ? null : item); }}>
        <span className="ring-char">{ringChar(item)}</span>
      </button>
      {open === item && (lang === "zh" || playing !== item) && <div className="shelf-name" onClick={item.piece ? () => play(item, item.piece, item.glyphs) : closeUnlessLink}>{(item.children || [item]).filter((child) => lang === "zh" || !child.piece || !piecesEN || piecesEN[child.piece]).map((child) => entry(child, item))}</div>}
    </li>
  );

  return (
    <nav className="bookshelf" ref={ref} aria-label={t("Projects", "项目书架")} onClick={tapSpine}>
      {/* The column 问道 heads the spine, a rule beneath it (John 2026-11-25). */}
      {shelf.column && <ul className="shelf-column">{shelf.column.map(cell)}</ul>}
      <ul>{shelf.thought.map(cell)}</ul>
      <ul className="shelf-canon">{shelf.canon.map(cell)}</ul>
      <ul className="shelf-commerce">{shelf.commerce.map(cell)}</ul>
      {/* A note to the author: its ring opens the form at once. Left out at the published address while the form has no address. */}
      {(NOTES_URL || !PUBLISHED) && <ul className="shelf-commerce shelf-notes"><li>
        <button className={`shelf-cell ${lang === "zh" ? "" : "is-letter"}`} aria-label={t("Leave a note", "留言")} onClick={() => { setOpen(null); onNotes(); }}>
          <span className="ring-char">{t("N", "留")}</span>
        </button>
      </li></ul>}
      <span className="shelf-seal" role="img" aria-label={t("Family seal", "家族印章")} />
    </nav>
  );
}

// What stands between  and  is the original text of the Laozi, shown as small seal images (seal_glyphs.js); punctuation stays text.
const sealChar = (char, i) => ((globalThis.SEAL_GLYPHS || {})[char]
  ? <svg className="seal-glyph" viewBox={globalThis.SEAL_VIEW} role="img" aria-label={char} key={i}><path d={(globalThis.SEAL_GLYPHS || {})[char]} /></svg>
  : char);
const withSeal = (text) => text.split(/[]/).map((part, i) => (i % 2 ? <span className="seal" key={i}>{[...part].map(sealChar)}</span> : part));
//  at the start of a line makes it a heading. An empty line is one blank slip.
// The column 问道 (John 2026-11-25):  marks a section heading and  a heading within a section, both set at the left and
// smaller than the title; in the title, what follows its dash is the subtitle, at half the size.
const withSub = (text) => {
  const at = text.indexOf("——") >= 0 ? text.indexOf("——") : text.indexOf(" — ");
  return at < 0 ? withSeal(text) : [...withSeal(text.slice(0, at)), <span className="typed-sub" key="sub">{text.slice(at)}</span>];
};
const paragraph = (text, key, gloss) => (
  <p className={`${gloss ? "typed-gloss " : ""}${key ? "typed-passage " : ""}${text[0] === "" ? "typed-heading" : ""}${text[0] === "" ? "typed-subhead" : ""}${text[0] === "" ? "typed-subhead2" : ""} ${text[0] === "" ? "typed-source" : ""}`} key={key}>
    {text ? (text[0] === "" ? withSub(text.slice(1)) : withSeal(text.replace(/^[\ue002\ue003\ue004\ue005]/, ""))) : "　"}
  </p>
);

// Each new character fades in instead of appearing at once (styles.css). The fade outlasts several characters, so they run together.
// Only the newest characters of a run are separate elements: once faded, they merge into the plain text.
const ink = (p) => {
  const kids = p.props.children;
  if (!Array.isArray(kids)) return p;
  return React.cloneElement(p, null, kids.map((kid, i) => {
    if (typeof kid !== "string") return kid;
    const chars = [...kid];
    const cut = Math.max(0, chars.length - 12);
    return <React.Fragment key={`ink${i}`}>{chars.slice(0, cut).join("")}{chars.slice(cut).map((char, n) => <span className="ink" key={cut + n}>{char}</span>)}</React.Fragment>;
  }));
};

// Only the line being typed changes: a piece can run to thousands of seal images, too many to redraw for each character.
const Line = React.memo(({ text, n, gloss, still }) => (still ? paragraph(text, n, gloss) : ink(paragraph(text, n, gloss))));

// A line wholly in seal is cut into columns, each with the same characters in ordinary type on the next slip, so few would otherwise read it. Both write together.
const withGloss = (line, size) => {
  if (line[0] !== "") return [{ text: line }];
  const chars = [...line.replace(/[]/g, "")];
  const rows = [];
  for (let i = 0; i < chars.length; i += size || chars.length) {
    const column = chars.slice(i, i + (size || chars.length)).join("");
    rows.push({ text: `${column}` }, { text: column, gloss: true });
  }
  return rows;
};

// A reader's note to the author, sent privately (NOTES_URL in data.jsx). Not a comment area: nothing is shown, kept or answered on the page.
function Notes({ onClose }) {
  const t = useT();
  const lang = React.useContext(LangContext);
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState("writing");
  // Left empty by people; filled only by robots that fill every field.
  const trap = React.useRef(null);
  React.useEffect(() => {
    const onKey = (event) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  // After “Received”, the note closes by itself three seconds later (John 2026-11-18).
  React.useEffect(() => {
    if (status !== "sent") return undefined;
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [status]);
  const send = (event) => {
    event.preventDefault();
    if (!message.trim()) return;
    if (!NOTES_URL) { setStatus("preview"); return; }
    setStatus("sending");
    fetch(NOTES_URL, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      // _subject, Formspree's own field, heads the email John receives.
      body: JSON.stringify({ _subject: t("Site note", "网站留言"), lang, message: message.trim(), _gotcha: trap.current.value }),
    }).then((response) => setStatus(response.ok ? "sent" : "failed")).catch(() => setStatus("failed"));
  };
  const said = {
    sent: t("Received. Thank you!", "已收到，谢谢！"),
    failed: t("It didn't go through. Please try again later.", "没有发出去，请稍后再试。"),
    preview: t("Preview: not connected yet, so nothing was sent.", "预览：尚未接通，留言没有发出。"),
  }[status];
  return (
    <div className="notes-backdrop" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <form className="notes" onSubmit={send} aria-label={t("Leave a note", "留言")}>
        <p className="notes-title">{t("Leave a note", "留言")}</p>
        <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={3000} rows={6} required autoFocus
          placeholder={t("Your comments and corrections are welcome", "欢迎您批评指正")} disabled={status === "sending" || status === "sent"} />
        <input ref={trap} className="notes-trap" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {said && <p className="notes-said">{said}</p>}
        <div className="notes-buttons">
          <button type="button" onClick={onClose}>{status === "sent" ? t("Close", "关闭") : t("Cancel", "取消")}</button>
          {status !== "sent" && <button type="submit" className="notes-send" disabled={status === "sending" || !message.trim()}>{status === "sending" ? t("Sending…", "发送中…") : t("Send", "发送")}</button>}
        </div>
      </form>
    </div>
  );
}

// On the Chinese side a chosen book runs on bamboo slips; the home page is modern prose, set across the page (prose below).
function Hero({ typedText, fullText, fading, held, onHold, slips, whole, onWhole }) {
  const t = useT();
  const lang = React.useContext(LangContext);
  const role = t(PROFILE.roleEn, PROFILE.roleZh);
  const [perColumn, setPerColumn] = React.useState(0);
  const rows = typedText.split("\n").flatMap((line) => withGloss(line, perColumn));
  const typedRef = React.useRef(null);
  const heroRef = React.useRef(null);
  const atNewest = React.useRef(true);
  // Lays the slips under the columns as this browser really set them: its font and text scaling can move and space the columns differently.
  const columns = React.useRef(0);
  const measuredShape = React.useRef("");
  const alignSlips = (force) => {
    const scroll = typedRef.current.firstChild;
    // Measuring every column for each character would slow a long piece: the width of the line being typed shows when a column is added.
    const typing = scroll.lastElementChild;
    const shape = `${scroll.children.length}:${typing.getBoundingClientRect().width}`;
    if (!force && shape === measuredShape.current) return;
    measuredShape.current = shape;
    // Measured across all the ordinary text, first column to last: a heading's larger type can sit slightly off,
    // and a browser's rounding, too small to see between two columns, adds up over many.
    const range = document.createRange();
    const centres = [...scroll.querySelectorAll("p:not(.typed-heading)")].filter((text) => !text.querySelector(".seal")).flatMap((text) => {
      range.selectNodeContents(text);
      return [...range.getClientRects()].filter((rect) => rect.width > 2).map((rect) => (rect.left + rect.right) / 2);
    }).filter((centre, i, all) => !i || Math.abs(centre - all[i - 1]) > 8); // The fading characters give a column several boxes.
    // A piece wholly in seal has no ordinary text: its images stand in, a sample of them being enough.
    if (!centres.length) {
      const images = scroll.querySelectorAll(".seal-glyph");
      for (let i = 0; i < images.length; i += i + 10 < images.length ? 10 : Math.max(1, images.length - 1 - i)) {
        const rect = images[i].getBoundingClientRect();
        const centre = (rect.left + rect.right) / 2;
        if (!centres.length || Math.abs(centre - centres[centres.length - 1]) > 8) centres.push(centre);
      }
    }
    // Only a new column or a resize changes the layout. The column being typed moves a little with each character, and the slips must not follow it.
    if (!centres.length || (!force && centres.length === columns.current)) return;
    columns.current = centres.length;
    if (centres.length > 2) centres.pop();
    const span = Math.abs(centres[centres.length - 1] - centres[0]);
    const line = parseFloat(getComputedStyle(scroll).lineHeight);
    const pitch = span > line / 2 ? span / Math.round(span / line) : line;
    scroll.style.setProperty("--slip", `${pitch.toFixed(2)}px`);
    const shift = scroll.getBoundingClientRect().right - centres[0] - pitch / 2;
    scroll.style.setProperty("--slip-x", `${(shift - Math.round(shift / pitch) * pitch).toFixed(2)}px`);
    // A whole number of slips fits the window, so none is left cut through at the right edge when the columns come to rest. What is left over goes evenly to both sides, whatever the screen.
    const box = typedRef.current;
    const room = box.getBoundingClientRect().width + (parseFloat(box.style.marginLeft) || 0) + (parseFloat(box.style.marginRight) || 0);
    const around = getComputedStyle(box.parentElement);
    const left = parseFloat(around.paddingLeft);
    const right = parseFloat(around.paddingRight);
    const side = (room % pitch + left + right) / 2;
    box.style.marginLeft = `${(side - left).toFixed(2)}px`;
    box.style.marginRight = `${(side - right).toFixed(2)}px`;
  };
  // The slips move on at an even speed, left to the browser so that the typing can't disturb it: a transition on a transform, retimed at each new column.
  // Scrolling won't do: it goes only by whole pixels, and Safari resets it as the text lays out. The blank slip kept at the left (styles.css) leaves the newest column in view.
  const touched = React.useRef(0);
  const followedWidth = React.useRef(0);
  const follow = () => {
    const el = typedRef.current;
    const scroll = el.firstChild;
    // Prose moves up in the same way. Its height is read from the layout: a transform would change the scrolling height.
    if (!slips) {
      followedWidth.current = scroll.offsetHeight;
      const box = getComputedStyle(el);
      const rise = scroll.offsetHeight + parseFloat(box.paddingTop) + parseFloat(box.paddingBottom) - el.clientHeight;
      if (rise <= 0) return;
      if (!scroll.style.transform) {
        const start = el.scrollTop;
        el.scrollTop = 0;
        scroll.style.transition = "none";
        scroll.style.transform = `translateY(${-start}px)`;
        scroll.getBoundingClientRect();
      }
      const text = getComputedStyle(scroll.lastElementChild);
      // An English letter takes a little under half the width of a Chinese character.
      const letter = lang === "zh" ? parseFloat(text.fontSize) + (parseFloat(text.letterSpacing) || 0) : parseFloat(text.fontSize) * 0.46;
      const seconds = 1.05 * (scroll.clientWidth / letter) * ((lang === "zh" ? stepOf(fullText) : EN_STEP) / 1000);
      scroll.style.transition = `transform ${seconds.toFixed(2)}s linear`;
      scroll.style.transform = `translateY(${-rise}px)`;
      return;
    }
    followedWidth.current = el.scrollWidth;
    const target = el.clientWidth - el.scrollWidth;
    if (target >= 0) return;
    if (!scroll.style.transform) {
      const start = el.scrollLeft;
      el.scrollLeft = 0;
      scroll.style.transition = "none";
      scroll.style.transform = `translateX(${-start}px)`;
      scroll.getBoundingClientRect();
    }
    // A little longer than a full column takes to type, so the slips are still moving when the next one starts. After short lines there is further to go in that time, so they go a little faster.
    const text = getComputedStyle(scroll.lastElementChild);
    const image = scroll.lastElementChild.querySelector(".seal-glyph");
    const letter = image ? image.getBoundingClientRect().height * 1.08 : parseFloat(text.fontSize) + (parseFloat(text.letterSpacing) || 0);
    const column = scroll.getBoundingClientRect().height - 2 * parseFloat(getComputedStyle(scroll).paddingTop);
    const seconds = 1.05 * (column / letter) * (stepOf(fullText) / 1000);
    scroll.style.transition = `transform ${seconds.toFixed(2)}s linear`;
    scroll.style.transform = `translateX(${-target}px)`;
  };
  // The reader's hand takes over: real scrolling, from where the slips are now.
  const handOver = () => {
    touched.current = Date.now();
    followedWidth.current = 0;
    const el = typedRef.current;
    const scroll = el.firstChild;
    if (!scroll.style.transform) return;
    const at = new DOMMatrix(getComputedStyle(scroll).transform);
    scroll.style.transition = "none";
    scroll.style.transform = "";
    if (slips) el.scrollLeft = -at.m41;
    else el.scrollTop = -at.m42;
  };
  // People tap moving text as they would a video: one tap stops it to read, the next goes on. A tap that only closes the open menu does neither, and a finished passage has nothing to stop.
  const onTap = () => {
    if (whole || typedText === fullText || document.querySelector(".shelf-name")) return;
    const scroll = typedRef.current.firstChild;
    if (!held.current) {
      onHold(true);
      scroll.getAnimations().forEach((motion) => motion.pause());
      return;
    }
    onHold(false);
    if (scroll.style.transform) {
      scroll.getAnimations().forEach((motion) => motion.play());
      return;
    }
    // The reader moved the slips by hand while stopped: go back to the newest column, or going on would show nothing.
    atNewest.current = true;
    touched.current = 0;
    follow();
  };
  // Two taps within 0.3 s are a double tap: the whole text at once, or back to the typing. Browsers differ on double clicks, so the taps are timed here,
  // and a single tap waits that long to be sure it is single (John 2026-11-18).
  const lastTap = React.useRef(0);
  const tapTimer = React.useRef(null);
  const onDoubleTap = () => {
    if (!whole) {
      if (typedText === fullText) return;
      handOver();
      atNewest.current = false;
      onWhole();
      return;
    }
    onWhole();
    // Back to the newest line or column; the typing goes on from there.
    atNewest.current = true;
    touched.current = 0;
  };
  const onPress = () => {
    if (document.querySelector(".shelf-name")) return;
    const now = Date.now();
    if (now - lastTap.current < 300) {
      clearTimeout(tapTimer.current);
      lastTap.current = 0;
      onDoubleTap();
      return;
    }
    lastTap.current = now;
    clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(onTap, 300);
  };
  // Another text always opens at its beginning, wherever the last one had got to. Two essays share this box and start with their title, so nothing else marks the change.
  React.useLayoutEffect(() => {
    const el = typedRef.current;
    atNewest.current = true;
    touched.current = 0;
    followedWidth.current = 0;
    el.firstChild.style.transition = "none";
    el.firstChild.style.transform = "";
    el.scrollTop = 0;
    el.scrollLeft = 0;
  }, [fullText]);
  React.useEffect(() => {
    if (!slips) return;
    // WeChat enlarges the type by its reader's font setting, but sizes in em don't follow. So the seal images and both columns' steps are worked out from the type as it really is, which keeps them one to one and each column on one slip.
    const measureColumn = () => {
      const scroll = typedRef.current.firstChild;
      const probe = scroll.appendChild(document.createElement("p"));
      probe.className = "typed-gloss";
      probe.style.cssText = "letter-spacing: 0; padding: 0";
      probe.textContent = "一";
      const range = document.createRange();
      range.selectNodeContents(probe);
      const type = range.getBoundingClientRect().height;
      probe.remove();
      const size = type * 1.35;
      const step = size * 1.08;
      const lineWidth = parseFloat(getComputedStyle(scroll).lineHeight);
      scroll.style.setProperty("--seal-size", `${size.toFixed(2)}px`);
      scroll.style.setProperty("--seal-side", `${((lineWidth - size) / 2).toFixed(2)}px`);
      scroll.style.setProperty("--seal-gap", `${(step - size).toFixed(2)}px`);
      scroll.style.setProperty("--gloss-gap", `${(step - type).toFixed(2)}px`);
      scroll.style.setProperty("--gloss-lead", `${((size - type) / 2).toFixed(2)}px`);
      setPerColumn(Math.floor((scroll.getBoundingClientRect().height - 2 * parseFloat(getComputedStyle(scroll).paddingTop)) / step));
    };
    measureColumn();
    const realign = () => { measureColumn(); alignSlips(true); };
    addEventListener("resize", realign);
    if (document.fonts) document.fonts.ready.then(realign);
    return () => {
      removeEventListener("resize", realign);
      typedRef.current.style.marginLeft = "";
      typedRef.current.style.marginRight = "";
      typedRef.current.firstChild.style.transition = "none";
      typedRef.current.firstChild.style.transform = "";
      followedWidth.current = 0;
      columns.current = 0;
    };
  }, [lang, slips]);
  React.useEffect(() => {
    const hero = heroRef.current;
    const el = typedRef.current;
    // Prose scrolls in its own box, downward. The reader's hand leaves the newest line; coming back near the end picks it up again.
    if (!slips) {
      const onProseScroll = () => {
        if (el.scrollHeight - el.clientHeight - el.scrollTop <= 60) atNewest.current = true;
        else if (Date.now() - touched.current < 1500) atNewest.current = false;
      };
      el.addEventListener("wheel", handOver, { passive: true });
      el.addEventListener("touchmove", handOver, { passive: true });
      el.addEventListener("scroll", onProseScroll, { passive: true });
      return () => {
        el.removeEventListener("wheel", handOver);
        el.removeEventListener("touchmove", handOver);
        el.removeEventListener("scroll", onProseScroll);
        el.firstChild.style.transition = "none";
        el.firstChild.style.transform = "";
        el.scrollTop = 0;
        atNewest.current = true;
        followedWidth.current = 0;
      };
    }
    // The Chinese passage scrolls sideways: wheeling down moves on to the columns at the left.
    // Only the reader's own hand counts as leaving the newest column; the page's own scrolling passes through other positions too.
    const onWheel = (event) => {
      handOver();
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) el.scrollLeft -= event.deltaY * (event.deltaMode ? 30 : 1);
    };
    const onScroll = () => {
      if (el.scrollWidth - el.clientWidth + el.scrollLeft <= 2) atNewest.current = true;
      else if (Date.now() - touched.current < 1500) atNewest.current = false;
    };
    hero.addEventListener("wheel", onWheel, { passive: true });
    el.addEventListener("touchmove", handOver, { passive: true });
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { hero.removeEventListener("wheel", onWheel); el.removeEventListener("touchmove", handOver); el.removeEventListener("scroll", onScroll); };
  }, [lang, slips]);
  React.useEffect(() => {
    const el = typedRef.current;
    if (!slips) {
      if (!typedText) {
        atNewest.current = true;
        followedWidth.current = 0;
        el.firstChild.style.transition = "none";
        el.firstChild.style.transform = "";
        el.scrollTop = 0;
      }
      if (atNewest.current && el.firstChild.offsetHeight !== followedWidth.current && Date.now() - touched.current > 1500) follow();
      return;
    }
    // New columns open at the left and push the old ones right, unless the reader has gone back to earlier columns.
    alignSlips();
    if (!typedText) {
      atNewest.current = true;
      el.firstChild.style.transition = "none";
      el.firstChild.style.transform = "";
      followedWidth.current = 0;
    }
    if (atNewest.current && el.scrollWidth !== followedWidth.current && Date.now() - touched.current > 1500) follow();
  }, [typedText]);
  return (
    <section className={`hero ${slips ? "" : "is-prose"}`} id="top" ref={heroRef} onClick={onPress}>
      <div className="hero-map" aria-hidden="true">
        <i className="contour contour-a" />
        <i className="contour contour-b" />
        <i className="contour contour-c" />
      </div>
      <div className="hero-copy">
        <h1 className="sr-only">{role}</h1>
        <div className={`typed ${fading ? "is-fading" : ""}`} ref={typedRef}>
          <div className="typed-scroll">
            {rows.map((row, i) => <Line key={i} text={row.text} n={i} gloss={row.gloss} still={!slips && !i} />)}
          </div>
        </div>
      </div>
    </section>
  );
}


export { LangContext, Header, Bookshelf, Hero, Notes, stepOf, EN_STEP };
