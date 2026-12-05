export const wallpapers = { none: 'Theme background', dusk: 'Dusk', tide: 'Tide', paper: 'Graph paper', custom: 'Your image' }
export const fontLabels = { system: 'System', humanist: 'Humanist sans', serif: 'Serif', mono: 'Monospace' }
const imagePattern = /^data:image\/webp;base64,[a-z\d+/]+={0,2}$/i
export const validWallpaperImage = value => typeof value === 'string' && value.length <= 500000 && imagePattern.test(value)

export async function prepareWallpaper(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 15 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG, or WebP image up to 15 MB.')
  }
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    for (const dimension of [1600, 1160, 840]) {
      const scale = Math.min(1, dimension / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      for (const quality of [.82, .65, .45]) {
        const data = canvas.toDataURL('image/webp', quality)
        if (validWallpaperImage(data)) return data
      }
    }
    throw new Error('Could not compress this wallpaper. Try a smaller image.')
  } finally { image.close() }
}

export const appearanceOptions = {
  textSize: ['small', 'standard', 'large', 'extra-large'],
  density: ['compact', 'standard', 'comfortable'],
  corners: ['square', 'standard', 'round'],
  contrast: ['standard', 'high'],
  motion: ['system', 'reduced'],
  loadingAnimations: ['on', 'off'],
}

export const defaultAppearance = {
  accent: 'default',
  textSize: 'standard',
  density: 'standard',
  corners: 'standard',
  contrast: 'standard',
  motion: 'system',
  loadingAnimations: 'on',
  fontFamily: 'system',
  wallpaper: 'none',
  wallpaperImage: '',
}

export function normalizeAppearance(value) {
  const result = { ...defaultAppearance }
  if (typeof value?.accent === 'string' && /^#[a-f\d]{6}$/i.test(value.accent)) result.accent = value.accent.toLowerCase()
  for (const [key, options] of Object.entries(appearanceOptions)) {
    if (options.includes(value?.[key])) result[key] = value[key]
  }
  if (Object.hasOwn(fontLabels, value?.fontFamily)) result.fontFamily = value.fontFamily
  if (Object.hasOwn(wallpapers, value?.wallpaper)) result.wallpaper = value.wallpaper
  if (result.wallpaper === 'custom') {
    if (validWallpaperImage(value?.wallpaperImage)) result.wallpaperImage = value.wallpaperImage
    else result.wallpaper = 'none'
  }
  return result
}

export function appearanceAttributes(value) {
  const { accent, textSize, density, corners, contrast, motion, loadingAnimations, fontFamily, wallpaper } = normalizeAppearance(value)
  return {
    'data-app-accent': accent === 'default' ? undefined : 'custom',
    'data-app-text-size': textSize,
    'data-app-density': density,
    'data-app-corners': corners,
    'data-app-contrast': contrast,
    'data-app-motion': motion,
    'data-app-loading-animations': loadingAnimations,
    'data-app-font': fontFamily,
    'data-app-wallpaper': wallpaper,
  }
}

export const wallpaperStyle = appearance => appearance.wallpaper === 'custom' && validWallpaperImage(appearance.wallpaperImage)
  ? 'url("' + appearance.wallpaperImage + '")' : undefined
