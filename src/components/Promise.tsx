import { business, promises } from '../data/site';
import { Stars } from './Icons';

export function Promise() {
  return (
    <section className="promise section" id="promise" aria-label="The Aurelia promise">
      <span className="watermark" aria-hidden="true">Ritual</span>
      <div className="promise-quote" data-reveal>
        <p className="eyebrow">The Aurelia promise</p>
        <blockquote>
          “The rare beauty appointment that feels both meticulous and completely unhurried.”
        </blockquote>
        <cite>Ayanda S. · Verified client</cite>
      </div>

      <dl className="stats" data-reveal>
        <div>
          <dt>Average rating</dt>
          <dd>
            {business.rating}
            <Stars className="stars" />
          </dd>
        </div>
        <div>
          <dt>Verified visits</dt>
          <dd>{business.visits}</dd>
        </div>
        <div>
          <dt>Studios</dt>
          <dd>2</dd>
        </div>
      </dl>

      <ul className="promise-list" data-reveal>
        {promises.map((item, index) => (
          <li key={item.title}>
            <span>0{index + 1}</span>
            <strong>{item.title}</strong>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
