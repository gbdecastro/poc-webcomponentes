import {
  AfterViewInit,
  Component,
  ViewEncapsulation,
} from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: '<router-outlet />',
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class ComponenteRaiz implements AfterViewInit {
  constructor(private readonly roteador: Router) {}

  ngAfterViewInit(): void {
    this.roteador.initialNavigation();
  }
}
