import { useLayoutEffect, useRef, useState } from 'react'
import { DetectiveWallEditor } from './DetectiveWalls'
import DetectiveCasePicker from './DetectiveCasePicker'

function starterBoard() {
  const node = (id, text, x, y, color) => ({ id, type:'note', x, y, width:230, height:160, rotation:0, color, text })
  return {
    name: 'The primary-source essay',
    revision: 0,
    state: {
      boardWidth: 940, boardHeight: 680,
      nodes: [
        node('claim', 'Working claim\nFactory rules reshaped daily routines.', 350, 125, '#fff1a8'),
        node('source', 'Primary source\nCompare the factory rules with worker testimony.', 100, 370, '#cce3ff'),
        node('counter', 'Counterexample\nCheck whether the pattern held outside the city.', 600, 370, '#ffd0c5'),
      ],
      strings: [
        { id:'claim-source', from:'claim', to:'source', color:'#a3293d', width:5, text:'supports' },
        { id:'claim-counter', from:'claim', to:'counter', color:'#a3293d', width:5, text:'test against' },
      ],
    },
  }
}

export default function LandingDetectiveWall({ theme, onClose, session, portalHost, onPersist }) {
  const [board, setBoard] = useState(() => {
    session.current ||= { current:starterBoard() }
    return session.current
  })
  const [boardVersion, setBoardVersion] = useState(0)
  const [picker, setPicker] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const saveBeforeSwitch = useRef(null)
  const generating = useRef(false)

  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.getAttribute('data-app-theme')
    root.setAttribute('data-app-theme', theme)
    return () => {
      if (previous === null) root.removeAttribute('data-app-theme')
      else root.setAttribute('data-app-theme', previous)
    }
  }, [theme])

  async function replaceBoard(next) {
    const local = { current:{ ...next, revision:0 } }
    await onPersist?.(local.current)
    session.current = local
    setBoard(local)
    setBoardVersion(previous => previous + 1)
  }

  function openPicker(save) {
    saveBeforeSwitch.current = save
    setError('')
    setPicker(true)
  }

  async function chooseCase(caseId, options) {
    if (generating.current) return
    generating.current = true
    setBusy(true)
    setError('')
    try {
      if (saveBeforeSwitch.current && !await saveBeforeSwitch.current()) throw new Error('Save this board before opening another sample.')
      const { generateCaseBoard } = await import('../lib/detectiveWallDemo')
      await replaceBoard(generateCaseBoard(caseId, options))
      setPicker(false)
    } catch (failure) {
      setError(failure.message || 'Could not open this sample board.')
    } finally {
      generating.current = false
      setBusy(false)
    }
  }

  return <>
    <DetectiveWallEditor id={'landing-wall-' + boardVersion} key={boardVersion} localBoard={board} onExit={onClose}
      onGenerateDemo={openPicker} onLocalSave={onPersist}
      onReset={() => {
        if (!window.confirm('Replace this board with the starter wall?')) return
        replaceBoard(starterBoard()).catch(failure => setError(failure.message || 'Could not reset the board.'))
      }} />
    {error && !picker && <p className="detective-demo-status" role="alert">{error}</p>}
    {picker && <DetectiveCasePicker busy={busy} error={error} onChoose={chooseCase}
      portalHost={portalHost.current} onClose={() => setPicker(false)} />}
  </>
}
