import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import toast from 'react-hot-toast';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ScanLine,
  Search,
  XCircle,
} from 'lucide-react';
import { adminApi } from '../api/adminApi.js';
import { getErrorMessage } from '../api/client.js';

const SCANNER_ELEMENT_ID = 'passme-qr-reader';

export default function QrScannerPanel({ onCheckedIn }) {
  const scannerRef = useRef(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore teardown errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const verifyPayload = async (rawPayload) => {
    setBusy(true);
    setResult(null);
    try {
      const response = await adminApi.verifyTicket({ qrData: rawPayload });
      setResult({
        kind: response.data?.valid ? 'valid' : 'warn',
        message: response.message,
        ticket: response.data?.ticket || null,
        raw: rawPayload,
      });
    } catch (err) {
      const resData = err?.response?.data;
      setResult({
        kind: 'error',
        message: getErrorMessage(err, 'Ticket verification failed.'),
        ticket: resData?.data?.ticket || null,
        raw: rawPayload,
      });
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setResult(null);
    try {
      const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
      scannerRef.current = scanner;
      setCameraActive(true);

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        async (decodedText) => {
          await stopCamera();
          setManualCode(decodedText.startsWith('{') ? '' : decodedText);
          await verifyPayload(decodedText);
        },
        () => {
          // Ignore per-frame decode misses
        }
      );
    } catch (err) {
      setCameraActive(false);
      toast.error(
        err?.message || 'Camera access denied or unavailable. Use manual code entry.'
      );
    }
  };

  const handleManualVerify = async (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await verifyPayload(manualCode.trim());
  };

  const handleCheckIn = async () => {
    const code = result?.ticket?.ticketCode || result?.raw;
    if (!code) return;

    setBusy(true);
    try {
      const response = await adminApi.checkInTicket({ ticketCode: code });
      toast.success(response.message);
      setResult({
        kind: 'checked_in',
        message: response.message,
        ticket: response.data?.ticket || null,
        raw: code,
      });
      if (onCheckedIn) onCheckedIn();
    } catch (err) {
      const msg = getErrorMessage(err, 'Check-in failed.');
      toast.error(msg);
      setResult({
        kind: 'error',
        message: msg,
        ticket: err?.response?.data?.data?.ticket || result?.ticket || null,
        raw: code,
      });
    } finally {
      setBusy(false);
    }
  };

  const bannerTone = {
    valid: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    checked_in: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    warn: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-rose-200 bg-rose-50 text-rose-900',
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Scanner & manual lookup column */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Gate QR scanner
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Scan a student pass or enter the <span className="font-mono">PM-</span> code manually.
            </p>
          </div>

          <button
            type="button"
            onClick={cameraActive ? stopCamera : startCamera}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              cameraActive
                ? 'border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'bg-teal-600 text-white hover:bg-teal-700'
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-4 w-4" aria-hidden="true" />
                Stop camera
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" aria-hidden="true" />
                Start camera
              </>
            )}
          </button>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
          <div
            id={SCANNER_ELEMENT_ID}
            className={cameraActive ? 'min-h-[260px] w-full' : 'hidden'}
          />
          {!cameraActive && (
            <div className="flex h-52 flex-col items-center justify-center px-4 text-center">
              <ScanLine className="h-9 w-9 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-xs font-medium text-slate-600">
                Camera is idle. Click &ldquo;Start camera&rdquo; to scan a QR pass.
              </p>
            </div>
          )}
        </div>

        <form onSubmit={handleManualVerify} className="mt-5">
          <label
            htmlFor="manual-ticket-code"
            className="block text-xs font-semibold text-slate-700"
          >
            Manual pass code verification
          </label>
          <div className="mt-1.5 flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="manual-ticket-code"
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="PM-3A9F0C12"
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 font-mono text-sm uppercase focus:border-teal-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={busy || !manualCode.trim()}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:bg-slate-300"
            >
              Verify
            </button>
          </div>
        </form>
      </div>

      {/* Verification result & atomic check-in panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Verification result
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Each pass can only be checked in once across all entry gates.
        </p>

        {!result ? (
          <div className="mt-6 flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 text-center">
            <p className="text-sm font-medium text-slate-600">
              No pass scanned yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Scan a QR code or verify a pass code to see attendee details and check in.
            </p>
          </div>
        ) : (
          <div className={`mt-5 rounded-xl border p-4 ${bannerTone[result.kind]}`}>
            <div className="flex items-start gap-2.5">
              {result.kind === 'valid' || result.kind === 'checked_in' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              ) : result.kind === 'warn' ? (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{result.message}</p>

                {result.ticket && (
                  <dl className="mt-3 space-y-1.5 border-t border-black/10 pt-3 text-xs">
                    <div className="flex justify-between gap-2">
                      <dt className="opacity-75">Pass code</dt>
                      <dd className="font-mono font-semibold">
                        {result.ticket.ticketCode}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="opacity-75">Attendee</dt>
                      <dd className="font-semibold">
                        {result.ticket.user?.name || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="opacity-75">Email</dt>
                      <dd className="truncate">{result.ticket.user?.email || '—'}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="opacity-75">Event</dt>
                      <dd className="truncate font-medium">
                        {result.ticket.event?.title || '—'}
                      </dd>
                    </div>
                    {result.ticket.checkedInAt && (
                      <div className="flex justify-between gap-2">
                        <dt className="opacity-75">Checked in at</dt>
                        <dd className="font-mono">
                          {new Date(result.ticket.checkedInAt).toLocaleString('en-IN')}
                        </dd>
                      </div>
                    )}
                  </dl>
                )}

                {result.kind === 'valid' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCheckIn}
                    className="mt-4 w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:bg-slate-400"
                  >
                    {busy ? 'Checking in...' : 'Confirm entry check-in'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
