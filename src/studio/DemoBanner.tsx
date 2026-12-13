import { environment } from '../environments/environment';
import './studio.css';

/** The bar of the public demo (VITE_DEMO=1): a Ulabase demo, with the series and the code. */
export default function DemoBanner() {
  if (!environment.demo) return null;
  return (
    <div className="demo-bar" role="note">
      <span>
        <strong>A live demo of <a href="https://ulabase.com">Ulabase</a>.</strong> Payments are in test mode: pay with
        the card 4242 4242 4242 4242.
      </span>
      <span className="demo-bar-links">
        <a href="https://ulabase.com/videos">How it was built, in videos</a>
        <a href="https://github.com/ulabase/starter-yoga-studio">The code on GitHub</a>
      </span>
    </div>
  );
}
