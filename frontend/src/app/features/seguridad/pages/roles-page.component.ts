import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';
import { EstadoFiltro, Rol, SeguridadService } from '../services/seguridad.service';

interface ConfirmacionPendiente {
  mensaje: string;
  confirmar: () => void;
}

/**
 * B-15: gestion de roles con alta, modificacion, baja logica y habilitacion.
 */
/**
 * Pantalla B-15: gestion de roles (alta, modificacion, baja logica y
 * habilitacion) con filtro por nombre y estado y paginado de 15.
 */
@Component({
  selector: 'app-roles-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './roles-page.component.html',
  styleUrl: './roles-page.component.css',
})
export class RolesPageComponent implements OnInit, OnDestroy {
  private readonly seguridad = inject(SeguridadService);
  private listRequest?: Subscription;

  readonly rows = signal<Rol[]>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly statusSaving = signal(false);
  readonly dialogOpen = signal(false);
  readonly successOpen = signal(false);
  readonly errorMessage = signal('');
  readonly dialogError = signal('');
  readonly successMessage = signal('');

  readonly page = signal(0);
  readonly total = signal(0);
  readonly pageCount = signal(0);
  readonly pageSize = signal(15);
  readonly confirmation = signal<ConfirmacionPendiente | null>(null);

  filtro = '';
  estadoFiltro: EstadoFiltro = 'ACTIVOS';
  formulario: { codr: number | null; nombre: string } = { codr: null, nombre: '' };

  private filtroAplicado = '';

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
  }

  get tituloDialogo(): string {
    return this.formulario.codr === null ? 'Adicionar nuevo rol' : 'Modificar rol';
  }

  get paginasVisibles(): number[] {
    return calcularPaginas(this.page(), this.pageCount());
  }

  rangoInicio(): number {
    return this.total() === 0 ? 0 : this.page() * this.pageSize() + 1;
  }

  rangoFin(): number {
    return Math.min((this.page() + 1) * this.pageSize(), this.total());
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtro;
    this.page.set(0);
    this.cargar();
  }

  cambiarEstadoFiltro(estado: EstadoFiltro): void {
    this.estadoFiltro = estado;
    this.page.set(0);
    this.cargar();
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.pageCount() || pagina === this.page()) return;
    this.page.set(pagina);
    this.cargar();
  }

  abrirNuevo(): void {
    this.formulario = { codr: null, nombre: '' };
    this.dialogError.set('');
    this.dialogOpen.set(true);
  }

  abrirEdicion(rol: Rol): void {
    this.formulario = { codr: rol.codr, nombre: rol.nombre };
    this.dialogError.set('');
    this.dialogOpen.set(true);
  }

  cerrarDialogo(): void {
    if (this.isSaving()) return;
    this.dialogOpen.set(false);
  }

  guardar(): void {
    if (this.isSaving()) return;
    const nombre = this.formulario.nombre.trim();
    if (!nombre) {
      this.dialogError.set('El nombre del rol es obligatorio.');
      return;
    }
    if (nombre.length > 40) {
      this.dialogError.set('El nombre del rol admite hasta 40 caracteres.');
      return;
    }

    const editando = this.formulario.codr;
    this.isSaving.set(true);
    this.dialogError.set('');
    const operation = editando
      ? this.seguridad.actualizarRol(editando, nombre)
      : this.seguridad.crearRol(nombre);

    operation.subscribe({
      next: (rol) => {
        this.isSaving.set(false);
        this.dialogOpen.set(false);
        this.page.set(0);
        this.cargar();
        this.successMessage.set(
          editando
            ? `El rol "${rol.nombre}" se modificó correctamente.`
            : `El rol "${rol.nombre}" se agregó correctamente.`,
        );
        this.successOpen.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo guardar el rol.'));
      },
    });
  }

  cambiarEstado(rol: Rol, activo: boolean): void {
    if (this.statusSaving()) return;
    this.confirmation.set({
      mensaje: activo
        ? `¿Seguro de habilitar el rol ${rol.nombre}?`
        : `¿Seguro de dar de baja el rol ${rol.nombre}?`,
      confirmar: () => this.ejecutarCambioEstado(rol, activo),
    });
  }

  cancelarConfirmacion(): void {
    if (this.statusSaving()) return;
    this.confirmation.set(null);
  }

  aceptarConfirmacion(): void {
    this.confirmation()?.confirmar();
  }

  private ejecutarCambioEstado(rol: Rol, activo: boolean): void {
    this.statusSaving.set(true);
    this.errorMessage.set('');
    this.seguridad.cambiarEstadoRol(rol.codr, activo).subscribe({
      next: () => {
        this.statusSaving.set(false);
        this.confirmation.set(null);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.statusSaving.set(false);
        this.confirmation.set(null);
        this.errorMessage.set(this.mensajeError(error, 'No se pudo cambiar el estado del rol.'));
      },
    });
  }

  private cargar(): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.seguridad
      .listarRoles(this.filtroAplicado, this.estadoFiltro, this.page())
      .subscribe({
        next: (pagina) => {
          this.rows.set(pagina.contenido);
          this.total.set(pagina.totalElementos);
          this.pageCount.set(pagina.totalPaginas);
          this.pageSize.set(pagina.tamano);
          this.isLoading.set(false);
          if (pagina.totalPaginas > 0 && this.page() >= pagina.totalPaginas) {
            this.page.set(pagina.totalPaginas - 1);
            this.cargar();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.isLoading.set(false);
          this.errorMessage.set(this.mensajeError(error, 'No se pudieron cargar los roles.'));
        },
      });
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar roles.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
