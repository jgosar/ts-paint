import { Component, ChangeDetectionStrategy, ElementRef, computed, input, output } from '@angular/core';
import { MenuItem } from '../../types/menu/menu-item';

/** A menu item prepared for the template, with its hotkey label built once */
export interface MenuEntry {
  item: MenuItem;
  hotkeyLabel?: string;
  menus?: MenuEntry[];
}

function toMenuEntry(item: MenuItem): MenuEntry {
  return {
    item,
    hotkeyLabel: item.hotkeys?.join('+'),
    menus: item.menus?.map(toMenuEntry),
  };
}

@Component({
  selector: 'tsp-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.less'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MenuComponent {
  readonly menuStructure = input<MenuItem[]>();
  readonly itemSelected = output<MenuItem>();

  protected readonly entries = computed<MenuEntry[]>(() => (this.menuStructure() ?? []).map(toMenuEntry));

  constructor(private _element: ElementRef) {
    _element.nativeElement.setAttribute('tabindex', '-1'); // This makes the menu parent focusable
  }

  focusMenu() {
    this._element.nativeElement.focus();
  }

  /** A click on an item that holds a submenu selects nothing; that includes the clicks bubbling up from its submenu */
  selectItem(item: MenuItem) {
    if (!item.disabled && !item.menus) {
      this.itemSelected.emit(item);
    }
  }
}
