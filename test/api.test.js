import { expect } from 'chai'
import {
  DEFAULT_MODEL,
  LITE_MODEL,
  NANO_BANANA_21_MODEL,
  NANO_BANANA_3_MODEL,
  detectImageExtension,
  getInputMimeType,
  normalizeImageSize,
  resolveImageOptions,
  resolveModel,
  resolveOutputPath
} from '../src/api.js'

describe('API helpers', () => {
  it('detects JPEG bytes even when the claimed MIME type is PNG', () => {
    const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46])
    expect(detectImageExtension(jpegBuffer)).to.equal('jpg')
  })

  it('throws when the requested extension does not match the actual image bytes', () => {
    const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46])
    expect(() => resolveOutputPath('/tmp/cyber-cat.png', 'image/png', jpegBuffer)).to.throw('Requested .png output, but Nano Banana returned .jpg.')
  })

  it('adds an extension when the output path has none', () => {
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
    expect(resolveOutputPath('/tmp/cyber-cat', 'image/png', pngBuffer)).to.equal('/tmp/cyber-cat.png')
  })

  it('keeps the requested extension when it matches the actual image bytes', () => {
    const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46])
    expect(resolveOutputPath('/tmp/cyber-cat.jpg', 'image/jpeg', jpegBuffer)).to.equal('/tmp/cyber-cat.jpg')
  })

  it('infers input MIME types from the input path', () => {
    expect(getInputMimeType('/tmp/source.png')).to.equal('image/png')
    expect(getInputMimeType('/tmp/source.webp')).to.equal('image/webp')
    expect(getInputMimeType('/tmp/source.JPG')).to.equal('image/jpeg')
  })

  it('rejects unsupported edit input formats', () => {
    expect(() => getInputMimeType('/tmp/source.txt')).to.throw('Unsupported input image format')
  })

  it('uses the default Gemini image model when no model is requested', () => {
    expect(DEFAULT_MODEL).to.equal('gemini-nano-banana-2.1')
    expect(resolveModel()).to.equal(DEFAULT_MODEL)
    expect(resolveImageOptions({})).to.deep.equal({
      model: DEFAULT_MODEL,
      imageSize: '1K'
    })
  })

  it('resolves Nano Banana 2.1 aliases and validates its output sizes', () => {
    for (const model of ['nano-banana-2.1', 'nanobanana-2.1', NANO_BANANA_21_MODEL]) {
      expect(resolveImageOptions({ model })).to.deep.equal({ model: NANO_BANANA_21_MODEL, imageSize: '1K' })
      for (const size of ['1k', '2k', '4k']) {
        expect(resolveImageOptions({ model, size }).imageSize).to.equal(size.toUpperCase())
      }
      for (const size of ['512', '0.5k', '8k']) {
        expect(() => resolveImageOptions({ model, size })).to.throw('only supports 1K, 2K, or 4K')
      }
    }
  })

  it('resolves the lite model alias to Gemini Flash Lite Image', () => {
    expect(resolveModel('lite')).to.equal(LITE_MODEL)
    expect(resolveImageOptions({ model: 'lite' })).to.deep.equal({
      model: LITE_MODEL,
      imageSize: '1K'
    })
  })

  it('resolves Nano Banana 3 aliases and supports presets and custom dimensions', () => {
    for (const model of ['Nano-Banana-3', 'nanobanana-3', NANO_BANANA_3_MODEL]) {
      expect(resolveImageOptions({ model })).to.deep.equal({ model: NANO_BANANA_3_MODEL, imageSize: '1K' })
    }
    for (const size of ['1k', '2k', '4k', '8k']) {
      expect(resolveImageOptions({ model: 'nano-banana-3', size }).imageSize).to.equal(size.toUpperCase())
    }
    expect(resolveImageOptions({ model: 'nano-banana-3', size: '1920X1080' }).imageSize).to.equal('1920x1080')
    for (const size of ['512', '0.5k', '16k', '0x1080']) {
      expect(() => resolveImageOptions({ model: 'nano-banana-3', size })).to.throw('supports 1K, 2K, 4K, 8K')
    }
    expect(() => resolveImageOptions({ model: 'nano-banana-3', size: '1920x1080', aspectRatio: '16:9' })).to.throw('Custom dimensions cannot be combined')
  })

  it('selects Nano Banana 3 for explicit background modes without changing the default', () => {
    expect(resolveImageOptions({ transparent: true })).to.deep.equal({
      model: NANO_BANANA_3_MODEL, imageSize: '1K', background: 'TRANSPARENT'
    })
    for (const background of ['auto', 'opaque', 'TRANSPARENT']) {
      expect(resolveImageOptions({ background, model: 'nano-banana-3' }).background).to.equal(background.toUpperCase())
    }
    expect(() => resolveImageOptions({ background: 'transparent', model: 'lite' })).to.throw('require --model nano-banana-3')
    expect(() => resolveImageOptions({ background: 'invalid' })).to.throw('Use --background')
    expect(() => resolveImageOptions({ background: 'opaque', transparent: true })).to.throw('cannot be combined')
    expect(() => resolveImageOptions({ transparent: true, size: '1920x1080' })).to.throw('require a preset size')
  })

  it('accepts the full lite model ID', () => {
    expect(resolveImageOptions({ model: LITE_MODEL, size: '1k' })).to.deep.equal({
      model: LITE_MODEL,
      imageSize: '1K'
    })
  })

  it('preserves Nano Banana 2 aliases and 512 output', () => {
    for (const model of ['flash', 'nano-banana-2']) {
      expect(resolveImageOptions({ model })).to.deep.equal({ model: 'gemini-3.1-flash-image-preview', imageSize: '0.5K' })
    }
  })

  it('normalizes numeric image sizes', () => {
    expect(normalizeImageSize('512', 'gemini-3.1-flash-image-preview')).to.equal('0.5K')
    expect(normalizeImageSize('1024')).to.equal('1K')
  })

  it('rejects non-1K sizes for the lite model', () => {
    expect(() => resolveImageOptions({ model: 'lite', size: '512' })).to.throw('only supports 1K')
    expect(() => resolveImageOptions({ model: 'lite', size: '2k' })).to.throw('only supports 1K')
    expect(() => resolveImageOptions({ model: 'lite', size: '4k' })).to.throw('only supports 1K')
  })
})
