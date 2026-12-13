import { Window } from 'happy-dom';

export function setupDom() {
  const win = new Window({ url: 'https://mwoya.test/' });
  const prev = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    Element: globalThis.Element,
    HTMLElement: globalThis.HTMLElement,
    SVGElement: globalThis.SVGElement,
    Event: globalThis.Event,
    MouseEvent: globalThis.MouseEvent
  };

  globalThis.window = win;
  globalThis.document = win.document;
  globalThis.Node = win.Node;
  globalThis.Element = win.Element;
  globalThis.HTMLElement = win.HTMLElement;
  globalThis.SVGElement = win.SVGElement;
  globalThis.Event = win.Event;
  globalThis.MouseEvent = win.MouseEvent;

  return {
    window: win,
    document: win.document,
    async teardown() {
      await win.happyDOM.close();
      for (const [k, v] of Object.entries(prev)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    }
  };
}
