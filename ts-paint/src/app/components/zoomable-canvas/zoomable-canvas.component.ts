import { Component, ChangeDetectionStrategy, ViewChild, ElementRef, computed, effect, input } from '@angular/core';
import { Point } from '../../types/base/point';
import { Color } from '../../types/base/color';
import { getVisiblePartSize, makeColorTransparent } from '../../helpers/image.helpers';

@Component({
  selector: 'tsp-zoomable-canvas',
  templateUrl: './zoomable-canvas.component.html',
  styleUrls: ['./zoomable-canvas.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class ZoomableCanvasComponent {
  readonly zoom = input<number>(1);
  readonly image = input<ImageData>();
  readonly parentImage = input<ImageData>();
  readonly offset = input<Point>({ w: 0, h: 0 });
  readonly invertBackground = input<boolean>(false);
  /** Pixels of this color are not drawn (a selection while Draw Opaque is off) */
  readonly transparentColor = input<Color | undefined>(undefined);
  @ViewChild('imageCanvas', { static: true })
  imageCanvas: ElementRef<HTMLCanvasElement>;

  /** The canvas resolution: the part of the image inside the parent image, in image pixels. Independent of the zoom,
   * so zooming only rescales the canvas and does not draw it again. */
  private readonly _canvasSize = computed<Point>(() => {
    const image: ImageData | undefined = this.image();
    return image ? getVisiblePartSize(image, this.parentImage(), this.offset()) : { w: 0, h: 0 };
  });

  protected readonly zoomedWidth = computed(() => this._canvasSize().w * this.zoom());
  protected readonly zoomedHeight = computed(() => this._canvasSize().h * this.zoom());
  protected readonly zoomedOffsetW = computed(() => Math.max(this.offset()?.w ?? 0, 0) * this.zoom());
  protected readonly zoomedOffsetH = computed(() => Math.max(this.offset()?.h ?? 0, 0) * this.zoom());

  constructor() {
    effect(() => {
      const canvas: HTMLCanvasElement = this.imageCanvas.nativeElement;
      const size: Point = this._canvasSize();
      canvas.width = size.w;
      canvas.height = size.h;
      const image: ImageData | undefined = this.image();
      if (image) {
        const offset: Point = this.offset();
        const shownImage: ImageData = makeColorTransparent(image, this.transparentColor());
        canvas.getContext('2d').putImageData(shownImage, Math.min(offset.w, 0), Math.min(offset.h, 0));
      }
    });
  }
}
