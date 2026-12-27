import { useEffect, useState } from "react";
import type { DeliveryFile } from "../../../../vendor/agenc-wallet/delivery-files.js";
import { whenWords } from "./JobTerms.js";
import { DeliveryText } from "./DeliveryText.js";

/** The time left to review, rounded up to the minute: "1 day 1 hour", "45 minutes". */
function timeLeftWords(ms: number): string {
  if (ms < 60_000) return "Less than a minute";
  const minutes = Math.ceil(ms / 60_000);
  return ([[Math.floor(minutes / 1440), "day"], [Math.floor(minutes / 60) % 24, "hour"], [minutes % 60, "minute"]] as const)
    .filter(([count]) => count > 0).map(([count, unit]) => `${count} ${unit}${count === 1 ? "" : "s"}`).join(" ");
}

export interface DeliveryManifestProps {
  text: string | null;
  literal?: boolean;
  files: readonly DeliveryFile[];
  previews?: ReadonlyMap<string, string>;
  repairs: readonly string[];
  verified: boolean;
  reviewEndsAt: number | null;
  onRetry: () => void;
  onRead: (file: DeliveryFile) => Promise<void>;
}
export function DeliveryManifest({ text, literal = false, files, previews, repairs, verified, reviewEndsAt, onRetry, onRead }: DeliveryManifestProps) {
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (reviewEndsAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= reviewEndsAt) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [reviewEndsAt]);
  return <section aria-label="Delivery manifest" className="market-sheet">
    <h4>Delivered work</h4>
    {reviewEndsAt !== null && <p>Review by {whenWords(reviewEndsAt)}. {reviewEndsAt > now ? timeLeftWords(reviewEndsAt - now) + " remaining." : "The review window has ended."} The job can pay automatically after that time.</p>}
    {(!verified || failed) && <p role="status">Payment approval is pending. The current delivery could not be verified. <button type="button" className="market-link" onClick={() => { setFailed(false); onRetry(); }}>Retry</button></p>}
    {repairs.length > 0 && <><h4>Files to repair</h4><ul>{repairs.map((r, i) => <li key={i}>{r}</li>)}</ul></>}
    {verified && text !== null && <DeliveryText text={text} literal={literal} className="market-request" />}
    {verified && files.length > 0 && <ul className="market-files">{files.map(file => {
      const preview = previews?.get(file.name);
      return <li key={file.name} className="market-file">
        <div className="market-file-line">
          <button type="button" className="market-link market-file-name" onClick={() => void onRead(file).catch(() => setFailed(true))}>{file.name}</button>
          <span>{file.bytes.toLocaleString()} bytes · {file.type}</span>
          <small className="market-delivery-address">{file.sha256}</small>
        </div>
        {preview?.trim() && <DeliveryText text={preview} />}
      </li>;
    })}</ul>}
  </section>;
}
