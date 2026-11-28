import { Component, ChangeDetectionStrategy, ViewChild, OnInit, input, linkedSignal, output } from '@angular/core';
import { Point } from '../../types/base/point';
import { IntegerInputComponent } from '../inputs/integer-input/integer-input.component';

@Component({
    selector: 'tsp-attributes-window',
    templateUrl: './attributes-window.component.html',
    styleUrls: ['./attributes-window.component.less'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class AttributesWindowComponent implements OnInit {
  @ViewChild('widthInput', { static: true })
  widthInput: IntegerInputComponent;

  readonly image = input.required<ImageData>();
  readonly saveChanges = output<Point>();
  readonly cancel = output<void>();

  /** The fields start at the image's size, and a new image resets them */
  readonly width = linkedSignal(() => this.image().width);
  readonly height = linkedSignal(() => this.image().height);

  ngOnInit(): void {
    this.widthInput.focus();
  }

  okClicked() {
    this.saveChanges.emit({ w: this.width(), h: this.height() });
  }
}
