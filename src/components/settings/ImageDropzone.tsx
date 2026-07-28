"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function ImageDropzone({
  value, onChange, label = "Drag & drop an image, or click to browse", className, aspect = "aspect-square",
}: {
  value?: string;
  onChange: (dataUrl: string | undefined) => void;
  label?: string;
  className?: string;
  aspect?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const readFile = (file?: File) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); readFile(e.dataTransfer.files?.[0]); }}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed cursor-pointer overflow-hidden transition-colors",
        dragOver ? "border-primary bg-primary/5" : "border-border bg-muted/40 hover:bg-muted/70",
        !value && "p-6",
        value && aspect,
        className,
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => readFile(e.target.files?.[0])}
      />
      {value ? (
        <>
          <img src={value} alt="Preview" className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onChange(undefined); }}
            className="absolute top-2 right-2 p-1.5 rounded-full bg-background/90 text-foreground shadow hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </>
      ) : (
        <>
          <ImagePlus className="w-6 h-6 text-muted-foreground" />
          <p className="text-xs text-muted-foreground text-center">{label}</p>
        </>
      )}
    </div>
  );
}
