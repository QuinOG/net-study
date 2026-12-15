import React, { useRef, useState } from 'react';
import '../../../styles/ui/TopicReview.css';

const banks = import.meta.glob('../../../../docs/curriculum/recall/*.json', { import: 'default' });

function Cards({ cards }) {
  const [queue, setQueue] = useState(cards);
  const [shown, setShown] = useState(false);
  const prompt = useRef(null);
  const current = queue[0];

  function advance(next) {
    setQueue(next);
    setShown(false);
    prompt.current.focus();
  }

  return (
    <div className="topic-review__body">
      <div ref={prompt} tabIndex={-1} aria-live="polite">
        {current ? <>
          <small>{queue.length} left in this round</small>
          <p><strong>{current.question}</strong></p>
          {shown && <div><strong>{current.topic}</strong><p>{current.answer}</p></div>}
        </> : <p>Round complete. You reviewed all {cards.length} topics.</p>}
      </div>
      {!current ? <button type="button" onClick={() => advance(cards)}>Start again</button>
        : !shown ? <button type="button" onClick={() => setShown(true)}>Show answer</button>
        : <>
          <button type="button" onClick={() => advance(queue.slice(1))}>Got it</button>
          <button type="button" onClick={() => advance([...queue.slice(1), current])}>Review again</button>
        </>}
      <details>
        <summary>Browse all {cards.length} topics</summary>
        {cards.map(card => <details key={card.topic}>
          <summary>{card.topic}</summary>
          <p>{card.answer}</p>
        </details>)}
      </details>
    </div>
  );
}

export default function TopicReview({ courseCode, objectiveId, loaders = banks }) {
  const load = loaders[`../../../../docs/curriculum/recall/${courseCode}.json`];
  const [cards, setCards] = useState(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const pending = useRef(false);
  if (!load) return null;

  async function fetchCards() {
    if (pending.current || cards) return;
    pending.current = true;
    setFailed(false);
    try {
      const deck = (await load())[objectiveId];
      if (!deck?.length) throw new Error('Missing topic cards');
      setCards(deck);
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
    }
  }

  return (
    <div className="topic-review">
      <button type="button" aria-expanded={open} onClick={() => {
        if (!open) fetchCards();
        setOpen(!open);
      }}>{open ? 'Hide' : 'Review'} topic cards for {objectiveId}</button>
      <div hidden={!open}>
        {cards ? <Cards cards={cards} /> : failed ?
          <div role="alert">Could not load cards. <button type="button" onClick={fetchCards}>Try again</button></div>
          : <span role="status">Loading cards…</span>}
      </div>
    </div>
  );
}
