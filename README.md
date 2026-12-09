# nb-cli 🍌

<p align="center">
  <img src="static/repo.png" alt="nb-cli" width="600">
</p>

**Nano Banana CLI Tool** — Generate and edit images with the power of Google Gemini models directly from your terminal.

---

## 🌟 Overview

`nb-cli` is a lightweight command-line interface for **Nano Banana** Gemini image models. It allows you to create high-quality images from text prompts and perform sophisticated image editing by providing natural language instructions alongside an existing image.

Omit the extension when passing `-o` to save in the format the model returns automatically.

## 🚀 Getting Started

### 1. Prerequisites

- [Node.js](https://nodejs.org/) (v22.12+ within v22, v24, or v26+)
- [Google Gemini API Key](https://aistudio.google.com/app/apikey)

### 2. Installation

Nano Banana 3 and the background options require nb-cli 2.2.0 or later. To try them from this source checkout, run `node bin/nb.js` after installing dependencies.

**Using NPM (Global):**
```bash
npm install -g @crapthings/nb-cli
```

**Using NPX (No installation):**
```bash
npx @crapthings/nb-cli generate "A futuristic banana"
```

**From Source:**
```bash
git clone https://github.com/crapthings/nb-cli.git
cd nb-cli
npm install
npm link # To use 'nb' command locally
```

### 3. Configuration

To use this CLI, you need a **Google Gemini API Key**.
- Create a key in [Google AI Studio](https://aistudio.google.com/app/apikey). Nano Banana 3 requires the [paid Gemini API tier](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/#try-nano-banana-3).

Set the key in your shell environment:
```bash
export GEMINI_API_KEY=your_api_key_here
```

---

## 🎨 Usage

### Generate an Image
Create a brand new image from a text prompt.

```bash
nb generate "A cyberpunk cat sitting on a neon-lit skyscraper" -o cyber-cat.jpg -s 1k -a 16:9
```

Use the lower-latency Lite image model when you only need 1K output:

```bash
nb generate "A playful banana mascot sticker" -o mascot.jpg --model lite
```

Use [Nano Banana 2.1](https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-2.1) by default for generation or editing; you can also select it with `--model nano-banana-2.1` (full ID: `gemini-nano-banana-2.1`). It defaults to 1K and supports 1K, 2K, and 4K output; 512 output is not supported. Use `--model nano-banana-2` to select the previous model, which supports 512 output.

```bash
nb generate "A playful banana mascot sticker" -o mascot-21 --model nano-banana-2.1 -s 2k
nb edit source.jpg "Make it blue" -o edited-21 --model nano-banana-2.1
```

### Use Nano Banana 3

Select [Nano Banana 3](https://docs.cloud.google.com/gemini/platform/models/gemini/nano-banana-3) with `--model nano-banana-3` (full ID `gemini-nano-banana-3`). It uses 1K by default and supports 2K, 4K, and streamed 8K output. For `generate` and `edit`, you can also pass exact pixel dimensions such as `1920x1080` with `--size`. Leave out `--aspect-ratio` when using exact dimensions. Nano Banana 2.1 remains the CLI default.

```bash
nb generate "An architectural rendering of a timber pavilion" --model nano-banana-3 -o pavilion
nb edit source.jpg "Replace the background with a sunset" --model nano-banana-3 -s 1920x1080 -o sunset
```

Add `-s 8k` when you need large-format output. It can take several minutes.

### Save a Transparent PNG

Pass `--transparent` to `generate`, `edit`, or `icon` to request a native PNG with an alpha channel. It selects Nano Banana 3 unless you explicitly choose a model. Use a `.png` filename or omit the extension.

```bash
nb icon "An isolated banana sticker on a transparent background" --transparent -o banana-icon.png
nb edit source.jpg "Remove the background and retain the product" --background transparent -o cutout
```

`--background auto` lets the model choose, and `--background opaque` requests an opaque background. Background options use the Gemini Interactions API v1beta and require a preset size (1K, 2K, 4K, or 8K). They cannot be combined with exact pixel dimensions.

### Generate an Icon
Generate a 1:1 minimalist icon for a given prompt. This command automatically adds icon-specific keywords to your prompt.

```bash
nb icon "a playful banana" -o banana-icon.jpg
```

### Edit an Image
Modify an existing image by describing the changes you want.

```bash
nb edit cyber-cat.jpg "Make the cat wearing sunglasses and drinking a soda" -o edit.jpg -a 1:1
```

### Build Faster With Coding Agents
When you're building a website or web app with tools like Codex or Claude Code, `nb-cli` is a fast way to generate hero images, landing page artwork, blog thumbnails, feature illustrations, and other visual assets without leaving the terminal.

Example workflow:

```bash
nb generate "A clean SaaS dashboard hero image with floating analytics cards, soft daylight, modern editorial composition" -o hero.jpg -s 2k -a 16:9
```

You can then drop the generated image straight into your repo while your coding agent continues implementing the page.

### Install The `nb-cli` Skill
If you use Codex skills, you can install the bundled `nb-cli` skill from this repo with:

```bash
npx skills add https://github.com/crapthings/nb-cli --skill nb-cli
```

This installs the `nb-cli` skill so your agent can use the CLI with the repo's prompt guidance and image-generation references.

After installation, trigger it with requests such as:

- `Use $nb-cli to generate a 16:9 SaaS hero image with soft daylight and editorial composition`
- `Use $nb-cli to create a minimalist coffee cup icon for my app`
- `Use $nb-cli to edit hero.jpg and change only the background to a warm sunset gradient`
- `Use $nb-cli to generate a product mockup for a matte black bottle, centered three-quarter angle, soft studio light`

Shout-out to [grokfilm.app](https://grokfilm.app/). The still-image technique references in the bundled skill were inspired by the film and photography technique vocabulary collected there.

### Options
| Option | Short | Description | Default |
| --- | --- | --- | --- |
| `--output` | `-o` | Path to save the resulting image. Omit the extension to use the model's native format automatically. | Random six-character name with the model's extension |
| `--size` | `-s` | 1k, 2k, or 4k; 8k with `nano-banana-3`; 512 with `nano-banana-2`. Nano Banana 3 also accepts custom dimensions for `generate` and `edit` without background or aspect-ratio flags. | 1k |
| `--aspect-ratio`| `-a` | Image aspect ratio (21:9, 16:9, 1:1, etc.); icon always uses 1:1 | Model-selected |
| `--model` | `-m` | Model alias or ID. Use `nano-banana-3` for Nano Banana 3 or `nano-banana-2.1` for the default model. Use `lite` for `gemini-3.1-flash-lite-image`; Lite supports 1K output only. | `gemini-nano-banana-2.1` |
| `--background` | | `auto`, `opaque`, or `transparent`. Selects Nano Banana 3 if no model is given. | Unset |
| `--transparent` | | Shortcut for `--background transparent`. Saves a PNG with an alpha channel. | Off |

#### Supported Aspect Ratios
Ordered by the leading dimension (width) from largest to smallest:

- **Horizontal**: `21:9`, `16:9`, `8:1`, `5:4`, `4:3`, `4:1`, `3:2`
- **Square**: `1:1`
- **Vertical**: `9:16`, `4:5`, `3:4`, `2:3`, `1:4`, `1:8`

#### Output Format

- The CLI saves the bytes returned by the model without converting them.
- If you specify an extension, it must match the returned format. Otherwise, the CLI adds the correct extension automatically.

---

## 🏗️ Project Structure

- `bin/nb.js`: Entry point for the CLI tool.
- `src/api.js`: Interactions with the Google Gemini (Nano Banana) API.
- `src/commands.js`: Command handlers for `generate`, `edit`, and `icon`.
- `test/`: Unit tests using `mocha` and `chai`.

## 💅 Coding Style

This project follows the **[StandardJS](https://standardjs.com/)** coding style.
- No semicolons.
- 2-space indentation.
- High-quality, idiomatic JavaScript.

---

## 🧪 Development

### Run Tests
The project uses `mocha` and `chai` for unit testing.
```bash
npm test
```

### Linting
```bash
npm run lint
```

---

## 📜 License
Licensed under the [MIT License](LICENSE).
