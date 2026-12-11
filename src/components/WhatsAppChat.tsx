import { useEffect, useRef, useState, type FormEvent } from 'react';
import { business } from '../data/site';
import { whatsappLink } from '../lib/whatsapp';
import { CloseIcon, SendIcon, WhatsAppIcon } from './Icons';

const quickReplies = ['I’d like to book an appointment', 'What are your prices?', 'Do you sell gift vouchers?'];

/** WhatsApp button that opens a WhatsApp-style chat popup; sending continues in WhatsApp. */
export function WhatsAppChat() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [typing, setTyping] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('wa-open', open);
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
    window.open(whatsappLink(text.trim() || 'Hi Aurelia!'), '_blank', 'noopener,noreferrer');
    setMessage('');
    setOpen(false);
  };
  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    send(message);
  };
  const time = new Date().toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className={`wa-chat${open ? ' is-open' : ''}`} role="dialog" aria-label="Chat with Aurelia on WhatsApp" aria-hidden={!open} inert={!open}>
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
        className={`whatsapp-button${open ? ' is-open' : ''}`}
        aria-expanded={open}
        aria-label={open ? 'Close WhatsApp chat' : 'Chat with Aurelia on WhatsApp'}
        onClick={() => setOpen((v) => !v)}
        data-cursor="Chat"
      >
        {open ? <CloseIcon /> : <WhatsAppIcon />}
      </button>
    </>
  );
}
