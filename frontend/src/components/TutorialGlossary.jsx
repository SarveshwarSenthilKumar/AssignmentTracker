import { useEffect, useRef, useState } from 'react'
import { findFeatureTerms } from '../lib/featureGlossary'

export default function TutorialGlossary({ termId, hiddenFeatures }) {
  const [query, setQuery] = useState('')
  const heading = useRef(null)
  const selected = termId && findFeatureTerms('', hiddenFeatures).find(item => item.id === termId)
  const matches = findFeatureTerms(query, hiddenFeatures)
  const groups = new Map()
  for (const item of matches) {
    if (!groups.has(item.group)) groups.set(item.group, [])
    groups.get(item.group).push(item)
  }
  useEffect(() => { if (selected) heading.current?.focus() }, [selected])

  function term(item) {
    return <article className="tutorial-term" key={item.id}>
      <h3 ref={selected?.id === item.id ? heading : null} tabIndex={selected?.id === item.id ? -1 : undefined}>
        <a href={'#/tutorial/glossary/' + item.id}>{item.title}</a>
      </h3>
      <p>{item.definition}</p>
      <p className="tutorial-term-location">{item.location}</p>
      {item.route === 'global-search'
        ? <button type="button" onClick={() => window.dispatchEvent(new Event('global-search-open'))}>Open Global Search</button>
        : <a href={'#/' + item.route}>Open feature →</a>}
    </article>
  }

  return <section className="tutorial-glossary" aria-labelledby="tutorial-glossary-title">
    <h2 id="tutorial-glossary-title">Feature glossary</h2>
    <p>Look up a term to see what it means and where to find it.</p>
    {selected ? <>
      {term(selected)}
      <a href="#/tutorial/glossary">Browse all terms →</a>
    </> : <>
      {termId && <p role="status">This term is unavailable. Browse the visible features below.</p>}
      <label>Find a term<input type="search" value={query} placeholder="Try handoff, favicon, or review queue"
        onChange={event => setQuery(event.target.value)}/></label>
      {!matches.length && <p role="status">No terms match your search.</p>}
      {[...groups].map(([group, items]) => <section key={group} className="tutorial-term-group">
        <h3>{group}</h3>
        <div>{items.map(term)}</div>
      </section>)}
    </>}
  </section>
}
