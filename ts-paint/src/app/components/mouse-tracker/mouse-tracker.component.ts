import {
  Component,
  ChangeDetectionStrategy,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  EventEmitter,
  ViewChild,
  ElementRef,
} from '@angular/core';
import { Point } from '../../types/base/point';
import { TspMouseEvent } from 'src/app/types/mouse-tracker/tsp-mouse-event';
import { TspPinchEvent } from 'src/app/types/mouse-tracker/tsp-pinch-event';
import { MouseButton } from 'src/app/types/mouse-tracker/mouse-button';
import { constrainPointToImage, unzoomPoint } from 'src/app/helpers/image.helpers';
import { ClientPoint, TouchGesture, TouchGestureRecognizer, TouchPoint } from './touch-gesture-recognizer';

/**
 * The invisible layer over the image that turns mouse and touch input into events in image pixels. Touch input goes
 * through a TouchGestureRecognizer: one finger draws like the left mouse button, two fingers pan and pinch to zoom.
 * The browser gets none of the touch events, so it neither scrolls nor synthesises mouse events for them.
 */
@Component({
  selector: 'tsp-mouse-tracker',
  templateUrl: './mouse-tracker.component.html',
  styleUrls: ['./mouse-tracker.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MouseTrackerComponent implements OnChanges, OnDestroy {
  @Input()
  zoom: number = 1;
  @Input()
  image: ImageData;
  @Output()
  mouseMove: EventEmitter<TspMouseEvent> = new EventEmitter<TspMouseEvent>();
  @Output()
  mouseUp: EventEmitter<TspMouseEvent> = new EventEmitter<TspMouseEvent>();
  @Output()
  mouseDown: EventEmitter<TspMouseEvent> = new EventEmitter<TspMouseEvent>();
  @Output()
  mouseScroll: EventEmitter<TspMouseEvent> = new EventEmitter<TspMouseEvent>();
  @Output()
  pinchZoom: EventEmitter<TspPinchEvent> = new EventEmitter<TspPinchEvent>();

  zoomedWidth: number = 0;
  zoomedHeight: number = 0;
  private _mouseIsDown: boolean = false;
  private _lastMouseOut: MouseEvent;
  private _touchGestures: TouchGestureRecognizer = new TouchGestureRecognizer(this.onTouchGesture.bind(this));
  /** The image point under the middle of the fingers when the current pinch started */
  private _pinchAnchor: Point;
  @ViewChild('trackerDiv', { static: true })
  private _trackerDiv: ElementRef<HTMLDivElement>;

  ngOnChanges(): void {
    this.zoomedWidth = (this.image?.width ?? 1) * this.zoom;
    this.zoomedHeight = (this.image?.height ?? 1) * this.zoom;
  }

  ngOnDestroy(): void {
    this._touchGestures.destroy();
  }

  onSelectStart(): boolean {
    return false;
  }

  // The mouse (and pen) is tracked with pointer events rather than mouse events, because only pointer events have
  // fractional coordinates. With a high device pixel ratio and a zoom below 100%, one css px covers several image
  // pixels, and whole css px coordinates would leave some of those pixels unreachable. Touch has its own handlers.

  onPointerMove(event: PointerEvent) {
    if (isTouch(event)) {
      return;
    }
    if (event.button !== NO_BUTTON_CHANGE) {
      // Pressing or releasing a button while another one is held fires a pointermove, not a pointerdown/pointerup
      if (event.buttons & buttonFlag(event.button)) {
        this.press(event, event.button);
      } else {
        this.release(event);
      }
      return;
    }
    this.move(event, false);
  }

  onPointerDown(event: PointerEvent) {
    if (!isTouch(event)) {
      this.press(event, event.button);
    }
  }

  onPointerUp(event: PointerEvent) {
    if (!isTouch(event)) {
      this.release(event);
    }
  }

  onPointerOver(event: PointerEvent) {
    if (isTouch(event)) {
      return;
    }
    if (!this._mouseIsDown && event.buttons !== 0) {
      this.press(event, heldButton(event.buttons));
    }
    if (this._mouseIsDown && event.buttons === 0) {
      this.release(this._lastMouseOut || event);
    }
  }

  onPointerOut(event: PointerEvent) {
    if (isTouch(event)) {
      return;
    }
    this.move(event, true);
    this._lastMouseOut = event;
  }

  private move(event: MouseEvent, outsideCanvas: boolean) {
    this.mouseMove.emit({
      point: this.getEventPoint(event),
      outsideCanvas,
      shiftKey: event.shiftKey,
    });
  }

  private release(event: MouseEvent) {
    if (this._mouseIsDown) {
      this._mouseIsDown = false;
      this.mouseUp.emit({
        point: this.getEventPoint(event),
        outsideCanvas: false,
        shiftKey: event.shiftKey,
      });
    }
  }

  private press(event: MouseEvent, button: number) {
    if (button !== MouseButton.MIDDLE) {
      this._mouseIsDown = true;
      this.mouseDown.emit({
        point: this.getEventPoint(event),
        button,
        outsideCanvas: false,
        shiftKey: event.shiftKey,
      });
    }
  }

  onMouseScroll(event: WheelEvent) {
    const wheelDelta: number = event.deltaY !== undefined ? event.deltaY / -100 : event.detail / -3;
    this.mouseScroll.emit({ point: this.getEventPoint(event), wheelDelta });
  }

  onTouchStart(event: TouchEvent) {
    consume(event);
    this._touchGestures.touchStart(touchPoints(event.touches), touchPoints(event.changedTouches));
  }

  onTouchMove(event: TouchEvent) {
    consume(event);
    this._touchGestures.touchMove(touchPoints(event.touches));
  }

  onTouchEnd(event: TouchEvent) {
    consume(event);
    this._touchGestures.touchEnd(touchPoints(event.touches), touchPoints(event.changedTouches));
  }

  onTouchCancel(event: TouchEvent) {
    consume(event);
    this._touchGestures.touchCancel(touchPoints(event.touches), touchPoints(event.changedTouches));
  }

  private onTouchGesture(gesture: TouchGesture) {
    switch (gesture.type) {
      case 'press':
        this.mouseDown.emit({
          point: this.getEventPoint(gesture.point),
          button: MouseButton.LEFT,
          outsideCanvas: false,
          shiftKey: false,
        });
        break;
      case 'drag':
        this.mouseMove.emit({ point: this.getEventPoint(gesture.point), outsideCanvas: false, shiftKey: false });
        break;
      case 'release':
        this.mouseUp.emit({ point: this.getEventPoint(gesture.point), outsideCanvas: false, shiftKey: false });
        break;
      case 'pinchStart':
        this._pinchAnchor = this.getImagePoint(gesture.centre);
        break;
      case 'pinch':
        this.pinchZoom.emit({
          anchor: this._pinchAnchor,
          centre: this.getImagePoint(gesture.centre),
          zoomIn: gesture.zoomIn,
        });
        break;
    }
  }

  /** The image pixel under the event */
  private getEventPoint(event: ClientPoint): Point {
    const eventPoint: Point = unzoomPoint(this.getLocalPoint(event), this.zoom);
    return constrainPointToImage(this.image, eventPoint);
  }

  /** The image point under the event, not rounded to a pixel and not kept within the image */
  private getImagePoint(event: ClientPoint): Point {
    const localPoint: Point = this.getLocalPoint(event);
    return { w: localPoint.w / this.zoom, h: localPoint.h / this.zoom };
  }

  /** The event's position in zoomed css px from the top left of the tracker */
  private getLocalPoint(event: ClientPoint): Point {
    // The bounding rect is affected by CSS zoom (see PixelScalingService) while zoomedWidth is not, so the ratio
    // between them converts client coordinates into the tracker's own coordinate space.
    const rect: DOMRect = this._trackerDiv.nativeElement.getBoundingClientRect();
    const scale: number = rect.width > 0 ? this.zoomedWidth / rect.width : 1;
    return { w: (event.clientX - rect.left) * scale, h: (event.clientY - rect.top) * scale };
  }
}

/** PointerEvent.button of an event that did not press or release a button */
const NO_BUTTON_CHANGE: number = -1;

/** PointerEvent.button (0 left, 1 middle, 2 right, 3 back, 4 forward, 5 pen eraser) to its PointerEvent.buttons bit */
function buttonFlag(button: number): number {
  return [1, 4, 2, 8, 16, 32][button] ?? 0;
}

/** The button that a press with these PointerEvent.buttons held is made with: left before right before middle */
function heldButton(buttons: number): MouseButton {
  if (buttons & buttonFlag(MouseButton.LEFT)) {
    return MouseButton.LEFT;
  }
  return buttons & buttonFlag(MouseButton.RIGHT) ? MouseButton.RIGHT : MouseButton.MIDDLE;
}

/** Touch pointers are handled by the touch events (see TouchGestureRecognizer) */
function isTouch(event: PointerEvent): boolean {
  return event.pointerType === 'touch';
}

/** Keeps the browser from scrolling or synthesising mouse events for a touch: every touch belongs to the canvas */
function consume(event: TouchEvent) {
  if (event.cancelable) {
    event.preventDefault();
  }
}

function touchPoints(touches: TouchList): TouchPoint[] {
  return Array.from(touches, (touch) => ({
    identifier: touch.identifier,
    clientX: touch.clientX,
    clientY: touch.clientY,
  }));
}
