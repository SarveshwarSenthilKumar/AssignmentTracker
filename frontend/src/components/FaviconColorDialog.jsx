import {useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {X} from 'lucide-react'
import {previewPageFavicon, readPageFaviconColor, faviconColorScopes} from '../lib/pageFavicon'

const colors=[
  ['Blue','#245a78'],['Teal','#087f80'],['Green','#3c784e'],
  ['Purple','#6e51a2'],['Rose','#b14163'],['Amber','#bf791b']
]

export default function FaviconColorDialog({page,color,defaultColor,mode,disabled,onToggleDisabled,onSave,onClose}){
  const dialog=useRef(null)
  const swipe=useRef(null)
  const [scope,setScope]=useState('page')
  const savedColor=readPageFaviconColor(page,scope)
  const [draft,setDraft]=useState(color??defaultColor)
  useLayoutEffect(()=>{dialog.current.showModal()},[])
  const finish=value=>{
    onSave(value,scope)
    dialog.current.close()
  }
  const close=()=>dialog.current.close()

  return createPortal(<dialog ref={dialog} data-favicon-color-dialog className="favicon-color-dialog" aria-labelledby="favicon-color-title"
    onClose={onClose} onKeyDown={event=>event.stopPropagation()}>
    <form onSubmit={event=>{event.preventDefault();finish(draft)}}>
      <div className="favicon-sheet-handle" aria-hidden="true"
        onPointerDown={event=>{
          if (!event.isPrimary || event.pointerType!=='touch') return
          swipe.current={id:event.pointerId,x:event.clientX,y:event.clientY}
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerUp={event=>{
          const start=swipe.current
          swipe.current=null
          if (!start || start.id!==event.pointerId) return
          const distance=event.clientY-start.y
          if (distance>=64 && distance>Math.abs(event.clientX-start.x)) close()
        }}
        onLostPointerCapture={()=>{swipe.current=null}} />
      <header>
        <div><h2 id="favicon-color-title">Tab icon color</h2><p>Choose where to use the color in this browser.</p></div>
        <button type="button" className="favicon-dialog-close" aria-label="Close tab icon color" onClick={close}><X size={19}/></button>
      </header>
      <label className="favicon-color-scope">Apply to
        <select value={scope} onChange={event=>{
          const next=event.target.value
          setScope(next)
          setDraft(readPageFaviconColor(page,next) ?? color ?? defaultColor)
        }}>
          {faviconColorScopes.map((value,index)=><option key={value} value={value}>{['This page','This section','All pages'][index]}</option>)}
        </select>
      </label>
      {scope!=='page'&&<p className="favicon-color-note">Colors saved for a specific page or section take priority over broader settings.</p>}
      <div className="favicon-color-preview">
        <img src={previewPageFavicon(page,draft)} width="32" height="32" alt=""/>
        <span>Tab preview</span>
        <output aria-label="Selected color">{draft.toUpperCase()}</output>
      </div>
      <div className="favicon-color-swatches" role="group" aria-label="Preset colors">
        {colors.map(([name,value])=><button key={value} type="button" aria-label={name} title={name}
          aria-pressed={draft===value} style={{'--swatch':value}} onClick={()=>setDraft(value)}/>)}
        <label className="favicon-custom-color">Custom<input type="color" value={draft} onChange={event=>setDraft(event.target.value)}/></label>
      </div>
      {mode!=='page'&&<p className="favicon-color-note">Saved colors appear when Browser tab icon is set to Match the page in Appearance.</p>}
      {disabled&&<p className="favicon-color-note">Tab icon color is off for this page. Saved colors are kept.</p>}
      <footer>
        <button type="button" onClick={()=>{onToggleDisabled();close()}}>{disabled?'Turn on for this page':'Turn off for this page'}</button>
        {savedColor&&<button type="button" onClick={()=>finish(null)}>Reset color</button>}
        <button type="button" onClick={close}>Cancel</button>
        <button type="submit" className="favicon-save-color" disabled={disabled&&scope==='page'}>Save color</button>
      </footer>
    </form>
  </dialog>,document.fullscreenElement||document.body)
}
