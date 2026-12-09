import PDFSnippetTray from './PDFSnippetTray'
import LoadingSkeleton from './LoadingSkeleton'
import PaginatedList from './ListPagination'
import { useAuth } from '../contexts/AuthContext'
import BoardPresentation from './BoardPresentation'
import { useSavedDocumentViews } from '../lib/useSavedDocumentViews'
import BoardPinTask from './BoardPinTask'
import DocumentShareMessage from './DocumentShareMessage'
import { featureVisible } from '../lib/featureVisibility'
import useDocumentTabTitle from '../hooks/useDocumentTabTitle'
import PDFSearch from './PDFSearch'
import PDFQuickActions from './PDFQuickActions'
import PDFBookView from './PDFBookView'
import {detectNumberLine} from '../lib/pdfNumberLine'
import {detectCopyArrowStrokes} from '../lib/pdfArrowCopy'
import {matchingFontAsset,replacementFontBytes,replacementFontFace} from '../lib/pdfReplacementFonts'
import {downloadBlob, fileBytes} from '../lib/documentFormats'
import PDFInkLayer, { PDFLiveInk } from './PDFInkLayer'
import StickyNoteInk from './StickyNoteInk'
import {MAX_NOTE_STROKES,NOTE_INK_GRID,NOTE_INK_WIDTH} from '../lib/stickyNoteInk'
import { serializeAnnotations } from '../lib/annotationSerializer'
import { annotationChanges, rebaseAnnotations } from '../lib/liveAnnotations'
import PDFEditorChrome from './PDFEditorChrome'
import PDFEditorVisibility, {readEditorVisibility,editorVisibilityDefaults} from './PDFEditorVisibility'
import DocumentShareLink from './DocumentShareLink'
import './DocumentLibrary.css'
import { straightenStroke } from '../lib/pdfStraightLine'
import { detectDottedLine } from '../lib/pdfDottedLine'
import PDFDottedLineHandles from './PDFDottedLineHandles'
import { existingTextRuns, makeSourceReplacement } from '../lib/pdfExistingText'
import { registerEditor } from '../lib/editorBridge'
import { pageFontPrograms, fontKey, standardTextFont, replacementCss, loadPageFontStyles } from '../lib/pdfTextStyle'
import PDFReferencePane from './PDFReferencePane'
import PDFStylusSettings from './PDFStylusSettings'
import usePDFTouchInput from '../hooks/usePDFTouchInput'
import {readPDFFingerMode,savePDFFingerMode} from '../lib/pdfFingerMode'
import {readScrollSettings,normalizeScrollSettings,SCROLL_SETTINGS_KEY} from '../lib/pdfScrollSettings'
import useShortcuts from '../hooks/useShortcuts'
import useLiveInk from '../hooks/useLiveInk'
import PDFCollaborationPresence from './PDFCollaborationPresence'
import PDFCollaborators from './PDFCollaborators'
import DocumentAccessNotice from './DocumentAccessNotice'
import DocumentEditHistory from './DocumentEditHistory'
import {sharedDocumentRequest} from '../lib/sharedDocumentRequest'
import useInlineConfirm from '../hooks/useInlineConfirm'
import InlineConfirmation from './InlineConfirmation'
import {preparePdfCleanup,cleanupAnnotations} from '../lib/pdfCleanup'
import PDFSelectableLayer,{pdfSelectionContent} from './PDFSelectableLayer'
import {copyPdfParagraphs,copyRun,paragraphText} from '../lib/pdfCopyText'
import 'react-pdf/dist/Page/TextLayer.css'
import {graphExpression,compileGraph} from '../lib/pdfGraph'
import { eraseAnnotations } from '../lib/pdfEraser'
import PDFContinuousView from './PDFContinuousView'
import { selectionExpression, textInPdfBox } from '../lib/pdfCalculation'
import { calculate } from '../lib/calculator'
import { mathSelectionImage, selectionHasInk } from '../lib/mathSelectionImage'
import { readApiJson } from '../lib/apiResponse'
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, memo, lazy, Suspense } from 'react'
import { Document, Page } from 'react-pdf'
import { pdfjs, loadPdf, PDF_OPTIONS } from '../lib/pdfRuntime'
import {
  ChevronLeft, ChevronRight, MessageSquare, Files, Moon, Sun, Calculator, X, Save, Download, Trash2, Pen, Highlighter, Eraser, ZoomIn, ZoomOut,
  PanelLeft, FileText, Maximize, RotateCw, Settings, Tag, Folder, Check, Loader2, Undo, Redo, Type, Move, Minus, Plus, AlertCircle
} from 'lucide-react'
import { PDFDocument, rgb, degrees, StandardFonts, LineCapStyle, pushGraphicsState, popGraphicsState, translate, rotateDegrees, scale as scaleGraphics, setCharacterSpacing } from 'pdf-lib'
import './PDFEditor.css'
import WhiteboardAppearance from './WhiteboardAppearance'
import {DEFAULT_WHITEBOARD_APPEARANCE,whiteboardAppearanceStyle} from '../lib/whiteboardAppearance'
import InsertHandles from './InsertHandles'
import { moveInsert, resizeFromCorner, snapInsert, rotatePoint, pivotDelta } from '../lib/insertGeometry'
import { pdfTextLines, stickyNoteSize, pdfObjectSize } from '../lib/pdfTextBox'
import InsertPanel, { imageFromFile, makeInsert } from './PDFInsertPanel'
import { cn } from '../lib/utils'


/*
 * COORDINATE SYSTEM
 * All annotations are stored in "page units" (PDF points at 100% zoom, measured from the
 * top-left of the page as displayed). Zoom and rotation are applied only when rendering,
 * so annotations stay glued to the page at any zoom/rotation and burn into the PDF exactly.
 */
const PDFCalculator = lazy(() => import('./PDFCalculator'))
const PDFCleanup = lazy(() => import('./PDFCleanup'))
const PDFGraph = lazy(() => import('./PDFGraph'))
const PDFNumberLine = lazy(() => import('./PDFNumberLine'))

function DeferredPDFTool({ component: Tool, open, ...props }) {
  const [visited, setVisited] = useState(false)
  if (open && !visited) setVisited(true)
  if (!open && !visited) return null
  return <Suspense fallback={open ? <div className="pdf-tool-loading" role="status">Loading tool…</div> : null}>
    <Tool open={open} {...props}/>
  </Suspense>
}

const TEXT_PAD_X = 4
const TEXT_PAD_Y = 2
const LINE_HEIGHT = 1.2
const BASELINE_RATIO = 0.9465 // distance from top of a line box to the baseline, in font sizes
const EMPTY_PAGE_ITEMS=[]
const WHITEBOARD_PAGE_SIZE={w:2400,h:1600,rotation:0}
const COLORS = ['#000000', '#9e6464', '#526c83', '#62816f', '#9a835e', '#777487', '#967d87']
const COLOR_NAMES = { '#000000': 'Black', '#9e6464': 'Muted red', '#526c83': 'Slate blue', '#62816f': 'Sage', '#9a835e': 'Ochre', '#777487': 'Violet gray', '#967d87': 'Rose gray' }

const defaultNoteStyle = { background: '#fff1a8', color: '#292524', fontSize: 14 }
const uid = () => `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`

const hexToRgb = (hex) => {
  if (!hex) return { r: 0, g: 0, b: 0 }
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  const m = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(h)
  return m
    ? { r: parseInt(m[1], 16) / 255, g: parseInt(m[2], 16) / 255, b: parseInt(m[3], 16) / 255 }
    : { r: 0, g: 0, b: 0 }
}

// Pressure -> width multiplier. A mouse reports 0.5, which maps to exactly 1.0x.
const pressureFactor = (a, b) => 0.4 + 1.2 * (((a.pressure ?? 0.5) + (b.pressure ?? 0.5)) / 2)
const getPressure = (ev) => (ev.pointerType === 'pen' ? ev.pressure || 0.5 : 0.5)

