import { useRef, useState, type ReactNode } from "react";
import { toPng, toSvg } from "html-to-image";
import { Download, Image, Maximize2, X, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  title: string;
  subtitle?: string;
  kind?: string;
  children: ReactNode;
  className?: string;
}

export function ChartPanel({ title, subtitle, kind, children, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  const download = async (kind: "png" | "svg") => {
    if (!ref.current) return;
    try {
      const url =
        kind === "png"
          ? await toPng(ref.current, { pixelRatio: 2, backgroundColor: "#ffffff" })
          : await toSvg(ref.current);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title.replace(/\s+/g, "_").toLowerCase()}.${kind}`;
      a.click();
    } catch (e) {
      console.error(e);
    }
  };

  const body = (
    <div
      className={cn(
        "rounded-2xl border border-border/70 bg-card/85 backdrop-blur-md shadow-elegant overflow-hidden",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {kind && (
              <span className="text-[10px] font-semibold uppercase tracking-widest px-1.5 py-0.5 rounded bg-primary/10 text-primary">
                {kind}
              </span>
            )}
            <h3 className="font-display text-[15px] font-semibold truncate" title={title}>
              {title}
            </h3>
          </div>
          {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <IconBtn onClick={() => download("png")} title="Download PNG">
            <Image className="w-3.5 h-3.5" />
          </IconBtn>
          <IconBtn onClick={() => download("svg")} title="Download SVG">
            <Code2 className="w-3.5 h-3.5" />
          </IconBtn>
          <IconBtn onClick={() => setFull((v) => !v)} title="Fullscreen">
            {full ? <X className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </IconBtn>
        </div>
      </div>
      <div ref={ref} className="px-3 pb-4 pt-1">
        <div style={{ width: "100%", height: full ? "70vh" : 260 }}>{children}</div>
      </div>
    </div>
  );

  if (!full) return body;
  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md grid place-items-center p-6">
      <div className="w-full max-w-6xl">{body}</div>
    </div>
  );
}

function IconBtn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="h-7 w-7 rounded-md grid place-items-center text-muted-foreground hover:text-foreground hover:bg-secondary transition"
    >
      {children}
    </button>
  );
}

export { Download };
