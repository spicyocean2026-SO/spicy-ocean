"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Button } from "@/components/ui/button";

export function SaveBar({
  visible, onSave, onDiscard, saving,
}: {
  visible: boolean;
  onSave: () => void;
  onDiscard: () => void;
  saving?: boolean;
}) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="sticky bottom-4 z-10 mt-6 flex items-center justify-between gap-4 rounded-2xl border border-border bg-card/95 backdrop-blur-sm px-5 py-3.5 shadow-lg"
        >
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <span className="w-2 h-2 rounded-full bg-warning animate-pulse-soft" />
            Unsaved changes
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onDiscard} disabled={saving}>Discard</Button>
            <Button size="sm" onClick={onSave} disabled={saving} className="gradient-primary text-primary-foreground">
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
