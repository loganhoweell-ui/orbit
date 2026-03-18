import { BarcodeScanner, BarcodeFormat } from '@capacitor-mlkit/barcode-scanning'

export async function scanQRCode(): Promise<string | null> {
  const { camera } = await BarcodeScanner.checkPermissions()
  if (camera !== 'granted') {
    const { camera: granted } = await BarcodeScanner.requestPermissions()
    if (granted !== 'granted') return null
  }

  const { barcodes } = await BarcodeScanner.scan({
    formats: [BarcodeFormat.QrCode],
  })

  return barcodes[0]?.rawValue ?? null
}
