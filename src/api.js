import fs from 'node:fs'
import path from 'node:path'
import { Background, GoogleGenAI } from '@google/genai'
import mime from 'mime'

const NANO_BANANA_21_MODEL = 'gemini-nano-banana-2.1'
const NANO_BANANA_3_MODEL = 'gemini-nano-banana-3'
const DEFAULT_MODEL = NANO_BANANA_21_MODEL
const LITE_MODEL = 'gemini-3.1-flash-lite-image'
const BACKGROUND_MODES = new Map([
  ['auto', Background.AUTO],
  ['opaque', Background.OPAQUE],
  ['transparent', Background.TRANSPARENT]
])

const MODEL_ALIASES = new Map([
  ['default', DEFAULT_MODEL],
  ['flash', 'gemini-3.1-flash-image-preview'],
  ['nano-banana', DEFAULT_MODEL],
  ['nano-banana-2', 'gemini-3.1-flash-image-preview'],
  ['nano-banana-2.1', NANO_BANANA_21_MODEL],
  ['nanobanana-2.1', NANO_BANANA_21_MODEL],
  ['nano-banana-3', NANO_BANANA_3_MODEL],
  ['nanobanana-3', NANO_BANANA_3_MODEL],
  ['lite', LITE_MODEL],
  ['flash-lite', LITE_MODEL],
  ['nano-banana-lite', LITE_MODEL]
])

function detectImageExtension (buffer) {
  if (buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4E &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0D &&
    buffer[5] === 0x0A &&
    buffer[6] === 0x1A &&
    buffer[7] === 0x0A) {
    return 'png'
  }

  if (buffer.length >= 3 &&
    buffer[0] === 0xFF &&
    buffer[1] === 0xD8 &&
    buffer[2] === 0xFF) {
    return 'jpg'
  }

  if (buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'webp'
  }

  if (buffer.length >= 6) {
    const header = buffer.subarray(0, 6).toString('ascii')
    if (header === 'GIF87a' || header === 'GIF89a') {
      return 'gif'
    }
  }

  return null
}

function normalizeExtension (extension) {
  const normalized = extension.replace(/^\./, '').toLowerCase()
  if (normalized === 'jpeg') return 'jpg'
  return normalized
}

function getInputMimeType (inputPath) {
  const mimeType = mime.getType(inputPath)
  if (mimeType && mimeType.startsWith('image/')) {
    return mimeType
  }

  throw new Error(`Unsupported input image format for ${inputPath}`)
}

function resolveOutputPath (outputPath, mimeType, buffer) {
  const detectedExtension = detectImageExtension(buffer)
  const mimeExtension = mimeType ? mime.getExtension(mimeType) : null
  const actualExtension = detectedExtension || mimeExtension || 'png'
  const normalizedExtension = normalizeExtension(actualExtension)
  const existingExtension = path.extname(outputPath)

  if (!existingExtension) {
    return `${outputPath}.${normalizedExtension}`
  }

  const requestedExtension = normalizeExtension(existingExtension)
  if (requestedExtension !== normalizedExtension) {
    throw new Error(`Requested .${requestedExtension} output, but Nano Banana returned .${normalizedExtension}. Use a .${normalizedExtension} filename, or omit the extension to save the model's native format automatically.`)
  }

  return outputPath
}

function getClient (apiVersion) {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    console.error('❌ Error: GEMINI_API_KEY environment variable is missing.')
    console.error('Please obtain an API key from: https://aistudio.google.com/app/apikey')
    console.error('Then set it in your environment:')
    console.error('  export GEMINI_API_KEY=your_api_key_here')
    process.exit(1)
  }
  return new GoogleGenAI({ apiKey, apiVersion })
}

function normalizeImageSize (size, model = DEFAULT_MODEL) {
  let imageSize = '0.5K'
  if (model === LITE_MODEL || model === NANO_BANANA_21_MODEL || model === NANO_BANANA_3_MODEL) {
    imageSize = '1K'
  }

  if (size) {
    imageSize = size.toUpperCase()
    if (imageSize === '512') imageSize = '0.5K'
    if (imageSize === '1024') imageSize = '1K'
  }

  if (model === LITE_MODEL && imageSize !== '1K') {
    throw new Error(`${LITE_MODEL} only supports 1K image output. Use --size 1k or omit --size.`)
  }

  if (model === NANO_BANANA_21_MODEL && !['1K', '2K', '4K'].includes(imageSize)) {
    throw new Error(`${NANO_BANANA_21_MODEL} only supports 1K, 2K, or 4K image output. Use --size 1k, 2k, or 4k, or omit --size.`)
  }

  if (model === NANO_BANANA_3_MODEL) {
    if (/^[1-9]\d*x[1-9]\d*$/i.test(imageSize)) return imageSize.toLowerCase()
    if (!['1K', '2K', '4K', '8K'].includes(imageSize)) {
      throw new Error(`${NANO_BANANA_3_MODEL} supports 1K, 2K, 4K, 8K, or WIDTHxHEIGHT image output.`)
    }
  }

  return imageSize
}

function resolveModel (model) {
  if (!model) return DEFAULT_MODEL
  return MODEL_ALIASES.get(model.toLowerCase()) || model
}

