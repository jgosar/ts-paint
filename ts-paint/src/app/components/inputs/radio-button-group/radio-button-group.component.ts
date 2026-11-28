import { Component, ChangeDetectionStrategy, input, output } from '@angular/core';
import { RadioButtonOption } from './radio-button-option';

@Component({
    selector: 'tsp-radio-button-group',
    templateUrl: './radio-button-group.component.html',
    styleUrls: ['./radio-button-group.component.less'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: false
})
export class RadioButtonGroupComponent {
  readonly options = input<RadioButtonOption<any>[]>([]);
  readonly selectedOption = input<RadioButtonOption<any>>();
  readonly disabled = input<boolean>(false);
  readonly selectedOptionChange = output<RadioButtonOption<any>>();

  groupName: string = 'RadioButtonGroup' + Math.floor(Math.random() * 1000000);
}
