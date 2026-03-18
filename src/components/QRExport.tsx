import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { X, Share2 } from 'lucide-react'
import { encodePlan, decodePlan, QR_CAPACITY_BYTES } from '../lib/qrFormat'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { WorkoutPlan } from '../types'
import type { QRExerciseV2 } from '../lib/qrFormat'

interface Props {
  plan: WorkoutPlan
  onClose: () => void
}

export default function QRExport({ plan, onClose }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [payload, setPayload] = useState('')
  const [byteSize, setByteSize] = useState(0)
  const [encodeError, setEncodeError] = useState(false)

  useEffect(() => {
    const encoded = encodePlan(plan)
    const bytes = new TextEncoder().encode(encoded).length
    setPayload(encoded)
    setByteSize(bytes)
    setEncodeError(false)

    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, encoded, {
        scale: 4,                    // 4px/module — ensures jsQR can scan at any QR version
        margin: 2,
        errorCorrectionLevel: 'L',   // ECC L maximises capacity (2953 bytes)
        color: { dark: '#ffffff', light: '#1f2937' }
      }).catch(() => setEncodeError(true))
    }
  }, [plan])

  const handleShare = async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const base64 = canvas.toDataURL('image/png').split(',')[1]
    const filename = `${plan.name.replace(/[^a-z0-9]/gi, '-')}-qr.png`
    await Filesystem.writeFile({
      path: filename,
      data: base64,
      directory: Directory.Cache,
    })
    const { uri } = await Filesystem.getUri({ path: filename, directory: Directory.Cache })
    await Share.share({
      title: `${plan.name} QR Code`,
      url: uri,
      dialogTitle: 'Share or save QR code',
    })
  }

  const parsed = payload ? decodePlan(payload) : null
  const remaining = QR_CAPACITY_BYTES - byteSize
  const usedPct = Math.min((byteSize / QR_CAPACITY_BYTES) * 100, 100)
  const capacityColor =
    usedPct > 90 ? 'bg-red-500' : usedPct > 70 ? 'bg-yellow-500' : 'bg-brand-500'
  const capacityTextColor =
    usedPct > 90 ? 'text-red-400' : usedPct > 70 ? 'text-yellow-400' : 'text-gray-400'

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-2xl border border-gray-700 w-full max-w-md shadow-2xl overflow-y-auto max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <div>
            <h2 className="text-base font-bold text-white">Export Plan as QR Code</h2>
            <p className="text-xs text-gray-500 mt-0.5">Scan to import on another device</p>
          </div>
          <button onClick={onClose} className="btn-ghost p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">
          {/* QR code */}
          <div className="flex flex-col items-center gap-3">
            <div className={`bg-gray-700 p-3 rounded-xl ${encodeError ? 'opacity-30' : ''}`}>
              <canvas ref={canvasRef} className="rounded-lg" style={{ maxWidth: '280px', width: '100%', height: 'auto' }} />
            </div>
            {encodeError && (
              <p className="text-red-400 text-xs text-center">
                Payload too large to encode. Remove some exercises or shorten names.
              </p>
            )}
            <div className="text-center">
              <p className="text-white font-semibold">{plan.name}</p>
              <p className="text-gray-500 text-xs mt-0.5">
                {plan.unit === 'imperial' ? 'lbs' : 'kg'} · {plan.workouts.length} workout{plan.workouts.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Byte capacity meter */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="text-gray-500">QR payload size</span>
              <span className={capacityTextColor}>
                {byteSize} / {QR_CAPACITY_BYTES} bytes · <span className="font-medium">{remaining} remaining</span>
              </span>
            </div>
            <div className="h-1.5 bg-gray-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${capacityColor}`}
                style={{ width: `${usedPct}%` }}
              />
            </div>
          </div>

          {/* Workout + exercise detail */}
          {parsed && (
            <div className="space-y-3">
              {parsed.w.map((w) => {
                const unitSuffix = parsed.u === 'm' ? 'kg' : 'lbs'
                return (
                  <div key={w.n}>
                    <span className="badge-blue text-xs mb-2 inline-block">{w.n}</span>
                    <div className="space-y-1.5">
                      {(w.e as QRExerciseV2[]).map((ex, i) => {
                        const isObj = typeof ex === 'object' && ex !== null
                        const exObj = isObj ? ex : null
                        const name = exObj ? exObj.n : (ex as unknown as string)
                        return (
                          <div key={i} className="rounded-lg bg-gray-700/60 px-3 py-2 space-y-1">
                            <p className="text-xs font-semibold text-gray-200">{name}</p>
                            {exObj && (
                              <>
                                <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                                  <span className="text-[11px] text-gray-400">
                                    <span className="text-gray-300 font-medium">{exObj.s}</span> sets
                                  </span>
                                  <span className="text-[11px] text-gray-400">
                                    <span className="text-gray-300 font-medium">{exObj.r}</span> reps
                                  </span>
                                  {exObj.w ? (
                                    <span className="text-[11px] text-gray-400">
                                      <span className="text-gray-300 font-medium">{exObj.w}</span> {unitSuffix}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] text-gray-500">no weight</span>
                                  )}
                                </div>
                                {exObj.wu && exObj.wu.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                    <span className="text-[10px] text-gray-500 mr-0.5">Warmups:</span>
                                    {exObj.wu.map(([pct, reps], wi) => (
                                      <span key={wi} className="text-[10px] font-medium bg-amber-900/40 border border-amber-700/40 text-amber-300 rounded px-1.5 py-0.5">
                                        {pct}%×{reps}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="bg-gray-700/50 rounded-lg px-4 py-2">
            <p className="text-xs text-gray-400 text-center">
              ℹ Equipment is not included. It will be assigned fresh on import.
            </p>
          </div>

          <button onClick={handleShare} disabled={encodeError} className="btn-secondary flex items-center gap-2 w-full justify-center disabled:opacity-50">
            <Share2 className="w-4 h-4" />
            Share QR Code
          </button>
        </div>
      </div>
    </div>
  )
}
