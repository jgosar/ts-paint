import { Component, ChangeDetectionStrategy, ViewChild, ElementRef, computed, effect, input } from '@angular/core';
import { loadImageToCanvas } from '../../helpers/canvas.helpers';
import { Point } from '../../types/base/point';
import { drawDashedFrame } from '../../helpers/drawing.helpers';
import { getVisiblePartSize } from '../../helpers/image.helpers';

/** The frame's size and position, in css px */
interface Frame {
  width: number;
  height: number;
  left: number;
  top: number;
}

const NO_FRAME: Frame = { width: 0, height: 0, left: 0, top: 0 };

@Component({
  selector: 'tsp-selection-frame',
  templateUrl: './selection-frame.component.html',
  styleUrls: ['./selection-frame.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class SelectionFrameComponent {
  readonly zoom = input<number>(1);
  readonly image = input<ImageData>();
  readonly parentImage = input<ImageData>();
  readonly offset = input<Point>({ w: 0, h: 0 });

  // Static: the first effect run can already have an image to frame (the text box frame)
  @ViewChild('imageCanvas', { static: true })
  public imageCanvas: ElementRef<HTMLCanvasElement>;

  SELECTION_PADDING: 2 = 2;

  protected readonly frame = computed<Frame>(() => {
    const image: ImageData | undefined = this.image();
    if (!image) {
      return NO_FRAME;
    }
    const zoom: number = this.zoom();
    const offset: Point = this.offset();
    const size: Point = getVisiblePartSize(image, this.parentImage(), offset);
    return {
      width: size.w * zoom + 2 * this.SELECTION_PADDING,
      height: size.h * zoom + 2 * this.SELECTION_PADDING,
      left: Math.max(offset?.w ?? 0, 0) * zoom - this.SELECTION_PADDING,
      top: Math.max(offset?.h ?? 0, 0) * zoom - this.SELECTION_PADDING,
    };
  });

  constructor() {
    effect(() => {
      const frame: Frame = this.frame();
      if (frame !== NO_FRAME) {
        const dashedFrame: ImageData = new ImageData(frame.width, frame.height);
        drawDashedFrame(dashedFrame);
        loadImageToCanvas(dashedFrame, this.imageCanvas.nativeElement);
      }
    });
  }
}
