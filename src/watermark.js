const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');
const fontkit = require('@pdf-lib/fontkit');
const reshaper = require('arabic-persian-reshaper');
const fs = require('fs');

async function watermark(pdfBytes, name, phone) {
  const pdf = await PDFDocument.load(pdfBytes, { ignoreEncryption: true, updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const fontBytes = fs.readFileSync(__dirname + '/../assets/font-arabic.ttf');
  const font = await pdf.embedFont(fontBytes, { subset: true });
  // pdf-lib draws text left-to-right, so Arabic is shaped into presentation forms
  // and then reversed into visual order; digits keep their own direction.
  const shape = (t) => {
    const reshaped = reshaper.ArabicShaper.convertArabic(String(t));
    return Array.from(reshaped).reverse().join('');
  };
  const lines = [shape(name), String(phone)];
  const pages = pdf.getPages();
  for (const page of pages) {
    const { width, height } = page.getSize();
    const size = Math.max(11, Math.min(22, width / 26));
    let y = height / 2 + size * 1.6;
    for (const line of lines) {
      const w = font.widthOfTextAtSize(line, size);
      page.drawText(line, {
        x: (width - w) / 2,
        y,
        size,
        font,
        color: rgb(0.55, 0.42, 0.12),
        opacity: 0.38,
        rotate: { type: 'degrees', angle: 22 },
      });
      y -= size * 1.5;
    }
  }
  return Buffer.from(await pdf.save());
}
module.exports = { watermark };
