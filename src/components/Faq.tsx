import { faqs } from '../data/site';
import { whatsappLink } from '../lib/whatsapp';
import { WhatsAppIcon } from './Icons';

export function Faq() {
  return (
    <section className="faq section" id="faq" aria-labelledby="faq-title">
      <span className="watermark" aria-hidden="true">Questions</span>
      <div className="faq-intro" data-reveal>
        <p className="eyebrow">Good to know</p>
        <h2 id="faq-title">Before your visit.</h2>
        <p>Deposits, aftercare, vouchers and parking. Can’t find what you need? We reply quickly on WhatsApp.</p>
        <a className="button button--wine" href={whatsappLink('Hi Aurelia, I have a question.')} target="_blank" rel="noreferrer" data-cursor="Chat">
          <WhatsAppIcon /> Ask us anything
        </a>
      </div>
      <div className="faq-list" data-reveal>
        {faqs.map((item, index) => (
          <details key={item.q} open={index === 0}>
            <summary>
              {item.q}
              <span aria-hidden="true" />
            </summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
