import { Component, ChangeDetectionStrategy, computed, input } from '@angular/core';
import { Point } from 'src/app/types/base/point';

@Component({
    selector: 'tsp-footer-info',
    templateUrl: './footer-info.component.html',
    styleUrls: ['./footer-info.component.less'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class FooterInfoComponent {
  readonly helpText = input<string>();
  readonly shapeStart = input<Point>();
  readonly shapeDimensions = input<Point>();

  protected readonly shapeStartLabel = computed(() => {
    const start: Point | undefined = this.shapeStart();
    return start ? start.w + ',' + start.h : '';
  });
  protected readonly shapeDimensionsLabel = computed(() => {
    const dimensions: Point | undefined = this.shapeDimensions();
    return dimensions ? dimensions.w + 'x' + dimensions.h : '';
  });
}
