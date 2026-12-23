import { useRef, useState } from 'react';
import { Check, FileImage, Loader2, Trash2, Upload } from 'lucide-react';
import type { DocumentScanResult, PatientDraft } from '../types/patient';
import { FIELD_LABELS } from '../types/patient';
import { DESK_IMAGE_URL } from '../utils/intake';

interface DocumentScannerPanelProps {
  onApplyFields: (patch: Partial<PatientDraft>) => void;
}

export function DocumentScannerPanel({ onApplyFields }: DocumentScannerPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [fileName, setFileName] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DocumentScanResult | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Record<string, boolean>>({});
  const [appliedMessage, setAppliedMessage] = useState<string | null>(null);
  const [imgFallback, setImgFallback] = useState(false);

  const handleFile = (file: File | null) => {
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setError('Please select a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6 MB.');
      return;
    }

    setError(null);
    setResult(null);
    setAppliedMessage(null);
    setMimeType(file.type);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = () => {
      setPreviewUrl(typeof reader.result === 'string' ? reader.result : null);
    };
    reader.readAsDataURL(file);
  };

  const handleScan = async () => {
    if (!previewUrl) return;
    setIsScanning(true);
    setError(null);
    setAppliedMessage(null);

    try {
      const response = await fetch('/api/intake/scan-document', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: previewUrl,
          mimeType,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not read this document image.');
      }
      const scanResult = data as DocumentScanResult;
      setResult(scanResult);
      const initialChecks: Record<string, boolean> = {};
      Object.keys(scanResult.extractedFields || {}).forEach((k) => {
        initialChecks[k] = true;
      });
      setSelectedKeys(initialChecks);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to scan the image right now.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    const patch: Partial<PatientDraft> = {};
    let count = 0;
    for (const [k, v] of Object.entries(result.extractedFields)) {
      if (selectedKeys[k] && v !== undefined && v !== '') {
        (patch as Record<string, unknown>)[k] = v;
        count += 1;
      }
    }
    if (count === 0) return;
    onApplyFields(patch);
    setAppliedMessage(`Applied ${count} verified ${count === 1 ? 'field' : 'fields'} to your registration draft.`);
  };

  const handleClear = () => {
    setPreviewUrl(null);
    setFileName('');
    setResult(null);
    setError(null);
    setAppliedMessage(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const extractedEntries = result
    ? Object.entries(result.extractedFields || {}).filter(([, val]) => Boolean(val))
    : [];

  return (
    <div className="bg-white dark:bg-[#121c1a] border border-[#dce4e1] dark:border-[#20302d] rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-[#e7eeec] dark:border-[#1e2d2a]">
        <h2 className="font-display text-xl font-semibold text-[#112220] dark:text-[#edf4f2]">
          Scan photo ID or insurance card
        </h2>
        <p className="mt-1 text-sm text-[#455a56] dark:text-[#a7bdb8]">
          Upload a clear photo to auto-fill your name, date of birth, address, or insurance policy numbers. You review every field before saving.
        </p>
      </div>

      <div className="p-6 space-y-6">
        {!previewUrl ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFile(e.dataTransfer.files?.[0] || null);
            }}
            className="rounded-xl border border-dashed border-[#b6c7c2] dark:border-[#2f4540] bg-[#f9fbfa] dark:bg-[#0e1615] overflow-hidden"
          >
            <div className="relative h-44 w-full bg-[#e6eeeb] dark:bg-[#16221f] overflow-hidden">
              {!imgFallback ? (
                <img
                  src={DESK_IMAGE_URL}
                  alt="Calm sunlit desk surface prepared for document scanning"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFallback(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#e2ece9] to-[#f4f7f6] dark:from-[#162623] dark:to-[#0f1716]">
                  <FileImage className="w-10 h-10 text-[#647a75]" aria-hidden="true" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/15 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-sm font-medium">
                  Lay your card flat in bright, even light with no glare.
                </p>
              </div>
            </div>

            <div className="p-6 text-center">
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                id="document-upload-input"
                onChange={(e) => handleFile(e.target.files?.[0] || null)}
              />
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                Choose photo or drag here
              </button>
              <p className="mt-2.5 text-xs text-[#647a75] dark:text-[#859e98]">
                JPEG, PNG, or WebP up to 6 MB · Images are analyzed for extraction only and never stored permanently.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              <div className="w-full sm:w-64 shrink-0 rounded-lg overflow-hidden border border-[#dce4e1] dark:border-[#243632] bg-[#f2f6f5] dark:bg-[#0e1615]">
                <img
                  src={previewUrl}
                  alt={`Preview of ${fileName}`}
                  className="w-full h-44 object-contain"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-[#112220] dark:text-[#edf4f2] truncate">
                  {fileName}
                </p>
                <p className="mt-1 text-xs text-[#647a75] dark:text-[#859e98]">
                  Ready to extract visible registration fields.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleScan}
                    disabled={isScanning}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] disabled:opacity-60 text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {isScanning ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        Reading document...
                      </>
                    ) : (
                      <span>Extract details</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    disabled={isScanning}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-[#d6dfdc] dark:border-[#243632] text-sm font-medium text-[#455a56] dark:text-[#a7bdb8] hover:text-[#112220] dark:hover:text-[#edf4f2] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-4 rounded-lg border border-[#fecaca] dark:border-[#7f1d1d] bg-[#fef2f2] dark:bg-[#2a1212] text-sm text-[#991b1b] dark:text-[#fecaca]"
          >
            {error}
          </div>
        )}

        {result && (
          <div className="pt-5 border-t border-[#e7eeec] dark:border-[#1e2d2a] space-y-4 animate-fade-up">
            <div className="flex items-baseline justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-[#112220] dark:text-[#edf4f2]">
                  {result.documentType === 'insurance_card'
                    ? 'Insurance card detected'
                    : result.documentType === 'photo_id'
                      ? 'Photo ID detected'
                      : 'Review extracted details'}
                </h3>
                <p className="text-xs text-[#647a75] dark:text-[#859e98] mt-0.5">
                  {result.confidenceNote}
                </p>
              </div>
            </div>

            {extractedEntries.length > 0 ? (
              <>
                <div className="divide-y divide-[#eef3f1] dark:divide-[#1a2724] border border-[#dce4e1] dark:border-[#20302d] rounded-lg overflow-hidden">
                  {extractedEntries.map(([key, value]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between gap-4 px-4 py-3 bg-[#f9fbfa] dark:bg-[#0e1615] hover:bg-[#f2f6f5] dark:hover:bg-[#15211e] cursor-pointer"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedKeys[key])}
                          onChange={(e) =>
                            setSelectedKeys((prev) => ({ ...prev, [key]: e.target.checked }))
                          }
                          className="h-4 w-4 rounded border-[#cfd9d6] accent-[#0f766e] dark:accent-[#2dd4bf] shrink-0"
                        />
                        <span className="text-xs text-[#647a75] dark:text-[#859e98] shrink-0">
                          {FIELD_LABELS[key as keyof typeof FIELD_LABELS] || key}
                        </span>
                      </span>
                      <span className="text-sm font-medium text-[#112220] dark:text-[#edf4f2] truncate">
                        {String(value)}
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleApply}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0f766e] hover:bg-[#115e59] text-white dark:bg-[#2dd4bf] dark:hover:bg-[#14b8a6] dark:text-[#042f2e] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" aria-hidden="true" />
                    Apply selected fields
                  </button>
                  {appliedMessage && (
                    <span className="text-xs font-medium text-[#15803d] dark:text-[#86efac]">
                      {appliedMessage}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-[#455a56] dark:text-[#a7bdb8]">
                No clearly readable fields were found in this photo. Try retaking it in brighter lighting or enter details manually in the Classic Form.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
