import JSZip from 'jszip';
import fs from 'node:fs';
import path from 'node:path';

async function createSampleEpub() {
  const zip = new JSZip();

  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  zip.file(
    'META-INF/container.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
  );

  // 1x1 PNG pixel for cover/image test
  const pngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  zip.file('OEBPS/images/sample.png', pngBase64, { base64: true });

  const longParagraph =
    'The act of reading is a quiet conversation across time. When we open a book, we step into a space where attention is unhurried and every sentence carries weight. In a world of constant notifications, a calm reading surface restores focus and clarity.';

  zip.file(
    'OEBPS/chapter1.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Chapter 1: Quiet Attention</title></head>
<body>
  <h1>Chapter 1: Quiet Attention</h1>
  <p>${longParagraph}</p>
  <p>${longParagraph}</p>
  <h2>A Second Section</h2>
  <p>Typography shapes how we think. Generous line height, comfortable margins, and restrained contrast allow the eye to move effortlessly from line to line.</p>
  <p>${longParagraph}</p>
  <img src="images/sample.png" alt="Sample illustration" />
</body>
</html>`
  );

  zip.file(
    'OEBPS/chapter2.xhtml',
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head><title>Chapter 2: Marginalia</title></head>
<body>
  <h1>Chapter 2: Marginalia</h1>
  <p>Notes in the margin are traces of thought. They mark the moments where a passage resonated, raised a question, or connected to another idea.</p>
  <blockquote>"To read without reflecting is like eating without digesting."</blockquote>
  <p>${longParagraph}</p>
  <p>${longParagraph}</p>
</body>
</html>`
  );

  zip.file(
    'OEBPS/toc.ncx',
    `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="margin-sample-001"/></head>
  <docTitle><text>On Quiet Reading</text></docTitle>
  <navMap>
    <navPoint id="navPoint-1" playOrder="1">
      <navLabel><text>Chapter 1: Quiet Attention</text></navLabel>
      <content src="chapter1.xhtml"/>
    </navPoint>
    <navPoint id="navPoint-2" playOrder="2">
      <navLabel><text>Chapter 2: Marginalia</text></navLabel>
      <content src="chapter2.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`
  );

  zip.file(
    'OEBPS/content.opf',
    `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="BookId" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>On Quiet Reading</dc:title>
    <dc:creator>Margin Test Press</dc:creator>
    <dc:language>en</dc:language>
    <dc:identifier id="BookId">margin-sample-001</dc:identifier>
    <dc:description>A short original test EPUB for validating paginated reading, swipe navigation, and annotations.</dc:description>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="ch1" href="chapter1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="chapter2.xhtml" media-type="application/xhtml+xml"/>
    <item id="img1" href="images/sample.png" media-type="image/png"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="ch1"/>
    <itemref idref="ch2"/>
  </spine>
</package>`
  );

  const outDir = path.resolve('tests/fixtures');
  fs.mkdirSync(outDir, { recursive: true });
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  fs.writeFileSync(path.join(outDir, 'sample.epub'), buffer);
  console.log('Created tests/fixtures/sample.epub');
}

createSampleEpub();
