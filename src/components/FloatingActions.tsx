import { useEffect, useRef, useState, type FormEvent } from 'react';
import { business } from '../data/site';
import { whatsappLink } from '../lib/whatsapp';
import { useScrolledPast } from '../hooks/useScrollY';
import { ArrowUpIcon, CloseIcon, SendIcon, WhatsAppIcon } from './Icons';

const quickReplies = ['I’d like to book an appointment', 'What are your prices?', 'Do you sell gift vouchers?'];

export function FloatingActions() {
  const showTop = useScrolledPast(1.2);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [typing, setTyping] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    setTyping(true);
    const timer = window.setTimeout(() => setTyping(false), 900);
    const focus = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 250);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(focus);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const send = (text: string) => {
    const body = text.trim() || 'Hi Aurelia!';
    window.open(whatsappLink(body), '_blank', 'noopener,noreferrer');
    setMessage('');
    setOpen(false);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(message);
  };

  const time = new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className={`floating-actions${open ? ' chat-open' : ''}`}>
      <a className={`back-to-top${showTop ? ' is-visible' : ''}`} href="#top" aria-label="Back to top" data-cursor="Top" tabIndex={showTop ? 0 : -1}>
        <ArrowUpIcon />
      </a>

      <div className="wa-chat" role="dialog" aria-label="Chat with Aurelia on WhatsApp" aria-hidden={!open} inert={!open}>
        <header>
          <span className="wa-avatar" aria-hidden="true">A</span>
          <div>
            <strong>{business.name}</strong>
            <small>Typically replies within an hour</small>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close chat">
            <CloseIcon />
          </button>
        </header>
        <div className="wa-body">
          {typing ? (
            <div className="wa-typing" aria-label="Aurelia is typing">
              <span />
              <span />
              <span />
            </div>
          ) : (
            <div className="wa-bubble">
              <strong>Aurelia</strong>
              <p>{business.whatsappGreeting}</p>
              <time>{time}</time>
            </div>
          )}
          <div className="wa-quick">
            {quickReplies.map((reply) => (
              <button type="button" key={reply} onClick={() => send(reply)}>
                {reply}
              </button>
            ))}
          </div>
        </div>
        <form className="wa-input" onSubmit={onSubmit}>
          <label className="sr-only" htmlFor="wa-message">Your message</label>
          <textarea
            id="wa-message"
            ref={inputRef}
            rows={1}
            placeholder="Type a message…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send(message);
              }
            }}
          />
          <button type="submit" aria-label="Continue in WhatsApp">
            <SendIcon />
          </button>
        </form>
        <p className="wa-foot">Continues in WhatsApp</p>
      </div>

      <button
        type="button"
        ref={toggleRef}
        className="wa-toggle"
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat with us on WhatsApp'}
        onClick={() => setOpen((v) => !v)}
        data-cursor="Chat"
      >
        <WhatsAppIcon className="wa-icon" />
        <CloseIcon className="wa-close" />
        {!open && <span className="wa-ping" aria-hidden="true" />}
      </button>
    </div>
  );
}
