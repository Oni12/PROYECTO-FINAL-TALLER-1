import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

/** Componente raiz: solo aloja el `router-outlet`. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {}
