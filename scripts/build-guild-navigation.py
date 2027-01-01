"""Build proportion-preserving, alpha-safe navigation derivatives (Pillow)."""
from pathlib import Path
import hashlib
import json
import math
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
NAV = ROOT / 'assets/wayfarers-guild/navigation'
CANVAS = (1080, 396)
FRAME_AREA = 286000
sources = ['meet-the-wayfarers.webp', 'quest-board.webp',
           'explore-the-guild.webp', 'ygarrs-wisdom.webp',
           'sgh_wiki_reddit_chibi.png', '../assets-link.png']
names = ['meet-the-wayfarers', 'quest-board', 'explore-the-guild',
         'ygarrs-wisdom', 'reddit', 'guild-assets']
records = []

def bounds(image, threshold):
    return image.getchannel('A').point(lambda a: 255 if a >= threshold else 0).getbbox()

for source, name in zip(sources, names):
    path = NAV / source
    original = Image.open(path).convert('RGBA')
    frame = bounds(original, 128)
    scale = math.sqrt(FRAME_AREA / ((frame[2] - frame[0]) * (frame[3] - frame[1])))
    size = tuple(round(v * scale) for v in original.size)
    # RGBa explicitly premultiplies color by alpha before Lanczos interpolation.
    resized = original.convert('RGBa').resize(size, Image.Resampling.LANCZOS).convert('RGBA')
    alpha = resized.getchannel('A')
    # A low-strength color-only sharpen; alpha and silhouette remain unchanged.
    if scale > 1:
        resized = resized.convert('RGB').filter(ImageFilter.UnsharpMask(radius=.6, percent=20, threshold=3)).convert('RGBA')
        resized.putalpha(alpha)
    painted = bounds(resized, 128)
    offset = (round((CANVAS[0] - painted[0] - painted[2]) / 2),
              round((CANVAS[1] - painted[1] - painted[3]) / 2))
    all_alpha = bounds(resized, 1)
    assert offset[0] + all_alpha[0] >= 0 and offset[1] + all_alpha[1] >= 0
    assert offset[0] + all_alpha[2] <= CANVAS[0] and offset[1] + all_alpha[3] <= CANVAS[1]
    result = Image.new('RGBA', CANVAS)
    result.alpha_composite(resized, offset)
    target = NAV / (name + '-display.webp')
    result.save(target, 'WEBP', lossless=True, method=6, exact=True)
    assert Image.open(target).convert('RGBA').tobytes() == result.tobytes()
    records.append({'source': str(path.resolve().relative_to(ROOT)).replace('\\', '/'),
                    'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest(),
                    'sourceDimensions': list(original.size), 'sourceFrameAlpha128': list(frame),
                    'scale': scale, 'resampledDimensions': list(size),
                    'path': str(target.relative_to(ROOT)).replace('\\', '/'),
                    'dimensions': list(CANVAS), 'frameAlpha128': list(bounds(result, 128)),
                    'allAlphaBounds': list(bounds(result, 1)),
                    'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'bytes': target.stat().st_size})

(NAV / 'display-manifest.json').write_text(json.dumps({
    'sourceProvenance': 'source-manifest.json',
    'method': 'Uniform scaling only; premultiplied-alpha Lanczos; color-only UnsharpMask radius 0.6, percent 20, threshold 3 on upscales; lossless WebP. All nonzero-alpha pixels retained. Originals unchanged.',
    'normalization': 'Equal painted-frame area at alpha >=128; centered on identical transparent 1080x396 canvases. Original frame aspect ratios preserved.',
    'targetFrameArea': FRAME_AREA, 'assets': records}, indent=2) + '\n', encoding='utf-8')
print(json.dumps(records, indent=2))
