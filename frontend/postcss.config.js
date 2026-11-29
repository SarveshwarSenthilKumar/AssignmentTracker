import tailwindcss from 'tailwindcss'
import autoprefixer from 'autoprefixer'

const scalableInterfaceType = {
  postcssPlugin: 'scalable-interface-type',
  OnceExit(root) {
    root.walkDecls(/^(font-size|font)$/, declaration => {
      const file = declaration.source?.input.file || root.source?.input.file || ''
      if (!/(^|[\\/])src[\\/]/.test(file) || /[\\/]node_modules[\\/]/.test(file)) return
      const selector = declaration.parent.selector || ''
      // Document layout and canvas overlays have their own text geometry.
      if (/\.textLayer\b|\.annotationLayer\b|\.pdf-editable|\.pdf-ink-layer|\.detective-item\b|\.note-(preview|print)\b/.test(selector)) return
      const value = declaration.value
      const match = declaration.prop === 'font-size'
        ? /^(\d+(?:\.\d+)?px)$/.exec(value)
        : /^(.*?)\b(\d+(?:\.\d+)?px)(?=[ /])/.exec(value)
      if (!match) return
      const size = match.at(-1)
      const scaled = 'calc(' + size + ' * var(--app-text-scale, 1))'
      declaration.value = declaration.prop === 'font-size' ? scaled : match[1] + scaled + value.slice(match[0].length)
    })
  },
}

export default { plugins: [tailwindcss(), scalableInterfaceType, autoprefixer()] }
