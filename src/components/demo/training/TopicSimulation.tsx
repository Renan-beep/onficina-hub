import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Maximize2 } from "lucide-react";

/**
 * Compact, focused simulation for a single training topic.
 * Click to open in a larger zoomed dialog.
 */

interface AnimFrame {
  elements: React.ReactNode;
  label: string;
  cursor?: { x: number; y: number };
}

interface Props {
  frames: AnimFrame[];
  descricao?: string;
  titulo?: string;
}

const SimView = ({
  frames,
  scale = 1,
  minHeight = 160,
}: {
  frames: AnimFrame[];
  scale?: number;
  minHeight?: number;
}) => {
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    setFrameIndex(0);
  }, [frames]);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % frames.length);
    }, 2200);
    return () => clearInterval(timer);
  }, [frames.length]);

  const frame = frames[frameIndex % frames.length];
  const fs = (px: number) => `${px * scale}px`;

  return (
    <div
      className="relative w-full rounded-lg border border-white/10 bg-[#0a0a0a] overflow-hidden select-none"
      style={{ minHeight: minHeight * scale }}
    >
      {/* Mini browser chrome */}
      <div
        className="flex items-center bg-[#1a1a1a] border-b border-white/10"
        style={{ gap: 4 * scale, padding: `${4 * scale}px ${8 * scale}px` }}
      >
        <div className="flex" style={{ gap: 2 * scale }}>
          <div
            className="rounded-full bg-[#ff5f57]"
            style={{ height: 6 * scale, width: 6 * scale }}
          />
          <div
            className="rounded-full bg-[#ffbd2e]"
            style={{ height: 6 * scale, width: 6 * scale }}
          />
          <div
            className="rounded-full bg-[#28c840]"
            style={{ height: 6 * scale, width: 6 * scale }}
          />
        </div>
        <div
          className="flex-1 rounded bg-white/5 text-muted-foreground"
          style={{
            marginLeft: 8 * scale,
            padding: `${2 * scale}px ${6 * scale}px`,
            fontSize: fs(6),
          }}
        >
          onficina.com.br
        </div>
        <div className="flex items-center" style={{ gap: 2 * scale }}>
          <div
            className="rounded-full bg-red-400 animate-pulse"
            style={{ height: 4 * scale, width: 4 * scale }}
          />
          <span className="text-muted-foreground" style={{ fontSize: fs(5) }}>
            REC
          </span>
        </div>
      </div>

      {/* Content area — usa zoom CSS para escalar UI interna */}
      <div
        className="p-3"
        style={{
          // @ts-expect-error zoom is supported in major browsers
          zoom: scale,
        }}
      >
        {frame.elements}
      </div>

      {/* Cursor */}
      {frame.cursor && (
        <div
          className="absolute pointer-events-none transition-all duration-700 ease-in-out z-20"
          style={{
            left: `${frame.cursor.x}%`,
            top: `${frame.cursor.y}%`,
            width: 10 * scale,
            height: 10 * scale,
          }}
        >
          <svg width={10 * scale} height={10 * scale} viewBox="0 0 12 12" fill="none">
            <path d="M1 1L5 11L6.5 6.5L11 5L1 1Z" fill="white" stroke="black" strokeWidth="0.5" />
          </svg>
        </div>
      )}

      {/* Label */}
      <div
        className="absolute left-1/2 -translate-x-1/2 rounded-full bg-black/70 border border-white/10"
        style={{
          bottom: 6 * scale,
          padding: `${2 * scale}px ${10 * scale}px`,
        }}
      >
        <span className="text-muted-foreground" style={{ fontSize: fs(7) }}>
          {frame.label}
        </span>
      </div>

      {/* Progress dots */}
      <div
        className="absolute flex"
        style={{ bottom: 6 * scale, right: 8 * scale, gap: 2 * scale }}
      >
        {frames.map((_, i) => (
          <div
            key={i}
            className={`rounded-full transition-all duration-300 ${
              i === frameIndex % frames.length ? "bg-primary" : "bg-white/20"
            }`}
            style={{
              height: 2 * scale,
              width: i === frameIndex % frames.length ? 8 * scale : 2 * scale,
            }}
          />
        ))}
      </div>
    </div>
  );
};

const TopicSimulation = ({ frames, descricao, titulo }: Props) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block w-full max-w-md cursor-zoom-in text-left"
        title="Clique para ampliar"
      >
        <SimView frames={frames} />
        <div className="absolute right-2 top-2 z-30 rounded-md bg-black/70 border border-white/10 p-1 opacity-80 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="h-3 w-3 text-white" />
        </div>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          {titulo && <DialogTitle>{titulo}</DialogTitle>}
          <div className="mx-auto w-full">
            <SimView frames={frames} scale={2.4} minHeight={200} />
          </div>
          {descricao && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              {descricao}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default TopicSimulation;
