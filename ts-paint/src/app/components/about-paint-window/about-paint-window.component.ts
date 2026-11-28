import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { getOsVersion } from 'src/app/helpers/environment.helpers';

@Component({
    selector: 'tsp-about-paint-window',
    templateUrl: './about-paint-window.component.html',
    styleUrls: ['./about-paint-window.component.less'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AboutPaintWindowComponent {
  readonly ok = output<void>();

  osVersion: string = getOsVersion();
}