function resolveImageOptions (options = {}) {
  const mode = options.background?.toLowerCase()
  if (mode !== undefined && !BACKGROUND_MODES.has(mode)) {
    throw new Error('Use --background auto, opaque, or transparent.')
  }
  if (options.transparent && mode !== undefined && mode !== 'transparent') {
    throw new Error('--transparent cannot be combined with --background auto or opaque.')
  }
  const background = BACKGROUND_MODES.get(options.transparent ? 'transparent' : mode)
  const model = resolveModel(options.model ?? (background ? NANO_BANANA_3_MODEL : undefined))
  if (background && model !== NANO_BANANA_3_MODEL) {
    throw new Error('Background options require --model nano-banana-3.')
  }
  const imageSize = normalizeImageSize(options.size, model)
  if (background && imageSize.includes('x')) {
    throw new Error('Background options require a preset size: 1K, 2K, 4K, or 8K.')
  }
  if (model === NANO_BANANA_3_MODEL && options.aspectRatio && imageSize.includes('x')) {
    throw new Error('Custom dimensions cannot be combined with --aspect-ratio or used with icon. Use a preset size or omit --aspect-ratio.')
  }
  return { model, imageSize, ...(background && { background }) }
}

function saveImage (data, mimeType, outputPath, transparent = false) {
  const buffer = Buffer.from(data, 'base64')
  if (transparent && (detectImageExtension(buffer) !== 'png' ||
    buffer.subarray(12, 16).toString('ascii') !== 'IHDR' ||
    ![4, 6].includes(buffer[25]))) {
    throw new Error('Nano Banana did not return a PNG with an alpha channel.')
  }
  const finalPath = resolveOutputPath(outputPath, mimeType, buffer)
  fs.writeFileSync(finalPath, buffer)
  return finalPath
}

async function requestBackgroundImage (ai, parts, resolvedOptions, aspectRatio, outputPath) {
  const transparent = resolvedOptions.background === Background.TRANSPARENT
  const format = {
    type: 'image',
    background: resolvedOptions.background.toLowerCase(),
    image_size: resolvedOptions.imageSize
  }
  if (aspectRatio) format.aspect_ratio = aspectRatio
  if (transparent) format.mime_type = 'image/png'
  const payload = {
    model: resolvedOptions.model,
    input: parts.map(part => part.inlineData
      ? { type: 'image', data: part.inlineData.data, mime_type: part.inlineData.mimeType }
      : { type: 'text', text: part.text }),
    response_format: [format],
    store: false
  }
  const requestOptions = { timeout_ms: 300_000 }
  if (resolvedOptions.imageSize === '8K') {
    const steps = new Set()
    const stream = await ai.interactions.create({ ...payload, stream: true }, requestOptions)
    for await (const event of stream) {
      if (event.event_type === 'step.start' && event.step?.type === 'model_output') steps.add(event.index)
      if (event.event_type === 'step.delta' && steps.has(event.index) &&
        event.delta?.type === 'image' && event.delta.data) {
        return saveImage(event.delta.data, event.delta.mime_type, outputPath, transparent)
      }
      if (event.event_type === 'error') throw new Error(event.error?.message || 'Image stream failed.')
    }
  } else {
    const response = await ai.interactions.create(payload, requestOptions)
    const image = response.output_image
    if (image?.data) return saveImage(image.data, image.mime_type, outputPath, transparent)
    if (response.errors?.length) throw new Error(response.errors[0].message || 'Image interaction failed.')
  }
  throw new Error('No image returned by the Interactions API.')
}

async function requestImage (parts, outputPath, options) {
  const resolvedOptions = resolveImageOptions(options)
  const transparent = resolvedOptions.background === Background.TRANSPARENT
  const extension = path.extname(outputPath)
  if (transparent && extension && normalizeExtension(extension) !== 'png') {
    throw new Error('Transparent output requires a .png filename or a filename with no extension.')
  }
  const ai = getClient(resolvedOptions.background ? 'v1beta' : undefined)

  const imageConfig = {
    imageSize: resolvedOptions.imageSize
  }

  if (options.aspectRatio) {
    imageConfig.aspectRatio = options.aspectRatio
  }

  const config = {
    thinkingConfig: {
      thinkingLevel: 'MINIMAL'
    },
    imageConfig,
    responseModalities: ['IMAGE']
  }

  const payload = {
    model: resolvedOptions.model,
    config,
    contents: [{ role: 'user', parts }]
  }

  try {
    if (resolvedOptions.background) {
      return await requestBackgroundImage(ai, parts, resolvedOptions, options.aspectRatio, outputPath)
    }
    const stream = resolvedOptions.model === NANO_BANANA_3_MODEL && resolvedOptions.imageSize === '8K'
    if (stream) config.httpOptions = { timeout: 300_000 }
    const responses = stream
      ? await ai.models.generateContentStream(payload)
      : [await ai.models.generateContent(payload)]
    let hasCandidates = false
    for await (const response of responses) {
      const candidate = response.candidates?.[0]
      if (candidate) hasCandidates = true
      for (const part of candidate?.content?.parts ?? []) {
        if (part.thought || !part.inlineData?.data) continue
        return saveImage(part.inlineData.data, part.inlineData.mimeType, outputPath)
      }
    }
    throw new Error(hasCandidates ? 'No image part found in the API response.' : 'No candidates returned by the API.')
  } catch (err) {
    throw new Error(`API Request Failed: ${err.message}`)
  }
}

async function generateImage (prompt, outputPath, options = {}) {
  return requestImage([{ text: prompt }], outputPath, options)
}

async function editImage (inputPath, prompt, outputPath, options = {}) {
  if (!fs.existsSync(inputPath)) {
    throw new Error(`Input image not found at ${inputPath}`)
  }

  const mimeType = getInputMimeType(inputPath)
  const data = fs.readFileSync(inputPath, { encoding: 'base64' })
  return requestImage([{ text: prompt }, { inlineData: { data, mimeType } }], outputPath, options)
}

export {
  DEFAULT_MODEL,
  NANO_BANANA_21_MODEL,
  NANO_BANANA_3_MODEL,
  LITE_MODEL,
  detectImageExtension,
  getInputMimeType,
  normalizeImageSize,
  resolveOutputPath,
  resolveImageOptions,
  resolveModel,
  generateImage,
  editImage
}
