// Ambient types for the type check of game.js (`npm run typecheck`). Nothing here ships to the browser.
interface Window {
  webkitAudioContext: typeof AudioContext;
  morbidBusy: () => boolean;
  morbidSettings: { set(key: string, value: string): void; get(key: string): unknown };
  morbidBuilder: { weekly(d?: Date): string; raceWeekly(): void; code(): string; load(code: string): boolean; paint(slot: number, piece: string): boolean; race(): void; open(note?: string): void; link(): string };
  morbidShop: unknown; morbidProfile: unknown; morbidI18n: unknown; morbidMutators: unknown;
  morbidShips: unknown; morbidStory: unknown; morbidSeason: unknown; morbidPhoto: unknown; morbidMissions: unknown; morbidErrors: unknown;
}
// The game reads data-* attributes and styles from elements found with querySelector(All).
interface Element { dataset: DOMStringMap; style: CSSStyleDeclaration; disabled?: boolean }
// Event targets in click/key handlers are elements.
interface EventTarget { closest?(selector: string): Element | null; tagName?: string; blur?(): void }
interface ScreenOrientation { lock?(orientation: string): Promise<void> }
interface HTMLCanvasElement { captureStream(frameRate?: number): MediaStream }
