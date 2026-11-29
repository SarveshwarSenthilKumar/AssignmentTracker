import { pdfjs } from 'react-pdf'
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export { pdfjs }
export const PDF_OPTIONS = Object.freeze({
  isEvalSupported: false,
  wasmUrl: `${import.meta.env.BASE_URL}assets/pdf-wasm/`,
})

export function loadPdf(options) {
  return pdfjs.getDocument({ ...options, ...PDF_OPTIONS })
}
