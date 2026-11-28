import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { ALL_ERASER_SIZES } from 'src/app/types/drawing-tools/eraser-size';

@Component({
  selector: 'tsp-eraser-size-picker',
  templateUrl: './eraser-size-picker.component.html',
  styleUrls: ['./eraser-size-picker.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class EraserSizePickerComponent {
  readonly sizes: number[] = ALL_ERASER_SIZES;

  readonly selectedSize = input<number>();
  readonly selectedSizeChange = output<number>();

  selectSize(size: number) {
    this.selectedSizeChange.emit(size);
  }
}
