import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { expect } from 'chai'
import { DEFAULT_MODEL, LITE_MODEL, NANO_BANANA_21_MODEL, NANO_BANANA_3_MODEL, generateImage, editImage } from '../src/api.js'

describe('Google SDK compatibility', () => {
  let directory
  let originalFetch
  let originalApiKey
  let request
  const image = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0])
  const alphaPng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR4nGMAAQAABQABDQottAAAAABJRU5ErkJggg==', 'base64')

  function interactionOutput (data, mimeType) {
    return { type: 'image', mime_type: mimeType, data: data.toString('base64') }
  }

  beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), 'nb-sdk-'))
    originalFetch = globalThis.fetch
    originalApiKey = process.env.GEMINI_API_KEY
    process.env.GEMINI_API_KEY = 'test-key'
    globalThis.fetch = async (url, init) => {
      request = { url: String(url), body: JSON.parse(init.body) }
      return new Response(JSON.stringify({
        candidates: [{
          content: {
            role: 'model',
            parts: [{ inlineData: { mimeType: 'image/jpeg', data: image.toString('base64') } }]
          }
        }]
      }), { headers: { 'content-type': 'application/json' } })
    }
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    if (originalApiKey === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = originalApiKey
    fs.rmSync(directory, { recursive: true, force: true })
  })

  it('serializes image generation options and saves the SDK response', async () => {
    const output = await generateImage('A banana', path.join(directory, 'generated'), { aspectRatio: '16:9' })
    expect(request.url).to.include(`${DEFAULT_MODEL}:generateContent`)
    expect(request.body.contents).to.deep.equal([{ role: 'user', parts: [{ text: 'A banana' }] }])
    expect(request.body.generationConfig).to.deep.equal({
      thinkingConfig: { thinkingLevel: 'MINIMAL' },
      imageConfig: { imageSize: '1K', aspectRatio: '16:9' },
      responseModalities: ['IMAGE']
    })
    expect(output).to.equal(path.join(directory, 'generated.jpg'))
    expect(fs.readFileSync(output)).to.deep.equal(image)
  })

  it('sends Nano Banana 2.1 generation and edit requests through the SDK', async () => {
    await generateImage('A banana', path.join(directory, 'banana21'), { model: 'nano-banana-2.1', size: '4k' })
    expect(request.url).to.include(`${NANO_BANANA_21_MODEL}:generateContent`)
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '4K' })
    const input = path.join(directory, 'input.jpg')
    fs.writeFileSync(input, image)
    await editImage(input, 'Make it blue', path.join(directory, 'edited21'), { model: 'nano-banana-2.1' })
    expect(request.url).to.include(`${NANO_BANANA_21_MODEL}:generateContent`)
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '1K' })
    expect(request.body.contents[0].parts[1].inlineData.mimeType).to.equal('image/jpeg')
  })

  it('serializes an edit image and resolves the lite model configuration', async () => {
    const input = path.join(directory, 'input.jpg')
    fs.writeFileSync(input, image)
    const output = await editImage(input, 'Make it blue', path.join(directory, 'edited.jpg'), { model: 'lite' })
    expect(request.url).to.include(`${LITE_MODEL}:generateContent`)
    expect(request.body.contents[0].parts).to.deep.equal([
      { text: 'Make it blue' },
      { inlineData: { data: image.toString('base64'), mimeType: 'image/jpeg' } }
    ])
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '1K' })
    expect(fs.readFileSync(output)).to.deep.equal(image)
  })

  it('sends Nano Banana 3 generation and custom-size edit requests through the SDK', async () => {
    await generateImage('A banana', path.join(directory, 'banana3'), { model: 'nano-banana-3' })
    expect(request.url).to.include(`${NANO_BANANA_3_MODEL}:generateContent`)
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '1K' })

    const input = path.join(directory, 'input.jpg')
    fs.writeFileSync(input, image)
    const output = await editImage(input, 'Make it blue', path.join(directory, 'edited3'), { model: 'nanobanana-3', size: '1920x1080' })
    expect(request.url).to.include(`${NANO_BANANA_3_MODEL}:generateContent`)
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '1920x1080' })
    expect(request.body.contents[0].parts[1].inlineData.data).to.equal(image.toString('base64'))
    expect(fs.readFileSync(output)).to.deep.equal(image)
  })

  it('streams 8K and saves only the final image in its native format', async () => {
    const png = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
    globalThis.fetch = async (url, init) => {
      request = { url: String(url), body: JSON.parse(init.body) }
      const event = parts => `data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts } }] })}\n\n`
      return new Response(
        event([{ thought: true, inlineData: { mimeType: 'image/jpeg', data: image.toString('base64') } }]) +
        event([{ inlineData: { mimeType: 'image/png', data: png.toString('base64') } }]),
        { headers: { 'content-type': 'text/event-stream' } }
      )
    }

    const output = await generateImage('A banana', path.join(directory, 'banana8k'), { model: 'nano-banana-3', size: '8k', aspectRatio: '1:1' })
    expect(request.url).to.include(`${NANO_BANANA_3_MODEL}:streamGenerateContent`)
    expect(request.body.generationConfig.imageConfig).to.deep.equal({ imageSize: '8K', aspectRatio: '1:1' })
    expect(output).to.equal(path.join(directory, 'banana8k.png'))
    expect(fs.readFileSync(output)).to.deep.equal(png)
  })

  it('requests transparent PNGs through Interactions v1beta for generation and editing', async () => {
    globalThis.fetch = async (input) => {
      request = { url: input.url, body: await input.json() }
      return Response.json({
        status: 'completed',
        steps: [{ type: 'model_output', content: [interactionOutput(alphaPng, 'image/png')] }]
      })
    }
    const output = await generateImage('A banana', path.join(directory, 'cutout'), { transparent: true, aspectRatio: '1:1' })
    expect(request.url).to.include('/v1beta/interactions')
    expect(request.body).to.deep.include({
      model: NANO_BANANA_3_MODEL,
      input: [{ type: 'text', text: 'A banana' }],
      response_format: [{ type: 'image', background: 'transparent', mime_type: 'image/png', image_size: '1K', aspect_ratio: '1:1' }],
      store: false
    })
    expect(output).to.equal(path.join(directory, 'cutout.png'))
    expect(fs.readFileSync(output)).to.deep.equal(alphaPng)

    await editImage(output, 'Make it blue', path.join(directory, 'edited.png'), { background: 'transparent' })
    expect(request.body.input).to.deep.equal([
      { type: 'text', text: 'Make it blue' },
      interactionOutput(alphaPng, 'image/png')
    ])
  })

  it('rejects non-PNG filenames before requesting transparency and refuses a JPEG response', async () => {
    let called = false
    globalThis.fetch = async () => {
      called = true
      return Response.json({
        status: 'completed',
        steps: [{ type: 'model_output', content: [interactionOutput(image, 'image/jpeg')] }]
      })
    }
    try {
      await generateImage('A banana', path.join(directory, 'wrong.jpg'), { transparent: true })
      expect.fail('Expected an extension error')
    } catch (error) {
      expect(error.message).to.include('requires a .png filename')
    }
    expect(called).to.equal(false)
    try {
      await generateImage('A banana', path.join(directory, 'wrong.png'), { transparent: true })
      expect.fail('Expected an alpha channel error')
    } catch (error) {
      expect(error.message).to.include('did not return a PNG with an alpha channel')
    }
    expect(called).to.equal(true)
    expect(fs.existsSync(path.join(directory, 'wrong.png'))).to.equal(false)
  })

  it('uses the interaction stream for 8K output with a background mode', async () => {
    globalThis.fetch = async (input) => {
      request = { url: input.url, body: await input.json() }
      const events = [
        { event_type: 'step.start', index: 0, step: { type: 'model_output' } },
        { event_type: 'step.delta', index: 0, delta: interactionOutput(alphaPng, 'image/png') },
        { event_type: 'step.stop', index: 0 }
      ]
      return new Response(events.map(event => `data: ${JSON.stringify(event)}\n\n`).join(''), {
        headers: { 'content-type': 'text/event-stream' }
      })
    }
    const output = await generateImage('A banana', path.join(directory, 'cutout-8k'), { transparent: true, size: '8k' })
    expect(request.body.stream).to.equal(true)
    expect(request.body.response_format[0].image_size).to.equal('8K')
    expect(fs.readFileSync(output)).to.deep.equal(alphaPng)
  })
})