const distToSegment = (p, a, b) => {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lenSq = dx * dx + dy * dy
  let t = lenSq === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

const strokeHit = (stroke, pt, radius) => {
  const pts = stroke.points
  if (!pts?.length) return false
  const r = radius + (stroke.strokeWidth || 1) / 2
  if (pts.length === 1) return Math.hypot(pt.x - pts[0].x, pt.y - pts[0].y) <= r
  for (let i = 1; i < pts.length; i++) {
    if (distToSegment(pt, pts[i - 1], pts[i]) <= r) return true
  }
  return false
}

const normalizeRotation=angle=>(angle%360+540)%360-180
const THUMBNAILS_PER_PAGE = 20
const EMPTY_STICKY_INK=[]
const noteInkTarget=event=>event.target.closest?.('[data-sticky-note-writing]')

function exportStickyInk(page,item,toPdf){
  if(!item.ink?.length)return
  const {width,height}=stickyNoteSize(item)
  const inkColor=rgb(48/255,42/255,36/255)
  const thickness=NOTE_INK_WIDTH*Math.sqrt(width*height)/NOTE_INK_GRID
  for(const stroke of item.ink){
    const points=stroke.map(([x,y])=>toPdf(item.x+x*width/NOTE_INK_GRID,item.y+y*height/NOTE_INK_GRID))
    if(points.length===1){
      const [point]=points
      page.drawCircle({x:point.x,y:point.y,size:thickness/2,color:inkColor})
    }else if(points.length>1){
      const path=points.map((point,index)=>`${index?'L':'M'}${point.x.toFixed(2)} ${(-point.y).toFixed(2)}`).join(' ')
      page.drawSvgPath(path,{x:0,y:0,borderColor:inkColor,borderWidth:thickness,borderLineCap:LineCapStyle.Round})
    }
  }
}

const cleanForSave = (items) => items.filter(i => !(i.tool === 'text' && !i.text?.trim() && !i.sourceText && !i.stickyNote))

/* ------------------------------------------------------------------ */
/* Burn annotations into the PDF (download)                            */
/* ------------------------------------------------------------------ */
export async function burnAnnotations(pdfBytes, annotations, usePressure) {
  const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true })
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
  const pages = pdfDoc.getPages()
  const fontCache=new Map(),programCache=new Map()
  if(annotations.some(item=>item.textStyle)){const {default:fontkit}=await import('@pdf-lib/fontkit');pdfDoc.registerFontkit(fontkit)}
  const textFont=async item=>{
    if(!item.textStyle)return font
    const style=item.textStyle,key=`${item.page||1}:${style.fontName}:${style.bold}:${style.italic}:${style.embedded}:${style.replacementFont}:${style.fontData||''}`
    if(!fontCache.has(key)){
      if(style.fontData||style.replacementFont){
        fontCache.set(key,await pdfDoc.embedFont(await replacementFontBytes(style),{subset:true}))
      }else if(style.embedded){
        const index=(item.page||1)-1
        if(!programCache.has(index))programCache.set(index,pageFontPrograms(pdfDoc,index))
        const bytes=programCache.get(index).get(fontKey(style.fontName))
        if(!bytes)throw new Error(`The original font ${style.fontName} is unavailable. Your text edits have been kept; export was stopped to avoid changing the font.`)
        fontCache.set(key,await pdfDoc.embedFont(bytes,{subset:true}))
      }else fontCache.set(key,await pdfDoc.embedFont(standardTextFont(style.fontName,style.bold,style.italic)))
    }
    return fontCache.get(key)
  }

  for (const item of annotations) {
    const page = pages[(item.page || 1) - 1]
    if (!page) continue

    // Map displayed-page coordinates (top-left origin) to PDF user space,
    // accounting for the page's own /Rotate and crop box.
    const box = page.getCropBox()
    const W = box.width
    const H = box.height
    const angle = ((page.getRotation().angle % 360) + 360) % 360
    const itemRotation=item.sourceText?0:item.rotation||0
    const size=itemRotation?pdfObjectSize(item):null
    const center=size?{x:item.x+size.width/2,y:item.y+size.height/2}:null
    const toPdf = (vx, vy) => {
      if(center){const point=rotatePoint({x:vx,y:vy},center,itemRotation);vx=point.x;vy=point.y}
      let x
      let y
      if (angle === 90) { x = vy; y = vx }
      else if (angle === 180) { x = W - vx; y = vy }
      else if (angle === 270) { x = W - vy; y = H - vx }
      else { x = vx; y = H - vy }
      return { x: x + box.x, y: y + box.y }
    }

    const objectAngle=angle-itemRotation
    const { r, g, b } = hexToRgb(item.color || '#000000')
    const color = rgb(r, g, b)

    if (item.tool === 'image') {
      const image = await pdfDoc.embedPng(item.dataUrl)
      const p = toPdf(item.x, item.y + item.height)
      page.drawImage(image, { x: p.x, y: p.y, width: item.width, height: item.height, rotate: degrees(objectAngle) })
      continue
    }

    if (item.tool === 'text') {
      if (item.stickyNote) {
        const {width,height}=stickyNoteSize(item)
        const point = toPdf(item.x, item.y + height)
        const fill = hexToRgb(item.noteColor || '#fff1a8')
        page.drawRectangle({ x: point.x, y: point.y, width, height, color: rgb(fill.r, fill.g, fill.b), rotate: degrees(objectAngle) })
      }
      if(item.sourceText){
        const source=item.sourceText,p=toPdf(source.x,source.y+source.height)
        const background=hexToRgb(source.background||'#ffffff')
        page.drawRectangle({x:p.x,y:p.y,width:source.width,height:source.height,color:rgb(background.r,background.g,background.b),rotate:degrees(angle)})
      }
      if (!item.text?.trim()) {if(item.stickyNote)exportStickyInk(page,item,toPdf);continue}
      const size = item.fontSize || 16
      const selectedFont=await textFont(item),characters=new Set(selectedFont.getCharacterSet())
      if(item.textStyle&&Array.from(item.text.replace(/[\n\r\t]/g,'')).some(character=>!characters.has(character.codePointAt(0))))throw new Error(`The original font ${item.textStyle.fontName} does not contain all the characters in your replacement. Your edits are saved, but this PDF cannot be exported in the original font with those characters.`)
      pdfTextLines(item).forEach((line, i) => {
        const safe = Array.from(line)
          .map(ch => (characters.has(ch.codePointAt(0)) ? ch : '?'))
          .join('')
        if (!safe.trim()) return
        const p = toPdf(
          item.x + TEXT_PAD_X,
          item.y + TEXT_PAD_Y + i * size * LINE_HEIGHT + size * (item.textStyle?.baselineRatio||BASELINE_RATIO)
        )
        if(item.textStyle){
          page.pushOperators(pushGraphicsState(),translate(p.x,p.y),rotateDegrees(objectAngle),scaleGraphics(item.textStyle.horizontalScale||1,1),setCharacterSpacing(item.textStyle.letterSpacing||0))
          page.drawText(safe,{x:0,y:0,size,font:selectedFont,color,opacity:item.textStyle.opacity??1})
          page.pushOperators(popGraphicsState())
        }else page.drawText(safe, { x: p.x, y: p.y, size, font:selectedFont, color, rotate: degrees(objectAngle) })
      })
      if(item.stickyNote)exportStickyInk(page,item,toPdf)
      continue
    }

    const pts = item.points
    if (!pts?.length) continue
    const width = item.strokeWidth || 2
    const highlighter = item.tool === 'highlighter'
    const opacity = highlighter ? 0.3 : 1
    const mapped = pts.map(p => ({ ...toPdf(p.x, p.y), pressure: p.pressure }))

    if (mapped.length === 1) {
      page.drawCircle({ x: mapped[0].x, y: mapped[0].y, size: width / 2, color, opacity })
    } else if (highlighter || !usePressure) {
      // One continuous path so the translucent highlighter doesn't darken at joints
      const d = mapped.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(2)} ${(-p.y).toFixed(2)}`).join(' ')
      page.drawSvgPath(d, {
        x: 0,
        y: 0,
        borderColor: color,
        borderWidth: width,
        borderOpacity: opacity,
        borderLineCap: LineCapStyle.Round
      })
    } else {
      for (let i = 1; i < mapped.length; i++) {
        page.drawLine({
          start: { x: mapped[i - 1].x, y: mapped[i - 1].y },
          end: { x: mapped[i].x, y: mapped[i].y },
          thickness: width * pressureFactor(mapped[i - 1], mapped[i]),
          color,
          opacity,
          lineCap: LineCapStyle.Round
        })
      }
    }
  }

  return pdfDoc.save()
}

/* ------------------------------------------------------------------ */
/* A single text annotation (module-level so it never remounts)        */
/* ------------------------------------------------------------------ */
function TextAnnotation({
  item, scale, isActive, tool, textareaRef,
  onClick, onChange, onCommit, onDelete, onFontDelta, onColorChange, onNoteColorChange,
  onDragStart, onDragMove, onDragEnd, onResizeStart, selected, onSelect, onSave, onDownload, onRotate, writing, onToggleInk, onStroke, onRemoveStroke, onCreateTask
}) {
  const interactive = tool === 'text' || tool === 'select' || tool==='read'
  const fontSize = item.fontSize || 16
  const textColor = item.color || '#000000'
  const textStyle = {
    color: textColor,
    background: item.stickyNote ? item.noteColor || '#fff1a8' : undefined,
    minHeight: item.stickyNote ? (item.noteHeight ?? 110) * scale : undefined,
    fontSize: fontSize * scale,
    lineHeight: LINE_HEIGHT,
    ...replacementCss(item,scale),
    padding: `${TEXT_PAD_Y * scale}px ${TEXT_PAD_X * scale}px`,
    whiteSpace: 'pre',
    width: item.textBoxWidth ? item.textBoxWidth * scale : undefined,
    margin: 0,
    border: 0,
    boxSizing: 'border-box'
  }
  const toolbarBelow = item.y * scale < 40

  return (
    <div
      className="group"
      data-text-annotation
      data-pdf-annotation-id={item.id}
      data-pdf-annotation-kind={item.stickyNote?'sticky-note':'text'}
      style={{
        position: 'absolute',
        left: item.x * scale,
        top: item.y * scale,
        transform: item.rotation?`rotate(${item.rotation}deg)`:undefined,
        zIndex: isActive || selected ? 30 : 20,
        outline: tool === 'select' && selected ? '2px solid #8fa5b9' : undefined,
        touchAction: tool==='read'?'auto':'none',
        userSelect:tool==='read'?'text':undefined,
        cursor:tool==='read'?'text':undefined,
        pointerEvents: interactive ? 'auto' : 'none'
      }}
      // Keep these events away from the drawing overlay underneath
      onPointerDown={(e) => {
        e.stopPropagation()
        if (tool === 'select') {
          e.preventDefault(); onSelect(item.id)
          e.currentTarget.setPointerCapture(e.pointerId)
          onDragStart(e, item)
        }
      }}
      onPointerMove={tool === 'select' ? onDragMove : undefined}
      onPointerUp={tool === 'select' ? e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); onDragEnd() } : undefined}
      onPointerCancel={tool === 'select' ? () => onDragEnd(true) : undefined}
      onLostPointerCapture={tool === 'select' ? () => onDragEnd() : undefined}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {item.stickyNote&&['select','text'].includes(tool)&&!selected&&!isActive&&<button
        type="button" className="pdf-sticky-ink-launch" aria-label="Handwrite on sticky note" title="Handwrite on sticky note"
        onPointerDown={event=>event.stopPropagation()} onClick={()=>onToggleInk(item.id)}><Pen size={14}/></button>}
      {tool === 'select' && selected && <InsertHandles item={item} onStart={onResizeStart} onMove={onDragMove} onEnd={onDragEnd} onRotate={onRotate} />}
      {(tool === 'text' || (item.stickyNote && tool === 'select' && selected)) && (
        <div
          data-keep-text-active
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            'absolute left-0 flex items-center gap-1 bg-slate-900/95 border border-blue-500/50 rounded-lg px-1.5 py-1 shadow-xl select-none z-40 whitespace-nowrap transition-opacity',
            toolbarBelow ? 'top-full mt-1' : 'bottom-full mb-1',
            isActive || (item.stickyNote && selected) ? 'opacity-100' : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto'
          )}
        >
          <div
            title="Drag to move"
            className="p-1 text-slate-300 hover:text-white cursor-move touch-none rounded hover:bg-white/10"
            onPointerDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.currentTarget.setPointerCapture(e.pointerId)
              onDragStart(e, item)
            }}
            onPointerMove={(e) => onDragMove(e)}
            onPointerUp={(e) => {
              e.currentTarget.releasePointerCapture?.(e.pointerId)
              onDragEnd()
            }}
            onPointerCancel={() => onDragEnd(true)}
          >
            <Move size={13} />
          </div>

          <div className="h-4 w-px bg-white/20" />

          {item.stickyNote&&<>
            <button type="button" className="pdf-sticky-ink-action" aria-pressed={writing}
              onPointerDown={event=>event.stopPropagation()} onClick={()=>onToggleInk(item.id)}>
              {writing?'Done handwriting':'Handwrite'}
            </button>
            {onCreateTask && <button type="button" className="pdf-sticky-ink-action" onPointerDown={event => event.stopPropagation()}
              onClick={() => onCreateTask(item)}>Create task</button>}
            {item.ink?.length>0&&<button type="button" className="pdf-sticky-ink-action" title="Remove last stroke"
              aria-label="Remove last stroke" onPointerDown={event=>event.stopPropagation()} onClick={()=>onRemoveStroke(item.id)}><Undo size={14}/></button>}
            {writing&&item.ink?.length>=MAX_NOTE_STROKES&&<span className="pdf-sticky-ink-action" role="status">Stroke limit reached</span>}
          </>}
          {/* Quick Color Picker */}
          {item.stickyNote && <label className="flex items-center gap-1 px-1 text-xs text-slate-200" onMouseDown={event => event.stopPropagation()}>
            Note color
            <input type="color" aria-label="Sticky note background color" title="Sticky note background color"
              value={item.noteColor || '#fff1a8'} className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
              onChange={event => onNoteColorChange(item.id, event.target.value)}/>
          </label>}
          <div className="flex items-center gap-1">
            {['#000000', '#526c83', '#9e6464', '#62816f', '#9a835e', '#777487'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onColorChange?.(item.id, c)}
                className={cn(
                  'w-3.5 h-3.5 rounded-full border border-white/40 transition-transform',
                  textColor === c ? 'ring-2 ring-white  shadow' : ' opacity-75 hover:opacity-100'
                )}
                style={{ backgroundColor: c }}
                aria-label={`Text color ${COLOR_NAMES[c] || c}`} title={COLOR_NAMES[c] || c}
              />
            ))}
          </div>

          <div className="h-4 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => onFontDelta(item.id, -2)}
            className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded"
            title="Smaller text"
          >
            <Minus size={13} />
          </button>
          <span className="text-[11px] text-slate-200 font-medium w-5 text-center tabular-nums">{Math.round(fontSize)}</span>
          <button
            type="button"
            onClick={() => onFontDelta(item.id, 2)}
            className="p-1 text-slate-300 hover:text-white hover:bg-white/10 rounded"
            title="Larger text"
          >
            <Plus size={13} />
          </button>

          <div className="h-4 w-px bg-white/20" />

          <button
            type="button"
            onClick={() => onDelete(item.id)}
            className="p-1 text-slate-300 hover:text-red-400 hover:bg-red-500/20 rounded"
            title="Delete text"
          >
            <Trash2 size={13} />
          </button>
          {isActive && (
            <button
              type="button"
              onClick={onCommit}
              className="p-1 text-green-400 hover:text-green-300 hover:bg-green-500/20 rounded"
              title="Done (Esc or Ctrl+Enter)"
            >
              <Check size={13} />
            </button>
          )}
        </div>
      )}

      {isActive ? (
        // Hidden mirror gives the box its size; the textarea sits on top of it.
        <div className="relative inline-block" style={{ minWidth: (item.textBoxWidth || 48) * scale }}>
          <div aria-hidden style={{ ...textStyle, visibility: 'hidden' }}>
            {pdfTextLines(item).join('\n') + ' '}
          </div>
          <textarea
            ref={textareaRef}
            value={item.text}
            wrap={item.textBoxWidth ? 'soft' : 'off'}
            rows={1}
            spellCheck={false}
            placeholder={item.ink?.length?undefined:"Type text…"}
            onChange={(e) => onChange(item.id, e.target.value)}
            onBlur={(e) => {
              if (e.relatedTarget?.closest?.('[data-keep-text-active]')) return
              onCommit()
            }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); e.stopPropagation(); e.shiftKey ? onDownload() : onSave(); return }
              e.stopPropagation()
              if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) {
                e.preventDefault()
                onCommit()
              }
            }}
            style={{
              ...textStyle,
              whiteSpace: item.textBoxWidth ? 'pre-wrap' : 'pre',
              overflowWrap: item.textBoxWidth ? 'anywhere' : undefined,
              color: textColor,
              caretColor: textColor,
              colorScheme: 'light',
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              resize: 'none',
              overflow: 'hidden',
              outline: 'none',
              background: item.stickyNote ? item.noteColor || '#fff1a8' : 'rgba(255, 255, 255, 0.92)',
              boxShadow: '0 0 0 2px #8fa5b9',
              borderRadius: 3
            }}
          />
        </div>
      ) : (
        <div
          onClick={(e) => {
            e.stopPropagation()
            onClick(item)
          }}
          style={{
            ...textStyle,
            color: textColor,
            colorScheme: 'light',
            minWidth: 12
          }}
          className={cn(
            'rounded select-none transition-shadow',
            tool === 'select' && 'cursor-move',
            tool === 'text' && 'cursor-text hover:outline hover:outline-1 hover:outline-slate-400 hover:bg-blue-500/10',
            tool === 'eraser' && 'cursor-pointer hover:outline hover:outline-1 hover:outline-red-400 hover:bg-red-500/20 hover:line-through'
          )}
        >
          {pdfTextLines(item).join('\n')}
        </div>
      )}
      {item.stickyNote&&(writing||item.ink?.length>0)&&<StickyNoteInk
        strokes={item.ink??EMPTY_STICKY_INK} active={writing} onStroke={points=>onStroke(item.id,points)}/>}
    </div>
  )
}

// Render previews as they approach the sidebar viewport, keeping long PDFs responsive.
const PagePreview=memo(function PagePreview({ pdf, pageNumber, items=[], whiteboard=false, usePressure=true }) {
  const ref = useRef(null)
  const [visible, setVisible] = useState(false)
  const [size,setSize]=useState(null)
  const base=size||(whiteboard?{w:2400,h:1600}:{w:612,h:792})
  const previewScale=136/base.w
  const height=base.h*previewScale
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
    }, { root: ref.current?.closest('aside'), rootMargin: '200px' })
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return <div ref={ref} className="pdf-thumbnail-surface" style={{width:136,height}}>
    {visible&&<>
      <Page pdf={pdf} pageNumber={pageNumber} width={136} renderTextLayer={false} renderAnnotationLayer={false} onLoadSuccess={page=>{const viewport=page.getViewport({scale:1});setSize(previous=>previous?.w===viewport.width&&previous?.h===viewport.height?previous:{w:viewport.width,h:viewport.height})}} loading={<div style={{height,background:'#e2e8f0'}}/>}/>
      <div className="pdf-thumbnail-annotations" aria-hidden="true">
        {items.filter(item=>item.sourceText).map(item=><div key={`cover-${item.id}`} style={{position:'absolute',left:item.sourceText.x*previewScale,top:item.sourceText.y*previewScale,width:item.sourceText.width*previewScale,height:item.sourceText.height*previewScale,background:item.sourceText.background||'#fff'}}/>)}
        <PDFInkLayer items={items} width={base.w} height={base.h} scale={previewScale} usePressure={usePressure}/>
        {items.filter(item=>item.tool==='image').map(item=><img key={item.id} src={item.dataUrl} alt="" draggable={false} style={{position:'absolute',left:item.x*previewScale,top:item.y*previewScale,transform:item.rotation?'rotate('+item.rotation+'deg)':undefined,width:item.width*previewScale,height:item.height*previewScale}}/>)}
        {items.filter(item=>item.tool==='text').map(item=><div key={item.id} style={{position:'absolute',left:item.x*previewScale,top:item.y*previewScale,transform:item.rotation?'rotate('+item.rotation+'deg)':undefined,color:item.color||'#000',background:item.stickyNote?item.noteColor||'#fff1a8':undefined,fontSize:(item.fontSize||16)*previewScale,...replacementCss(item,previewScale),lineHeight:LINE_HEIGHT,whiteSpace:'pre',boxSizing:'border-box',width:item.textBoxWidth?item.textBoxWidth*previewScale:undefined,minHeight:item.stickyNote?(item.noteHeight??110)*previewScale:undefined,padding:`${TEXT_PAD_Y*previewScale}px ${TEXT_PAD_X*previewScale}px`}}>{pdfTextLines(item).join('\n')}{item.stickyNote&&item.ink?.length>0&&<StickyNoteInk strokes={item.ink}/>}</div>)}
      </div>
    </>}
  </div>
})

/* ------------------------------------------------------------------ */
/* Main editor                                                         */
/* ------------------------------------------------------------------ */
export default function PDFEditor({ pdfId, onClose, token, initialDocument = null, initialLiveDocument = null, openingRequest = null, shareToken = null, shareRevision = null, shareMessage, exportImage = false, onCleanCopy, onMetadataSaved, assistantOpen=false, onToggleAssistant, onAssistantHost, renderFolderNavigation, onTaskCreated, onOpenTutorial, hiddenFeatures, focusPin, focusPage, demoRequest, demoTheme, demoCompanion, demoCarryover }) {
  const { user } = useAuth()
  const [snippetTray, setSnippetTray] = useState(null)
  const aiEnabled = !demoRequest && user?.aiEnabled !== false
  const [showCleanup,setShowCleanup]=useState(false)
  const [copyParagraphs,setCopyParagraphs]=useState(()=>{try{return localStorage.getItem('pdf-copy-paragraphs')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-copy-paragraphs',String(copyParagraphs))}catch{}},[copyParagraphs])
  const selectablePage=useRef(null)
  const [copyAllStatus,setCopyAllStatus]=useState(''),[copyAllFallback,setCopyAllFallback]=useState(''),[copyAllBusy,setCopyAllBusy]=useState(false)
  const copyAllLock=useRef(false),copyAllGeneration=useRef(0)
  useEffect(()=>()=>{copyAllGeneration.current++},[])
  const confirmation = useInlineConfirm()
  const [copyingClean,setCopyingClean]=useState(false)
  const cleanCopyLock=useRef(false)
  const sharedRevision = useRef(shareRevision)
  const liveEnabled = !initialDocument && !exportImage && !!(token || shareToken)
  const liveUrl = shareToken ? `/api/shared-document/${shareToken}/live` : `/api/pdfs/${pdfId}/live`
  const liveState = useRef({ annotations: [], content: null, busy: false, ready: false })
  const syncNowRef = useRef(null), flushEditsRef = useRef(null)
  const [liveStatus, setLiveStatus] = useState('Connecting live editor…')
  const documentRequest = async (url, options = {}) => {
    if (demoRequest) return demoRequest(url, options)
    if (!shareToken) {
      const ownerUrl = liveEnabled ? url.replace(`/api/pdfs/${pdfId}/pages`, `/api/pdfs/${pdfId}/live/pages`) : url
      const response = await fetch(ownerUrl, liveEnabled ? { ...options, headers: { ...options.headers, 'X-Share-Revision': sharedRevision.current || '' } } : options)
      if (response.ok && response.headers.get('X-Share-Revision')) sharedRevision.current = response.headers.get('X-Share-Revision')
      return response
    }
    const sharedUrl = url.replace(`/api/pdfs/${pdfId}`, `/api/shared-document/${shareToken}/document`)
    const response = await sharedDocumentRequest(sharedUrl, { ...options, cache: 'no-store', headers: { ...options.headers, 'X-Share-Revision': sharedRevision.current || '' } })
    if (response.ok && (options.method || 'GET') !== 'GET') sharedRevision.current = response.headers.get('X-Share-Revision') || sharedRevision.current
    return response
  }
  const [showStops, setShowStops] = useState(false)
  const [presenting, setPresenting] = useState(false)
  const [presentationTarget, setPresentationTarget] = useState(null)
  const [taskNote, setTaskNote] = useState(null)
  const [pinTaskId, setPinTaskId] = useState(null)
  const focusedPin = useRef(null)
  const [pdfData, setPdfData] = useState(null)
  useDocumentTabTitle(pdfData?.name)
  const [pdfFile, setPdfFile] = useState(null)
  const [loadedPdf, setLoadedPdf] = useState(null)
  const [paintedFile, setPaintedFile] = useState(null)
  const [numPages, setNumPages] = useState(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [showReference,setShowReference]=useState(false),[referencePage,setReferencePage]=useState(1)
  useEffect(()=>{if(numPages)setReferencePage(previous=>Math.max(1,Math.min(previous,numPages)))},[numPages])
  useEffect(()=>{setShowReference(false);setReferencePage(1)},[pdfId])

  const [pageBase, setPageBase] = useState(null) // { page, w, h } in page units
  const [scale, setScale] = useState(1.0)
  const [rotation, setRotation] = useState(0)
  const [currentTool, setCurrentTool] = useState('read')
  const [autoStraightLines,setAutoStraightLines]=useState(()=>{try{return localStorage.getItem('pdf-auto-straight-lines')!=='false'}catch{return true}})
  const [lineSuggestion,setLineSuggestion]=useState(null)
  const [autoDashedLines,setAutoDashedLines]=useState(()=>{try{return localStorage.getItem('pdf-auto-dashed-lines')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-auto-dashed-lines',String(autoDashedLines))}catch{}},[autoDashedLines])
  const [autoDottedLines,setAutoDottedLines]=useState(()=>{try{return localStorage.getItem('pdf-auto-dotted-lines')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-auto-dotted-lines',String(autoDottedLines))}catch{}},[autoDottedLines])
  const [lineUndoTimer,setLineUndoTimer]=useState(()=>{try{return localStorage.getItem('pdf-line-undo-timer')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-line-undo-timer',String(lineUndoTimer))}catch{}},[lineUndoTimer])
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-auto-straight-lines',String(autoStraightLines))}catch{}},[autoStraightLines])
  const [existingRuns,setExistingRuns]=useState({page:null,items:[]})
  const textLoadGeneration=useRef(0)
  const editableTextCache = useRef(new WeakMap())
  const [baseColor, setCurrentColor] = useState('#000000')
  const [activeKit, setActiveKit] = useState(null)
  const [kitBrushes, setKitBrushes] = useState({})
  const colorTool = currentTool === 'ruler' ? 'pen' : currentTool
  const currentColor = kitBrushes[colorTool]?.color || baseColor
  const [tipSizes,setTipSizes]=useState(()=>{
    let saved={};try{
      const stored=localStorage.getItem('pdf-tool-tip-sizes-v2')
      saved=JSON.parse(stored||localStorage.getItem('pdf-tool-tip-sizes-v1')||'{}')||{}
      // Older highlighter controls displayed one third of the actual width.
      if(!stored&&Number.isFinite(saved.highlighter))saved.highlighter*=3
    }catch{}
    const size=tool=>Number.isFinite(saved[tool])&&saved[tool]>0?saved[tool]:tool==='highlighter'?12:1.5
    return {pen:size('pen'),highlighter:size('highlighter')}
  })
  const tipTool=currentTool==='highlighter'?'highlighter':'pen'
  const strokeWidth=kitBrushes[tipTool]?.width ?? tipSizes[tipTool]
  const setStrokeWidth=value=>{
    if(!Number.isFinite(value)||value<=0)return
    if (kitBrushes[tipTool]) setKitBrushes(previous => ({ ...previous, [tipTool]: { ...previous[tipTool], width: value } }))
    else setTipSizes(previous=>({...previous,[tipTool]:value}))
  }
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-tool-tip-sizes-v2',JSON.stringify(tipSizes))}catch{}},[tipSizes])
  const [eraserOptions,setEraserOptions]=useState(()=>{
    let saved={};try{saved=JSON.parse(localStorage.getItem('pdf-eraser-options')||'{}')||{}}catch{}
    return {mode:['stroke','precision','objects'].includes(saved.mode)?saved.mode:'stroke',size:Number.isFinite(saved.size)?Math.max(2,Math.min(160,saved.size)):20,shape:saved.shape==='square'?'square':'round',target:['pen','highlighter'].includes(saved.target)?saved.target:'all'}
  })
  const {mode:eraserMode,size:eraserSize,shape:eraserShape,target:eraserTarget}=eraserOptions
  const setEraserMode=mode=>setEraserOptions(previous=>({...previous,mode})),setEraserSize=size=>setEraserOptions(previous=>({...previous,size})),setEraserShape=shape=>setEraserOptions(previous=>({...previous,shape})),setEraserTarget=target=>setEraserOptions(previous=>({...previous,target}))
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-eraser-options',JSON.stringify(eraserOptions))}catch{}},[eraserOptions])
  const eraserCursorRef=useRef(null),eraserLast=useRef(null)
  const [fontSize, setFontSize] = useState(16)
  const [activeTextId, setActiveTextId] = useState(null)
  const [loading, setLoading] = useState(true)
  const documentLoad = useRef(null)
  const bootstrapDocument = useRef(initialLiveDocument)
  const pendingOpen = useRef(openingRequest)
  const [showSettings, setShowSettings] = useState(false)
  const [showSearch, setShowSearch] = useState(false)
  const [searchFocusRequest, setSearchFocusRequest] = useState(0)
  const searchActions = useRef([])
  const [showQuickActions,setShowQuickActions]=useState(false)
  const [quickActionNotice,setQuickActionNotice]=useState('')
  useEffect(()=>{
    if(!quickActionNotice)return
    const timeout=setTimeout(()=>setQuickActionNotice(''),3500)
    return()=>clearTimeout(timeout)
  },[quickActionNotice])
  const [showShare, setShowShare] = useState(false)
  const [editorVisibility,setEditorVisibility]=useState(readEditorVisibility)
  const [showLayout,setShowLayout]=useState(false)
  const [zenMode,setZenMode]=useState(false)
  useEffect(()=>{
    if(!zenMode)return
    const escape=event=>{if(event.key==='Escape'&&!event.target.closest?.('.pdf-quick-actions-dialog')){event.preventDefault();event.stopImmediatePropagation();setZenMode(false)}}
    window.addEventListener('keydown',escape,true)
    return()=>window.removeEventListener('keydown',escape,true)
  },[zenMode])
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-visibility',JSON.stringify(editorVisibility))}catch{}},[editorVisibility])
  const [showHistory,setShowHistory]=useState(false)
  const [shareCredential]=useState(()=>{if(demoRequest)return null;if(token)return token;try{return localStorage.getItem('sessionId')}catch{return null}})
  const [bookView,setBookView]=useState(false)
  useEffect(() => {
    const key = event => {
      if (event.target.closest?.('.pdf-quick-actions-dialog')) return
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'f') return
      event.preventDefault()
      event.stopPropagation()
      setShowSearch(true)
      setSearchFocusRequest(previous => previous + 1)
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])
  const [toolbarPosition,setToolbarPosition]=useState(()=>{try{const saved=localStorage.getItem('pdf-editor-toolbar-position');return ['auto','top','bottom','left','right'].includes(saved)?saved:'auto'}catch{return 'auto'}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-toolbar-position',toolbarPosition)}catch{}},[toolbarPosition])
  const [showTimer,setShowTimer]=useState(()=>{try{return localStorage.getItem('pdf-editor-show-timer')==='true'}catch{return false}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-show-timer',String(showTimer))}catch{}},[showTimer])
  const [showStopwatch,setShowStopwatch]=useState(()=>{try{return localStorage.getItem('pdf-editor-show-stopwatch')==='true'}catch{return false}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-show-stopwatch',String(showStopwatch))}catch{}},[showStopwatch])
  const [showClock,setShowClock]=useState(()=>{try{return localStorage.getItem('pdf-editor-show-clock')==='true'}catch{return false}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-show-clock',String(showClock))}catch{}},[showClock])
  const [continuousPreference,setContinuousView]=useState(()=>{try{return localStorage.getItem('pdf-editor-continuous')!=='false'}catch{return true}})
  const trayAccount = token && !shareToken && !exportImage && !demoRequest && pdfId ? user?.id : null
  const isWhiteboard=pdfData?.documentKind==='whiteboard'
  const readingCheckpoints = !isWhiteboard && !exportImage && !!pdfData && !!token && !shareToken
  const savedViewUrl = isWhiteboard && (token || shareToken)
    ? (shareToken ? '/api/shared-document/' + shareToken : '/api/pdfs/' + pdfId) + '/presentation-stops'
    : readingCheckpoints ? '/api/pdfs/' + pdfId + '/reading-checkpoints' : null
  const savedViews = useSavedDocumentViews(savedViewUrl, token, pdfFile)
  const boardAppearance=pdfData?.whiteboardAppearance??DEFAULT_WHITEBOARD_APPEARANCE
  const mergeWhiteboardAppearance=useCallback(appearance=>{
    if(!appearance)return
    setPdfData(previous=>previous&&(
      previous.whiteboardAppearance?.color!==appearance.color||previous.whiteboardAppearance?.pattern!==appearance.pattern
    )?{...previous,whiteboardAppearance:appearance}:previous)
  },[])
  const saveWhiteboardAppearance=async appearance=>{
    const response=await fetch('/api/pdfs/'+pdfId+'/whiteboard-appearance',{
      method:'PUT',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(appearance)
    })
    const saved=await readApiJson(response)
    if(!response.ok)throw new Error(saved.message||'Could not save the whiteboard appearance.')
    if(!saved.color||!saved.pattern)throw new Error('The server did not confirm the whiteboard appearance.')
    mergeWhiteboardAppearance(saved)
  }
  const continuousView = !exportImage && (isWhiteboard||continuousPreference)
  const whiteboardScrollTarget=useRef(null)
  useEffect(()=>{if(!exportImage&&!demoRequest){try{localStorage.setItem('pdf-editor-continuous',String(continuousPreference))}catch{}}},[continuousPreference,exportImage])
  const [darkPages,setDarkPages]=useState(()=>{try{return localStorage.getItem('pdf-editor-dark-pages')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-editor-dark-pages',String(darkPages))}catch{}},[darkPages])
  const [snippet,setSnippet]=useState(null),[copyingSnippet,setCopyingSnippet]=useState(false)
  const [savingSnippet, setSavingSnippet] = useState(false)
  const [arrowDraft,setArrowDraft]=useState({strokes:[],detection:null})
  useEffect(()=>{setArrowDraft({strokes:[],detection:null})},[currentTool,pageNumber,pdfId])
  const snippetCopyRef=useRef(false)
  const editorRootRef=useRef(null),ownsFullscreenRef=useRef(false)
  const [focusMode,setFocusMode]=useState(false)
  const [fingerScroll,setFingerScroll]=useState(()=>readPDFFingerMode()==='scroll')
  const [pageLocked,setPageLocked]=useState(false)
  const [freeZoom, setFreeZoom] = useState(() => {
    try { return localStorage.getItem('pdf-free-zoom') !== 'false' } catch { return true }
  })
  useEffect(() => {
    if (demoRequest) return
    try { localStorage.setItem('pdf-free-zoom', String(freeZoom)) } catch { /* Keep the current session preference. */ }
  }, [freeZoom])
  const [scrollSettings,setScrollSettings]=useState(readScrollSettings)
  const changeScrollSettings=value=>{const next=normalizeScrollSettings(value);setScrollSettings(next);if(demoRequest)return;try{localStorage.setItem(SCROLL_SETTINGS_KEY,JSON.stringify(next))}catch{/* Keep the settings for this editor session. */}}

  const touchAnnotationSnapshot=useRef(null)
  const [stylusBarrel,setStylusBarrel]=useState(()=>{try{const saved=localStorage.getItem('pdf-stylus-barrel');return ['eraser','pan','undo','redo','previous','next','none'].includes(saved)?saved:'eraser'}catch{return 'eraser'}})
  const [stylusEraser,setStylusEraser]=useState(()=>{try{return localStorage.getItem('pdf-stylus-eraser')!=='false'}catch{return true}})
  const [showStylusStudio,setShowStylusStudio]=useState(false)
  const [stylusExtra,setStylusExtra]=useState(()=>{
    let saved={};try{saved=JSON.parse(localStorage.getItem('pdf-stylus-extra')||'{}')||{}}catch{}
    const actions=['eraser','pan','undo','redo','previous','next','none']
    return {secondary:actions.includes(saved.secondary)?saved.secondary:'none',tip:actions.includes(saved.tip)?saved.tip:'eraser',mode:['precision','stroke','objects'].includes(saved.mode)?saved.mode:'precision',size:Number.isFinite(saved.size)?Math.max(2,Math.min(160,saved.size)):20,shape:saved.shape==='square'?'square':'round'}
  })
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-stylus-extra',JSON.stringify(stylusExtra))}catch{}},[stylusExtra])
  const stylusGesture=useRef(null)
  const stylusButtonLatch=useRef(false)
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-stylus-barrel',stylusBarrel);localStorage.setItem('pdf-stylus-eraser',String(stylusEraser))}catch{}},[stylusBarrel,stylusEraser])
  useEffect(()=>{stylusGesture.current=null},[pdfId,pageNumber,currentTool,focusMode,stylusBarrel,stylusEraser,stylusExtra])

  const exitFocusMode=()=>{
    setFocusMode(false)
    if(document.fullscreenElement===editorRootRef.current)document.exitFullscreen?.().catch(()=>{})
  }
  const enterFocusMode=()=>{
    handleTextDragEnd();commitText();setShowSettings(false)
    if(!['pen','highlighter','text','eraser','select','read'].includes(currentTool))setCurrentTool('pen')
    setFocusMode(true)
    const root=editorRootRef.current
    if(root?.requestFullscreen&&!document.fullscreenElement){
      root.requestFullscreen().then(()=>{ownsFullscreenRef.current=true}).catch(()=>{})
    }
  }
  useEffect(()=>{
    const changed=()=>{
      if(document.fullscreenElement===editorRootRef.current)ownsFullscreenRef.current=true
      else if(ownsFullscreenRef.current){ownsFullscreenRef.current=false;setFocusMode(false)}
    }
    const escape=event=>{if(event.key==='Escape')setFocusMode(false)}
    document.addEventListener('fullscreenchange',changed)
    document.addEventListener('keydown',escape)
    return()=>{
      document.removeEventListener('fullscreenchange',changed)
      document.removeEventListener('keydown',escape)
      if(ownsFullscreenRef.current&&document.fullscreenElement)document.exitFullscreen?.().catch(()=>{})
    }
  },[])
  const [showCalculator,setShowCalculator]=useState(false)
  const [showNumberLine,setShowNumberLine]=useState(false)
  const [numberLineSelection,setNumberLineSelection]=useState(null)
  const [autoNumberLines,setAutoNumberLines]=useState(()=>{try{return localStorage.getItem('pdf-auto-number-lines')!=='false'}catch{return true}})
  useEffect(()=>{if(demoRequest)return;try{localStorage.setItem('pdf-auto-number-lines',String(autoNumberLines))}catch{}},[autoNumberLines])
  const [showGraph,setShowGraph]=useState(false),[graphSelection,setGraphSelection]=useState(null)
  const [calculationBox,setCalculationBox]=useState(null),[calculationSelection,setCalculationSelection]=useState(null)
  const [calculationMode,setCalculationMode]=useState('auto')
  const recognitionController=useRef(null)
  const calculationDrag=useRef(null),calculationPage=useRef(null),calculationGeneration=useRef(0)
  useEffect(()=>{calculationGeneration.current++;calculationDrag.current=null;setCalculationBox(null);setNumberLineSelection(previous=>previous?.pending?{error:'Selection canceled. Select again or enter the range manually.'}:previous);setGraphSelection(previous=>previous?.pending?{error:'Selection canceled. Select again or type a function.'}:previous);return()=>{calculationGeneration.current++;recognitionController.current?.abort()}},[pageNumber,pdfId,currentTool,calculationMode])
  const settingsFocusRef = useRef(null)
  useEffect(() => {
    if (!showSettings) return
    settingsFocusRef.current = document.activeElement
    document.getElementById('pdf-document-name')?.focus({ preventScroll: true })
    return () => settingsFocusRef.current?.focus?.({ preventScroll: true })
  }, [showSettings])
  const [editTags, setEditTags] = useState('')
  const [editFolder, setEditFolder] = useState('')
  const [editName, setEditName] = useState('')
  const [pdfFolders, setPdfFolders] = useState(null)
  const [savingMetadata, setSavingMetadata] = useState(false)
  const metadataSaveLock = useRef(false)
  const [pdfError, setPdfError] = useState(null)
  const [accessDenied,setAccessDenied]=useState(null)
  const [drawingPaths, setDrawingPaths] = useState([])
  const remoteChangesRef = useRef(null), publishEditsRef = useRef(null)
  const liveInk = useLiveInk({ url: liveUrl, token, enabled: liveEnabled, contentRevision: liveState.current.content, committed: drawingPaths, onChanges: event => remoteChangesRef.current?.(event) })
  publishEditsRef.current = (before, after) => liveInk.publishChanges(before, after, liveState.current.annotations)
  const remoteInk=useMemo(()=>{
    if(!liveInk.strokes.length)return EMPTY_PAGE_ITEMS
    const savedIds=new Set(drawingPaths.map(item=>item.id))
    return liveInk.strokes.filter(item=>!savedIds.has(item.id))
  },[drawingPaths,liveInk.strokes])
  const displayAnnotations=useMemo(()=>remoteInk.length?[...drawingPaths,...remoteInk]:drawingPaths,[drawingPaths,remoteInk])
  const pageRemoteInk=useMemo(()=>remoteInk.length?remoteInk.filter(item=>item.page===pageNumber):EMPTY_PAGE_ITEMS,[remoteInk,pageNumber])
  const [rulerGuide, setRulerGuide] = useState(null)
  const liveInkRef=useRef(null)
  const [usePressure, setUsePressure] = useState(true)
  const [saveStatus, setSaveStatus] = useState('saved') // saved | dirty | saving | error
  const pageDragRef=useRef(null)
  const [pageDropTarget,setPageDropTarget]=useState(null)
  const [showPages, setShowPages] = useState(() => !exportImage && window.innerWidth >= 768)
  useEffect(()=>{
    if(!showPages||focusMode||!editorVisibility.thumbnails)return
    const frame=requestAnimationFrame(()=>{
      const sidebar=editorRootRef.current?.querySelector('.pdf-pages')
      const selected=sidebar?.querySelector('[aria-current="page"]')
      if(!selected)return
      const bounds=sidebar.getBoundingClientRect(),tile=selected.getBoundingClientRect()
      const top=bounds.top+(sidebar.firstElementChild?.offsetHeight||0)+8
      if(tile.top<top)sidebar.scrollTop-=top-tile.top
      else if(tile.bottom>bounds.bottom-8)sidebar.scrollTop+=tile.bottom-bounds.bottom+8
    })
    return()=>cancelAnimationFrame(frame)
  },[pageNumber,numPages,showPages,focusMode,editorVisibility.thumbnails])
  const [deletingPage, setDeletingPage] = useState(false)
  const deletingPageRef = useRef(false)
  const [downloading, setDownloading] = useState(false)
  const [actionError, setActionError] = useState(null)
  const [missingFont,setMissingFont]=useState(null)
  const [inserting, setInserting] = useState(false)
  const [selectedInsertId, setSelectedInsertId] = useState(null)
  const [writingNoteId,setWritingNoteId]=useState(null)
  useEffect(() => {
    if (selectedInsertId == null) return

    const dismissSelection = event => {
      if (!event.isPrimary || event.button !== 0) return
      const annotation = event.target?.closest?.('[data-pdf-annotation-id]')
      if (annotation?.dataset.pdfAnnotationId === String(selectedInsertId) &&
          editorRootRef.current?.contains(annotation)) return

      setSelectedInsertId(null)
      setWritingNoteId(null)
    }

    document.addEventListener('pointerdown', dismissSelection, true)
    return () => document.removeEventListener('pointerdown', dismissSelection, true)
  }, [selectedInsertId])
  const [insertGuides, setInsertGuides] = useState(null)
  const insertingRef = useRef(false)
  const viewerRef = useRef(null)
  useEffect(()=>{
    if(currentTool!=='read'||!copyParagraphs)return
    const copy=event=>{
      if(event.target?.closest?.('textarea,input,[contenteditable="true"]'))return
      if(viewerRef.current)copyPdfParagraphs(event,viewerRef.current)
    }
    document.addEventListener('copy',copy,true)
    return()=>document.removeEventListener('copy',copy,true)
  },[currentTool,copyParagraphs])
  const pinchContentRef=useRef(null),pinchZoomRef=useRef(null),pendingPinchAnchor=useRef(null)
  const clearPinchPreview=()=>{const content=pinchContentRef.current;if(content){content.style.transform='';content.style.transformOrigin='';content.style.willChange=''}}
  const anchorPinch=anchor=>{
    const viewer=viewerRef.current,surface=anchor?.surface
    if(!viewer||!surface?.isConnected)return
    const bounds=surface.getBoundingClientRect()
    viewer.scrollLeft+=bounds.left+bounds.width*anchor.u-anchor.center.x
    viewer.scrollTop+=bounds.top+bounds.height*anchor.v-anchor.center.y
  }
  useLayoutEffect(()=>{
    if(!pendingPinchAnchor.current)return
    const anchor=pendingPinchAnchor.current;pendingPinchAnchor.current=null
    clearPinchPreview();anchorPinch(anchor)
  },[scale])
  const initialFitRef = useRef(false)
  const saveQueueRef = useRef(Promise.resolve(true))
  const revisionRef = useRef(0)
  const [historyCount, setHistoryCount] = useState({ undo: 0, redo: 0 })

  const overlayRef = useRef(null)
  const textareaRef = useRef(null)

  // Source of truth for annotations (synchronously readable inside event handlers)
  const pathsRef = useRef([])
  const activeTextIdRef = useRef(null)
  const editSnapshotRef = useRef(null)
  const undoStack = useRef([])
  const redoStack = useRef([])
  const dirtyRef = useRef(false)
  const isDrawingRef = useRef(false)
  const isErasingRef = useRef(false)
  const erasedRef = useRef(false)
  const currentPathRef = useRef([])
  const liveStrokeId = useRef(null)
  const annotationPointerRef=useRef(null),inkFrameRef=useRef(0),eraserGestureSnapshot=useRef(null)
  const pathsFrame=useRef(0),dragFrame=useRef(0),pendingDragMove=useRef(null)
  const selectionFrame=useRef(0),selectionPoint=useRef(null)
  useEffect(()=>()=>{cancelAnimationFrame(inkFrameRef.current);cancelAnimationFrame(pathsFrame.current);cancelAnimationFrame(dragFrame.current);cancelAnimationFrame(selectionFrame.current)},[])
  const dragRef = useRef(null)

  /* ---------- annotation state helpers ---------- */
  const updatePaths = useCallback((updater, { silent = false, frame = false } = {}) => {
    const before = pathsRef.current
    const next = typeof updater === 'function' ? updater(pathsRef.current) : updater
    if(next===before)return
    pathsRef.current = next
    if(frame){
      if(!pathsFrame.current)pathsFrame.current=requestAnimationFrame(()=>{
        pathsFrame.current=0
        setDrawingPaths(pathsRef.current)
      })
    }else{
      cancelAnimationFrame(pathsFrame.current)
      pathsFrame.current=0
      setDrawingPaths(next)
    }
    if (!silent) {
      publishEditsRef.current?.(before, next)
      dirtyRef.current = true
      revisionRef.current += 1
      setSaveStatus(s => (s === 'saving' ? s : 'dirty'))
      if(flushEditsRef.current&&next.some((item,index)=>item!==before[index]&&item.tool==='image')){
        const previousIds=new Set(before.map(item=>item.id))
        if(next.some(item=>item.tool==='image'&&!previousIds.has(item.id)))queueMicrotask(()=>flushEditsRef.current?.())
      }
    }
  }, [])

  const rebaseEditHistory = useCallback((base, remote) => {
    const rebase = items => rebaseAnnotations(base, items, remote)
    undoStack.current = undoStack.current.map(rebase)
    redoStack.current = redoStack.current.map(rebase)
    // A canceled gesture should restore its own edits without dropping changes
    // that arrived from another tab while the pointer was down.
    for (const snapshot of [touchAnnotationSnapshot.current, eraserGestureSnapshot.current]) {
      if (!snapshot) continue
      snapshot.paths = rebase(snapshot.paths)
      snapshot.undo = snapshot.undo.map(rebase)
      snapshot.redo = snapshot.redo.map(rebase)
    }
    if (dragRef.current) dragRef.current.snapshot = rebase(dragRef.current.snapshot)
  }, [])

  remoteChangesRef.current = event => {
    if (event.type === 'refresh') { syncNowRef.current?.(); return }
    // The save response and the stream are independent. Let the next poll
    // reconcile persisted edits received during an in-flight save.
    if (liveState.current.busy || event.contentRevision !== liveState.current.content || deletingPageRef.current || insertingRef.current) return
    const base = liveState.current.annotations
    const latest = new Map(base.map(item => [item.id, item]))
    for (const change of event.changes) {
      if (change.removed) latest.delete(change.id)
      else if (latest.has(change.id) || change.set.tool) {
        const item = { ...(latest.get(change.id) || {}), ...change.set, id: change.id }
        change.unset.forEach(key => delete item[key])
        latest.set(change.id, item)
      }
    }
    const remote = [...latest.values()]
    const merged = rebaseAnnotations(base, pathsRef.current, remote)
    rebaseEditHistory(base, remote)
    liveState.current.annotations = remote
    updatePaths(merged, { silent: true })
    setLiveStatus('Live · changes synchronized')
  }

  useEffect(()=>{
    if(lineSuggestion?.dots){
      if(!lineSuggestion.dots.every(({replacement})=>drawingPaths.some(item=>item.id===replacement.id&&item.points===replacement.points)))setLineSuggestion(null)
    }else if(lineSuggestion&&!drawingPaths.some(item=>item.id===lineSuggestion.id&&item.points===lineSuggestion.snapped))setLineSuggestion(null)
  },[drawingPaths,lineSuggestion])
  useEffect(()=>setLineSuggestion(null),[pdfId,pageNumber])
  useEffect(()=>{if(!autoStraightLines)setLineSuggestion(previous=>previous&&!previous.dots?null:previous)},[autoStraightLines])
  useEffect(()=>{if(!autoDottedLines)setLineSuggestion(previous=>previous?.dots&&!previous.dashed&&!previous.numberLine?null:previous)},[autoDottedLines])
  useEffect(()=>{if(!autoNumberLines)setLineSuggestion(previous=>previous?.numberLine?null:previous)},[autoNumberLines])
  useEffect(()=>{if(!autoDashedLines)setLineSuggestion(previous=>previous?.dashed?null:previous)},[autoDashedLines])
  useEffect(()=>{
    if(!lineSuggestion||!lineUndoTimer)return
    const timer=window.setTimeout(()=>setLineSuggestion(null),15000)
    return()=>window.clearTimeout(timer)
  },[lineSuggestion,lineUndoTimer])

  const bumpHistory = useCallback(() => {
    setHistoryCount({ undo: undoStack.current.length, redo: redoStack.current.length })
  }, [])

  const pushHistoryRaw = useCallback((snapshot) => {
    undoStack.current.push(snapshot)
    if (undoStack.current.length > 100) undoStack.current.shift()
    redoStack.current = []
    bumpHistory()
  }, [bumpHistory])

  const pushHistory = useCallback(() => pushHistoryRaw(pathsRef.current), [pushHistoryRaw])

  const activate = useCallback((id) => {
    activeTextIdRef.current = id
    setActiveTextId(id)
  }, [])

  // Finish editing the active text box: drop it if empty, record undo history if it changed
  const commitText = useCallback(() => {
    const id = activeTextIdRef.current
    if (!id) return
    const before = editSnapshotRef.current
    const current = pathsRef.current
    const item = current.find(i => i.id === id)
    const empty = !item || (!item.text?.trim() && !item.sourceText && !item.stickyNote) || (item.sourceText?.originalText!==undefined&&item.text===item.sourceText.originalText)
    const next = empty ? current.filter(i => i.id !== id) : current
    if (empty && item) updatePaths(next)
    if (before && (before.length!==next.length||before.some((item,index)=>item!==next[index]))) pushHistoryRaw(before)
    editSnapshotRef.current = null
    activate(null)
  }, [activate, pushHistoryRaw, updatePaths])

  const undo = useCallback(() => {
    commitText()
    const prev = undoStack.current.pop()
    if (!prev) return
    redoStack.current.push(pathsRef.current)
    updatePaths(prev)
    bumpHistory()
  }, [bumpHistory, commitText, updatePaths])

  const redo = useCallback(() => {
    commitText()
    const next = redoStack.current.pop()
    if (!next) return
    undoStack.current.push(pathsRef.current)
    updatePaths(next)
    bumpHistory()
  }, [bumpHistory, commitText, updatePaths])

  /* ---------- saving ---------- */
  const saveAnnotations = useCallback(() => {
    if(liveInk.accessRevoked||accessDenied)return Promise.resolve(false)
    if (deletingPageRef.current) return Promise.resolve(false)
    const revision = revisionRef.current
    setSaveStatus('saving')
    const operation = saveQueueRef.current.then(async () => {
      try {
        // Obsolete queued snapshots must not serialize/upload the whole document.
        if(revision!==revisionRef.current)return false
        const snapshot = cleanForSave(pathsRef.current)
        if (liveEnabled) {
          if (!liveState.current.ready) throw new Error('Waiting for live synchronization. Your changes are retained.')
          liveState.current.busy = true
          const delta = annotationChanges(liveState.current.annotations, snapshot)
          const response = await sharedDocumentRequest(liveUrl, { method: 'PUT', cache: 'no-store', headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify({ ...delta, contentRevision: liveState.current.content }) })
          const data = await response.json()
          if([401,403,404,410].includes(response.status))setAccessDenied(data.message||'Your document access is no longer available.')
          if (!response.ok) throw new Error(data.message || 'Could not synchronize changes.')
          const merged = rebaseAnnotations(snapshot, pathsRef.current, data.annotations)
          rebaseEditHistory(snapshot, data.annotations)
          liveState.current.annotations = data.annotations
          sharedRevision.current = data.revision
          mergeWhiteboardAppearance(data.whiteboardAppearance)
          updatePaths(merged, { silent: true })
          const remaining=annotationChanges(data.annotations,cleanForSave(merged))
          dirtyRef.current=remaining.upserts.length>0||remaining.removed.length>0
          setSaveStatus(dirtyRef.current ? 'dirty' : 'saved')
          setLiveStatus('Live · changes synchronized')
          return !dirtyRef.current
        }
        if (demoRequest) {
          await demoRequest(`/api/pdfs/${pdfId}/annotations`, { method:'PUT', snapshot })
          dirtyRef.current = revisionRef.current !== revision
          setSaveStatus(dirtyRef.current ? 'dirty' : 'saved')
          return true
        }
        const body=await serializeAnnotations(snapshot)
        const response = await documentRequest(`/api/pdfs/${pdfId}/annotations`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body
        })
        if (!response.ok) {
          const error = await response.json().catch(() => ({}))
          throw new Error(error.message || 'Failed to save annotations')
        }
        const queuedOffline = response.headers.get('X-AssignmentTracker-Offline') === 'true'
        dirtyRef.current = revisionRef.current !== revision
        setSaveStatus(dirtyRef.current ? 'dirty' : queuedOffline ? 'offline' : 'saved')
        return true
      } catch (err) {

        dirtyRef.current = true
        setSaveStatus('error')
        if (shareToken || demoRequest) setActionError(err.message)
        if (liveEnabled) setLiveStatus(err.message)
        return false
      } finally {
        liveState.current.busy = false
      }
    })
    saveQueueRef.current = operation
    return operation
  }, [pdfId, token, shareToken, liveEnabled, liveUrl, updatePaths,rebaseEditHistory,liveInk.accessRevoked,accessDenied,demoRequest])
  flushEditsRef.current = liveEnabled ? saveAnnotations : null
  useEffect(() => {
    if (!demoRequest) return
    return () => {
      if (dirtyRef.current) void demoRequest(`/api/pdfs/${pdfId}/annotations`, {
        method:'PUT', snapshot:cleanForSave(pathsRef.current)
      }).catch(() => {})
    }
  }, [demoRequest, pdfId])

  // Autosave 1s after the last change (including deletions)
  useEffect(() => {
    if (!dirtyRef.current) return
    let timer
    const saveWhenIdle=()=>{if(isDrawingRef.current||isErasingRef.current||dragRef.current){timer=setTimeout(saveWhenIdle,350);return}saveAnnotations()}
    timer=setTimeout(saveWhenIdle,liveEnabled ? 250 : 1200)
    return () => clearTimeout(timer)
  }, [drawingPaths, saveAnnotations, liveEnabled])

  const leave = async (destination) => {
    if (deletingPageRef.current || insertingRef.current || cleanCopyLock.current || metadataSaveLock.current) return false
    if (!demoRequest && !await confirmation.ask('Leave this document? Any pending annotations will be saved before you leave.', 'Leave document', { required: true })) return false
    commitText()
    if (dirtyRef.current || saveStatus === 'saving') {
      const saved = await saveAnnotations()
      if (!saved && !(demoRequest && window.confirm('Could not save this copy to this browser. Close anyway?'))) {
        setActionError(demoRequest ? 'Download a copy before closing to keep your changes.' : 'Your changes could not be saved. Retry Save before closing.')
        return false
      }
    }
    destination()
    return true
  }
  const handleClose = () => leave(onClose)

  /* ---------- loading ---------- */
  useEffect(() => {
    if (pdfId) fetchPDF()
    return () => documentLoad.current?.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfId])

  const fetchPDF = async () => {
    documentLoad.current?.abort()
    const controller = new AbortController()
    documentLoad.current = controller
    const { signal } = controller
    try {
      const prepared = initialDocument || bootstrapDocument.current
      const response = prepared ? { ok: true, json: async () => prepared }
        : pendingOpen.current ? await pendingOpen.current
        : await documentRequest(liveEnabled ? liveUrl : `/api/pdfs/${pdfId}`, {
        headers: { 'Authorization': `Bearer ${token}` }, signal
      })
      if (!signal.aborted) pendingOpen.current = null
      if (response.ok) {
        const data = await response.json()
        if (signal.aborted) return
        bootstrapDocument.current = null
        if (liveEnabled) {
          liveState.current = { annotations: data.annotations || [], content: data.contentRevision, busy: false, ready: false }
          sharedRevision.current = data.revision
        }
        setPdfData(data)
        if(data.documentKind==='whiteboard'||data.tags?.includes('handwritten-notebook'))setCurrentTool('pen')

        if (data.pdfData) {
          try {
            const byteCharacters = atob(data.pdfData)
            const bytes = new Uint8Array(byteCharacters.length)
            for (let i = 0; i < byteCharacters.length; i++) bytes[i] = byteCharacters.charCodeAt(i)
            setPdfFile(new File([bytes], data.name || 'document.pdf', { type: 'application/pdf' }))
          } catch (err) {

            setPdfError('Failed to process PDF data')
          }
        }

        const loaded = (data.annotations || []).map(a => {
          const item = a.id ? a : { ...a, id: uid() }
          if (item.tool === 'text' && (!item.color || item.color === '#ffffff' || item.color === '#fff' || item.color === 'white')) {
            item.color = '#000000'
          }
          return item
        })
        updatePaths(loaded, { silent: true })
        if (liveEnabled) liveState.current.ready = true
        dirtyRef.current = false
        setSaveStatus('saved')
        setEditName(data.name || '')
        setEditTags(data.tags?.join(', ') || '')
        setEditFolder(data.pdfFolder || '')
        if (!data.pdfData) setPdfError('This document has no PDF data. Please upload it again.')
      } else {
        const errorData = await response.json().catch(() => ({}))
        if (signal.aborted) return
        if([401,403,404,410].includes(response.status))setAccessDenied(errorData.message||'This document is unavailable.')
        setPdfError(errorData.message || 'Failed to fetch PDF')
      }
    } catch (err) {

      if (!signal.aborted) {
        pendingOpen.current = null
        setPdfError(err.message || 'Failed to fetch PDF')
      }
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    if (!liveEnabled||liveInk.accessRevoked||accessDenied) return
    const controller = new AbortController()
    let timer, syncing = false
    const sync = async () => {
      if (syncing || controller.signal.aborted) return
      syncing = true
      clearTimeout(timer)
      const baseline = liveState.current.annotations
      const localRevision = revisionRef.current
      try {
        if (!liveState.current.ready || liveState.current.busy || deletingPageRef.current || insertingRef.current) return
        if (dirtyRef.current && !isDrawingRef.current && !isErasingRef.current && !dragRef.current) {
          if (await saveAnnotations()) return
        }
        const response = await sharedDocumentRequest(`${liveUrl}?contentRevision=${encodeURIComponent(liveState.current.content || '')}&revision=${encodeURIComponent(sharedRevision.current || '')}`, { cache: 'no-store', signal: controller.signal, headers: token ? { Authorization: `Bearer ${token}` } : {} })
        if (response.status === 204) { setLiveStatus('Live · changes synchronized'); return }
        const data = await response.json()
        if([401,403,404,410].includes(response.status))setAccessDenied(data.message||'Your document access is no longer available.')
        if (!response.ok) throw new Error(data.message || 'Live synchronization interrupted.')
        if (controller.signal.aborted || liveState.current.busy || baseline !== liveState.current.annotations || localRevision !== revisionRef.current || isDrawingRef.current || isErasingRef.current || dragRef.current || deletingPageRef.current || insertingRef.current) return
        if (data.contentRevision !== liveState.current.content) {
          if (dirtyRef.current || activeTextIdRef.current) { setLiveStatus('Pages changed remotely. Download your local draft before reopening the latest pages.'); return }
          const bytes = Uint8Array.from(atob(data.pdfData), c => c.charCodeAt(0))
          setPdfFile(new File([bytes], data.originalName || 'document.pdf', { type: 'application/pdf' }))
          setPdfData(previous => ({ ...previous, ...data }))
          setPageBase(null)
          setSelectedInsertId(null)
          setNumPages(null)
          setPageNumber(1)
          undoStack.current = []
          redoStack.current = []
          bumpHistory()
          updatePaths(data.annotations, { silent: true })
          liveState.current.content = data.contentRevision
        } else {
          const merged = rebaseAnnotations(baseline, pathsRef.current, data.annotations)
          rebaseEditHistory(baseline, data.annotations)
          updatePaths(merged, { silent: true })
        }
        liveState.current.annotations = data.annotations
        sharedRevision.current = data.revision
        mergeWhiteboardAppearance(data.whiteboardAppearance)
        setLiveStatus('Live · changes synchronized')
      } catch (error) {
        if (!controller.signal.aborted) setLiveStatus(`${error.message} Reconnecting…`)
      } finally {
        syncing = false
        if (!controller.signal.aborted) timer = setTimeout(sync, 600)
      }
    }
    syncNowRef.current = sync
    sync()
    return () => { controller.abort(); clearTimeout(timer); syncNowRef.current = null }
  }, [pdfId, token, shareToken, liveEnabled, liveUrl, updatePaths, bumpHistory, rebaseEditHistory, saveAnnotations,liveInk.accessRevoked,accessDenied])

  const toggleDocumentSettings = () => {
    if (!showSettings && !pdfFolders) fetchPDFFolders()
    setShowSettings(!showSettings)
  }

  const fetchPDFFolders = async () => {
    try {
      const response = await fetch('/api/pdf-folders', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Could not load document folders. Please retry.')
      setPdfFolders(await response.json())
    } catch (err) {
      setActionError(err.message || 'Could not load document folders.')
    }
  }

  const saveDocumentMetadata = async changes => {
    if (metadataSaveLock.current) throw new Error('A document change is already being saved.')
    metadataSaveLock.current = true
    setSavingMetadata(true)
    try {
      const response = await documentRequest(`/api/pdfs/${pdfId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(changes)
      })
      const data = await readApiJson(response)
      if (!response.ok) throw new Error(data.message || 'Could not save document settings. Please try again.')
      setPdfData(previous => ({ ...previous, ...data, pdfData: previous?.pdfData }))
      setEditName(data.name)
      onMetadataSaved?.({ _id: data._id, name: data.name, tags: data.tags, pdfFolder: data.pdfFolder, updatedAt: data.updatedAt })
    } finally {
      metadataSaveLock.current = false
      setSavingMetadata(false)
    }
  }

  const handleSaveMetadata = async () => {
    setActionError(null)
    try {
      await saveDocumentMetadata({
        name: editName.trim() || pdfData?.name || 'document.pdf',
        tags: editTags.split(',').map(tag => tag.trim()).filter(Boolean),
        pdfFolder: editFolder || null
      })
      setShowSettings(false)
    } catch (error) {
      setActionError(error.message)
    }
  }

  /* ---------- react-pdf callbacks ---------- */
  const onDocumentLoadSuccess = pdf => {
    setLoadedPdf({ pdf, file: pdfFile, continuousView })
    setNumPages(pdf.numPages)
  }

  const onDocumentLoadError = (error) => {

    setPdfError(`Failed to load PDF: ${error.message || 'Unknown error'}`)
  }

  const onPageLoadSuccess = (page) => {
    selectablePage.current=page
    calculationPage.current=page
    // Viewport at scale 1 honours the page's own /Rotate, matching what is displayed
    const vp = page.getViewport({ scale: 1 })
    setPageBase({ page: page.pageNumber, w: vp.width, h: vp.height, rotation: page.rotate || 0 })
  }

  const onMainPageRendered = () => setPaintedFile(pdfFile)

  useEffect(() => {
    if (!pdfFile || paintedFile !== pdfFile || loading || pdfError) return
    let cancelled = false
    const paths = pathsRef.current.filter(item => item.textStyle)
    const restoreFonts = async () => {
      const styles = new Map()
      await Promise.all(paths.map(async item => {
        const original = item.textStyle
        const asset = !original.embedded && !original.fontData && matchingFontAsset(original.fontName)
        const style = asset ? { ...original, replacementFont: asset } : original
        const family = style.fontData || style.replacementFont
          ? await replacementFontFace(style).catch(() => null)
          : style.embedded
            ? (await loadPageFontStyles(pdfFile, (item.page || 1) - 1).catch(() => new Map())).get(fontKey(style.fontName))
            : null
        if (family) styles.set(item.id, { original, updated: { ...style, fontFamily: `"${family}"` } })
      }))
      if (cancelled || !styles.size) return
      updatePaths(current => current.map(item => {
        const font = styles.get(item.id)
        return font && font.original === item.textStyle ? { ...item, textStyle: font.updated } : item
      }), { silent: true })
    }
    const frame = requestAnimationFrame(() => { void restoreFonts() })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [pdfFile, paintedFile, loading, pdfError, updatePaths])

  const needsEditableText = currentTool === 'text' || assistantOpen
  useEffect(() => {
    const page = selectablePage.current
    if (!needsEditableText || !pdfFile || paintedFile !== pdfFile || pageBase?.page !== pageNumber ||
        page?.pageNumber !== pageNumber) return
    const generation = ++textLoadGeneration.current
    setExistingRuns({ page: pageNumber, items: [], loading: true })
    let pages = editableTextCache.current.get(pdfFile)
    if (!pages) {
      pages = new Map()
      editableTextCache.current.set(pdfFile, pages)
    }
    if (!pages.has(pageNumber)) {
      pages.set(pageNumber, existingTextRuns(page, pdfjs, pdfFile).catch(error => {
        pages.delete(pageNumber)
        throw error
      }))
    }
    pages.get(pageNumber).then(items => {
      if (generation === textLoadGeneration.current) setExistingRuns({ page: pageNumber, items })
    }).catch(() => {
      if (generation === textLoadGeneration.current) setExistingRuns({ page: pageNumber, items: [], failed: true })
    })
    return () => { textLoadGeneration.current++ }
  }, [needsEditableText, pdfFile, paintedFile, pageBase?.page, pageNumber])

  useEffect(() => {
    if (!pageBase || !viewerRef.current || initialFitRef.current) return
    initialFitRef.current = true
    const width = viewerRef.current.clientWidth - 64
    setScale(Math.max(0.25, Math.min(1, width / pageBase.w)))
  }, [pageBase])

  useEffect(()=>{
    const target=whiteboardScrollTarget.current
    if(!target||pageBase?.page!==target)return
    const section=viewerRef.current?.querySelector(`[data-continuous-page="${target}"]`)
    if(section){section.scrollIntoView({block:'start'});whiteboardScrollTarget.current=null}
  },[pageBase,numPages])

  /* ---------- coordinates ---------- */
  // Pointer position -> page units, correct at any zoom and rotation
  const localCoordinates = () => {
    const el = overlayRef.current
    const r = el.getBoundingClientRect()
    const centerX=r.left+r.width/2,centerY=r.top+r.height/2
    const halfWidth=el.offsetWidth/2,halfHeight=el.offsetHeight/2
    const t = (rotation * Math.PI) / 180
    const cos = Math.round(Math.cos(t))
    const sin = Math.round(Math.sin(t))
    return ev=>{
      const dx=ev.clientX-centerX,dy=ev.clientY-centerY
      return {x:(dx*cos+dy*sin+halfWidth)/scale,y:(-dx*sin+dy*cos+halfHeight)/scale}
    }
  }
  const toLocal=event=>localCoordinates()(event)

  /* ---------- tool settings ---------- */
  const handleColorChange = (color) => {
    if (kitBrushes[colorTool]) setKitBrushes(previous => ({ ...previous, [colorTool]: { ...previous[colorTool], color } }))
    else setCurrentColor(color)
    const id = activeTextIdRef.current
    if (id) updatePaths(prev => prev.map(i => (i.id === id ? { ...i, color } : i)))
  }

  const handleAnnotationColorChange = (id, color) => {
    setCurrentColor(color)
    updatePaths(prev => prev.map(i => (i.id === id ? { ...i, color } : i)))
  }

  const handleNoteColorChange = (id, noteColor) => {
    if (!/^#[a-f\d]{6}$/i.test(noteColor)) return
    const item = pathsRef.current.find(item => item.id === id && item.stickyNote)
    if (!item || item.noteColor === noteColor) return
    if (activeTextIdRef.current !== id) pushHistory()
    updatePaths(previous => previous.map(item => item.id === id ? { ...item, noteColor } : item))
  }

  const handleFontSizeChange = (size) => {
    setFontSize(size)
    const id = activeTextIdRef.current
    if (id) updatePaths(prev => prev.map(i => (i.id === id ? { ...i, fontSize: size } : i)))
  }

  const handleFontDelta = (id, delta) => {
    updatePaths(prev => prev.map(i =>
      i.id === id ? { ...i, fontSize: Math.max(6, Math.min(144, (i.fontSize || 16) + delta)) } : i
    ))
    const item = pathsRef.current.find(i => i.id === id)
    if (item) setFontSize(item.fontSize)
  }

  // Leaving the text tool finishes any open text box
  useEffect(() => {
    if (currentTool !== 'text') commitText()
  }, [currentTool, commitText])

  // Focus the textarea whenever a box becomes active (deferred so the click's default focus handling can't steal it)
  useEffect(() => {
    if (!activeTextId) return
    const t = setTimeout(() => {
      const ta = textareaRef.current
      if (ta) {
        ta.focus()
        const n = ta.value.length
        ta.setSelectionRange(n, n)
      }
    }, 0)
    return () => clearTimeout(t)
  }, [activeTextId])

  /* ---------- text interactions ---------- */
  const writingOnNote=id=>currentTool==='select'&&selectedInsertId===id&&writingNoteId===id
  const toggleNoteInk=id=>{
    if(writingOnNote(id)){setWritingNoteId(null);return}
    commitText()
    setCurrentTool('select')
    setSelectedInsertId(id)
    setWritingNoteId(id)
  }

  const changeNoteInk=(id,pointList)=>{
    const note=pathsRef.current.find(item=>item.id===id&&item.stickyNote)
    if(!note)return
    const strokes=note.ink??EMPTY_STICKY_INK
    if(pointList?strokes.length>=MAX_NOTE_STROKES:!strokes.length)return
    pushHistory()
    const ink=pointList?[...strokes,pointList]:strokes.slice(0,-1)
    updatePaths(previous=>previous.map(item=>item.id===id?{...item,ink}:item))
  }

  const handleTextChange = (id, text) => {
    updatePaths(prev => prev.map(i => (i.id === id ? { ...i, text } : i)))
  }

  const handleDeleteText = (id) => {
    if (activeTextIdRef.current === id) {
      const before = editSnapshotRef.current
      if (before && before.some(i => i.id === id)) pushHistoryRaw(before)
      editSnapshotRef.current = null
      activate(null)
    } else {
      pushHistory()
    }
    updatePaths(prev => prev.filter(i => i.id !== id))
  }

  const handleTextClick = (item) => {
    if (currentTool === 'eraser') {
      handleDeleteText(item.id)
      return
    }
    if (currentTool !== 'text' || activeTextIdRef.current === item.id) return
    commitText()
    editSnapshotRef.current = pathsRef.current
    setCurrentColor(item.color || '#000000')
    setFontSize(item.fontSize || 16)
    activate(item.id)
  }

  const insertSize=pdfObjectSize

  const beginTransform = (e, item, corner = null) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!pageBase || pageBase.page !== pageNumber || dragRef.current) return
    e.stopPropagation()
    const point = toLocal(e)
    dragRef.current = { id: item.id, pointerId: e.pointerId, origin: point, item: { ...item }, size: insertSize(item), corner, snapshot: pathsRef.current, moved: false }
  }
  const handleTextDragStart = (e, item) => beginTransform(e, item)
  const handleResizeStart = (e, item, corner) => beginTransform(e, item, corner)

  const handleTextDragMove = (e) => {
    const drag = dragRef.current
    if (!drag || e.pointerId !== drag.pointerId || !pageBase) return
    e.stopPropagation()
    const {clientX,clientY,altKey,shiftKey}=e
    pendingDragMove.current=()=>applyDragMove(drag,{clientX,clientY,altKey,shiftKey})
    if(!dragFrame.current)dragFrame.current=requestAnimationFrame(flushDragMove)
  }

  const flushDragMove=()=>{
    cancelAnimationFrame(dragFrame.current)
    dragFrame.current=0
    const move=pendingDragMove.current
    pendingDragMove.current=null
    move?.()
  }

  const applyDragMove=(drag,e)=>{
    if(!overlayRef.current)return
    const point = toLocal(e)
    if (!drag.moved && Math.hypot(point.x - drag.origin.x, point.y - drag.origin.y) * scale < 3) return
    const rotation=drag.item.rotation||0
    const center={x:drag.item.x+drag.size.width/2,y:drag.item.y+drag.size.height/2}
    const pt=rotation&&drag.corner?rotatePoint(point,center,-rotation):point
    let changes
    if(drag.corner==='pivot'){
      const angle=rotation+pivotDelta(drag.origin,point,center)
      changes={rotation:normalizeRotation(e.shiftKey?Math.round(angle/15)*15:angle)}
    }else if (drag.corner && drag.item.stickyNote) {
      const left = drag.corner.includes('w')
      const top = drag.corner.includes('n')
      const anchorX = left ? drag.item.x + drag.size.width : drag.item.x
      const anchorY = top ? drag.item.y + drag.size.height : drag.item.y
      const maxWidth = Math.max(1, left ? anchorX : pageBase.w - anchorX)
      const maxHeight = Math.max(1, top ? anchorY : pageBase.h - anchorY)
      const textBoxWidth = Math.max(Math.min(12, maxWidth), Math.min(maxWidth, (pt.x - anchorX) * (left ? -1 : 1)))
      const noteHeight = Math.max(Math.min(12, maxHeight), Math.min(maxHeight, (pt.y - anchorY) * (top ? -1 : 1)))
      const actualHeight = insertSize({ ...drag.item, textBoxWidth, noteHeight }).height
      changes = {
        textBoxWidth, noteHeight,
        x: left ? anchorX - textBoxWidth : anchorX,
        y: Math.max(0, Math.min(pageBase.h - actualHeight, top ? anchorY - actualHeight : anchorY))
      }
    } else if (drag.corner && drag.item.tool === 'text' && !drag.item.sourceText) {
      const fromLeft = drag.corner.includes('w')
      const fixedX = fromLeft ? drag.item.x + drag.size.width : drag.item.x
      const available = fromLeft ? fixedX : pageBase.w - fixedX
      const origin=rotation?rotatePoint(drag.origin,center,-rotation):drag.origin
      const delta = pt.x - origin.x
      const textBoxWidth = Math.max(1, Math.min(available, Math.max(24, drag.size.width + (fromLeft ? -delta : delta))))
      const height = insertSize({ ...drag.item, textBoxWidth }).height
      const top = drag.corner.includes('n') ? drag.item.y + drag.size.height - height : drag.item.y
      changes = { textBoxWidth, x: fromLeft ? fixedX - textBoxWidth : fixedX, y: Math.max(0, Math.min(top, pageBase.h - height)) }
    } else if (drag.corner) {
      const text = drag.item.tool === 'text'
      const size = drag.item.fontSize || 16
      const result = resizeFromCorner(drag.item, drag.size, pt, drag.corner, pageBase, text ? { min: 8 / size, max: 96 / size } : {})
      changes = text ? { x: result.x, y: result.y, fontSize: size * result.ratio } : { x: result.x, y: result.y, width: result.width, height: result.height }
    } else {
      changes = moveInsert(drag.item, drag.size, pt, { x: drag.origin.x - drag.item.x, y: drag.origin.y - drag.item.y }, pageBase)
      if (drag.item.tool === 'image'&&!rotation) {
        const neighbors = drag.snapshot.filter(item => item.id !== drag.id && item.tool === 'image' && !item.rotation && item.page === pageNumber)
        const snapped = e.altKey ? null : snapInsert(changes, drag.size, pageBase, neighbors, 7 / scale)
        if (snapped) changes = snapped.position
        setInsertGuides(snapped ? { ...snapped.guides, page: pageNumber } : null)
      }
    }
    if(rotation&&drag.corner&&drag.corner!=='pivot'){
      const size=insertSize({...drag.item,...changes})
      const nextCenter=rotatePoint({x:changes.x+size.width/2,y:changes.y+size.height/2},center,rotation)
      changes.x=nextCenter.x-size.width/2
      changes.y=nextCenter.y-size.height/2
    }
    drag.moved = true
    updatePaths(prev => prev.map(item => item.id === drag.id ? { ...item, ...changes } : item))
  }

  const handleTextDragEnd = (cancelled = false) => {
    const drag = dragRef.current
    if (!drag) return
    if(cancelled)pendingDragMove.current=null
    flushDragMove()
    dragRef.current = null
    setInsertGuides(null)
    if (!drag.moved) return
    if (cancelled) { updatePaths(drag.snapshot); return }
    if (activeTextIdRef.current !== drag.id) pushHistoryRaw(drag.snapshot)
  }

  const rotateInsert=(item,amount)=>{
    pushHistory()
    updatePaths(previous=>previous.map(value=>value.id===item.id?{...value,rotation:normalizeRotation((value.rotation||0)+amount)}:value))
  }

  const addImageInsert = (asset, targetPage = pageNumber, base = pageBase, destination = null) => {
    if (!base) throw new Error('Wait for the page to load before inserting content.')
    commitText()
    const ratio = destination ? Math.min(1,base.w/asset.width,base.h/asset.height) : Math.min(1, base.w * 0.65 / asset.width, base.h * 0.65 / asset.height)
    const width = asset.width * ratio
    const height = asset.height * ratio
    const item = { ...asset, id: uid(), tool: 'image', page: targetPage, width, height, x: destination?Math.max(0,Math.min(base.w-width,destination.x-width/2)):(base.w-width)/2, y: destination?Math.max(0,Math.min(base.h-height,destination.y-height/2)):(base.h-height)/2 }
    pushHistory()
    updatePaths(prev => [...prev, item])
    setSelectedInsertId(item.id)
    setCurrentTool('select')
  }

  const saveSnippet = async format => {
    if (!snippet || copyingSnippet || savingSnippet) return
    setSavingSnippet(true)
    setActionError(null)
    try {
      const name = (pdfData?.name || 'document').replace(/\.[^.]+$/, '') || 'document'
      const filename = `${name}-page-${snippet.page}-snippet.${format}`
      if (format === 'pdf') {
        const document = await PDFDocument.create()
        const image = await document.embedPng(snippet.dataUrl)
        const page = document.addPage([snippet.width, snippet.height])
        page.drawImage(image, { x: 0, y: 0, width: snippet.width, height: snippet.height })
        await downloadBlob(new Blob([await document.save()], { type: 'application/pdf' }), filename)
      } else {
        const bytes = fileBytes(snippet.dataUrl.slice(snippet.dataUrl.indexOf(',') + 1))
        await downloadBlob(new Blob([bytes], { type: 'image/png' }), filename)
      }
    } catch (error) {
      setActionError(error.message || 'Could not save the snippet.')
    } finally {
      setSavingSnippet(false)
    }
  }

  const pasteSnippet = () => {
    if (!snippet || pageBase?.page !== pageNumber || inserting || deletingPage) return
    try {
      addImageInsert(snippet)
      setActionError(null)
    } catch (error) {
      setActionError(error.message)
    }
  }

  const insertFiles = async (files) => {
    if (insertingRef.current || deletingPageRef.current) return
    if (!pageBase || pageBase.page !== pageNumber) { setActionError('Wait for the page to load before inserting content.'); return }
    const targetPage = pageNumber
    const base = pageBase
    insertingRef.current = true
    setInserting(true)
    setActionError(null)
    const errors = []
    try {
      for (const file of files) {
        try {
          if (file.size > 10 * 1024 * 1024) throw new Error('Files must be smaller than 10 MB.')
          if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
            const task = loadPdf({ data: new Uint8Array(await file.arrayBuffer()) })
            try {
              const pdf = await task.promise
              const page = await pdf.getPage(1)
              const natural = page.getViewport({ scale: 1 })
              const viewport = page.getViewport({ scale: Math.min(2, 1800 / Math.max(natural.width, natural.height)) })
              const canvas = document.createElement('canvas')
              canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
              await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise
              addImageInsert({ dataUrl: canvas.toDataURL('image/png'), width: canvas.width, height: canvas.height, label: `${file.name} (page 1)` }, targetPage, base)
            } finally { await task.destroy() }
          } else if (/\.(txt|md|csv)$/i.test(file.name) || file.type.startsWith('text/') && file.type !== 'image/svg+xml') {
            const text = await file.text()
            if (text.length > 20000) throw new Error('Text inserts are limited to 20,000 characters.')
            if (!text.trim()) throw new Error('This text file is empty.')
            commitText(); pushHistory()
            updatePaths(prev => [...prev, { id: uid(), tool: 'text', page: targetPage, x: 24, y: 24, fontSize, color: currentColor, text }])
            setCurrentTool('text')
          } else {
            addImageInsert(await imageFromFile(file), targetPage, base)
          }
        } catch (error) { errors.push(`${file.name || 'Image'}: ${error.message || 'This format could not be read by your browser.'}`) }
      }
      if (errors.length) setActionError(errors.join(' '))
    } finally { insertingRef.current = false; setInserting(false) }
  }

  const insertGenerated = (kind, options, color = currentColor) => {
    if (pageBase?.page !== pageNumber || insertingRef.current || deletingPageRef.current) return false
    try { addImageInsert(makeInsert(kind, color, options)); setActionError(null) }
    catch (error) { setActionError(error.message); return false }
  }

  const captureKitTools = () => ({
    pen: kitBrushes.pen || { color: baseColor, width: tipSizes.pen },
    highlighter: kitBrushes.highlighter || { color: baseColor, width: tipSizes.highlighter },
    note: activeKit?.notes[0] || defaultNoteStyle,
  })

  const applyKit = kit => {
    if (!kit) return
    commitText()
    setActiveKit(kit)
    setKitBrushes({ pen: kit.pens[0], highlighter: kit.highlighters[0] })
    if (kit.pens.length) setCurrentTool('pen')
    else if (kit.highlighters.length) setCurrentTool('highlighter')
  }

  const applyKitBrush = (tool, brush) => {
    commitText()
    setKitBrushes(previous => ({ ...previous, [tool]: brush }))
    setCurrentTool(tool)
  }

  const insertStickyNote = (style = activeKit?.notes[0] || defaultNoteStyle) => {
    if (pageBase?.page !== pageNumber || insertingRef.current || deletingPageRef.current) return
    commitText()
    pushHistory()
    const id = uid()
    const width = Math.min(180, pageBase.w)
    updatePaths(previous => [...previous, {
      id, tool: 'text', stickyNote: true, noteColor: style.background,
      text: '', textBoxWidth: width, noteHeight: 110, fontSize: style.fontSize, color: style.color,
      x: Math.max(0, (pageBase.w - width) / 2), y: Math.max(0, (pageBase.h - 110) / 2), page: pageNumber,
    }])
    setFontSize(style.fontSize)
    setCurrentColor(style.color)
    setCurrentTool('text')
    activate(id)
  }

  const resizeInsert = (id, factor) => {
    if (!pageBase || pageBase.page !== pageNumber) return
    const item = pathsRef.current.find(item => item.id === id)
    if (!item || item.tool !== 'image') return
    const size = insertSize(item)
    const next = resizeFromCorner(item, size, { x: item.x + size.width * factor, y: item.y + size.height * factor }, 'se', pageBase)
    if (Math.abs(next.width - item.width) < 0.01) return
    commitText(); pushHistory()
    updatePaths(prev => prev.map(value => value.id === id ? { ...value, x: next.x, y: next.y, width: next.width, height: next.height } : value))
  }

  /* ---------- eraser ---------- */
  const eraseAt = (pt, overrides = {}) => {
    const next=eraseAnnotations(pathsRef.current,eraserLast.current||pt,pt,{size:eraserSize,shape:eraserShape,mode:eraserMode,target:eraserTarget,...overrides,page:pageNumber,measure:insertSize,id:uid})
    eraserLast.current=pt
    if(next===pathsRef.current)return
    if (!erasedRef.current) {
      pushHistory()
      erasedRef.current = true
    }
    updatePaths(next,{frame:true})
  }

  const paintInkPreview=()=>{
    if(inkFrameRef.current)return
    inkFrameRef.current=requestAnimationFrame(()=>{
      inkFrameRef.current=0
      const stroke={id:liveStrokeId.current,points:currentPathRef.current,color:currentColor,strokeWidth,tool:currentTool==='ruler'?'pen':currentTool,page:pageNumber,pressure:usePressure,replace:currentTool==='ruler'}
      if(currentTool==='ruler'&&stroke.points.length===2){
        const [start,end]=stroke.points
        setRulerGuide({page:pageNumber,start,end})
      }
      liveInkRef.current?.draw(stroke,usePressure)
      if (liveStrokeId.current) liveInk.publish(stroke)
    })
  }
  const stopInkPreview=()=>{cancelAnimationFrame(inkFrameRef.current);inkFrameRef.current=0;liveInkRef.current?.clear()}

  const rulerPoint = event => {
    const point = toLocal(event)
    return {
      x: Math.max(0, Math.min(pageBase.w, point.x)),
      y: Math.max(0, Math.min(pageBase.h, point.y)),
      pressure: 0.5
    }
  }

  const toggleArrowCopy=()=>{
    const active=['arrow-copy','arrow-paste'].includes(currentTool)
    commitText()
    ++calculationGeneration.current
    const pointer=annotationPointerRef.current
    if(pointer!==null&&overlayRef.current?.hasPointerCapture(pointer))overlayRef.current.releasePointerCapture(pointer)
    annotationPointerRef.current=null
    calculationDrag.current=null
    isDrawingRef.current=false
    currentPathRef.current=[]
    stopInkPreview()
    setCalculationBox(null)
    setCurrentTool(active?'pen':'arrow-copy')
  }

  const pasteArrowDraft=()=>{
    if(currentTool!=='arrow-paste'||!arrowDraft.detection||isDrawingRef.current||!snippet||pageBase?.page!==pageNumber||inserting||deletingPage)return
    try{
      addImageInsert(snippet,pageNumber,pageBase,arrowDraft.detection.tip)
      setCurrentTool('arrow-copy')
      setActionError(null)
    }catch(error){setActionError(error.message)}
  }

  /* ---------- overlay pointer handlers ---------- */
  const handlePointerDown = (e) => {
    if(currentTool==='read')return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (!overlayRef.current) return
    if(annotationPointerRef.current!==null&&annotationPointerRef.current!==e.pointerId)return
    if(currentTool==='calculate'||currentTool==='function'||currentTool==='graph'||currentTool==='number-line'||currentTool==='snippet'||currentTool==='arrow-copy'){
      annotationPointerRef.current=e.pointerId
      viewerRef.current?.focus({preventScroll:true})
      e.preventDefault();const point=toLocal(e)
      calculationDrag.current={point,pointerId:e.pointerId,page:pageNumber,tool:currentTool}
      setCalculationBox({x:point.x,y:point.y,width:0,height:0})
      overlayRef.current.setPointerCapture(e.pointerId);return
    }
    viewerRef.current?.focus({ preventScroll: true })

    if (currentTool === 'select') { setSelectedInsertId(null); return }
    if (currentTool === 'text') {
      e.preventDefault()
      commitText()
      const pt = toLocal(e)
      if(existingRuns.page!==pageNumber||existingRuns.loading){setActionError('The text layer is loading. Try again in a moment.');return}
      const replaced=new Set(pathsRef.current.filter(item=>item.page===pageNumber&&item.sourceText).map(item=>item.sourceText.key))
      const source=existingRuns.items.find(item=>!replaced.has(item.key)&&pt.x>=item.x-2&&pt.x<=item.x+item.width+2&&pt.y>=item.y-2&&pt.y<=item.y+item.height+2)
      if(source){
        const snapshot=pathsRef.current
        const item=makeSourceReplacement(source,pageNumber,uid())
        editSnapshotRef.current=snapshot;updatePaths(previous=>[...previous,item]);setFontSize(source.fontSize);setCurrentColor(source.color);if(source.textStyle?.approximate){setMissingFont(source.textStyle.fontName);setActionError(source.textStyle.replacementFont?'Using a bundled Computer Modern compatible font in preview and export. You can supply the original font below for a closer match.':'The original font data is unavailable. Supply a TTF or OTF font below to use the same font in preview and export.');}activate(item.id);return
      }
      const item = {
        id: uid(),
        tool: 'text',
        x: Math.max(0, pt.x - TEXT_PAD_X),
        y: Math.max(0, pt.y - TEXT_PAD_Y - fontSize * 0.6),
        text: '',
        color: currentColor || '#000000',
        fontSize,
        page: pageNumber
      }
      editSnapshotRef.current = pathsRef.current
      updatePaths(prev => [...prev, item])
      activate(item.id)
      return
    }

    const pt = currentTool === 'ruler' ? rulerPoint(e) : toLocal(e)
    annotationPointerRef.current=e.pointerId
    overlayRef.current.setPointerCapture?.(e.pointerId)

    if (currentTool === 'eraser') {
      eraserGestureSnapshot.current={paths:pathsRef.current,undo:[...undoStack.current],redo:[...redoStack.current]}
      isErasingRef.current = true
      eraserLast.current=null
      erasedRef.current = false
      eraseAt(pt)
      return
    }

    isDrawingRef.current = true
    liveStrokeId.current = ['pen','highlighter','ruler'].includes(currentTool) ? uid() : null
    currentPathRef.current = [{ x: pt.x, y: pt.y, pressure: getPressure(e.nativeEvent) }]
    if (currentTool === 'ruler') {
      currentPathRef.current = [pt]
      setRulerGuide(null)
    }
    paintInkPreview()
  }

  const handlePointerMove = (e) => {
    if(annotationPointerRef.current!==null&&annotationPointerRef.current!==e.pointerId)return
    if(currentTool==='eraser'&&eraserCursorRef.current){const point=toLocal(e);eraserCursorRef.current.setAttribute('x',point.x-eraserSize/2);eraserCursorRef.current.setAttribute('y',point.y-eraserSize/2);eraserCursorRef.current.style.display='block'}
    if(calculationDrag.current){
      const start=calculationDrag.current;if(start.pointerId!==e.pointerId)return
      const {clientX,clientY}=e
      selectionPoint.current={clientX,clientY}
      if(!selectionFrame.current)selectionFrame.current=requestAnimationFrame(()=>{
        selectionFrame.current=0
        if(calculationDrag.current!==start||!overlayRef.current)return
        const point=toLocal(selectionPoint.current)
        setCalculationBox({x:Math.min(start.point.x,point.x),y:Math.min(start.point.y,point.y),width:Math.abs(point.x-start.point.x),height:Math.abs(point.y-start.point.y)})
      })
      return
    }
    if (isErasingRef.current) {
      eraseAt(toLocal(e))
      return
    }
    if (!isDrawingRef.current) return
    if (currentTool === 'ruler') {
      const start = currentPathRef.current[0]
      const end = rulerPoint(e)
      currentPathRef.current = [start, end]
      paintInkPreview()
      return
    }
    const events = e.nativeEvent.getCoalescedEvents?.() || []
    const list = events.length ? events : [e.nativeEvent]
    const path = currentPathRef.current
    const toSamplePoint=localCoordinates()
    for (const ev of list) {
      const pt = toSamplePoint(ev)
      const last = path[path.length - 1]
      if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 0.3 / scale) continue
      path.push({ x: pt.x, y: pt.y, pressure: getPressure(ev) })
    }
    paintInkPreview()
  }

  const handlePointerUp = (e) => {
    if(annotationPointerRef.current!==e.pointerId)return
    const finishingStrokeId = liveStrokeId.current
    liveStrokeId.current = null
    if (e.type === 'pointercancel' && finishingStrokeId) liveInk.publish({ id: finishingStrokeId, cancel: true })
    annotationPointerRef.current=null
    stopInkPreview()
    if(calculationDrag.current){
      const start=calculationDrag.current;calculationDrag.current=null
      cancelAnimationFrame(selectionFrame.current);selectionFrame.current=0
      if(overlayRef.current?.hasPointerCapture(e.pointerId))overlayRef.current.releasePointerCapture(e.pointerId)
      if(e.type==='pointercancel'){setCalculationBox(null);return}
      const point=toLocal(e),box={x:Math.min(start.point.x,point.x),y:Math.min(start.point.y,point.y),width:Math.abs(point.x-start.point.x),height:Math.abs(point.y-start.point.y)}
      setCalculationBox(box)
      if(box.width<3||box.height<3)return
      const page=calculationPage.current,generation=++calculationGeneration.current
      if(start.tool==='snippet'||start.tool==='arrow-copy'){
        if(snippetCopyRef.current)return
        snippetCopyRef.current=true;setCopyingSnippet(true);setActionError(null)
        const annotations=pathsRef.current.filter(item=>(item.page||1)===start.page)
        ;(async()=>{
          try{
            if(!page||page.pageNumber!==start.page)throw new Error('Wait for this page to load before copying a region.')
            const viewport=page.getViewport({scale:1})
            const clipped={x:Math.max(0,box.x),y:Math.max(0,box.y),width:Math.min(viewport.width,box.x+box.width)-Math.max(0,box.x),height:Math.min(viewport.height,box.y+box.height)-Math.max(0,box.y)}
            if(clipped.width<3||clipped.height<3)throw new Error('Select a region inside the page.')
            const dataUrl=await mathSelectionImage(page,clipped,annotations,0)
            if(start.tool==='arrow-copy'&&generation!==calculationGeneration.current)return
            setSnippet({dataUrl,width:clipped.width,height:clipped.height,page:start.page,label:`Snippet from page ${start.page}`})
            if(start.tool==='arrow-copy'&&generation===calculationGeneration.current){setCalculationBox(null);setCurrentTool('arrow-paste')}
          }catch(error){setActionError(error.message||'Could not copy this region.')}
          finally{snippetCopyRef.current=false;setCopyingSnippet(false)}
        })()
        return
      }
      if(start.tool==='number-line'){
        if (!aiEnabled) return
        recognitionController.current?.abort()
        const controller=new AbortController();recognitionController.current=controller
        const annotations=pathsRef.current.filter(item=>(item.page||1)===start.page)
        setNumberLineSelection({pending:true,id:generation});setShowNumberLine(true);setShowCalculator(false);setShowGraph(false)
        ;(async()=>{
          const timer=setTimeout(()=>controller.abort(),55000)
          try{
            if(!page||page.pageNumber!==start.page)throw new Error('Wait for the page to load before selecting a number line.')
            const image=await mathSelectionImage(page,box,annotations)
            if(generation!==calculationGeneration.current||controller.signal.aborted)return
            const response=await fetch('/api/calculator/recognize',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({image,purpose:'number-line'})})
            const data=await readApiJson(response)
            if(!response.ok)throw new Error(data.message||'Could not recognize this number line.')
            if(generation===calculationGeneration.current)setNumberLineSelection({...data,id:generation})
          }catch(error){if(generation===calculationGeneration.current)setNumberLineSelection({error:controller.signal.aborted?'Number-line recognition stopped or timed out. Select again or enter the range manually.':error.message,id:generation})}
          finally{clearTimeout(timer)}
        })()
        return
      }
      const graph=start.tool==='graph',functionMode=start.tool==='function',recognizeFunction=graph||functionMode
      const publish=selection=>{if(graph){setGraphSelection(selection);setShowGraph(true);setShowCalculator(false)}else{setCalculationSelection({...selection,functionMode});setShowCalculator(true);setShowGraph(false)}}
      recognitionController.current?.abort()
      const controller=new AbortController();recognitionController.current=controller
      const annotations=pathsRef.current.filter(item=>(item.page||1)===start.page)
      ;(async()=>{
        try{
          if(!page||page.pageNumber!==start.page)throw new Error('Wait for this PDF page to load, then select again.')
          let expression,source='text',transcription=''
          const needsVision=(aiEnabled && calculationMode==='vision')||selectionHasInk(annotations,box)
          try{
            if(needsVision)throw new Error(aiEnabled ? 'Handwriting or image selected. Choose Auto or Handwriting / AI to recognize it.' : 'Choose printed text or enter the expression manually.')
            const text=await textInPdfBox(page,box,pdfjs.Util.transform,annotations)
            expression=recognizeFunction?graphExpression(text):selectionExpression(text);if(recognizeFunction)compileGraph(expression);else calculate(expression)
          }catch(error){
            if(!aiEnabled || calculationMode==='text')throw error
            if(generation!==calculationGeneration.current)return
            publish({pending:true,id:generation})
            const image=await mathSelectionImage(page,box,annotations)
            if(generation!==calculationGeneration.current||controller.signal.aborted)return
            const timeout=setTimeout(()=>controller.abort(),55000)
            try{
              const response=await fetch('/api/calculator/recognize',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({image,purpose:recognizeFunction?'graph':'calculate'}),signal:controller.signal})
              const data=await readApiJson(response)
              if(!response.ok)throw new Error(data.message||'Could not recognize the selected handwriting.')
              expression=recognizeFunction?graphExpression(data.expression):selectionExpression(data.expression);source='ai';transcription=data.transcription
            }finally{clearTimeout(timeout)}
          }
          if(generation!==calculationGeneration.current)return
          publish({expression,source,transcription,id:generation})
        }catch(error){if(generation===calculationGeneration.current){publish({error:error.message,id:generation})}}
      })();return
    }
    if(overlayRef.current?.hasPointerCapture(e.pointerId))overlayRef.current.releasePointerCapture(e.pointerId)
    if (isErasingRef.current) {
      const snapshot=eraserGestureSnapshot.current;eraserGestureSnapshot.current=null
      if(e.type==='pointercancel'&&snapshot){updatePaths(snapshot.paths);undoStack.current=snapshot.undo;redoStack.current=snapshot.redo;bumpHistory()}
      isErasingRef.current = false
      eraserLast.current=null
      return
    }
    if (!isDrawingRef.current) return
    isDrawingRef.current = false
    const points = currentPathRef.current
    if (currentTool === 'ruler') {
      setRulerGuide(null)
      currentPathRef.current = []
      if (e.type === 'pointercancel' || !points.length) return
      const start = points[0]
      const end = rulerPoint(e)
      if (Math.hypot(end.x - start.x, end.y - start.y) < 2 / scale) { if(finishingStrokeId)liveInk.publish({id:finishingStrokeId,cancel:true}); return }
      const id = finishingStrokeId || uid()
      liveInk.publish({id,points:[start,end],color:currentColor,strokeWidth,tool:'pen',page:pageNumber,pressure:usePressure,replace:true,ended:true})
      pushHistory()
      updatePaths(previous => [...previous, {
        id, points: [start, end], color: currentColor, strokeWidth,
        tool: 'pen', straightLine: true, page: pageNumber, inkCreatedAt: Date.now()
      }])
      return
    }
    if(e.type!=='pointercancel'){
      const end=toLocal(e),last=points[points.length-1]
      if(!last||Math.hypot(end.x-last.x,end.y-last.y)>.1/scale)points.push({...end,pressure:last?.pressure||.5})
    }
    currentPathRef.current = []
    if(e.type==='pointercancel')return
    if (!points.length) return
    if(currentTool==='arrow-paste'){
      if(!snippet||pageBase?.page!==pageNumber||inserting||deletingPage)return
      if(arrowDraft.strokes.length>=24){setActionError('Use Clear arrow to start a new arrow, or undo an arrow stroke.');return}
      const strokes=[...arrowDraft.strokes,points]
      setArrowDraft({strokes,detection:detectCopyArrowStrokes(strokes,scale)})
      setActionError(null)
      return
    }
    const item={id:finishingStrokeId||uid(),points,color:currentColor,strokeWidth,tool:currentTool,page:pageNumber,inkCreatedAt:Date.now()}
    if(finishingStrokeId)liveInk.publish({...item,pressure:usePressure,ended:true})
    pushHistory();updatePaths(previous=>[...previous,item])
    const numberLine=autoNumberLines&&currentTool==='pen'?detectNumberLine(pathsRef.current,scale):null
    if(numberLine){
      const replacements=new Map(numberLine.map(item=>[item.original.id,item.replacement]))
      pushHistory();updatePaths(previous=>previous.map(stroke=>replacements.get(stroke.id)||stroke))
      setLineSuggestion({dots:numberLine,numberLine:true})
      return
    }
    const dashes=autoDashedLines&&currentTool==='pen'?detectDottedLine(pathsRef.current,scale,true):null
    const dots=dashes||(autoDottedLines&&currentTool==='pen'?detectDottedLine(pathsRef.current,scale):null)
    if(dots){
      const replacements=new Map(dots.map(dot=>[dot.original.id,dot.replacement]))
      pushHistory();updatePaths(previous=>previous.map(stroke=>replacements.get(stroke.id)||stroke))
      setLineSuggestion({dots,dashed:!!dashes})
      return
    }
    const snapped=autoStraightLines&&currentTool==='pen'?straightenStroke(points,scale):null
    if(snapped){
      // Keep the freehand version as a distinct history step: Ctrl+Z first
      // restores the original stroke, and another Ctrl+Z removes the stroke.
      pushHistory();updatePaths(previous=>previous.map(stroke=>stroke.id===item.id?{...stroke,points:snapped,straightLine:true}:stroke))
      setLineSuggestion({id:item.id,original:points,snapped})
    }
  }

  const revertStraightLine=()=>{
    const suggestion=lineSuggestion
    setLineSuggestion(null)
    if(suggestion?.dots){
      if(!suggestion.dots.every(({replacement})=>pathsRef.current.some(item=>item.id===replacement.id&&item.points===replacement.points)))return
      const originals=new Map(suggestion.dots.map(dot=>[dot.original.id,dot.original]))
      pushHistory();updatePaths(previous=>previous.map(item=>originals.get(item.id)||item))
      return
    }
    if(!suggestion||!pathsRef.current.some(item=>item.id===suggestion.id&&item.points===suggestion.snapped))return
    pushHistory();updatePaths(previous=>previous.map(item=>item.id===suggestion.id?{...item,points:suggestion.original,straightLine:false}:item))
  }

  /* ---------- toolbar actions ---------- */
  const handleClearCanvas = async () => {
    if (!pathsRef.current.length) return
    if (!await confirmation.ask('Remove all annotations from this document? You can undo this change.', 'Clear annotations')) return
    commitText()
    pushHistory()
    updatePaths([])
    currentPathRef.current = []
  }

  const goToPage = (n) => {
    handleTextDragEnd()
    commitText()
    if (!Number.isFinite(n)) return
    const target=Math.max(1, Math.min(numPages || 1, Math.trunc(n)))
    if(isWhiteboard)whiteboardScrollTarget.current=target
    setPageNumber(target)
    if(continuousView&&!exportImage)requestAnimationFrame(()=>viewerRef.current?.querySelector(`[data-continuous-page="${target}"]`)?.scrollIntoView({block:'start'}))
    else viewerRef.current?.scrollTo({ top: 0, left: 0 })
    if (window.innerWidth < 768) setShowPages(false)
  }

  const activateContinuousPage=(n,{automatic=false,page:loadedPage=null}={})=>{
    if(n===pageNumber||deletingPageRef.current||insertingRef.current||isDrawingRef.current||isErasingRef.current||calculationDrag.current||annotationPointerRef.current!==null||dragRef.current)return
    if(automatic&&(freeZoom||pinchZoomRef.current||inputActivity!=='idle'||activeTextIdRef.current||presentationTarget))return
    handleTextDragEnd();commitText();setSelectedInsertId(null);if(loadedPage)onPageLoadSuccess(loadedPage);setPageNumber(n)
  }

  const toggleReference=()=>{
    handleTextDragEnd();commitText()
    if(!showReference)setReferencePage(Math.min(numPages||1,pageNumber+1))
    setShowReference(previous=>!previous)
  }
  const swapReference=()=>{
    if(deletingPageRef.current||insertingRef.current)return
    const target=referencePage
    setReferencePage(pageNumber);goToPage(target)
  }

  const handleFitWidth = () => {
    if (!pageBase || !viewerRef.current) return
    const width = rotation % 180 ? pageBase.h : pageBase.w
    setScale(Math.max(0.25, Math.min(4, (viewerRef.current.clientWidth - 64) / width)))
  }

  const handleDeletePage = async (targetPage = pageNumber) => {
    if (!numPages || numPages <= 1 || deletingPageRef.current || insertingRef.current || cleanCopyLock.current) return
    handleTextDragEnd(); commitText()
    if (!await confirmation.ask(`Delete page ${targetPage} and its annotations? This cannot be undone.`, 'Delete page') || cleanCopyLock.current) return
    deletingPageRef.current = true
    setDeletingPage(true)
    setActionError(null)
    try {
      // Finish older saves before changing page numbers; autosave is paused meanwhile.
      await saveQueueRef.current
      const response = await documentRequest(`/api/pdfs/${pdfId}/pages/${targetPage}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ annotations: cleanForSave(pathsRef.current) })
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Could not delete this page.')
      const bytes = Uint8Array.from(atob(result.pdfData), c => c.charCodeAt(0))
      setPdfFile(new File([bytes], pdfData?.name || 'document.pdf', { type: 'application/pdf' }))
      setPdfData(prev => ({ ...prev, pdfData: result.pdfData }))
      setPageBase(null)
      setNumPages(result.numPages)
      setPageNumber(Math.min(pageNumber > targetPage ? pageNumber - 1 : pageNumber, result.numPages))
      setSelectedInsertId(null)
      if (liveEnabled) { liveState.current.annotations = result.annotations; liveState.current.content = result.contentRevision }
      updatePaths(result.annotations, { silent: true })
      dirtyRef.current = false
      setSaveStatus('saved')
      undoStack.current = []
      redoStack.current = []
      bumpHistory()
      currentPathRef.current = []
      isDrawingRef.current = false
      viewerRef.current?.scrollTo({ top: 0, left: 0 })
    } catch (error) {
      setActionError(error.message || 'Could not delete this page. Please try again.')
    } finally {
      deletingPageRef.current = false
      setDeletingPage(false)
    }
  }

  const handleAddPages = async ({ mode, placement, range = '', files = [], sourcePage = pageNumber, targetIndex }) => {
    if (!numPages || deletingPageRef.current || insertingRef.current || cleanCopyLock.current) return false
    handleTextDragEnd(); commitText()
    deletingPageRef.current = true; setDeletingPage(true); setActionError(null)
    try {
      await saveQueueRef.current
      if (files.reduce((sum, file) => sum + file.size, 0) > 10 * 1024 * 1024) throw new Error('Choose PDFs totaling no more than 10 MB.')
      const sources = []
      for (const file of files) sources.push(await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result.split(',')[1]); reader.onerror = () => reject(new Error(`Could not read ${file.name}.`)); reader.readAsDataURL(file)
      }))
      const position = mode === 'reorder' ? targetIndex : placement === 'start' ? 0 : placement === 'end' ? numPages : placement === 'before' ? pageNumber - 1 : pageNumber
      const response = await documentRequest(`/api/pdfs/${pdfId}/pages`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ mode, position, range, currentPage: sourcePage, sources, annotations: cleanForSave(pathsRef.current) }) })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'Could not add pages. The combined files and edits may be too large.')
      const bytes = Uint8Array.from(atob(result.pdfData), c => c.charCodeAt(0))
      setPdfFile(new File([bytes], pdfData?.name || 'document.pdf', { type: 'application/pdf' }))
      setPdfData(prev => ({ ...prev, pdfData: result.pdfData }))
      setPageBase(null); setNumPages(result.numPages); setPageNumber(result.firstInsertedPage)
      if (liveEnabled) { liveState.current.annotations = result.annotations; liveState.current.content = result.contentRevision }
      updatePaths(result.annotations, { silent: true }); dirtyRef.current = false; setSaveStatus('saved')
      undoStack.current = []; redoStack.current = []; bumpHistory()
      setSelectedInsertId(null); currentPathRef.current = []; isDrawingRef.current = false
      viewerRef.current?.scrollTo({ top: 0, left: 0 })
      return true
    } catch (error) { setActionError(error.message); return false }
    finally { deletingPageRef.current = false; setDeletingPage(false) }
  }

  const extendWhiteboard=async()=>{
    if(!isWhiteboard||!numPages||deletingPageRef.current||insertingRef.current)return
    whiteboardScrollTarget.current=numPages+1
    const added=await handleAddPages({mode:'blank',placement:'end',sourcePage:numPages})
    if(!added)whiteboardScrollTarget.current=null
  }

  const handlePageDrop = (event, targetPage) => {
    event.preventDefault();event.stopPropagation()
    const sourcePage=pageDragRef.current
    pageDragRef.current=null;setPageDropTarget(null)
    if(!sourcePage||sourcePage===targetPage)return
    handleAddPages({mode:'reorder',sourcePage,targetIndex:targetPage-1})
  }

  const clampZoom = value => Math.max(freeZoom ? 0.1 : 0.25, Math.min(4, value))
  const zoomBy = direction => {
    const next = clampZoom(freeZoom ? scale * 1.25 ** direction : scale + 0.25 * direction)
    if (next === scale) return
    const viewer = viewerRef.current
    if (freeZoom && viewer) {
      const bounds = viewer.getBoundingClientRect()
      pendingPinchAnchor.current = zoomAnchorAt({
        x: bounds.left + viewer.clientWidth / 2,
        y: bounds.top + viewer.clientHeight / 2,
      })
    }
    initialFitRef.current = true
    setScale(next)
  }
  const handleZoomIn = () => zoomBy(1)
  const handleZoomOut = () => zoomBy(-1)
  const handleRotate = () => {
    commitText()
    setRotation(prev => (prev + 90) % 360)
  }

  const handleSave = async () => {
    commitText()
    await saveAnnotations()
  }

  const handleDocumentCopy = async (includeAnnotations = false, firstPage = null, removeFromOriginal = false) => {
    const extracting = firstPage !== null
    if (cleanCopyLock.current || deletingPageRef.current || insertingRef.current) return
    const contentRevision = liveState.current.content
    cleanCopyLock.current = true
    setCopyingClean(true)
    setActionError(null)
    let extractionInProgress = false
    try {
      const message = removeFromOriginal
        ? `Move pages ${firstPage}–${numPages} and their annotations to a new PDF? The original will keep pages 1–${firstPage - 1}.`
        : extracting
        ? `Save pages ${firstPage}–${numPages} with their annotations as a new PDF in this folder? The original keeps all its pages.`
        : `Create a copy ${includeAnnotations ? 'with' : 'without'} editor annotations and open it?`
      const label = removeFromOriginal ? 'Move pages and open new PDF' : extracting ? 'Save and open new PDF' : 'Create and open copy'
      if (!await confirmation.ask(message, label, { required: true })) return

      if (extracting) {
        extractionInProgress = true
        setDeletingPage(true)
        handleTextDragEnd()
      }
      commitText()
      await saveQueueRef.current
      if (!await saveAnnotations() || (extracting && dirtyRef.current)) {
        throw new Error('Your current edits could not be saved. Retry Save before creating the new PDF.')
      }
      if (removeFromOriginal && (!contentRevision || contentRevision !== liveState.current.content)) {
        throw new Error('The original PDF changed. Reopen it before moving pages.')
      }
      const operation = extracting ? 'extract-pages' : 'copy'
      const options = extracting ? { firstPage, expectedPageCount: numPages, removeFromOriginal, contentRevision } : { includeAnnotations }
      const response = await documentRequest(`/api/pdfs/${pdfId}/${operation}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(options)
      })
      const copy = await readApiJson(response)
      if (!response.ok || !copy._id) throw new Error(copy.message || 'Could not create the new document.')
      if (document.fullscreenElement === editorRootRef.current) await document.exitFullscreen().catch(() => {})
      const { originalUpdatedAt, ...newDocument } = copy
      onCleanCopy?.(newDocument, originalUpdatedAt)
    } catch (error) {
      setActionError(error.message || 'Could not create the new document.')
    } finally {
      if (extractionInProgress) setDeletingPage(false)
      cleanCopyLock.current = false
      setCopyingClean(false)
    }
  }

  const handleDownload = async (format) => {
    if (downloading) return
    const withoutAnnotations=format==='pdf-without-annotations'
    const asImage = exportImage && format !== 'pdf' && !withoutAnnotations
    setDownloading(true)
    setActionError(null)
    try {
      commitText()
      let pdfBytes
      if (initialDocument || (liveEnabled && pdfData?.pdfData)) pdfBytes = Uint8Array.from(atob(demoRequest ? pdfData.pdfData : initialDocument?.pdfData || pdfData.pdfData), c => c.charCodeAt(0))
      else {
        const response = await documentRequest(`/api/pdfs/${pdfId}/download`, { headers: { Authorization: `Bearer ${token}` } })
        if (!response.ok) throw new Error('Failed to fetch PDF')
        pdfBytes = await response.arrayBuffer()
      }

      let outBytes = pdfBytes
      const annotations = withoutAnnotations?[]:cleanForSave(pathsRef.current)
      if (annotations.length > 0) {
        try {
          outBytes = await burnAnnotations(pdfBytes, annotations, usePressure)
        } catch (err) {

          throw new Error(err.message||'Could not export your annotations. Your edits remain in the editor; please try again.')
        }
      }

      let blob = new Blob([outBytes], { type: 'application/pdf' })
      if (asImage) {
        const task = loadPdf({ data: new Uint8Array(outBytes) })
        try {
          const document = await task.promise, page = await document.getPage(1)
          const viewport = page.getViewport({ scale: 1 })
          const canvas = window.document.createElement('canvas'); canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height)
          await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport, background: 'rgba(0,0,0,0)' }).promise
          blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
          if (!blob) throw new Error('Could not export the image.')
        } finally { await task.destroy() }
      }
      const originalName = pdfData?.originalName || pdfData?.name || (exportImage ? 'image' : 'document')
      const baseName = originalName.replace(/\.[^.]+$/, '') || 'document'
      const filename = asImage ? `${baseName}-edited.png` : `${baseName}-${withoutAnnotations?'without-annotations':'annotated'}.pdf`
      if (format === 'demo-carryover' && demoCarryover) await demoCarryover(blob)
      else await downloadBlob(blob, filename)
    } catch (err) {

      setActionError(err.message || 'Failed to download PDF')
    } finally {
      setDownloading(false)
    }
  }

  const handleDelete = async () => {
    if (!await confirmation.ask('Move this document to Trash and close it? You can restore it from the library.', 'Move to Trash', { required: true })) return
    try {
      const response = await documentRequest(`/api/pdfs/${pdfId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Could not move this document to Trash.')
      onClose()
    } catch (err) {

      setActionError(err.message || 'Could not move this document to Trash.')
    }
  }

  const resizeSelected = factor => {
    const item=pathsRef.current.find(item=>item.id===selectedInsertId)
    if(!item || currentTool !== 'select')return
    if(item.tool==='image')resizeInsert(item.id,factor)
    else if(item.tool==='text'){pushHistory();handleFontDelta(item.id,factor>1?2:-2)}
  }
  const positionInsert = (item, point) => {
    if (pageBase?.page !== item.page) return
    const changes = moveInsert(item, insertSize(item), point, { x: 0, y: 0 }, pageBase)
    if (changes.x === item.x && changes.y === item.y) return
    pushHistory()
    updatePaths(previous => previous.map(value => value.id === item.id ? { ...value, ...changes } : value))
  }

  const alignInsert = (item, alignment) => {
    if (!pageBase) return
    const { width, height } = insertSize(item)
    const center = (pageBase.w - width) / 2
    const positions = {
      left: { x: 0, y: item.y },
      horizontal: { x: center, y: item.y },
      right: { x: pageBase.w - width, y: item.y },
      top: { x: item.x, y: 0 },
      vertical: { x: item.x, y: (pageBase.h - height) / 2 },
      bottom: { x: item.x, y: pageBase.h - height },
      page: { x: center, y: (pageBase.h - height) / 2 }
    }
    positionInsert(item, positions[alignment])
  }

  const nudgeSelected = (dx,dy) => {
    const item=pathsRef.current.find(item=>item.id===selectedInsertId)
    if(!item||!pageBase||currentTool!=='select')return
    positionInsert(item, { x: item.x + dx, y: item.y + dy })
  }
  const available = route => featureVisible(hiddenFeatures, route)
  const canOpenQuickActions=Boolean(token&&!shareToken&&!exportImage&&!isWhiteboard&&available('pdf-quick-actions')&&['tasks','calendar','workspace'].some(available))
  const openQuickActions=()=>{
    if(!canOpenQuickActions||loading||deletingPage||confirmation.pending||liveInk.accessRevoked||accessDenied||inserting||showLayout||showSettings||showSearch||showShare||document.querySelector('dialog[open]'))return false
    setQuickActionNotice('')
    setShowQuickActions(true)
  }
  useShortcuts('Visual editor', {
    'pdf-save': handleSave, 'pdf-download': handleDownload, undo, redo, 'redo-y': redo,
    'move-tool': () => {commitText();setCurrentTool('select')}, 'text-tool': () => setCurrentTool('text'),
    'pen-tool': () => {commitText();setCurrentTool('pen')}, 'highlight-tool': () => {commitText();setCurrentTool('highlighter')},
    'eraser-tool': () => {commitText();setCurrentTool('eraser')},
    insert: () => overlayRef.current?.closest('.pdf-editor')?.querySelector('.insert-trigger')?.click(),
    'previous-page': () => goToPage(pageNumber-1), 'next-page': () => goToPage(pageNumber+1),
    'zoom-in': handleZoomIn, 'zoom-out': handleZoomOut, fit: handleFitWidth, rotate: handleRotate,
    'delete-insert': () => { if(selectedInsertId && currentTool==='select'){handleDeleteText(selectedInsertId);setSelectedInsertId(null)} },
    'grow-insert': () => resizeSelected(1.1), 'shrink-insert': () => resizeSelected(.9),
    'nudge-left': () => nudgeSelected(-2,0), 'nudge-right': () => nudgeSelected(2,0), 'nudge-up': () => nudgeSelected(0,-2), 'nudge-down': () => nudgeSelected(0,2),
    'pdf-quick-actions': openQuickActions,
    'pdf-close': () => { if (showSettings) setShowSettings(false); else if(writingNoteId&&writingOnNote(selectedInsertId))setWritingNoteId(null); else handleClose() },
  }, !loading && !deletingPage && !confirmation.pending && !liveInk.accessRevoked && !accessDenied && !showQuickActions && !presenting)

  const handleStylusButton=(event,phase)=>{
    if(event.pointerType!=='pen')return
    let gesture=stylusGesture.current
    const block=()=>{event.preventDefault();event.stopPropagation()}
    if(phase==='down'&&!gesture)stylusButtonLatch.current=false
    const eraser=stylusEraser&&((event.buttons&32)!==0||event.button===5&&phase==='down')
    const barrel=(event.buttons&2)!==0||event.button===2&&phase==='down'
    const secondary=(event.buttons&4)!==0||event.button===1&&phase==='down'
    const mapped=eraser?stylusExtra.tip:barrel?stylusBarrel:secondary?stylusExtra.secondary:'none'
    const action=mapped==='none'?null:mapped
    const buttonPressed = event.button === (eraser ? 5 : barrel ? 2 : 1)
    if(phase==='end'){
      const latched=stylusButtonLatch.current;stylusButtonLatch.current=false
      if(!gesture&&latched){block();return}
      if(!gesture||gesture.id!==event.pointerId)return
      stylusGesture.current=null;isErasingRef.current=false;eraserLast.current=null
      if(viewerRef.current?.hasPointerCapture(event.pointerId))viewerRef.current.releasePointerCapture(event.pointerId)
      block();return
    }
    if(!action&&!gesture)stylusButtonLatch.current=false
    if(!gesture&&action&&stylusButtonLatch.current){block();return}
    if(!gesture&&(action==='undo'||action==='redo')&&!buttonPressed)return
    if(!gesture&&action){
      stylusButtonLatch.current=true
      if(isDrawingRef.current||isErasingRef.current)handlePointerUp(event)
      handleTextDragEnd();commitText()
      calculationDrag.current=null;setCalculationBox(null)
      gesture={id:event.pointerId,action,x:event.clientX,y:event.clientY,left:viewerRef.current?.scrollLeft||0,top:viewerRef.current?.scrollTop||0}
      stylusGesture.current=gesture
      viewerRef.current?.setPointerCapture?.(event.pointerId)
      eraserLast.current=null;erasedRef.current=false
      if(action==='undo')undo()
      if(action==='redo')redo()
      if(action==='previous')goToPage(pageNumber-1)
      if(action==='next')goToPage(pageNumber+1)
    }
    if(!gesture||gesture.id!==event.pointerId)return
    block()
    // Once the button is released, wait for lift-off before allowing ink again.
    if(!action){gesture.released=true;return}
    if(gesture.released)return
    if(gesture.action==='eraser'&&(event.pressure>0||(event.buttons&33)!==0))eraseAt(toLocal(event),{mode:stylusExtra.mode,size:stylusExtra.size,shape:stylusExtra.shape})
    if(gesture.action==='pan'&&viewerRef.current){
      viewerRef.current.scrollLeft=gesture.left+gesture.x-event.clientX
      viewerRef.current.scrollTop=gesture.top+gesture.y-event.clientY
    }
  }

  const setFingerInputMode=scroll=>{
    if(scroll)setPageLocked(false)
    handleTextDragEnd();commitText()
    if(!scroll&&!['pen','highlighter','eraser'].includes(currentTool))setCurrentTool('pen')
    setFingerScroll(scroll)
    savePDFFingerMode(scroll?'scroll':'draw')
  }

  const zoomAnchorAt = center => {
    const viewer = viewerRef.current
    if (!viewer) return null
    const selector = continuousView && !exportImage ? '.pdf-continuous-surface' : '.pdf-page-surface'
    let anchor = null, nearest = Infinity
    for (const surface of viewer.querySelectorAll(selector)) {
      const bounds = surface.getBoundingClientRect()
      if (!bounds.width || !bounds.height) continue
      const dx = Math.max(bounds.left - center.x, 0, center.x - bounds.right)
      const dy = Math.max(bounds.top - center.y, 0, center.y - bounds.bottom)
      const distance = Math.hypot(dx, dy)
      if (distance >= nearest) continue
      nearest = distance
      // Keep the anchor under the pointer even when it is outside the page.
      anchor = { surface, center, u: (center.x - bounds.left) / bounds.width, v: (center.y - bounds.top) / bounds.height }
      if (distance === 0) break
    }
    return anchor
  }
  const pinchHandlers={
    onPinchStart:center=>{
      const content=pinchContentRef.current
      if(!content||pageLocked)return
      const anchor=zoomAnchorAt(center)
      if(!anchor)return
      handleTextDragEnd();commitText()
      initialFitRef.current=true
      const contentBounds=content.getBoundingClientRect()
      pinchZoomRef.current={...anchor,scale,startCenter:center,nextScale:scale}
      content.style.transformOrigin=`${center.x-contentBounds.left}px ${center.y-contentBounds.top}px`;content.style.willChange='transform'
    },
    onPinchMove:(ratio,center)=>{
      const gesture=pinchZoomRef.current,content=pinchContentRef.current
      if(!gesture||!content||!Number.isFinite(ratio))return
      gesture.nextScale=clampZoom(gesture.scale*ratio);gesture.center=center
      content.style.transform=`translate(${center.x-gesture.startCenter.x}px,${center.y-gesture.startCenter.y}px) scale(${gesture.nextScale/gesture.scale})`
    },
    onPinchEnd:canceled=>{
      const gesture=pinchZoomRef.current;pinchZoomRef.current=null
      if(!gesture||canceled){clearPinchPreview();return}
      const anchor={surface:gesture.surface,u:gesture.u,v:gesture.v,center:gesture.center}
      if(Math.abs(gesture.nextScale-scale)<.001){clearPinchPreview();anchorPinch(anchor);return}
      pendingPinchAnchor.current=anchor;setScale(gesture.nextScale)
    },
  }
  const readPinch=useRef(pinchHandlers)
  readPinch.current=pinchHandlers
  useEffect(()=>{
    const viewer=viewerRef.current
    if(!viewer||loading||pageLocked)return
    let gesture=null,wheelTimer
    const finish=canceled=>{
      clearTimeout(wheelTimer)
      if(!gesture)return
      gesture=null
      readPinch.current.onPinchEnd(canceled)
    }
    const touch=event=>{
      if(currentTool!=='read')return
      if(event.touches.length!==2){
        if(gesture?.type==='touch')finish(event.touches.length>2)
        return
      }
      if(!event.cancelable)return
      const a=event.touches[0],b=event.touches[1]
      const distance=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
      if(distance<4)return
      const center={x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}
      event.preventDefault()
      if(gesture?.type!=='touch'){
        finish(true)
        gesture={type:'touch',distance}
        readPinch.current.onPinchStart(center)
      }
      readPinch.current.onPinchMove(distance/gesture.distance,center)
    }
    const endTouch=()=>{if(gesture?.type==='touch')finish(false)}
    const cancelTouch=()=>{if(gesture?.type==='touch')finish(true)}
    const wheel=event=>{
      if(!(event.ctrlKey||event.metaKey)||!event.cancelable||gesture?.type==='touch')return
      event.preventDefault()
      const center={x:event.clientX,y:event.clientY}
      if(!gesture){gesture={type:'wheel',ratio:1};readPinch.current.onPinchStart(center)}
      const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?viewer.clientHeight:1)
      gesture.ratio=Math.max(.0625,Math.min(16,gesture.ratio*Math.exp(-delta*.01)))
      readPinch.current.onPinchMove(gesture.ratio,center)
      clearTimeout(wheelTimer)
      wheelTimer=setTimeout(()=>finish(false),120)
    }
    viewer.addEventListener('touchstart',touch,{passive:false})
    viewer.addEventListener('touchmove',touch,{passive:false})
    viewer.addEventListener('touchend',endTouch)
    viewer.addEventListener('touchcancel',cancelTouch)
    viewer.addEventListener('wheel',wheel,{passive:false})
    return ()=>{
      finish(true)
      viewer.removeEventListener('touchstart',touch)
      viewer.removeEventListener('touchmove',touch)
      viewer.removeEventListener('touchend',endTouch)
      viewer.removeEventListener('touchcancel',cancelTouch)
      viewer.removeEventListener('wheel',wheel)
    }
  },[currentTool,loading,pdfId,pageNumber,continuousView,pageLocked,freeZoom])

  const {handlers:touchInput,activity:inputActivity}=usePDFTouchInput({
    pageLocked,
    ...pinchHandlers,
    viewer:viewerRef,overlay:overlayRef,tool:currentTool,scrollWithFinger:fingerScroll,scrollSettings,resetKey:`${pdfId}:${pageNumber}:${currentTool}:${focusMode}:${loading}`,
    canDrawTouch:event=>overlayRef.current?.contains(event.target)&&['pen','highlighter','eraser','calculate','function','graph','number-line','snippet','arrow-copy','arrow-paste','ruler'].includes(currentTool),
    onDrawEnd:handlePointerUp,
    beginTouchAnnotation:id=>{
      commitText()
      touchAnnotationSnapshot.current={id,paths:pathsRef.current,undo:[...undoStack.current],redo:[...redoStack.current]}
    },
    endTouchAnnotation:id=>{if(touchAnnotationSnapshot.current?.id===id)touchAnnotationSnapshot.current=null},
    resetAnnotation:({rollbackTouch=false}={})=>{
      stylusGesture.current=null
      annotationPointerRef.current=null;stopInkPreview()
      isDrawingRef.current=false;isErasingRef.current=false;eraserLast.current=null
      const erased=eraserGestureSnapshot.current;eraserGestureSnapshot.current=null
      if(erased&&!rollbackTouch){updatePaths(erased.paths);undoStack.current=erased.undo;redoStack.current=erased.redo;bumpHistory()}
      currentPathRef.current=[]
      calculationDrag.current=null;setCalculationBox(null)
      if(dragRef.current)handleTextDragEnd(true)
      const snapshot=touchAnnotationSnapshot.current
      if(rollbackTouch&&snapshot){
        activate(null);editSnapshotRef.current=null
        if(pathsRef.current!==snapshot.paths)updatePaths(snapshot.paths)
        undoStack.current=snapshot.undo;redoStack.current=snapshot.redo;bumpHistory()
      }
      touchAnnotationSnapshot.current=null
    }
  })

  const liveAssistantEditor=useRef(null)
  liveAssistantEditor.current={
    close:handleClose,
    leave,
    snapshot:()=>{
      if(loading||exportImage||deletingPageRef.current||insertingRef.current||existingRuns.loading||existingRuns.page!==pageNumber)return null
      const edited=new Set(pathsRef.current.filter(item=>item.page===pageNumber&&item.sourceText).map(item=>item.sourceText.key))
      const candidates=[...pathsRef.current.filter(item=>item.page===pageNumber&&item.tool==='text').map(item=>({id:`annotation:${item.id}`,text:item.text||''})),...existingRuns.items.filter(run=>!edited.has(run.key)).map(run=>({id:`source:${run.key}`,text:run.text}))]
      let size=0;const texts=[]
      for(const item of candidates){if(texts.length>=180||size+item.text.length>40000)break;size+=item.text.length;texts.push(item)}
      return {kind:'pdf',page:pageNumber,pageCount:numPages,texts,version:`${revisionRef.current}:${textLoadGeneration.current}`}
    },
    apply:actions=>{
      if(deletingPageRef.current||insertingRef.current||!pageBase||pageBase.page!==pageNumber)throw new Error('The editor is busy. Try again after the current operation.')
      let next=[...pathsRef.current],target=null,changed=false
      for(const action of actions){
        if(action.type==='replace_text'){
          if(action.id.startsWith('annotation:')){
            const id=action.id.slice(11),item=next.find(item=>item.id===id&&item.page===pageNumber&&item.tool==='text')
            if(!item)throw new Error('The requested text is no longer available.')
            next=next.map(item=>item.id===id?{...item,text:action.text}:item)
          }else{
            const source=existingRuns.items.find(run=>`source:${run.key}`===action.id)
            if(!source||next.some(item=>item.page===pageNumber&&item.sourceText?.key===source.key))throw new Error('The original text has already changed.')
            next.push({...makeSourceReplacement(source,pageNumber,uid()),text:action.text})
          }
          changed=true
        }else if(action.type==='add_text'){
          if(action.page!==pageNumber||action.x>=pageBase.w||action.y>=pageBase.h)throw new Error('The proposed text position is outside the active page.')
          next.push({id:uid(),tool:'text',page:pageNumber,x:action.x,y:action.y,text:action.text,fontSize:action.fontSize,color:action.color});changed=true
        }else if(action.type==='go_to_page')target=action.page
        else throw new Error('Unsupported editor operation.')
      }
      activate(null);editSnapshotRef.current=null
      if(changed){pushHistory();updatePaths(next)}
      if(target)goToPage(target)
    }
  }
  useEffect(()=>demoRequest ? undefined : registerEditor(pdfId,{snapshot:()=>liveAssistantEditor.current.snapshot(),apply:actions=>liveAssistantEditor.current.apply(actions),close:()=>liveAssistantEditor.current.close(),leave:destination=>liveAssistantEditor.current.leave(destination)}),[pdfId,demoRequest])

  const pageIndex=useMemo(()=>{const index=new Map();for(const item of drawingPaths){const number=item.page||1;if(!index.has(number))index.set(number,[]);index.get(number).push(item)}return index},[drawingPaths])
  const previousPreviewPages=useRef(new Map())
  const previewPageIndex=useMemo(()=>{
    const index=new Map()
    for(const item of displayAnnotations){
      const page=item.page||1
      if(!index.has(page))index.set(page,[])
      index.get(page).push(item)
    }
    for(const [page,items] of index){
      const previous=previousPreviewPages.current.get(page)
      if(previous?.length===items.length&&items.every((item,i)=>item===previous[i]))index.set(page,previous)
    }
    previousPreviewPages.current=index
    return index
  },[displayAnnotations])

  const prepareCleanup=async(scope,signal)=>{
    if(loading||exportImage||deletingPageRef.current||insertingRef.current)throw new Error('Wait for the PDF to finish its current operation.')
    commitText();activate(null)
    const revision=revisionRef.current,file=pdfFile,annotations=pathsRef.current
    const snapshot=await preparePdfCleanup({file,annotations,page:pageNumber,count:numPages,scope,signal})
    if(revisionRef.current!==revision)throw new Error('The PDF changed while text was being read. Prepare cleanup again.')
    return {...snapshot,revision,file}
  }
  const applyCleanup=(snapshot,replacements)=>{
    if(deletingPageRef.current||insertingRef.current||snapshot.file!==pdfFile||snapshot.revision!==revisionRef.current)throw new Error('The PDF changed after this cleanup was prepared. Prepare it again before applying.')
    const known=new Set(snapshot.texts.map(item=>item.id))
    if(replacements.some(item=>!known.has(item.id)))throw new Error('Cleanup contains an unknown text region. Prepare it again.')
    const next=cleanupAnnotations(snapshot,replacements,pathsRef.current)
    activate(null);editSnapshotRef.current=null;pushHistory();updatePaths(next)
  }

  const copyAllText=async()=>{
    if(copyAllLock.current||!pdfFile)return
    copyAllLock.current=true;setCopyAllBusy(true)
    const generation=++copyAllGeneration.current,annotations=pathsRef.current
    let task,text=''
    setCopyAllStatus('Reading all PDF pages…');setCopyAllFallback('')
    try{
      task=loadPdf({data:new Uint8Array(await pdfFile.arrayBuffer())})
      const pdf=await task.promise,fragments=[]
      let characters=0,missing=0
      for(let number=1;number<=pdf.numPages;number++){
        if(generation!==copyAllGeneration.current)return
        const page=await pdf.getPage(number),content=await pdfSelectionContent(page,annotations.filter(item=>(item.page||1)===number)),viewport=page.getViewport({scale:1})
        let pageText=false
        for(const item of content.items){
          if(typeof item.str!=='string'||!item.transform)continue
          pageText||=!!item.str.trim();characters+=item.str.length
          if(characters>2000000)throw new Error('This PDF exceeds the two-million-character clipboard limit. Copy a smaller selection instead.')
          fragments.push({...copyRun(item,viewport,number,content.styles),text:item.str})
        }
        if(!pageText)missing++
        if(number===1||number%5===0)setCopyAllStatus(`Reading page ${number} of ${pdf.numPages}…`)
      }
      text=paragraphText(fragments,{joinLines:copyParagraphs})
      if(!text)throw new Error('This PDF has no extractable text. Scanned pages and outlined text need OCR before copying.')
      if(generation!==copyAllGeneration.current)return
      try{
        if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable')
        await navigator.clipboard.writeText(text)
        if(generation===copyAllGeneration.current)setCopyAllStatus(`All extractable text copied from ${pdf.numPages} ${pdf.numPages===1?'page':'pages'}.${missing?` ${missing} ${missing===1?'page had':'pages had'} no readable text and may need OCR.`:''}`)
      }catch{
        if(generation===copyAllGeneration.current){setCopyAllFallback(text);setCopyAllStatus('Clipboard access was blocked. The complete text is selected below; press Ctrl+C to copy.')}
      }
    }catch(error){if(generation===copyAllGeneration.current)setCopyAllStatus(error.message||'Could not copy PDF text.')}
    finally{try{await task?.destroy()}catch{}finally{copyAllLock.current=false;if(generation===copyAllGeneration.current)setCopyAllBusy(false)}}
  }

  const revokeCollaborator=async member=>{
    let credential=token
    if(!credential){try{credential=localStorage.getItem('sessionId')}catch{}}
    if(!credential)throw new Error('Sign in as the document owner to revoke access.')
    const response=await fetch(`/api/pdfs/${pdfId}/collaborators/${member.peer}`,{method:'DELETE',headers:{Authorization:`Bearer ${credential}`},cache:'no-store'})
    if(!response.ok){const error=await response.json().catch(()=>({}));throw new Error(error.message||'Could not revoke access.')}
  }
  const manageDocumentAdmins=async(data)=>{
    const credential=token||shareCredential
    if(!credential)throw new Error('Sign in as the owner to manage document admins.')
    const response=await fetch(`/api/pdfs/${pdfId}/document-admins`,{method:data?'PUT':'GET',cache:'no-store',headers:{Authorization:`Bearer ${credential}`,...(data&&{'Content-Type':'application/json'})},...(data&&{body:JSON.stringify(data)})})
    const result=await response.json().catch(()=>({}))
    if(!response.ok)throw new Error(result.message||'Could not manage document admins.')
    return result
  }

  const collaborationBox=useMemo(()=>{
    if(currentTool==='arrow-paste'&&arrowDraft.detection&&snippet&&pageBase){
      const ratio=Math.min(1,pageBase.w/snippet.width,pageBase.h/snippet.height)
      const width=snippet.width*ratio,height=snippet.height*ratio,tip=arrowDraft.detection.tip
      return {x:Math.max(0,Math.min(pageBase.w-width,tip.x-width/2)),y:Math.max(0,Math.min(pageBase.h-height,tip.y-height/2)),width,height}
    }
    return ['calculate','function','graph','number-line','snippet','arrow-copy'].includes(currentTool)?calculationBox:null
  },[currentTool,arrowDraft.detection,snippet,pageBase,calculationBox])

  const ready = !!pageBase && pageBase.page === pageNumber
  useEffect(() => {
    if (!focusPin) { focusedPin.current = null; return }
    if (focusedPin.current === focusPin || loading || !pdfData || !numPages) return
    const note = isWhiteboard && drawingPaths.find(item => item.id === focusPin && item.stickyNote)
    if (!note) {
      focusedPin.current = focusPin
      setActionError('This sticky note is no longer on the whiteboard.')
      return
    }
    if (bookView) { setBookView(false); return }
    const target = note.page || 1
    if (target < 1 || target > numPages) {
      focusedPin.current = focusPin
      setActionError('The section containing this sticky note is unavailable.')
      return
    }
    if (pageNumber !== target) { goToPage(target); return }
    if (!ready) return
    const frame = requestAnimationFrame(() => {
      const node = viewerRef.current?.querySelector('[data-pdf-annotation-id="' + focusPin + '"]')
      if (!node) return
      focusedPin.current = focusPin
      setActionError(null)
      setCurrentTool('select')
      setSelectedInsertId(note.id)
      node.scrollIntoView({ block: 'center', inline: 'center' })
    })
    return () => cancelAnimationFrame(frame)
  }, [focusPin, loading, pdfData, numPages, drawingPaths, isWhiteboard, bookView, pageNumber, ready])

  const openedSourcePage = useRef(null)
  useEffect(() => {
    if (!focusPage) { openedSourcePage.current = null; return }
    if (openedSourcePage.current === focusPage || loading || !numPages) return
    if (focusPage > numPages) {
      openedSourcePage.current = focusPage
      setActionError('The linked PDF page is no longer available.')
      return
    }
    if (bookView) { setBookView(false); return }
    if (pageNumber !== focusPage) { goToPage(focusPage); return }
    if (!ready) return
    const frame = requestAnimationFrame(() => {
      const viewer = viewerRef.current
      const page = viewer?.querySelector('[data-continuous-page="' + focusPage + '"]')
      if (page) page.scrollIntoView({ block: 'start' })
      else viewer?.scrollTo({ top: 0, left: 0 })
      openedSourcePage.current = focusPage
    })
    return () => cancelAnimationFrame(frame)
  }, [focusPage, loading, numPages, bookView, pageNumber, ready])

  const captureStop = () => {
    const viewer = viewerRef.current
    if (!viewer || !ready || bookView || pinchZoomRef.current || presentationTarget) return null
    const bounds = viewer.getBoundingClientRect()
    const x = bounds.left + viewer.clientWidth / 2
    const y = bounds.top + viewer.clientHeight / 2
    let closest
    for (const surface of viewer.querySelectorAll('.pdf-page-surface[data-presence-page]')) {
      const rect = surface.getBoundingClientRect()
      if (!rect.width || !rect.height) continue
      const distance = Math.hypot(Math.max(rect.left - x, 0, x - rect.right), Math.max(rect.top - y, 0, y - rect.bottom))
      if (!closest || distance < closest.distance) closest = { surface, rect, distance }
    }
    if (!closest) return null
    const { surface, rect } = closest
    const unit = value => Math.max(0, Math.min(1, value))
    return {
      page: Number(surface.dataset.presencePage), rotation, zoom: scale,
      u: unit((x - rect.left) / rect.width), v: unit((y - rect.top) / rect.height),
    }
  }

  const visitStop = stop => {
    if (!numPages || stop.page > numPages || deletingPageRef.current || insertingRef.current) return false
    handleTextDragEnd()
    commitText()
    setSelectedInsertId(null)
    setCurrentTool('read')
    setPageLocked(false)
    setBookView(false)
    whiteboardScrollTarget.current = null
    setPageNumber(stop.page)
    setRotation(stop.rotation)
    setScale(stop.zoom)
    setPresentationTarget({ ...stop })
  }

  useLayoutEffect(() => {
    if (!presentationTarget || bookView) return
    const deadline = performance.now() + 4000
    let frame
    const align = () => {
      const viewer = viewerRef.current
      const surface = viewer?.querySelector('.pdf-page-surface[data-presence-page="' + presentationTarget.page + '"]')
      if (surface && ready) {
        const rect = viewer.getBoundingClientRect()
        anchorPinch({ surface, u: presentationTarget.u, v: presentationTarget.v,
          center: { x: rect.left + viewer.clientWidth / 2, y: rect.top + viewer.clientHeight / 2 } })
        setPresentationTarget(null)
      } else if (performance.now() < deadline) frame = requestAnimationFrame(align)
      else {
        setPresentationTarget(null)
        setActionError(readingCheckpoints ? 'Could not restore the reading position. Try again once the page loads.' : 'This presentation stop could not be positioned. Try again once the section loads.')
      }
    }
    frame = requestAnimationFrame(align)
    return () => cancelAnimationFrame(frame)
  }, [presentationTarget, ready, bookView, scale, rotation, continuousView])

  useEffect(() => {
    if (!savedViewUrl || accessDenied || liveInk.accessRevoked) {
      setShowStops(false)
      setPresenting(false)
      setPresentationTarget(null)
    }
  }, [savedViewUrl, accessDenied, liveInk.accessRevoked])

  if (loading) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex items-center justify-center z-50">
        <LoadingSkeleton label="Loading document…" layout="page" />
      </div>
    )
  }

  const quarterTurn = rotation % 180 !== 0
  const renderW = ready ? (quarterTurn ? pageBase.h : pageBase.w) * scale : 0
  const renderH = ready ? (quarterTurn ? pageBase.w : pageBase.h) * scale : 0
  const cursor =
    currentTool === 'text'||currentTool==='read' ? 'text' : currentTool === 'eraser' ? 'cell' : 'crosshair'
  const pageItems=pageIndex.get(pageNumber)||EMPTY_PAGE_ITEMS

  const thumbnailPdf = paintedFile === pdfFile && loadedPdf?.file === pdfFile && loadedPdf?.continuousView === continuousView
    ? loadedPdf.pdf
    : null
  const activePageView = (
            <div
              className={`relative shrink-0 ${continuousView&&!exportImage?'pdf-editor-active-page':'pdf-page-surface'}`}
              data-presence-page={continuousView&&!exportImage?undefined:pageNumber}
              data-presence-rotation={rotation}
              style={ready ? { width: renderW, height: renderH } : undefined}
            >
              {(!continuousView||exportImage)&&<Document
                options={PDF_OPTIONS}
                file={pdfFile}
                onLoadSuccess={onDocumentLoadSuccess}
                onLoadError={onDocumentLoadError}
                loading={<LoadingSkeleton label="Loading document…" layout="page" />}
                error={<div className="text-red-400">Could not render this document</div>}
                className="shadow-2xl"
              >
                <Page
                  pageNumber={pageNumber}
                  scale={scale}
                  rotate={((pageBase?.page === pageNumber ? pageBase.rotation : 0) + rotation) % 360}
                  renderTextLayer={false}
                  renderAnnotationLayer={false}
                  onLoadSuccess={onPageLoadSuccess}
                  onRenderSuccess={onMainPageRendered}
                  loading={<LoadingSkeleton label="Loading page…" layout="page" />}
                  error={<div className="text-red-400">Failed to load page</div>}
                  className="bg-white"
                />
              </Document>}

              {!continuousView&&currentTool==='read'&&selectablePage.current?.pageNumber===pageNumber&&<PDFSelectableLayer page={selectablePage.current} scale={scale} rotation={rotation} annotations={pageItems}/>}

              {/* Annotation overlay: laid out in unrotated page space, then rotated to match the page */}
              {ready && (
                <div
                  ref={overlayRef}
                  data-pdf-annotation-overlay
                  style={{
                    position: 'absolute',
                    left: (renderW - pageBase.w * scale) / 2,
                    top: (renderH - pageBase.h * scale) / 2,
                    width: pageBase.w * scale,
                    height: pageBase.h * scale,
                    transform: `rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                    cursor,
                    zIndex: 10,
                    pointerEvents:currentTool==='read'?'none':undefined,
                    touchAction:currentTool==='read'?'auto':'none',
                    userSelect:currentTool==='read'?'text':'none'
                  }}
                  onMouseDown={(e) => {if(currentTool!=='read')e.preventDefault()}}
                  onDragStart={e => {if(currentTool!=='read')e.preventDefault()}}
                  onPointerDownCapture={e => {
                    // Own mouse region selection before any annotation child can
                    // intercept the press or start the browser's native drag.
                    if(e.pointerType==='mouse'&&e.button===0&&['graph','calculate','function','number-line','snippet','arrow-copy','arrow-paste','ruler'].includes(currentTool)){
                      handlePointerDown(e)
                      e.stopPropagation()
                    }
                  }}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  onLostPointerCapture={e => {
                    if (currentTool === 'ruler' && annotationPointerRef.current === e.pointerId) {
                      annotationPointerRef.current = null
                      isDrawingRef.current = false
                      currentPathRef.current = []
                      stopInkPreview()
                      setRulerGuide(null)
                    }
                    if(calculationDrag.current?.pointerId!==e.pointerId)return
                    calculationDrag.current=null
                    annotationPointerRef.current=null
                    setCalculationBox(null)
                  }}
                  onPointerLeave={()=>{if(eraserCursorRef.current)eraserCursorRef.current.style.display='none'}}
                >
                  {pageItems.filter(item=>item.sourceText).map(item=><div key={`cover-${item.id}`} aria-hidden style={{position:'absolute',left:item.sourceText.x*scale,top:item.sourceText.y*scale,width:item.sourceText.width*scale,height:item.sourceText.height*scale,background:item.sourceText.background||'#fff',pointerEvents:'none'}}/>)}
                  {currentTool==='text'&&existingRuns.page===pageNumber&&existingRuns.items.filter(run=>!pageItems.some(item=>item.sourceText?.key===run.key)).map(run=><div key={`source-${run.key}`} aria-hidden style={{position:'absolute',left:run.x*scale,top:run.y*scale,width:run.width*scale,height:run.height*scale,borderBottom:'1px dotted #718ea855',pointerEvents:'none'}}/>)}
                  <PDFInkLayer items={pageItems} width={pageBase.w} height={pageBase.h} scale={scale} usePressure={usePressure}/>
                  {pageRemoteInk.length>0&&<PDFInkLayer items={pageRemoteInk} width={pageBase.w} height={pageBase.h} scale={scale} usePressure={usePressure}/>}
                  <PDFLiveInk ref={liveInkRef} width={pageBase.w} height={pageBase.h} scale={scale}/>
                  {currentTool === 'select' && insertGuides?.page === pageNumber && <div className="pdf-insert-guides" aria-hidden="true">
                    {insertGuides.x !== null && <span className="pdf-insert-guide-x" style={{ left: insertGuides.x * scale }}/>}
                    {insertGuides.y !== null && <span className="pdf-insert-guide-y" style={{ top: insertGuides.y * scale }}/>}
                  </div>}
                  {currentTool === 'ruler' && rulerGuide?.page === pageNumber && isDrawingRef.current &&
                    <span className="pdf-ruler-measurement" style={{
                      left: Math.max(0, Math.min(pageBase.w * scale - 64, rulerGuide.end.x * scale + 8)),
                      top: Math.max(0, Math.min(pageBase.h * scale - 24, rulerGuide.end.y * scale + 8))
                    }}>{Math.hypot(rulerGuide.end.x - rulerGuide.start.x, rulerGuide.end.y - rulerGuide.start.y).toFixed(1)} pt</span>}
                  {currentTool==='select'&&<PDFDottedLineHandles items={pageItems} width={pageBase.w} height={pageBase.h} scale={scale} onStart={()=>{pushHistory();setLineSuggestion(null)}} onChange={replacements=>{const byId=new Map(replacements.map(item=>[item.id,item]));updatePaths(previous=>previous.map(item=>byId.get(item.id)||item))}} onCancel={originals=>{const byId=new Map(originals.map(item=>[item.id,item]));updatePaths(previous=>previous.map(item=>byId.get(item.id)||item))}}/>}
                  <svg
                    viewBox={`0 0 ${pageBase.w} ${pageBase.h}`}
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
                  >
                    {currentTool==='eraser'&&<rect ref={eraserCursorRef} width={eraserSize} height={eraserSize} rx={eraserShape==='round'?eraserSize/2:0} fill="#8fa5b918" stroke="#526c83" strokeWidth={1.3/scale} style={{display:'none'}}/>}
                    {currentTool==='arrow-paste'&&<g>
                      {arrowDraft.strokes.map((stroke,index)=><polyline key={index} points={stroke.map(point=>`${point.x},${point.y}`).join(' ')} fill="none" stroke="#739fc5" strokeWidth={2/scale} strokeLinecap="round" strokeLinejoin="round"/>)}
                      {arrowDraft.detection&&snippet&&(()=>{
                        const ratio=Math.min(1,pageBase.w/snippet.width,pageBase.h/snippet.height)
                        const width=snippet.width*ratio,height=snippet.height*ratio,tip=arrowDraft.detection.tip
                        const x=Math.max(0,Math.min(pageBase.w-width,tip.x-width/2)),y=Math.max(0,Math.min(pageBase.h-height,tip.y-height/2))
                        return <g><image href={snippet.dataUrl} x={x} y={y} width={width} height={height} opacity=".5"/><rect x={x} y={y} width={width} height={height} fill="none" stroke="#739fc5" strokeWidth={1.5/scale} strokeDasharray={`${5/scale} ${4/scale}`}/><circle cx={tip.x} cy={tip.y} r={7/scale} fill="#739fc544" stroke="#739fc5" strokeWidth={2/scale}/></g>
                      })()}
                    </g>}
                    {(currentTool==='calculate'||currentTool==='function'||currentTool==='graph'||currentTool==='number-line'||currentTool==='snippet'||currentTool==='arrow-copy')&&calculationBox&&<rect x={calculationBox.x} y={calculationBox.y} width={calculationBox.width} height={calculationBox.height} fill="#8fa5b933" stroke="#8fa5b9" strokeWidth={1.5/scale} strokeDasharray={`${4/scale} ${3/scale}`}/>}

                  </svg>

                  {pageItems.filter(i => i.tool === 'image').map(item => (
                    <div key={item.id} data-pdf-annotation-id={item.id} data-pdf-annotation-kind="image" style={{ position: 'absolute', left: item.x * scale, top: item.y * scale, width: item.width * scale, height: item.height * scale, transform:item.rotation?`rotate(${item.rotation}deg)`:undefined, pointerEvents: currentTool === 'select' ? 'auto' : 'none', outline: currentTool === 'select' && selectedInsertId === item.id ? '2px solid #8fa5b9' : undefined, touchAction: 'none', cursor: currentTool === 'select' ? 'move' : 'pointer', zIndex: selectedInsertId === item.id ? 25 : 15 }}
                      onPointerDown={e => {
                        e.stopPropagation(); e.preventDefault()
                        if (currentTool === 'eraser') { handleDeleteText(item.id); return }
                        if (e.pointerType === 'mouse' && e.button !== 0) return
                        setSelectedInsertId(item.id)
                        e.currentTarget.setPointerCapture(e.pointerId)
                        handleTextDragStart(e, item)
                      }}
                      onPointerMove={handleTextDragMove}
                      onPointerUp={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); handleTextDragEnd() }}
                      onPointerCancel={() => handleTextDragEnd(true)}
                      onLostPointerCapture={() => handleTextDragEnd()}>
                      <img src={item.dataUrl} alt={item.label || 'Inserted image'} draggable={false} style={{ width: '100%', height: '100%', display: 'block' }} />
                      {currentTool === 'select' && selectedInsertId === item.id && <InsertHandles item={item} onStart={handleResizeStart} onMove={handleTextDragMove} onEnd={handleTextDragEnd} onRotate={rotateInsert} />}
                      {currentTool === 'select' && selectedInsertId === item.id && <div className="pdf-insert-controls" onPointerDown={e => e.stopPropagation()}>
                        <select aria-label="Align insert to page" value="" onChange={event => alignInsert(item, event.target.value)}>
                          <option value="" disabled>Align</option>
                          <option value="left">Left edge</option>
                          <option value="horizontal">Center horizontally</option>
                          <option value="right">Right edge</option>
                          <option value="top">Top edge</option>
                          <option value="vertical">Center vertically</option>
                          <option value="bottom">Bottom edge</option>
                          <option value="page">Center on page</option>
                        </select>
                        <button aria-label="Shrink insert" title="Shrink insert" onClick={() => resizeInsert(item.id, 0.8)}><Minus size={16} /></button>
                        <button aria-label="Enlarge insert" title="Enlarge insert" onClick={() => resizeInsert(item.id, 1.25)}><Plus size={16} /></button>
                        <button aria-label="Delete insert" title="Delete insert" onClick={() => handleDeleteText(item.id)}><Trash2 size={16} /></button>
                      </div>}
                    </div>
                  ))}

                  {pageItems.filter(i => i.tool === 'text').map((item) => (
                    <TextAnnotation
                      key={item.id}
                      item={item}
                      scale={scale}
                      isActive={activeTextId === item.id}
                      tool={currentTool}
                      textareaRef={textareaRef}
                      onClick={handleTextClick}
                      onChange={handleTextChange}
                      onCommit={commitText}
                      onDelete={handleDeleteText}
                      onFontDelta={handleFontDelta}
                      onColorChange={handleAnnotationColorChange}
                      onNoteColorChange={handleNoteColorChange}
                      onRotate={rotateInsert}
                      writing={writingOnNote(item.id)}
                      onToggleInk={toggleNoteInk}
                      onStroke={changeNoteInk}
                      onRemoveStroke={changeNoteInk}
                      onDragStart={handleTextDragStart}
                      onDragMove={handleTextDragMove}
                      onDragEnd={handleTextDragEnd}
                      onResizeStart={handleResizeStart}
                      selected={selectedInsertId === item.id}
                      onSelect={setSelectedInsertId}
                      onCreateTask={isWhiteboard && (token || shareCredential) && !accessDenied && !liveInk.accessRevoked && available('tasks') ? note => {
                        commitText()
                        setTaskNote(pathsRef.current.find(item => item.id === note.id) || note)
                      } : undefined}
                      onSave={handleSave}
                      onDownload={handleDownload}
                    />
                  ))}
                </div>
              )}
            </div>
  )

  return (
    <div ref={editorRootRef} style={isWhiteboard?whiteboardAppearanceStyle(boardAppearance,scale):undefined} data-hidden-editor={Object.keys(editorVisibility).filter(key=>!editorVisibility[key]).join(' ')} className={cn("pdf-editor fixed inset-0 bg-slate-950 flex flex-col z-50",focusMode&&"pdf-focus-mode",focusMode&&(showGraph||showNumberLine||showCalculator||showCleanup)&&"pdf-docked-tools",zenMode&&"pdf-zen-mode",isWhiteboard&&"pdf-whiteboard",presenting&&"is-presenting-board","pdf-touch-tracked",fingerScroll&&"pdf-finger-scroll",currentTool==='read'&&'pdf-reading-mode')} role="region" aria-label="Visual document editor" aria-busy={deletingPage} onPointerDownCapture={e => { if (deletingPage && !e.target.closest('.document-access-notice')) { e.preventDefault(); e.stopPropagation() } }} onKeyDownCapture={e => { if (deletingPage && !e.target.closest('.document-access-notice')) { e.preventDefault(); e.stopPropagation() } }}>
      {deletingPage && <div className="inline-operation-status" role="status"><Loader2 className="animate-spin" size={17} />{copyingClean ? 'Saving new PDF…' : 'Updating pages…'}</div>}
      {taskNote && <BoardPinTask token={token || shareCredential} kind="whiteboard" boardId={pdfId} note={taskNote}
        beforeSave={saveAnnotations} onClose={() => setTaskNote(null)}
        onCreated={task => { onTaskCreated?.(task); setPinTaskId(task._id) }}/>}
      {pinTaskId && <div className="inline-operation-status" role="status">Task created.
        <a className="underline" href={'#/tasks/' + pinTaskId} target="_blank" rel="noopener noreferrer">Open task</a>
        <button type="button" aria-label="Dismiss task notice" onClick={() => setPinTaskId(null)}><X size={16}/></button>
      </div>}
      {showStops && savedViewUrl && !accessDenied && !liveInk.accessRevoked && <BoardPresentation
        checkpoints={readingCheckpoints} captureDisabled={bookView} stops={savedViews.stops} loading={savedViews.loading} loadError={savedViews.error} onReload={savedViews.reload}
        onChange={token && !shareToken ? savedViews.save : undefined} capture={captureStop} visit={visitStop}
        disabled={!numPages || deletingPage || inserting || !!presentationTarget}
        onPresent={setPresenting} onClose={() => setShowStops(false)}/>}
      <InlineConfirmation {...confirmation} />
      {quickActionNotice&&<div className="inline-operation-status" role="status">{quickActionNotice}</div>}
      {canOpenQuickActions&&showQuickActions&&<PDFQuickActions hiddenFeatures={hiddenFeatures} token={token} onSaved={setQuickActionNotice} onTaskCreated={onTaskCreated} onClose={()=>setShowQuickActions(false)}/>}
      <PDFCollaborationPresence editRevision={revisionRef.current} root={editorRootRef} enabled={liveEnabled} participants={liveInk.participants} publish={liveInk.publishPresence} activity={()=>stylusGesture.current?.action==='eraser'?{tool:'eraser',eraserSize:stylusExtra.size,eraserShape:stylusExtra.shape,transform:null}:{tool:currentTool,eraserSize,eraserShape,transform:dragRef.current?(dragRef.current.corner?'resize':'move'):null}} tool={currentTool} selectedId={selectedInsertId} activeTextId={activeTextId} eraserSize={eraserSize} eraserShape={eraserShape} scale={scale} box={collaborationBox} page={pageNumber} pageBase={pageBase}/>
      {showStylusStudio&&<PDFStylusSettings barrel={stylusBarrel} onBarrel={setStylusBarrel} tip={stylusEraser?stylusExtra.tip:'none'} onTip={tip=>{setStylusEraser(tip!=='none');setStylusExtra(previous=>({...previous,tip}))}} extra={stylusExtra} onExtra={setStylusExtra} onReset={()=>{setStylusBarrel('eraser');setStylusEraser(true);setStylusExtra({secondary:'none',tip:'eraser',mode:'precision',size:20,shape:'round'})}} onClose={()=>setShowStylusStudio(false)}/>}

      {zenMode&&<button type="button" className="pdf-zen-exit" aria-label="Exit Zen mode" title="Exit Zen mode (Escape)" onClick={()=>setZenMode(false)}><X size={18}/><span>Exit Zen</span></button>}
      <PDFEditorVisibility onZen={()=>{handleTextDragEnd();commitText();setShowLayout(false);setShowSearch(false);setZenMode(true);viewerRef.current?.focus({preventScroll:true})}} value={editorVisibility} open={showLayout} onOpen={()=>setShowLayout(true)} onClose={()=>setShowLayout(false)} onChange={(key,visible)=>setEditorVisibility(previous=>({...previous,[key]:visible}))} onReset={()=>setEditorVisibility({...editorVisibilityDefaults})} onSave={handleSave} onExit={handleClose}/>
      {trayAccount && !isWhiteboard && !accessDenied && snippetTray && <PDFSnippetTray account={trayAccount}
        capture={snippetTray.capture} onClose={() => setSnippetTray(null)}/>}
      <PDFEditorChrome
        bookView={bookView}
        onBookView={()=>{handleTextDragEnd();commitText();setPageLocked(false);setBookView(previous=>!previous)}}
        searchActions={searchActions}
        demo={!!demoRequest}
        showGlobalSearch={!demoRequest && available('global-search')}
        readingCheckpoints={readingCheckpoints}
        onPresentation={savedViewUrl && !accessDenied && !liveInk.accessRevoked ? () => setShowStops(value => !value) : undefined}
        whiteboardAppearance={isWhiteboard&&token&&!shareToken?<WhiteboardAppearance value={boardAppearance} onSave={saveWhiteboardAppearance}/>:null}
        onQuickActions={canOpenQuickActions?openQuickActions:undefined}
        onTutorial={!demoRequest && available('tutorial') ? () => {
          setShowSearch(false)
          if (onOpenTutorial) return leave(onOpenTutorial)
          window.open('#/tutorial/pdf', '_blank', 'noopener,noreferrer')
        } : undefined}
        onSearch={() => setShowSearch(previous => !previous)}
        onStickyNote={() => insertStickyNote()}
        annotationKits={(token || shareCredential) && !liveInk.accessRevoked && !accessDenied ? {
          token: token || shareCredential, active: activeKit, capture: captureKitTools, onApply: applyKit,
          onClear: () => { setActiveKit(null); setKitBrushes({}) },
          onBrush: applyKitBrush, onNote: insertStickyNote, onInsert: insertGenerated,
          canInsert: !!pageBase && pageBase.page === pageNumber && !loading && !inserting && !deletingPage,
        } : null}
        onRuler={()=>{commitText();setRulerGuide(null);setCurrentTool(currentTool==='ruler'?'select':'ruler')}}
        doc={{whiteboard:isWhiteboard,name:pdfData?.name,onRename:token&&!shareToken&&pdfData?.name?name=>saveDocumentMetadata({name}):null,renameDisabled:savingMetadata||deletingPage||inserting,copiedFromName:pdfData?.copiedFromName,onHistory:demoRequest?null:()=>setShowHistory(true),onShare:pdfId&&!exportImage&&(token||shareCredential)&&(!shareToken||liveInk.members.some(member=>member.peer===liveInk.self&&['Owner','Admin'].includes(member.role)))?()=>{commitText();setShowShare(true)}:null,exportImage,saveStatus,history:historyCount,onUndo:undo,onRedo:redo,onSave:handleSave,onDownload:handleDownload,onCarryover:demoCarryover?()=>handleDownload('demo-carryover'):null,downloading,onCleanCopy:onCleanCopy?()=>handleDocumentCopy(false):null,onCopyWithAnnotations:onCleanCopy?()=>handleDocumentCopy(true):null,copying:copyingClean,onClose:handleClose,copyParagraphs,onCopyParagraphs:setCopyParagraphs,onCleanup:exportImage||shareToken||!aiEnabled?null:()=>{commitText();setCurrentTool('text');setShowCalculator(false);setShowGraph(false);setShowCleanup(true)}}}
        tools={{autoNumberLines,onAutoNumberLines:()=>setAutoNumberLines(previous=>!previous),autoDashedLines,onAutoDashedLines:()=>setAutoDashedLines(previous=>!previous),autoDottedLines,onAutoDottedLines:()=>setAutoDottedLines(previous=>!previous),lineUndoTimer,onLineUndoTimer:()=>setLineUndoTimer(previous=>!previous),autoStraightLines,onAutoStraightLines:()=>setAutoStraightLines(previous=>!previous),current:currentTool,onTool:tool=>{commitText();setCurrentTool(tool)},color:currentColor,onColor:handleColorChange,colors:COLORS,colorNames:COLOR_NAMES,fontSize,onFontSize:handleFontSizeChange,strokeWidth,onWidth:setStrokeWidth,usePressure,onPressure:()=>setUsePressure(previous=>!previous),eraser:{mode:eraserMode,onMode:setEraserMode,size:eraserSize,onSize:setEraserSize,shape:eraserShape,onShape:setEraserShape,target:eraserTarget,onTarget:setEraserTarget}}}
        pages={{onExtend:isWhiteboard?extendWhiteboard:null,count:numPages,current:pageNumber,showThumbnails:showPages,onToggleThumbnails:()=>{if(focusMode){exitFocusMode();setShowPages(true)}else setShowPages(previous=>!previous)},onNavigate:goToPage,onAddBlank:()=>handleAddPages({mode:'blank',placement:'after'}),onDelete:()=>handleDeletePage(),onExtract:onCleanCopy&&token&&!shareToken&&!exportImage&&!isWhiteboard?removeFromOriginal=>handleDocumentCopy(true,pageNumber,removeFromOriginal):null,busy:deletingPage||inserting,canAdd:!!numPages&&!!pageBase&&pageBase.page===pageNumber&&!loading&&!deletingPage&&!inserting}}
        view={{onZen:()=>{handleTextDragEnd();commitText();setShowLayout(false);setShowSearch(false);setZenMode(true);viewerRef.current?.focus({preventScroll:true})},onVisibility:()=>setShowLayout(true),toolbarPosition,onToolbarPosition:setToolbarPosition,scale,freeZoom,onFreeZoom:()=>setFreeZoom(previous=>!previous),onZoomIn:handleZoomIn,onZoomOut:handleZoomOut,onFit:handleFitWidth,onRotate:handleRotate,dark:demoTheme ? demoTheme === 'dark' : darkPages,onDark:demoTheme ? undefined : ()=>setDarkPages(previous=>!previous),continuous:continuousView,onContinuous:()=>{handleTextDragEnd();commitText();setContinuousView(previous=>!previous)},reference:showReference,onReference:toggleReference,focus:focusMode,onFocus:enterFocusMode,onExitFocus:exitFocusMode}}
        aiEnabled={aiEnabled}
        utilities={{onDetectNumberLine:()=>{commitText();setCurrentTool('number-line');setShowNumberLine(true);setShowGraph(false);setShowCalculator(false)},onNumberLine:()=>{setNumberLineSelection(null);commitText();setCurrentTool('select');setShowGraph(false);setShowCalculator(false);setShowNumberLine(true)},timer:showTimer,onTimer:setShowTimer,stopwatch:showStopwatch,onStopwatch:setShowStopwatch,clock:showClock,onGraph:()=>{commitText();setCurrentTool('graph');setShowGraph(true);setShowCalculator(false)},calculator:showCalculator,onCalculator:()=>{commitText();setShowGraph(false);setShowCalculator(previous=>!previous)},onScanFunction:()=>{commitText();setCurrentTool('function');setShowCalculator(true);setShowGraph(false)},onCalculate:()=>{commitText();setCurrentTool('calculate')},recognition:calculationMode,onRecognition:setCalculationMode,snippetReady:!!snippet,copying:copyingSnippet,savingSnippet,onSaveSnippet:saveSnippet,onOpenSnippetTray:trayAccount&&!isWhiteboard&&!accessDenied?()=>setSnippetTray({}):null,onAddSnippetToTray:()=>setSnippetTray({capture:{dataUrl:snippet.dataUrl,page:snippet.page,documentId:pdfId,name:pdfData?.name||'PDF'}}),onCopyRegion:()=>{commitText();setCurrentTool('snippet')},onArrowCopy:toggleArrowCopy,onPaste:pasteSnippet,canPaste:!!snippet&&!!pageBase&&pageBase.page===pageNumber&&!inserting&&!deletingPage,onStylus:()=>setShowStylusStudio(true),onSettings:shareToken||demoRequest?null:toggleDocumentSettings,settingsOpen:showSettings,assistantOpen,onAssistant:onToggleAssistant}}
        input={{scroll:fingerScroll,onChange:setFingerInputMode,pageLocked,onPageLock:locked=>{if(locked)setFingerInputMode(false);setPageLocked(locked)},activity:inputActivity,scrollSettings,onScrollSettings:changeScrollSettings}}
        insert={<InsertPanel onPages={exportImage?undefined:handleAddPages} pageNumber={pageNumber} onFiles={insertFiles} onInsert={insertGenerated} color={currentColor} busy={inserting||!pageBase||pageBase.page!==pageNumber||deletingPage}/>}
      />
      {!zenMode && !liveInk.accessRevoked && !accessDenied && <DocumentShareMessage message={shareMessage}/>}
      <div className="pdf-editor-context">
        {!focusMode && renderFolderNavigation?.(leave, loading || inserting || deletingPage || saveStatus === 'saving' || confirmation.pending)}
        {liveEnabled && <PDFCollaborators hideWhenAlone={!editorVisibility.soloCollaborators} members={liveInk.members} participants={liveInk.participants} self={liveInk.self} connected={liveInk.connected} status={liveStatus} onRevoke={revokeCollaborator} documentId={pdfId} onLoadAdmins={()=>manageDocumentAdmins()} onManageAdmin={manageDocumentAdmins}/>}
        {currentTool==='text'&&!exportImage&&<details className="pdf-text-help">
          <summary>Text editing help</summary>
          <p>Click existing text to replace it or a blank area to add text. Scanned pages need OCR. Replacements cover original text and do not redact it.</p>
        </details>}
      </div>
      {showHistory&&!liveInk.accessRevoked&&!accessDenied&&<DocumentEditHistory url={shareToken?`/api/shared-document/${shareToken}/history`:`/api/pdfs/${pdfId}/history`} token={token} onClose={()=>setShowHistory(false)}/>}
      {(accessDenied||liveInk.accessRevoked)&&<DocumentAccessNotice message={accessDenied||liveInk.accessMessage||undefined} onClose={onClose} onRetry={!pdfFile||liveInk.accessMessage?()=>window.location.reload():undefined} onSaveDraft={pdfFile?()=>handleDownload():undefined}/>}

      {lineSuggestion&&<div className="pdf-line-suggestion" role="status" aria-live="polite"><span>{lineSuggestion.numberLine?'Number line detected':lineSuggestion.dashed?'Dashed line detected':lineSuggestion.dots?'Dotted line detected':'Straight line detected'}</span><button type="button" onClick={()=>{setCurrentTool('select');setLineSuggestion(null)}}>Move / resize</button><button type="button" onClick={()=>setLineSuggestion(null)} aria-label="Keep detected line"><Check size={15}/>Keep</button><button type="button" onClick={revertStraightLine} aria-label="Restore original freehand stroke"><Undo size={15}/>Undo</button></div>}
      {['arrow-copy','arrow-paste'].includes(currentTool)&&!exportImage&&<div className="pdf-existing-text-hint pdf-arrow-copy-bar">
        <span>{currentTool==='arrow-copy'?'Arrow copy: drag a box around anything to copy.':'Draw the shaft and arrowhead in one or several strokes. The head can have a small gap from the shaft. Review the translucent copy, then press Paste copy.'}</span>
        {currentTool==='arrow-paste'&&<>
          <span role="status" aria-live="polite">{arrowDraft.detection?(arrowDraft.detection.hasHead?'Arrowhead detected · ready to paste':'Shaft detected · add an arrowhead or paste at the stroke end'):'Draw an arrow shaft at least 24 pixels long.'}</span>
          <button type="button" disabled={!arrowDraft.detection||inserting||deletingPage} onClick={pasteArrowDraft}>Paste copy</button>
          <button type="button" disabled={!arrowDraft.strokes.length} onClick={()=>setArrowDraft(previous=>{const strokes=previous.strokes.slice(0,-1);return {strokes,detection:detectCopyArrowStrokes(strokes,scale)}})}>Undo arrow stroke</button>
          <button type="button" disabled={!arrowDraft.strokes.length} onClick={()=>{setArrowDraft({strokes:[],detection:null});setActionError(null)}}>Clear arrow</button>
        </>}
        <button type="button" onClick={toggleArrowCopy}>Turn off Arrow copy</button>
      </div>}
      {currentTool==='read'&&!exportImage&&!presenting&&<div className="pdf-select-copy-bar"><span>{copyParagraphs?'Copy joins wrapped lines into paragraphs.':'Copy keeps original line breaks. Change this in View.'}</span><button type="button" disabled={copyAllBusy||!pdfFile} onClick={copyAllText}>{copyAllBusy?'Reading PDF…':'Copy all text'}</button>{copyAllStatus&&<span role="status">{copyAllStatus}</span>}</div>}
      {missingFont&&<div className="flex items-center gap-3 px-5 py-2 text-sm" role="status"><span>Font: {missingFont.replace(/^[A-Z]{6}\+/, '')}</span><label className="cursor-pointer underline">Use font file<input type="file" hidden accept=".ttf,.otf" onChange={async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw new Error('Choose a font smaller than 10 MB.');const bytes=new Uint8Array(await file.arrayBuffer());const {default:fontkit}=await import('@pdf-lib/fontkit');fontkit.create(bytes);let binary='';for(let offset=0;offset<bytes.length;offset+=8192)binary+=String.fromCharCode(...bytes.subarray(offset,offset+8192));const fontData=btoa(binary),family=await replacementFontFace({fontData});updatePaths(previous=>previous.map(item=>item.textStyle?.fontName===missingFont?{...item,textStyle:{...item.textStyle,fontData,replacementFont:undefined,embedded:false,approximate:false,fontFamily:`"${family}"`}}:item));setActionError(null);setMissingFont(null)}catch(error){setActionError('Could not use this font: '+error.message)}}}/></label><button type="button" onClick={()=>setMissingFont(null)} aria-label="Hide font options"><X size={14}/></button></div>}
      {actionError && <div role="alert" className="flex items-center justify-between gap-3 bg-red-950 px-5 py-2 text-sm text-red-200">{actionError}<button onClick={() => setActionError(null)} aria-label="Dismiss error"><X size={16} /></button></div>}
      <div className={cn('pdf-editor-workspace flex flex-1 min-h-0 relative',(demoTheme ? demoTheme === 'dark' : darkPages)&&'pdf-dark-pages')}>
        {copyAllFallback&&<section className="pdf-copy-fallback" role="dialog" aria-label="All PDF text ready to copy"><header><strong>All PDF text</strong><button type="button" onClick={()=>setCopyAllFallback('')} aria-label="Close copied text"><X size={16}/></button></header><p>Press Ctrl+C to copy the selected text.</p><textarea aria-label="Complete extracted PDF text" value={copyAllFallback} readOnly autoFocus onFocus={event=>event.currentTarget.select()}/></section>}
        <DeferredPDFTool component={PDFCleanup} open={showCleanup} onClose={()=>setShowCleanup(false)} pdfId={pdfId} token={token} page={pageNumber} onPrepare={prepareCleanup} onApply={applyCleanup}/>
        <DeferredPDFTool component={PDFNumberLine} open={showNumberLine} selection={numberLineSelection} onClose={()=>{setShowNumberLine(false);if(currentTool==='number-line')setCurrentTool('select')}} onInsert={asset=>addImageInsert(asset)} canInsert={!!pageBase&&pageBase.page===pageNumber&&!inserting&&!deletingPage}/>
        <DeferredPDFTool component={PDFGraph} open={showGraph} onClose={()=>setShowGraph(false)} selection={graphSelection} onInsert={asset=>addImageInsert(asset)} canInsert={!!pageBase&&pageBase.page===pageNumber&&!inserting&&!deletingPage}/>
        <DeferredPDFTool component={PDFCalculator} open={showCalculator} onClose={()=>setShowCalculator(false)} selection={calculationSelection}/>
        {!focusMode && showPages && pdfFile && !pdfError && (
          <aside className="pdf-pages w-48 sm:w-56 shrink-0 overflow-y-auto border-r border-white/10 bg-slate-900/90" aria-label={isWhiteboard?'Whiteboard sections':'Document pages'}>
            <div className="sticky top-0 z-10 bg-slate-900 px-4 py-4 border-b border-white/5 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-widest text-slate-300">{isWhiteboard?'Sections':'Pages'}</span><span className="text-xs text-slate-500">{numPages || '…'} total</span></div>
            <p className="px-4 py-2 text-xs text-slate-400">{isWhiteboard?'Click to jump · Drag sections to reorder':'Drag pages to reorder · Alt+↑/↓'}</p>
            {thumbnailPdf ? (
              <PaginatedList items={Array.from({ length: numPages || 0 }, (_, index) => index + 1)}
                label={isWhiteboard ? 'Section thumbnails' : 'Page thumbnails'} pageSize={THUMBNAILS_PER_PAGE}
                resetKey={`${pdfId}:${pageNumber}`} initialPage={Math.ceil(pageNumber / THUMBNAILS_PER_PAGE)}>
                {n => {
                  const count = pageIndex.get(n)?.length||0
                  return <div key={n} className="pdf-page-entry"><button type="button" disabled={deletingPage||inserting} draggable={!deletingPage&&!inserting&&numPages>1}
                    onDragStart={event=>{pageDragRef.current=n;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(n))}}
                    onDragOver={event=>{if(!pageDragRef.current||deletingPage||inserting)return;event.preventDefault();event.dataTransfer.dropEffect='move';setPageDropTarget(n)}}
                    onDrop={event=>handlePageDrop(event,n)}
                    onDragEnd={()=>{pageDragRef.current=null;setPageDropTarget(null)}}
                    onKeyDown={event=>{if(event.altKey&&(event.key==='ArrowUp'||event.key==='ArrowDown')){event.preventDefault();const target=n+(event.key==='ArrowUp'?-1:1);if(target>=1&&target<=numPages)handleAddPages({mode:'reorder',sourcePage:n,targetIndex:target-1})}}}
                    title="Drag to move this page here; Alt+Up/Down also reorders"
                    style={{outline:pageDropTarget===n?'2px solid #8fa5b9':undefined,outlineOffset:-2,cursor:deletingPage||inserting?'wait':'grab'}}
                    onClick={() => goToPage(n)} aria-label={`Go to ${isWhiteboard?'section':'page'} ${n}${count ? `, ${count} annotations` : ''}`} aria-current={pageNumber === n ? 'page' : undefined} className={cn('pdf-page-tile', pageNumber === n && 'is-selected')}>
                    <div className="pdf-page-preview"><PagePreview pdf={thumbnailPdf} pageNumber={n} items={previewPageIndex.get(n)||EMPTY_PAGE_ITEMS} whiteboard={isWhiteboard} usePressure={usePressure}/>{count > 0 && <span className="pdf-page-badge">{count} {count === 1 ? 'edit' : 'edits'}</span>}</div>
                    <span className="flex items-center justify-between mt-3 text-xs"><span>{isWhiteboard?'Section':'Page'} {n}</span>{pageNumber === n && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}</span>
                  </button>
                  <button type="button" className="pdf-thumbnail-delete" draggable={false} disabled={numPages<=1||deletingPage||inserting} aria-label={`Delete page ${n}`} title={numPages<=1?'Keep at least one page in the PDF':`Delete page ${n} and its annotations`} onClick={()=>handleDeletePage(n)}><Trash2 size={13}/></button>
                  </div>
                }}
              </PaginatedList>
            ) : <p className="p-4 text-xs text-slate-400">Loading previews…</p>}
          </aside>
        )}
      {/* PDF Viewer */}
      {bookView&&!zenMode&&!exportImage&&pdfFile&&<PDFBookView file={pdfFile} count={numPages||1} page={pageNumber} onPage={goToPage}
        onEdit={number=>{setBookView(false);goToPage(number)}} annotations={displayAnnotations} usePressure={usePressure}/>}
      <div className="pdf-viewer-region" style={{display:bookView&&!zenMode&&!exportImage?'none':undefined}}>
      {focusMode&&!exportImage&&numPages>1&&<nav className="pdf-focus-page-arrows" aria-label="Fullscreen page navigation">
        <button type="button" className="pdf-focus-page-arrow is-previous" title="Previous page" aria-label="Previous page" disabled={pageNumber<=1||deletingPage||inserting} onClick={()=>goToPage(pageNumber-1)}><ChevronLeft size={19}/></button>
        <button type="button" className="pdf-focus-page-arrow is-next" title="Next page" aria-label="Next page" disabled={pageNumber>=numPages||deletingPage||inserting} onClick={()=>goToPage(pageNumber+1)}><ChevronRight size={19}/></button>
      </nav>}
      <div tabIndex={0}
        {...(currentTool==='read'?{}:touchInput)}
        onPointerDownCapture={event=>{if(currentTool==='read')return;touchInput.onPointerDownCapture(event);if(!event.isPropagationStopped()&&!noteInkTarget(event))handleStylusButton(event,'down')}}
        onPointerMoveCapture={event=>{if(currentTool==='read')return;touchInput.onPointerMoveCapture(event);if(!event.isPropagationStopped()&&!noteInkTarget(event))handleStylusButton(event,'move')}}
        onPointerUpCapture={event=>{if(currentTool==='read')return;touchInput.onPointerUpCapture(event);if(!event.isPropagationStopped()&&!noteInkTarget(event))handleStylusButton(event,'end')}}
        onPointerCancelCapture={event=>{if(currentTool==='read')return;touchInput.onPointerCancelCapture(event);if(!event.isPropagationStopped()&&!noteInkTarget(event))handleStylusButton(event,'end')}}
        onLostPointerCaptureCapture={event=>{if(currentTool==='read')return;touchInput.onLostPointerCaptureCapture(event);if(event.target===viewerRef.current&&stylusGesture.current?.id===event.pointerId){stylusGesture.current=null;isErasingRef.current=false;eraserLast.current=null}}}
        onContextMenuCapture={event=>{if(currentTool==='read')return;if(stylusGesture.current||event.nativeEvent.pointerType==='pen'){event.preventDefault();event.stopPropagation()}else touchInput.onContextMenuCapture(event)}}
        aria-label={currentTool==='read'?'PDF view; select text and copy':'PDF canvas; paste or drop images here'} onDragOver={e => { e.preventDefault() }} onDrop={e => { e.preventDefault();if(currentTool!=='read')insertFiles(Array.from(e.dataTransfer.files)) }} onPaste={e => { if(currentTool==='read'||e.target.closest('textarea, input'))return; const files = Array.from(e.clipboardData.files); if (files.length) { e.preventDefault(); insertFiles(files) } else if(snippet){e.preventDefault();if(pageBase?.page===pageNumber&&!inserting&&!deletingPage){try{addImageInsert(snippet)}catch(error){setActionError(error.message)}}} }} ref={viewerRef} onWheelCapture={event=>{if(pageLocked){event.preventDefault();event.stopPropagation()}}} style={{touchAction:pageLocked?'none':currentTool==='read'?'auto':'none',overflow:pageLocked?'hidden':undefined,overflowAnchor:freeZoom?'none':undefined,overscrollBehavior:'contain'}} className="pdf-editor-canvas flex-1 min-h-0 min-w-0 overflow-auto bg-slate-950">
        <div ref={pinchContentRef} className="flex min-h-full w-fit min-w-full items-start justify-center p-8">
          {pdfError ? (
            <div className="text-center py-12">
              <AlertCircle size={32} className="mx-auto mb-4 text-slate-400"/>
              <p className="text-red-400 text-lg">{pdfError}</p>
              <button onClick={() => { setPdfError(null); setLoading(true); fetchPDF() }} className="mt-4 px-4 py-2 rounded-lg bg-indigo-600 text-white">Retry loading</button>
            </div>
          ) : pdfFile ? (
            continuousView&&!exportImage ? <PDFContinuousView onExtend={isWhiteboard?extendWhiteboard:null} extending={deletingPage||inserting} reading={currentTool==='read'} key={pdfId} file={pdfFile} count={numPages} currentPage={pageNumber} activePage={activePageView} activePageReady={ready} scale={scale} rotation={rotation} fallback={pageBase||(isWhiteboard?WHITEBOARD_PAGE_SIZE:null)} byPage={previewPageIndex} onActivate={activateContinuousPage} onPageReady={onPageLoadSuccess} onPageRendered={onMainPageRendered} onDocumentReady={onDocumentLoadSuccess} onDocumentError={onDocumentLoadError} usePressure={usePressure} viewer={viewerRef}/> : activePageView
          ) : (
            <div className="text-slate-400">No document data available</div>
          )}
        </div>
      </div>

      </div>
      {!focusMode && !zenMode && demoCompanion}
      {showReference&&!exportImage&&pdfFile&&numPages&&<PDFReferencePane file={pdfFile} count={numPages} page={Math.min(referencePage,numPages)} onPage={setReferencePage} onClose={()=>setShowReference(false)} onEdit={swapReference} annotations={displayAnnotations} usePressure={usePressure}/>}
      <div ref={onAssistantHost} className="pdf-assistant-dock" hidden={!assistantOpen} aria-label="Notes AI assistant"/>
      </div>
      {!exportImage&&<footer className="pdf-workspace-footer">
        <span className="pdf-footer-hint">{currentTool==='read'?'Scroll or pinch to zoom · Ctrl/⌘ + wheel to zoom · Select text and copy':currentTool==='number-line'?'Drag around one complete labeled number line · AI recognition':currentTool==='function'?'Drag around a function, then enter x in the calculator':currentTool==='graph'?'Drag around an equation to graph':currentTool==='calculate'?'Drag around an expression to calculate':currentTool==='snippet'?copyingSnippet?'Copying region…':snippet?'Snippet ready · More tools → Save snippet or Paste snippet':'Drag a region to copy':currentTool==='select'?'Drag to move · corners to resize':continuousView?'Continuous scrolling':'Single page view'}</span>
        <nav aria-label="Page navigation"><button type="button" title="Previous page" aria-label="Previous page" disabled={pageNumber<=1||deletingPage||inserting} onClick={()=>goToPage(pageNumber-1)}><ChevronLeft size={16}/></button><label>Page <input aria-label="Page number" key={pageNumber} type="number" min="1" max={numPages||1} defaultValue={pageNumber} disabled={deletingPage||inserting} onBlur={event=>{const target=Math.max(1,Math.min(numPages||1,Number(event.target.value)||1));goToPage(target);event.target.value=String(target)}} onKeyDown={event=>{if(event.key==='Enter')event.currentTarget.blur()}}/> <span>/ {numPages||'…'}</span></label><button type="button" title="Next page" aria-label="Next page" disabled={pageNumber>=(numPages||1)||deletingPage||inserting} onClick={()=>goToPage(pageNumber+1)}><ChevronRight size={16}/></button></nav>
        <div className="pdf-footer-zoom"><button type="button" onClick={handleZoomOut} aria-label="Zoom out"><ZoomOut size={14}/></button><button type="button" onClick={handleFitWidth} title="Fit page width">{Math.round(scale*100)}%</button><button type="button" onClick={handleZoomIn} aria-label="Zoom in"><ZoomIn size={14}/></button></div>
      </footer>}

      {/* Settings Modal */}
      {showSearch && <PDFSearch file={pdfFile} image={exportImage} annotations={displayAnnotations} actions={searchActions} focusRequest={searchFocusRequest} onPage={goToPage} onClose={()=>setShowSearch(false)}/>}
      {showShare && pdfData && <div className="pdf-share-dialog" onPointerDown={event=>event.stopPropagation()} onKeyDown={event=>event.stopPropagation()}>
        <DocumentShareLink key={pdfId} file={{...pdfData,_id:pdfId}} token={token||shareCredential} onClose={()=>setShowShare(false)}/>
      </div>}
      {showSettings && (
        <div className="pdf-settings-panel app-inline-panel" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setShowSettings(false) } }}>
          <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-white">Document settings</h3>
              <button
                onClick={() => setShowSettings(false)}
                aria-label="Close document settings"
                className="p-2 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="pdf-settings-fields">
              {actionError && <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">{actionError}</p>}
              <div>
                <label htmlFor="pdf-document-name" className="block text-slate-400 text-sm mb-2">Document name</label>
                <input
                  type="text"
                  id="pdf-document-name" value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label htmlFor="pdf-document-folder" className="block text-slate-400 text-sm mb-2">Folder</label>
                <div className="relative">
                  <select
                    id="pdf-document-folder" value={editFolder}
                    onChange={(e) => setEditFolder(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
                  >
                    <option value="">Unfiled</option>
                    {pdfFolders?.map((folder) => (
                      <option key={folder._id} value={folder._id}>{folder.name}</option>
                    ))}
                  </select>
                  <Folder size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <div>
                <label htmlFor="pdf-document-tags" className="block text-slate-400 text-sm mb-2">Tags (comma-separated)</label>
                <div className="relative">
                  <input
                    type="text"
                    id="pdf-document-tags" value={editTags}
                    onChange={(e) => setEditTags(e.target.value)}
                    placeholder="homework, important, chapter1"
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-500 pl-10"
                  />
                  <Tag size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
                {pdfData?.tags && pdfData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {pdfData.tags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-blue-500/20 text-blue-300 rounded-full text-xs">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button type="button" className="pdf-control" onClick={()=>setShowStylusStudio(true)}><Pen size={17}/>Customize stylus buttons</button>
              <label className="pdf-toolbar-position-setting">Toolbar position<select value={toolbarPosition} onChange={event=>setToolbarPosition(event.target.value)}><option value="auto">Automatic (top normally, bottom in fullscreen)</option><option value="top">Top</option><option value="bottom">Bottom</option><option value="left">Left · vertical</option><option value="right">Right · vertical</option></select><small>Saved automatically on this device.</small></label>
              <label className="pdf-clock-setting"><input type="checkbox" checked={showTimer} onChange={event=>setShowTimer(event.target.checked)}/><span>Show countdown timer<small>Click the timer display to set a duration. Hiding keeps it running; closing the editor resets it. Completion alerts appear even when hidden.</small></span></label>
              <label className="pdf-clock-setting"><input type="checkbox" checked={showStopwatch} onChange={event=>setShowStopwatch(event.target.checked)}/><span>Show stopwatch<small>Start, pause and reset from the toolbar, including fullscreen. Hiding keeps it running; closing the editor resets it.</small></span></label>
              <label className="pdf-clock-setting"><input type="checkbox" checked={showClock} onChange={event=>setShowClock(event.target.checked)}/><span>Show clock in editor<small>Current time in your account time zone, including fullscreen. Saved automatically on this device.</small></span></label>
              <div className="pdf-settings-actions"><button className="pdf-control" onClick={handleClearCanvas}><Eraser size={15}/>Clear annotations</button><button className="pdf-control pdf-control-danger" onClick={handleDelete}><Trash2 size={15}/>Move document to Trash</button></div>
              <div className="flex gap-3 pt-2 pdf-settings-save">
                <button
                  onClick={() => setShowSettings(false)}
                  className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveMetadata}
                  disabled={savingMetadata}
                  className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  {savingMetadata ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}





