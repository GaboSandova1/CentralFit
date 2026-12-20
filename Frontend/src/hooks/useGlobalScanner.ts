import { useCallback, useEffect, useRef } from 'react';

type ScanHandler = (cedula: string) => Promise<void> | void;

export default function useGlobalScanner(onScan: ScanHandler) {
  const onScanRef = useRef(onScan);
  const checkInInFlight = useRef(false);
  const pendingScanRef = useRef<string | null>(null);
  const lastScanRef = useRef<{ cedula: string; at: number } | null>(null);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  const runScan = useCallback(async function run(cedula: string): Promise<void> {
    checkInInFlight.current = true;
    try {
      await onScanRef.current(cedula);
    } finally {
      const next = pendingScanRef.current;
      pendingScanRef.current = null;
      if (next) {
        await run(next);
      } else {
        checkInInFlight.current = false;
      }
    }
  }, []);

  const processScan = useCallback((cedula: string) => {
    const now = Date.now();
    const lastScan = lastScanRef.current;
    if (lastScan && lastScan.cedula === cedula && now - lastScan.at < 2000) return;
    lastScanRef.current = { cedula, at: now };

    if (checkInInFlight.current) {
      pendingScanRef.current = cedula;
      return;
    }

    void runScan(cedula);
  }, [runScan]);

  useEffect(() => {
    let buffer = '';
    let lastKey = 0;
    let scanTarget: HTMLInputElement | HTMLTextAreaElement | null = null;
    let originalValue = '';

    const restoreScanTarget = () => {
      if (!scanTarget) return;

      const prototype = scanTarget instanceof HTMLInputElement
        ? HTMLInputElement.prototype
        : HTMLTextAreaElement.prototype;
      const valueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;
      valueSetter?.call(scanTarget, originalValue);
      scanTarget.dispatchEvent(new Event('input', { bubbles: true }));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const now = Date.now();
      if (now - lastKey > 80) {
        buffer = '';
        scanTarget = null;
      }
      lastKey = now;

      if (/^\d$/.test(event.key)) {
        const target = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement
          ? event.target
          : null;
        if (buffer && target !== scanTarget) buffer = '';
        if (!buffer) {
          scanTarget = target;
          originalValue = target?.value ?? '';
        }
        buffer += event.key;
        return;
      }

      if (event.key === 'Enter' && buffer.length >= 7 && buffer.length <= 8) {
        event.preventDefault();
        event.stopPropagation();
        restoreScanTarget();
        const cedula = buffer;
        buffer = '';
        scanTarget = null;
        window.dispatchEvent(new CustomEvent('centralFitScannerRead', { detail: { cedula } }));
        void processScan(cedula);
        return;
      }

      buffer = '';
      scanTarget = null;
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [processScan]);
}
