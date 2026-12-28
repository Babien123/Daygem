"use client";

import { useEffect, useRef, useState } from "react";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { type CardData, shareCardBlob } from "@/platform/share-image";
import { sfx } from "@/platform/sfx";
import s from "./ShareSheet.module.css";

/**
 * Share a result as a picture and/or text. On phones the system share sheet gets both;
 * elsewhere you can copy the text, copy or save the picture.
 */
export function ShareSheet({
  text,
  card,
  draw,
  fileName,
  onClose,
  heading = "Share your result",
  alt = "Your result card",
  hint = "Spoiler-free: squares show how each round went, not the answers.",
  tall = false,
  lit = false,
}: {
  text: string;
  /** A result card to draw, or `draw` for any other picture. */
  card?: CardData;
  draw?: () => Promise<{ blob: Blob; url: string }>;
  fileName: string;
  onClose: () => void;
  heading?: string;
  alt?: string;
  hint?: string;
  /** The picture is story-shaped (9:16) instead of 4:5. */
  tall?: boolean;
  /** Sits on a bright page: the sheet is in its colours. */
  lit?: boolean;
}) {
  const [img, setImg] = useState<{ blob: Blob; url: string } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    (draw ? draw() : shareCardBlob(card!)).then((r) => alive && setImg(r), () => alive && setStatus("Couldn't draw the picture. The text still works."));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusTrap(panel);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const flash = (msg: string) => {
    setStatus(msg);
    sfx.hit(2);
    window.setTimeout(() => setStatus((m) => (m === msg ? null : m)), 2200);
  };

  const file = img ? new File([img.blob], `${fileName}.png`, { type: "image/png" }) : null;
  const canShareFiles = typeof navigator !== "undefined" && !!file && !!navigator.canShare?.({ files: [file] });

  const shareNative = async () => {
    try {
      if (file && canShareFiles) await navigator.share({ text, files: [file] });
      else await navigator.share({ text });
    } catch {
      /* cancelled */
    }
  };
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      flash("Text copied");
    } catch {
      setStatus("Copying isn't allowed here. Select the text below instead.");
    }
  };
  const copyImage = async () => {
    try {
      if (!img || typeof ClipboardItem === "undefined") throw new Error("no clipboard");
      await navigator.clipboard.write([new ClipboardItem({ "image/png": img.blob })]);
      flash("Picture copied");
    } catch {
      setStatus("This browser can't copy pictures. Use Save picture, or long-press it.");
    }
  };

  const hasShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return createPortal(
    <div className={s.backdrop} onClick={onClose} data-testid="share-sheet">
      <div className={`${s.panel}${lit ? " you" : ""}`} data-tall={tall || undefined} role="dialog" aria-modal="true" aria-label={heading} tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <h2 className={s.title}>{heading}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className={s.preview}>
          {img ? <img src={img.url} alt={alt} className={s.img} data-testid="share-image" /> : <div className={`skeleton ${s.imgSk}`} />}
        </div>
        <pre className={s.text} data-testid="share-text">
          {text}
        </pre>
        <div className={s.actions}>
          {hasShare && (
            <Button variant="accent" onClick={shareNative}>
              Share…
            </Button>
          )}
          <Button variant={hasShare ? "secondary" : "accent"} onClick={copyText}>
            Copy text
          </Button>
          <Button variant="secondary" onClick={copyImage} disabled={!img}>
            Copy picture
          </Button>
          {img ? (
            <a className={s.save} href={img.url} download={`${fileName}.png`}>
              Save picture
            </a>
          ) : null}
        </div>
        <p className={s.status} role="status">
          {status ?? hint}
        </p>
      </div>
    </div>,
    document.body,
  );
}
