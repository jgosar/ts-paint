import { Component, ChangeDetectionStrategy, OnInit, ViewChild, output } from '@angular/core';
import { StretchSkewParams } from 'src/app/types/action-params/stretch-skew-params';
import { IntegerInputComponent } from '../inputs/integer-input/integer-input.component';

@Component({
    selector: 'tsp-stretch-skew-window',
    templateUrl: './stretch-skew-window.component.html',
    styleUrls: ['./stretch-skew-window.component.less'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class StretchSkewWindowComponent implements OnInit {
  @ViewChild('stretchHorizontalInput', { static: true })
  stretchHorizontalInput: IntegerInputComponent;

  readonly saveChanges = output<StretchSkewParams>();
  readonly cancel = output<void>();

  stretchHorizontal: number = 100;
  stretchVertical: number = 100;

  ngOnInit(): void {
    this.stretchHorizontalInput.focus();
  }

  okClicked() {
    this.saveChanges.emit({ stretch: { horizontal: this.stretchHorizontal, vertical: this.stretchVertical } });
  }
}
