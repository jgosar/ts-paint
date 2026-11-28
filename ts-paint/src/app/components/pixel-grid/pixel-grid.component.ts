import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { createGridTile } from '../../helpers/grid.helpers';
import { loadImageToCanvas } from '../../helpers/canvas.helpers';

function createGridTileUrl(zoom: number): string {
  const canvas: HTMLCanvasElement = document.createElement('canvas');
  loadImageToCanvas(createGridTile(zoom), canvas);
  return `url(${canvas.toDataURL('image/png')})`;
}

/**
 * View > Zoom > Show Grid: lines between the pixels of the zoomed image, drawn over it. The lines are one css pixel
 * thick at any zoom, so they get thinner relative to the image pixels as the zoom grows.
 */
@Component({
  selector: 'tsp-pixel-grid',
  template: '',
  styleUrls: ['./pixel-grid.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
  host: {
    '[style.background-image]': 'tileUrl()',
    '[style.background-size.px]': 'zoom()',
    '[style.width.px]': 'width()',
    '[style.height.px]': 'height()',
  },
})
export class PixelGridComponent {
  readonly zoom = input<number>(1);
  readonly image = input.required<ImageData>();

  protected readonly tileUrl = computed(() => createGridTileUrl(this.zoom()));
  /** One pixel more than the zoomed image: room for the lines that close the grid on the right and at the bottom */
  protected readonly width = computed(() => this.image().width * this.zoom() + 1);
  protected readonly height = computed(() => this.image().height * this.zoom() + 1);
}
