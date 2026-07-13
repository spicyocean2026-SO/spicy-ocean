import QRCode from 'qrcode';

export async function generateQrCodeDataUrl(text: string) {
  return QRCode.toDataURL(text, { margin: 1, scale: 10 });
}
