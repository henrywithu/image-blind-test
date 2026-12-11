import { createHash } from 'node:crypto'
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

// These titles describe the images. The original prompts were not supplied.
const titles = new Map([
  ['7E53A461-3AF6-48B3-994A-9FB36EDE2B90', 'Desert sphere'],
  ['3211F2B5-2D47-43C4-A5B0-25A853E47E88', 'Rainy night'],
  ['459B3107-E57F-49BD-8DD6-8B1F1E3D3871', 'Spiral installation'],
  ['59F2E403-7EAD-4792-9EF5-18630AB50693', 'Perfume splash'],
  ['4DF1AD67-3402-44E8-BCE6-94AC4002514E', 'Sunlit café'],
  ['77F0AA6D-4DD7-41B5-A6AE-9A85452D62AF', 'Dance poster'],
  ['8307F900-8BF4-4B08-9C0A-BA7D9F49B1BE', 'Golden-hour portrait'],
  ['80DA59E6-BB1D-4D9F-B723-A6773064EAF7', 'Neon diner'],
  ['9846195F-656C-4BC7-A1F3-6F38A0ADCC20', 'Futuristic fashion'],
  ['9F71E6FC-1972-4068-9F76-911984510E74', 'City tower'],
  ['B4CD38C2-E2C0-441E-80F6-A3C4B8DCD8A4', 'Form and light'],
  ['E4F58A0C-16A1-4526-9EE3-034078E9ADCD', 'Waterfall canyon'],
])
const stem = (file) => file.replace(/\.[^.]+$/, '')
const orderedStems = [...titles.keys()]
const files = (await readdir('images', { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.(jpe?g|png|webp|avif)$/i.test(entry.name))
  .map((entry) => entry.name)
  .sort((a, b) => {
    const rank = (file) => {
      const index = orderedStems.indexOf(stem(file))
      return index === -1 ? orderedStems.length : index
    }
    return rank(a) - rank(b) || a.localeCompare(b)
  })

if (files.length === 0) throw new Error('Add at least one four-image comparison sheet to images/.')

const output = 'public/ballot'
await rm(output, { recursive: true, force: true })
await mkdir(output, { recursive: true })

const rounds = []
for (const file of files) {
  const { data, info } = await sharp('images/' + file)
    .autoOrient()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true })
  const centerX = Math.floor(info.width / 2)
  const centerY = Math.floor(info.height / 2)
  const gutter = 2
  const width = centerX - gutter
  const height = centerY - gutter

  if (width < 1 || height < 1) throw new Error('Comparison sheet is too small: ' + file)

  const images = await Promise.all([
    { left: 0, top: 0 },
    { left: centerX + gutter, top: 0 },
    { left: 0, top: centerY + gutter },
    { left: centerX + gutter, top: centerY + gutter },
  ].map(async (position) => {
    const tile = await sharp(data, { raw: info })
      .extract({ ...position, width, height })
      .webp({ quality: 88 })
      .toBuffer()
    const name = createHash('sha256').update(tile).digest('hex').slice(0, 24) + '.webp'
    await writeFile(output + '/' + name, tile)
    return name
  }))

  rounds.push({ title: titles.get(stem(file)) ?? null, images, width, height })
}

await writeFile('src/rounds.generated.json', JSON.stringify(rounds, null, 2) + '\n')
console.log(`Prepared ${rounds.length} rounds with ${rounds.length * 4} images.`)
