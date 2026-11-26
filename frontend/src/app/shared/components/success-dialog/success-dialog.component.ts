import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Dialogo de exito reutilizable. Se cierra con la X, con el boton o con Escape.
 */
@Component({
  selector: 'app-success-dialog',
  standalone: true,
  templateUrl: './success-dialog.component.html',
  styleUrl: './success-dialog.component.css',
  host: { '(document:keydown.escape)': 'close()' },
})
export class SuccessDialogComponent {
  @Input() open = false;
  @Input() title = 'Registro exitoso';
  @Input() message = '';
  @Input() acceptLabel = 'Aceptar';

  @Output() readonly closed = new EventEmitter<void>();

  close(): void {
    if (!this.open) return;
    this.closed.emit();
  }
}
