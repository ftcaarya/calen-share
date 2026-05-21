"use client";

import { useState } from "react";
import QRCode from "react-qr-code";
import { Card, CardBody } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IconCheck, IconCopy, IconQr, IconShare } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";

export function ShareCard({ shareUrl }: { shareUrl: string }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(true);
  const { toast } = useToast();

  function copy() {
    navigator.clipboard.writeText(shareUrl).then(
      () => {
        setCopied(true);
        toast({ title: "Link copied", variant: "success" });
        setTimeout(() => setCopied(false), 1800);
      },
      () => toast({ title: "Couldn't copy", variant: "error" }),
    );
  }

  async function nativeShare() {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: "Join my calendar", url: shareUrl });
      } catch {
        // user cancelled
      }
    } else {
      copy();
    }
  }

  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Share</h3>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowQr((v) => !v)}
            aria-label="Toggle QR code"
          >
            <IconQr className="h-4 w-4" />
            {showQr ? "Hide QR" : "Show QR"}
          </Button>
        </div>
        <p className="mt-1 text-xs text-fg-muted">
          Anyone with this link can join the calendar.
        </p>

        <div className="mt-3 flex gap-2">
          <input
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="h-9 flex-1 rounded-md border border-app bg-surface-2 px-2 text-xs"
          />
          <Button size="sm" variant="outline" onClick={copy}>
            {copied ? <IconCheck className="h-4 w-4" /> : <IconCopy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>

        <Button size="sm" variant="ghost" className="mt-2 w-full" onClick={nativeShare}>
          <IconShare className="h-4 w-4" />
          Share via…
        </Button>

        {showQr ? (
          <div className="mt-4 flex justify-center rounded-lg bg-white p-3">
            <QRCode value={shareUrl} size={160} />
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}
