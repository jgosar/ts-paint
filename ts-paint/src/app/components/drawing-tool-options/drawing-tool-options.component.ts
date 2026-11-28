import { Component, ChangeDetectionStrategy, computed, input, output } from '@angular/core';
import { DrawingToolOptions } from 'src/app/types/drawing-tools/drawing-tool-options';
import { DrawingToolType } from 'src/app/types/drawing-tools/drawing-tool-type';
import { BrushShape } from '../../types/drawing-tools/brush-shape';
import { FillType } from 'src/app/types/drawing-tools/fill-type';

type DisplayedPicker =
  | 'fillTypePicker'
  | 'lineThicknessPicker'
  | 'eraserSizePicker'
  | 'brushShapePicker'
  | 'drawOpaquePicker';

@Component({
  selector: 'tsp-drawing-tool-options',
  templateUrl: './drawing-tool-options.component.html',
  styleUrls: ['./drawing-tool-options.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class DrawingToolOptionsComponent {
  readonly selectedTool = input<DrawingToolType>();
  readonly options = input<DrawingToolOptions>();
  readonly optionsChange = output<Partial<DrawingToolOptions>>();

  protected readonly displayedPicker = computed<DisplayedPicker | undefined>(() => {
    switch (this.selectedTool()) {
      case DrawingToolType.rectangleSelect:
      case DrawingToolType.text:
        return 'drawOpaquePicker';
      case DrawingToolType.rectangle:
        return 'fillTypePicker';
      case DrawingToolType.line:
        return 'lineThicknessPicker';
      case DrawingToolType.eraser:
        return 'eraserSizePicker';
      case DrawingToolType.brush:
        return 'brushShapePicker';
      default:
        return undefined;
    }
  });
  protected readonly selectedFillType = computed<FillType>(() => this.options()[DrawingToolType.rectangle].fillType);
  protected readonly selectedLineThickness = computed<number>(() => this.options()[DrawingToolType.line].thickness);
  protected readonly selectedEraserSize = computed<number>(() => this.options()[DrawingToolType.eraser].size);
  protected readonly selectedBrushShape = computed<BrushShape>(() => this.options()[DrawingToolType.brush].shape);
  protected readonly selectedDrawOpaque = computed<boolean>(
    () => this.options()[DrawingToolType.rectangleSelect].drawOpaque
  );

  changeSelectedLineThickness(thickness: number) {
    const changes: Partial<DrawingToolOptions> = { [DrawingToolType.line]: { thickness } };

    this.optionsChange.emit(changes);
  }

  changeSelectedEraserSize(size: number) {
    const changes: Partial<DrawingToolOptions> = { [DrawingToolType.eraser]: { size } };
    this.optionsChange.emit(changes);
  }

  changeSelectedBrushShape(shape: BrushShape) {
    const changes: Partial<DrawingToolOptions> = { [DrawingToolType.brush]: { shape } };
    this.optionsChange.emit(changes);
  }

  changeDrawOpaque(drawOpaque: boolean) {
    const changes: Partial<DrawingToolOptions> = { [DrawingToolType.rectangleSelect]: { drawOpaque } };
    this.optionsChange.emit(changes);
  }

  changeSelectedFillType(fillType: FillType) {
    const changes: Partial<DrawingToolOptions> = {};

    if (this.selectedTool() === DrawingToolType.rectangle) {
      changes[DrawingToolType.rectangle] = { fillType };
    }

    this.optionsChange.emit(changes);
  }
}
