import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';
import { EstadoFiltro, Menu, SeguridadService } from '../services/seguridad.service';

interface ConfirmacionPendiente {
  mensaje: string;
  confirmar: () => void;
}

/**
 * B-16: gestion de menus con alta, modificacion, baja logica y habilitacion.
 */
/**
 * Pantalla B-16: gestion de menus (alta, modificacion, baja logica y
 * habilitacion) con filtro por nombre y estado y paginado de 10.
 */
@Component({
  selector: 'app-menus-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './menus-page.component.html',
  styleUrl: './menus-page.component.css',
})
export class MenusPageComponent implements OnInit, OnDestroy {
  private readonly seguridad = inject(SeguridadService);
  private listRequest?: Subscription;

  readonly rows = signal<Menu[]>([]);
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
  readonly pageSize = signal(10);
  readonly confirmation = signal<ConfirmacionPendiente | null>(null);

  filtro = '';
  estadoFiltro: EstadoFiltro = 'ACTIVOS';
  formulario: { codm: number | null; nombre: string } = { codm: null, nombre: '' };

  private filtroAplicado = '';

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
  }

  get tituloDialogo(): string {
    return this.formulario.codm === null ? 'Adicionar nuevo menú' : 'Modificar menú';
  }

  get paginasVisibles(): number[] {
    const paginas = calcularPaginas(this.page(), this.pageCount());
    // Con una sola pagina el paginador igual muestra su numero (documento B-16).
    return paginas.length > 0 ? paginas : [0];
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
    this.formulario = { codm: null, nombre: '' };
    this.dialogError.set('');
    this.dialogOpen.set(true);
  }

  abrirEdicion(menu: Menu): void {
    this.formulario = { codm: menu.codm, nombre: menu.nombre };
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
      this.dialogError.set('El nombre del menú es obligatorio.');
      return;
    }
    if (nombre.length > 40) {
      this.dialogError.set('El nombre del menú admite hasta 40 caracteres.');
      return;
    }

    const editando = this.formulario.codm;
    this.isSaving.set(true);
    this.dialogError.set('');
    const operation = editando
      ? this.seguridad.actualizarMenu(editando, nombre)
      : this.seguridad.crearMenu(nombre);

    operation.subscribe({
      next: (menu) => {
        this.isSaving.set(false);
        this.dialogOpen.set(false);
        this.page.set(0);
        this.cargar();
        this.successMessage.set(
          editando
            ? `El menú "${menu.nombre}" se modificó correctamente.`
            : `El menú "${menu.nombre}" se agregó correctamente.`,
        );
        this.successOpen.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo guardar el menú.'));
      },
    });
  }

  cambiarEstado(menu: Menu, activo: boolean): void {
    if (this.statusSaving()) return;
    this.confirmation.set({
      mensaje: activo
        ? `¿Seguro de habilitar el menú ${menu.nombre}?`
        : `¿Seguro de dar de baja el menú ${menu.nombre}?`,
      confirmar: () => this.ejecutarCambioEstado(menu, activo),
    });
  }

  cancelarConfirmacion(): void {
    if (this.statusSaving()) return;
    this.confirmation.set(null);
  }

  aceptarConfirmacion(): void {
    this.confirmation()?.confirmar();
  }

  private ejecutarCambioEstado(menu: Menu, activo: boolean): void {
    this.statusSaving.set(true);
    this.errorMessage.set('');
    this.seguridad.cambiarEstadoMenu(menu.codm, activo).subscribe({
      next: () => {
        this.statusSaving.set(false);
        this.confirmation.set(null);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.statusSaving.set(false);
        this.confirmation.set(null);
        this.errorMessage.set(this.mensajeError(error, 'No se pudo cambiar el estado del menú.'));
      },
    });
  }

  private cargar(): void {
    this.listRequest?.unsubscribe();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.seguridad
      .listarMenus(this.filtroAplicado, this.estadoFiltro, this.page())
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
          this.errorMessage.set(this.mensajeError(error, 'No se pudieron cargar los menús.'));
        },
      });
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar menús.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
