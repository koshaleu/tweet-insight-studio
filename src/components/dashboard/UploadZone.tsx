import { useCallback, useState } from "react";
import { Upload, FileJson, AlertCircle } from "lucide-react";

interface Props {
  onLoad: (raw: unknown, filename: string) => void;
  error: string | null;
}

export function UploadZone({ onLoad, error }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      if (list.length === 0) return;
      setLoading(true);
      try {
        const parsedList: unknown[] = [];
        for (const f of list) {
          const text = await f.text();
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed)) parsedList.push(...parsed);
          else parsedList.push(parsed);
        }
        const name =
          list.length === 1 ? list[0].name : `${list.length} files (${list[0].name}…)`;
        onLoad(parsedList, name);
      } catch (e) {
        onLoad(null, list[0]?.name ?? "upload");
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    [onLoad],
  );

  return (
    <div className="w-full">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
        }}
        className={`relative flex flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed px-8 py-16 text-center transition-colors cursor-pointer ${
          dragOver
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/60 hover:bg-card/40"
        }`}
      >
        <input
          type="file"
          accept="application/json,.json"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) void handleFiles(e.target.files);
          }}
        />
        <div className="rounded-full bg-primary/10 p-4 text-primary">
          {loading ? <FileJson className="size-8 animate-pulse" /> : <Upload className="size-8" />}
        </div>
        <div className="space-y-1">
          <div className="font-display text-lg">
            {loading ? "Parsing…" : "Drop one or more Twitter/X export JSON files"}
          </div>
          <div className="text-sm text-muted-foreground">
            multi-account supported · processed entirely in your browser
          </div>
        </div>
      </label>
      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive-foreground">
          <AlertCircle className="size-4 mt-0.5 shrink-0 text-destructive" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
