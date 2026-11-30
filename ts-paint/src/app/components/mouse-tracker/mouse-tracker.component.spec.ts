import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { MouseTrackerComponent } from './mouse-tracker.component';
import { createImage } from '../../helpers/image.helpers';
import { WHITE } from '../../../testing/image-test.helpers';
import { TspMouseEvent } from '../../types/mouse-tracker/tsp-mouse-event';
import { MouseButton } from '../../types/mouse-tracker/mouse-button';
import { TspPinchEvent } from '../../types/mouse-tracker/tsp-pinch-event';

describe('MouseTrackerComponent', () => {
  let fixture: ComponentFixture<MouseTrackerComponent>;
  let component: MouseTrackerComponent;
  let moves: TspMouseEvent[];
  let downs: TspMouseEvent[];
  let ups: TspMouseEvent[];
  let scrolls: TspMouseEvent[];
  let pinches: TspPinchEvent[];
  // 10x10 image at zoom 2 => tracker is 20x20 css px; the browser applies a css zoom of 1.5 so it measures 30x30
  const RECT_LEFT: number = 100;
  const RECT_TOP: number = 50;
  const CSS_ZOOM: number = 1.5;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ declarations: [MouseTrackerComponent] }).compileComponents();
    fixture = TestBed.createComponent(MouseTrackerComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('image', createImage(10, 10, WHITE));
    fixture.componentRef.setInput('zoom', 2);
    fixture.detectChanges();
    moves = [];
    downs = [];
    ups = [];
    scrolls = [];
    pinches = [];
    component.mouseMove.subscribe((e) => moves.push(e));
    component.mouseDown.subscribe((e) => downs.push(e));
    component.mouseUp.subscribe((e) => ups.push(e));
    component.mouseScroll.subscribe((e) => scrolls.push(e));
    component.pinchZoom.subscribe((e) => pinches.push(e));
    stubRect(20 * CSS_ZOOM, 20 * CSS_ZOOM);
  });

  function tracker(): HTMLDivElement {
    return fixture.nativeElement.querySelector('.tsp-mouse-tracker__div');
  }

  function stubRect(width: number, height: number) {
    vi.spyOn(tracker(), 'getBoundingClientRect').mockReturnValue({
      left: RECT_LEFT,
      top: RECT_TOP,
      x: RECT_LEFT,
      y: RECT_TOP,
      width,
      height,
      right: RECT_LEFT + width,
      bottom: RECT_TOP + height,
      toJSON: () => ({}),
    });
  }

  /**
   * Dispatches a mouse pointer event at the given position in zoomed css px relative to the tracker (before the css
   * zoom). Like a browser, it sets `button` to -1 (no button change) on events other than presses and releases.
   */
  function fire(type: string, w: number, h: number, init: PointerEventInit = {}): PointerEvent {
    const changesButton: boolean = ['pointerdown', 'pointerup', 'contextmenu'].includes(type);
    const event: PointerEvent = new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerType: 'mouse',
      button: changesButton ? MouseButton.LEFT : -1,
      clientX: RECT_LEFT + w * CSS_ZOOM,
      clientY: RECT_TOP + h * CSS_ZOOM,
      ...init,
    });
    tracker().dispatchEvent(event);
    return event;
  }

  /** A touch at the given position in zoomed css px relative to the tracker (before the css zoom) */
  function touchAt(identifier: number, w: number, h: number): Touch {
    return new Touch({
      identifier,
      target: tracker(),
      clientX: RECT_LEFT + w * CSS_ZOOM,
      clientY: RECT_TOP + h * CSS_ZOOM,
    });
  }

  /** Dispatches a touch event; `touches` are the fingers on the screen afterwards, `changed` the ones of the event */
  function fireTouch(type: string, touches: Touch[], changed: Touch[]): TouchEvent {
    const event: TouchEvent = new TouchEvent(type, {
      touches,
      changedTouches: changed,
      targetTouches: touches,
      bubbles: true,
      cancelable: true,
    });
    tracker().dispatchEvent(event);
    return event;
  }

  function tap(w: number, h: number): TouchEvent[] {
    const finger: Touch = touchAt(1, w, h);
    return [fireTouch('touchstart', [finger], [finger]), fireTouch('touchend', [], [finger])];
  }

  it('sizes the tracker div to the zoomed image', () => {
    expect(tracker().style.width).toBe('20px');
    expect(tracker().style.height).toBe('20px');

    fixture.componentRef.setInput('zoom', 4);
    fixture.detectChanges();
    expect(tracker().style.width).toBe('40px');
    expect(tracker().style.height).toBe('40px');
  });

  it('uses a 1x1 size when there is no image', () => {
    fixture.componentRef.setInput('image', undefined);
    fixture.componentRef.setInput('zoom', 3);
    fixture.detectChanges();
    expect(tracker().style.width).toBe('3px');
    expect(tracker().style.height).toBe('3px');
  });

  it('converts client coordinates through the css zoom ratio and un-zooms them into image pixels', () => {
    fire('pointermove', 10, 5);
    expect(moves).toEqual([{ point: { w: 5, h: 2 }, outsideCanvas: false, shiftKey: false }]);
  });

  it('floors to the pixel containing the zoomed position', () => {
    fire('pointermove', 7, 3);
    expect(moves[0].point).toEqual({ w: 3, h: 1 });
  });

  it('assumes no css zoom when the tracker has no measured width', () => {
    stubRect(0, 0);
    fire('pointermove', 10 / CSS_ZOOM, 6 / CSS_ZOOM);
    expect(moves[0].point).toEqual({ w: 5, h: 3 });
  });

  it('reaches every image pixel when one css px covers several of them, using fractional pointer coordinates', () => {
    // A 10x10 image at zoom 0.5 is 5 css px wide; on a 2x screen each image pixel is half a css px (one device px)
    fixture.componentRef.setInput('zoom', 0.5);
    fixture.detectChanges();
    stubRect(5, 5);
    for (const clientX of [0, 0.5, 1, 1.5, 2.5]) {
      tracker().dispatchEvent(
        new PointerEvent('pointermove', {
          pointerType: 'mouse',
          button: -1,
          clientX: RECT_LEFT + clientX,
          clientY: RECT_TOP + 0.5,
        })
      );
    }
    expect(moves.map((m) => m.point)).toEqual([
      { w: 0, h: 1 },
      { w: 1, h: 1 },
      { w: 2, h: 1 },
      { w: 3, h: 1 },
      { w: 5, h: 1 },
    ]);
  });

  it('clamps positions outside the image to its edge pixels', () => {
    fire('pointermove', 100, -40);
    fire('pointermove', -5, 300);
    expect(moves.map((m) => m.point)).toEqual([
      { w: 9, h: 0 },
      { w: 0, h: 9 },
    ]);
  });

  it('reports the shift key on moves, downs and ups', () => {
    fire('pointermove', 0, 0, { shiftKey: true });
    fire('pointerdown', 0, 0, { shiftKey: true });
    fire('pointerup', 0, 0, { shiftKey: true });
    expect(moves[0].shiftKey).toBe(true);
    expect(downs[0].shiftKey).toBe(true);
    expect(ups[0].shiftKey).toBe(true);
  });

  it('emits mouseDown with the pressed button for the left and right buttons', () => {
    fire('pointerdown', 2, 2, { button: MouseButton.LEFT });
    fire('pointerup', 2, 2, { button: MouseButton.LEFT });
    fire('pointerdown', 4, 6, { button: MouseButton.RIGHT });
    expect(downs).toEqual([
      { point: { w: 1, h: 1 }, button: MouseButton.LEFT, outsideCanvas: false, shiftKey: false },
      { point: { w: 2, h: 3 }, button: MouseButton.RIGHT, outsideCanvas: false, shiftKey: false },
    ]);
  });

  it('ignores the middle button, including the mouseup that follows it', () => {
    fire('pointerdown', 2, 2, { button: MouseButton.MIDDLE });
    fire('pointerup', 2, 2, { button: MouseButton.MIDDLE });
    expect(downs).toEqual([]);
    expect(ups).toEqual([]);
  });

  it('treats a second button pressed or released during a press (a pointermove with a button) as a down or an up', () => {
    fire('pointerdown', 2, 2, { button: MouseButton.LEFT, buttons: 1 });
    fire('pointermove', 4, 4, { button: MouseButton.RIGHT, buttons: 3 });
    expect(moves, 'a button change is not a move').toEqual([]);
    expect(downs.map((d) => d.button)).toEqual([MouseButton.LEFT, MouseButton.RIGHT]);

    fire('pointermove', 6, 6, { button: MouseButton.RIGHT, buttons: 1 });
    expect(ups).toEqual([{ point: { w: 3, h: 3 }, outsideCanvas: false, shiftKey: false }]);
    fire('pointerup', 6, 6, { button: MouseButton.LEFT, buttons: 0 });
    expect(ups.length, 'the press already ended').toBe(1);
  });

  it('emits mouseUp only after a mouseDown, and only once per press', () => {
    fire('pointerup', 2, 2);
    expect(ups).toEqual([]);

    fire('pointerdown', 2, 2);
    fire('pointerup', 6, 8);
    fire('pointerup', 6, 8);
    expect(ups).toEqual([{ point: { w: 3, h: 4 }, outsideCanvas: false, shiftKey: false }]);
  });

  it('emits a move flagged outsideCanvas when the mouse leaves', () => {
    fire('pointerout', 50, 10);
    expect(moves).toEqual([{ point: { w: 9, h: 5 }, outsideCanvas: true, shiftKey: false }]);
  });

  it('starts a press when the mouse enters with a button already held down', () => {
    fire('pointerover', 4, 4, { buttons: 1 });
    expect(downs).toEqual([{ point: { w: 2, h: 2 }, button: MouseButton.LEFT, outsideCanvas: false, shiftKey: false }]);

    fire('pointerover', 6, 6, { buttons: 1 });
    expect(downs.length, 'no second down while already pressed').toBe(1);
  });

  it('starts the press with the right button when the mouse enters with only the right button held', () => {
    fire('pointerover', 4, 4, { buttons: 2 });
    expect(downs.map((d) => d.button)).toEqual([MouseButton.RIGHT]);
  });

  it('ignores touch pointer events, which are handled through the touch events', () => {
    const touch: PointerEventInit = { pointerType: 'touch', buttons: 1 };
    fire('pointerover', 2, 2, touch);
    fire('pointerdown', 2, 2, touch);
    fire('pointermove', 4, 4, touch);
    fire('pointerup', 4, 4, touch);
    fire('pointerout', 4, 4, touch);
    expect([...moves, ...downs, ...ups]).toEqual([]);
  });

  it('fires the deferred mouseUp at the last mouse-out position when re-entering with no buttons pressed', () => {
    fire('pointerdown', 2, 2);
    fire('pointerout', 30, 12);
    fire('pointerover', 8, 8, { buttons: 0 });

    expect(ups).toEqual([{ point: { w: 9, h: 6 }, outsideCanvas: false, shiftKey: false }]);
    fire('pointerup', 8, 8);
    expect(ups.length, 'press is finished').toBe(1);
  });

  it('does nothing when re-entering with no buttons pressed and no press in progress', () => {
    fire('pointerover', 8, 8, { buttons: 0 });
    expect(downs).toEqual([]);
    expect(ups).toEqual([]);
  });

  it('keeps the press alive when the mouse leaves and comes back with the button still held', () => {
    fire('pointerdown', 2, 2);
    fire('pointerout', 30, 12);
    fire('pointerover', 8, 8, { buttons: 1 });
    expect(ups).toEqual([]);
    expect(downs.length).toBe(1);
  });

  it('emits the wheel delta in notches (deltaY / -100) with the pointer position', () => {
    tracker().dispatchEvent(
      new WheelEvent('wheel', { deltaY: -100, clientX: RECT_LEFT + 10 * CSS_ZOOM, clientY: RECT_TOP + 10 * CSS_ZOOM })
    );
    tracker().dispatchEvent(new WheelEvent('wheel', { deltaY: 250, clientX: RECT_LEFT, clientY: RECT_TOP }));
    expect(scrolls).toEqual([
      { point: { w: 5, h: 5 }, wheelDelta: 1 },
      { point: { w: 0, h: 0 }, wheelDelta: -2.5 },
    ]);
  });

  describe('touch', () => {
    it('reports a tap as a left mouseDown and a mouseUp, and keeps the browser from synthesising mouse events', () => {
      const [start, end]: TouchEvent[] = tap(10, 5);
      expect(start.defaultPrevented).toBe(true);
      expect(end.defaultPrevented).toBe(true);
      expect(downs).toEqual([
        { point: { w: 5, h: 2 }, button: MouseButton.LEFT, outsideCanvas: false, shiftKey: false },
      ]);
      expect(ups).toEqual([{ point: { w: 5, h: 2 }, outsideCanvas: false, shiftKey: false }]);
    });

    it('reports a finger that moves as a mouseDown where it landed, mouseMoves and a mouseUp, and never scrolls', () => {
      const finger: Touch = touchAt(2, 2, 2);
      expect(fireTouch('touchstart', [finger], [finger]).defaultPrevented).toBe(true);
      expect(fireTouch('touchmove', [touchAt(2, 10, 6)], [touchAt(2, 10, 6)]).defaultPrevented).toBe(true);
      expect(fireTouch('touchend', [], [touchAt(2, 16, 8)]).defaultPrevented).toBe(true);
      expect(downs).toEqual([
        { point: { w: 1, h: 1 }, button: MouseButton.LEFT, outsideCanvas: false, shiftKey: false },
      ]);
      expect(moves).toEqual([{ point: { w: 5, h: 3 }, outsideCanvas: false, shiftKey: false }]);
      expect(ups).toEqual([{ point: { w: 8, h: 4 }, outsideCanvas: false, shiftKey: false }]);
    });

    it('reports a pinch with the image points under the middle of the fingers, not rounded to pixels', () => {
      const first: Touch = touchAt(1, 0, 0);
      fireTouch('touchstart', [first], [first]);
      expect(fireTouch('touchstart', [first, touchAt(2, 10, 0)], [touchAt(2, 10, 0)]).defaultPrevented).toBe(true);
      expect(pinches, 'the pinch start only sets the anchor').toEqual([]);
      expect(fireTouch('touchmove', [first, touchAt(2, 12, 1)], [touchAt(2, 12, 1)]).defaultPrevented).toBe(true);
      expect(pinches).toEqual([{ anchor: { w: 2.5, h: 0 }, centre: { w: 3, h: 0.25 }, zoomIn: undefined }]);
      fireTouch('touchmove', [first, touchAt(2, 16, 0)], [touchAt(2, 16, 0)]);
      expect(pinches[1]).toEqual({ anchor: { w: 2.5, h: 0 }, centre: { w: 4, h: 0 }, zoomIn: true });
      fireTouch('touchmove', [first, touchAt(2, 8, 0)], [touchAt(2, 8, 0)]);
      expect(pinches[2]).toEqual({ anchor: { w: 2.5, h: 0 }, centre: { w: 2, h: 0 }, zoomIn: false });
      expect(fireTouch('touchend', [], [first, touchAt(2, 8, 0)]).defaultPrevented).toBe(true);
      expect(downs).toEqual([]);
    });

    it('releases a drawing finger on touchcancel', () => {
      const finger: Touch = touchAt(1, 2, 2);
      fireTouch('touchstart', [finger], [finger]);
      fireTouch('touchmove', [touchAt(1, 12, 2)], [touchAt(1, 12, 2)]);
      expect(fireTouch('touchcancel', [], [touchAt(1, 12, 2)]).defaultPrevented).toBe(true);
      expect(ups).toEqual([{ point: { w: 6, h: 1 }, outsideCanvas: false, shiftKey: false }]);
    });

    it('does not interfere with the mouse: a pointerup without a pointerdown after a tap emits nothing', () => {
      tap(2, 2);
      fire('pointerup', 2, 2);
      expect(ups.length).toBe(1);
    });
  });

  it('prevents text selection and the context menu', () => {
    const selectStart: Event = new Event('selectstart', { bubbles: true, cancelable: true });
    tracker().dispatchEvent(selectStart);
    expect(component.onSelectStart()).toBe(false);
    expect(selectStart.defaultPrevented).toBe(true);

    const contextMenu: MouseEvent = fire('contextmenu', 1, 1, { button: MouseButton.RIGHT });
    expect(contextMenu.defaultPrevented).toBe(true);
  });
});
