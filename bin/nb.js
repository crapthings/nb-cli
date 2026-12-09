#!/usr/bin/env node

import fs from 'node:fs'
import { program } from 'commander'
import { editCommand, generateCommand, iconCommand } from '../src/commands.js'

const packageJson = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))

function imageOptions (command) {
  return command
    .option('-o, --output <path>', 'Output file path')
    .option('-s, --size <size>', 'Image resolution: 1k (default), 2k, 4k; 8k with nano-banana-3; 512 with nano-banana-2')
    .option('-m, --model <model>', 'Model alias or ID: nano-banana-3, default (Nano Banana 2.1), nano-banana-2, lite, or a full model ID')
    .option('--background <mode>', 'Background: auto, opaque, or transparent (selects Nano Banana 3 if no model is given)')
    .option('--transparent', 'Shortcut for --background transparent; saves a PNG with an alpha channel')
}

program
  .name('nb')
  .description('Nano Banana (Google Gemini Image) CLI Tool')
  .version(packageJson.version)

imageOptions(program.command('generate <prompt>').description('Generate an image using Nano Banana model'))
  .option('-a, --aspect-ratio <ratio>', 'Aspect ratio: 21:9, 16:9, 1:1, etc. Omit when using WIDTHxHEIGHT with nano-banana-3.')
  .action(generateCommand)

imageOptions(program.command('icon <prompt>').description('Generate a 1:1 icon'))
  .action(iconCommand)

imageOptions(program.command('edit <image_path> <prompt>').description('Edit an existing image using Nano Banana model'))
  .option('-a, --aspect-ratio <ratio>', 'Aspect ratio: 21:9, 16:9, 1:1, etc. Omit when using WIDTHxHEIGHT with nano-banana-3.')
  .action(editCommand)

program.parse(process.argv)
