import { Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Dialogo de confirmacion reutilizable para operaciones destructivas
 * (anular, dar de baja, registrar). El padre controla `open`, el mensaje y el
 * estado `busy` mientras la operacion esta en curso.
 */
@Component({
  selector: 'app-confirmation-dialog',
  standalone: true,
  templateUrl: './confirmation-dialog.component.html',
  styleUrl: './confirmation-dialog.component.css',
})
export class ConfirmationDialogComponent {
  @Input() open = false;
  @Input() message = '';
  @Input() acceptLabel = 'Aceptar';
  @Input() cancelLabel = 'Cancelar';
  @Input() busy = false;
  @Input() variant: 'default' | 'person-status' = 'default';

  @Output() readonly accepted = new EventEmitter<void>();
  @Output() readonly canceled = new EventEmitter<void>();

  accept(): void {
    if (this.busy) return;
    this.accepted.emit();
  }

  cancel(): void {
    if (this.busy) return;
    this.canceled.emit();
  }
}
