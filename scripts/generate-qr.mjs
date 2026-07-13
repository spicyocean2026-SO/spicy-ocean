// Generate a branded QR code with the Spicy Ocean logo in the centre.
// Usage:
//   npm run qr                                  -> default URL + public/menu-qr.png
//   npm run qr -- "https://your-site/menu"      -> custom URL
//   npm run qr -- "https://your-site/menu" out.png
import QRCode from "qrcode";
import sharp from "sharp";

const url = process.argv[2] || "https://spicy-ocean.in/menu";
const out = process.argv[3] || "public/menu-qr.png";
const LOGO = "public/logo.png";

const SIZE = 800; // final QR size in px

async function main() {
  // High error correction ('H', ~30%) so the centre logo doesn't break scanning.
  const qr = await QRCode.toBuffer(url, {
    errorCorrectionLevel: "H",
    margin: 2,
    width: SIZE,
    color: { dark: "#111111", light: "#ffffff" },
  });

  // Logo sized to ~20% of the QR, on a white rounded badge for contrast.
  const logoSize = Math.round(SIZE * 0.2);
  const pad = Math.round(logoSize * 0.16);
  const badge = logoSize + pad * 2;
  const radius = Math.round(badge * 0.24);

  const logo = await sharp(LOGO)
    .resize(logoSize, logoSize, { fit: "contain", background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .toBuffer();

  const badgeSvg = Buffer.from(
    `<svg width="${badge}" height="${badge}"><rect width="${badge}" height="${badge}" rx="${radius}" ry="${radius}" fill="#ffffff"/></svg>`
  );
  const badgeImg = await sharp(badgeSvg)
    .composite([{ input: logo, top: pad, left: pad }])
    .png()
    .toBuffer();

  const offset = Math.round((SIZE - badge) / 2);
  await sharp(qr)
    .composite([{ input: badgeImg, top: offset, left: offset }])
    .png()
    .toFile(out);

  console.log(`✓ QR generated -> ${out}`);
  console.log(`  encodes: ${url}`);
}

main().catch((e) => {
  console.error("QR generation failed:", e.message);
  process.exit(1);
});
