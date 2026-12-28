import type { Play } from './play.ts';
import { data, store } from '../store.ts';
import { h } from './dom.ts';

/** Teaches the first game by doing: place, start, upgrade. Each step waits for the player to do it. */
export class Coach {
  private step = -1; private box = h('div', { class: 'coach' }); private hand = h('div', { class: 'hand', html: '<svg viewBox="0 0 48 64"><path d="M17 8c4 0 6 3 6 6v16l14 4c5 1.5 7 5 6.3 9l-2 12c-.6 3-3 5-6 5h-15c-3 0-5-1.5-6.5-4l-8.5-15c-2-3.5 2-7 5-4.5l1 .8v-23.3c0-3 2-6 5.7-6z" fill="#0004" stroke="#0004" stroke-width="3.5"/><path d="M17 4c4 0 6 3 6 6v16l14 4c5 1.500 7 5 6.300 9l-2 12c-.6 3-3 5-6 5h-15c-3 0-5-1.500-6.500-4l-8.500-15c-2-3.500 2-7 5-4.500l1 .800v-23.300c0-3 2-6 5.700-6z" fill="#fff" stroke="#2b1a28" stroke-width="3.500" stroke-linejoin="round"/></svg>' });
  private until = 0; private spot: { x: number; y: number };
  constructor(private play: Play, root: HTMLElement) { root.append(this.box, this.hand); this.spot = play.suggest(0); }
  stop(): void { this.box.remove(); this.hand.remove(); this.mark(null); }
  private mark(el: HTMLElement | null): void { document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit')); el?.classList.add('lit'); }
  private say(n: number, title: string, text: string, el: HTMLElement | null): void {
    if (n === this.step) return; this.step = n; this.box.replaceChildren(h('div', {}, h('b', {}, title), h('p', {}, text)), h('button', { class: 'skip', onclick: () => this.finish() }, n === 4 ? 'Got it' : 'Skip')); this.box.classList.remove('in'); void this.box.offsetWidth; this.box.classList.add('in'); this.mark(el);
  }
  private finish(): void { data.progress.taught = true; store(); this.stop(); this.step = 99; }
  tick(): void {
    if (this.step === 99) return;
    const p = this.play, g = p.game, now = performance.now(), hog = p.button('hedgehog');
    if (!g.towers.length) {
      this.say(0, 'The balloons want the prize pumpkin!', 'Drag the hedgehog onto the grass, close to the path.', hog);
      // A hand drags from the tray to a good first spot, over and over.
      const a = hog.getBoundingClientRect(), b = p.view.toScreen(this.spot.x, this.spot.y), q = (now / 2600) % 1, e = q < 0.15 ? 0 : q < 0.75 ? 0.5 - 0.5 * Math.cos(((q - 0.15) / 0.6) * Math.PI) : 1, held = p.root.classList.contains('placing');
      this.hand.style.opacity = held ? '0' : q > 0.9 ? `${(1 - q) * 10}` : q < 0.1 ? `${q * 10}` : '1'; this.hand.style.transform = `translate(${a.x + a.width * 0.5 + (b.x - a.x - a.width * 0.5) * e}px, ${a.y + a.height * 0.5 + (b.y + 30 - a.y - a.height * 0.5) * e}px)`;
      return;
    }
    this.hand.style.opacity = '0';
    if (g.round === 0) return this.say(1, 'Nice spot!', 'Place another if you like, then press Start.', p.button('go'));
    const up = g.towers.some((t) => t.levels[0] + t.levels[1] > 0);
    if (up) { if (this.step !== 4) this.until = now + 9000; this.say(4, 'That is all there is to it', 'Spend seeds on defenders and upgrades. Keep balloons away from the pumpkin.', null); if (now > this.until) this.finish(); return; }
    if (!p.selected) return this.say(2, 'Every pop pays', 'Tap your hedgehog to see its upgrades.', null);
    this.say(3, 'Grow it your way', 'Two paths each. Pick an upgrade you can afford.', document.querySelector<HTMLElement>('.card.can'));
  }
}
