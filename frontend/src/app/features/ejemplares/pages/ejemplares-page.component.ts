import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { CatalogoService } from '../../catalogos/services/catalogo.service';
import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import { EstadoTextoFiltro, Texto, TextoService } from '../../textos/services/textos.service';
import { Ejemplar, EjemplarService } from '../services/ejemplares.service';

type EstadoDetalleFiltro = 'ACTIVOS' | 'BAJAS';

interface ConfirmacionPendiente {
  mensaje: string;
  acceptLabel: string;
  variant: 'default' | 'person-status';
  confirmar: () => void;
}

/**
 * Pantalla B-11: maestro de textos y detalle de ejemplares del texto elegido.
 * Para insertar, modificar, dar de baja o habilitar un ejemplar primero se
 * selecciona un texto en la lista superior.
 */
@Component({
  selector: 'app-ejemplares-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './ejemplares-page.component.html',
  styleUrl: './ejemplares-page.component.css',
})
export class EjemplaresPageComponent implements OnInit, OnDestroy {
  private readonly ejemplares = inject(EjemplarService);
  private readonly textos = inject(TextoService);
  private readonly catalogos = inject(CatalogoService);
  private textosRequest?: Subscription;
  private optionsRequest?: Subscription;
  private listRequest?: Subscription;

  // Lista maestra de textos.
  private readonly textosItems = signal<Texto[]>([]);
  private readonly textosTotalItems = signal(0);
  private readonly textosTotalPages = signal(0);
  private readonly textosCurrentPage = signal(0);
  private readonly textosPageSize = signal(0);
  private readonly textosLoading = signal(true);

  // Detalle de ejemplares del texto seleccionado.
  private readonly items = signal<Ejemplar[]>([]);
  private readonly totalItems = signal(0);
  private readonly totalPages = signal(0);
  private readonly currentPage = signal(0);
  private readonly pageSize = signal(0);
  private readonly loading = signal(false);

  private readonly saving = signal(false);
  private readonly statusSaving = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly dialogOpen = signal(false);
  private readonly saveConfirmationOpen = signal(false);
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);
  private readonly successDialogOpen = signal(false);
  private readonly successMessage = signal('');

  readonly textosRows = this.textosItems.asReadonly();
  readonly textosTotal = this.textosTotalItems.asReadonly();
  readonly textosPageCount = this.textosTotalPages.asReadonly();
  readonly textosPage = this.textosCurrentPage.asReadonly();
  readonly textosTamano = this.textosPageSize.asReadonly();
  readonly isLoadingTextos = this.textosLoading.asReadonly();

  readonly rows = this.items.asReadonly();
  readonly total = this.totalItems.asReadonly();
  readonly pageCount = this.totalPages.asReadonly();
  readonly page = this.currentPage.asReadonly();
  readonly tamano = this.pageSize.asReadonly();
  readonly isLoading = this.loading.asReadonly();

  readonly isSaving = this.saving.asReadonly();
  readonly isStatusSaving = this.statusSaving.asReadonly();
  readonly error = this.errorMessage.asReadonly();
  readonly formError = this.dialogError.asReadonly();
  readonly isDialogOpen = this.dialogOpen.asReadonly();
  readonly isSaveConfirmationOpen = this.saveConfirmationOpen.asReadonly();
  readonly confirmation = this.pendingConfirmation.asReadonly();
  readonly isSuccessDialogOpen = this.successDialogOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();

  // Filtros del maestro de textos.
  filtroTextos = '';
  private filtroTextosAplicado = '';
  estadoTextoFiltro: EstadoTextoFiltro = 'ACTIVOS';
  codeFiltro: number | null = null;
  codaFiltro: number | null = null;
  codtipoFiltro: number | null = null;
  areas: { coda: number; nombre: string }[] = [];
  editoriales: { code: number; nombre: string }[] = [];
  tipos: { codtipo: number; nombre: string }[] = [];
  textoSeleccionado: Texto | null = null;

  // Estado y formulario del detalle.
  estadoDetalle: EstadoDetalleFiltro = 'ACTIVOS';
  formularioCodt: number | null = null;
  nuevoCodinv: number | null = null;
  editando: Ejemplar | null = null;

  ngOnInit(): void {
    this.cargarOpciones();
    this.cargarTextos();
  }

  ngOnDestroy(): void {
    this.textosRequest?.unsubscribe();
    this.optionsRequest?.unsubscribe();
    this.listRequest?.unsubscribe();
  }

  private cargarOpciones(): void {
    this.optionsRequest?.unsubscribe();
    this.optionsRequest = forkJoin({
      areas: this.catalogos.listarTodos('areas', 'TODOS'),
      editoriales: this.catalogos.listarTodos('editoriales', 'TODOS'),
      tipos: this.catalogos.listarTodos('tipos', 'TODOS'),
    }).subscribe({
      next: ({ areas, editoriales, tipos }) => {
        this.areas = areas.map((item) => ({ coda: item.id, nombre: item.nombre }));
        this.editoriales = editoriales.map((item) => ({ code: item.id, nombre: item.nombre }));
        this.tipos = tipos.map((item) => ({ codtipo: item.id, nombre: item.nombre }));
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.mensajeError(error, 'No se pudieron cargar áreas, editoriales o tipos.'),
        );
      },
    });
  }

  cargarTextos(): void {
    this.textosRequest?.unsubscribe();
    this.textosLoading.set(true);
    this.errorMessage.set('');
    this.textosRequest = this.textos
      .listar(this.filtroTextosAplicado, this.estadoTextoFiltro, this.textosPage(), {
        coda: this.codaFiltro,
        code: this.codeFiltro,
        codtipo: this.codtipoFiltro,
      })
      .subscribe({
        next: (result) => {
          this.textosItems.set(result.contenido);
          this.textosTotalItems.set(result.totalElementos);
          this.textosTotalPages.set(result.totalPaginas);
          this.textosCurrentPage.set(result.pagina);
          this.textosPageSize.set(result.tamano);
          this.textosLoading.set(false);
          if (result.contenido.length === 0 && result.totalElementos > 0 && result.pagina > 0) {
            this.textosCurrentPage.set(Math.max(0, result.totalPaginas - 1));
            this.cargarTextos();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.textosLoading.set(false);
          this.errorMessage.set(this.mensajeError(error, 'No se pudo cargar la lista de textos.'));
        },
      });
  }

  aplicarBusquedaTextos(): void {
    this.filtroTextosAplicado = this.filtroTextos;
    this.aplicarFiltrosTextos();
  }

  aplicarFiltrosTextos(): void {
    this.textosCurrentPage.set(0);
    this.cargarTextos();
  }

  cambiarEstadoTextoFiltro(estado: EstadoTextoFiltro): void {
    if (this.estadoTextoFiltro === estado) return;
    this.estadoTextoFiltro = estado;
    this.aplicarFiltrosTextos();
  }

  irAPaginaTextos(pagina: number): void {
    if (pagina < 0 || pagina >= this.textosTotalPages() || pagina === this.textosPage()) return;
    this.textosCurrentPage.set(pagina);
    this.cargarTextos();
  }

  get paginasTextos(): number[] {
    return this.calcularPaginas(this.textosPage(), this.textosPageCount());
  }

  rangoInicioTextos(): number {
    return this.textosTotal() === 0
      ? 0
      : this.textosPage() * this.textosTamano() + 1;
  }

  rangoFinTextos(): number {
    return this.textosTotal() === 0
      ? 0
      : Math.min((this.textosPage() + 1) * this.textosTamano(), this.textosTotal());
  }

  tiposTexto(texto: Texto): string {
    return texto.tipos.map((tipo) => tipo.tipoNombre).join(', ') || '—';
  }

  seleccionarTexto(texto: Texto): void {
    this.textoSeleccionado = texto;
    this.currentPage.set(0);
    this.cargarEjemplares();
  }

  cargarEjemplares(): void {
    this.listRequest?.unsubscribe();
    if (!this.textoSeleccionado) {
      this.items.set([]);
      this.totalItems.set(0);
      this.totalPages.set(0);
      this.pageSize.set(0);
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.ejemplares
      .listar('', this.estadoDetalle, this.currentPage(), this.textoSeleccionado.codt)
      .subscribe({
        next: (result) => {
          this.items.set(result.contenido);
          this.totalItems.set(result.totalElementos);
          this.totalPages.set(result.totalPaginas);
          this.currentPage.set(result.pagina);
          this.pageSize.set(result.tamano);
          this.loading.set(false);
          if (result.contenido.length === 0 && result.totalElementos > 0 && result.pagina > 0) {
            this.currentPage.set(Math.max(0, result.totalPaginas - 1));
            this.cargarEjemplares();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(
            this.mensajeError(error, 'No se pudo cargar los ejemplares del texto.'),
          );
        },
      });
  }

  cambiarEstadoDetalle(estado: EstadoDetalleFiltro): void {
    if (this.estadoDetalle === estado) return;
    this.estadoDetalle = estado;
    this.currentPage.set(0);
    this.cargarEjemplares();
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPages() || pagina === this.currentPage()) return;
    this.currentPage.set(pagina);
    this.cargarEjemplares();
  }

  get paginasVisibles(): number[] {
    return this.calcularPaginas(this.page(), this.pageCount());
  }

  rangoInicio(): number {
    return this.total() === 0 ? 0 : this.page() * this.tamano() + 1;
  }

  rangoFin(): number {
    return this.total() === 0 ? 0 : Math.min((this.page() + 1) * this.tamano(), this.total());
  }

  disponibleLabel(ejemplar: Ejemplar): string {
    if (ejemplar.estado !== 1) return 'No disponible';
    return ejemplar.disponible ? 'Disponible' : 'Prestado';
  }

  get textoFormularioTitulo(): string {
    return this.editando?.titulo ?? this.textoSeleccionado?.titulo ?? 'Sin texto seleccionado';
  }

  abrirNuevo(): void {
    if (!this.textoSeleccionado) return;
    this.editando = null;
    this.formularioCodt = this.textoSeleccionado.codt;
    this.nuevoCodinv = null;
    this.dialogError.set('');
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  abrirEdicion(ejemplar: Ejemplar): void {
    this.editando = ejemplar;
    this.formularioCodt = ejemplar.codt ?? this.textoSeleccionado?.codt ?? null;
    this.nuevoCodinv = null;
    this.dialogError.set('');
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  cerrarDialogo(): void {
    if (this.saving()) return;
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(false);
  }

  cerrarExito(): void {
    this.successDialogOpen.set(false);
  }

  guardar(): void {
    if (this.saving() || this.saveConfirmationOpen()) return;
    if (this.editando) {
      if (this.nuevoCodinv === null || !Number.isInteger(this.nuevoCodinv) || this.nuevoCodinv < 1) {
        this.dialogError.set('Ingresa un número de inventario válido.');
        return;
      }
      if (this.nuevoCodinv === this.editando.codinv) {
        this.dialogError.set('El nuevo número de inventario debe ser diferente al anterior.');
        return;
      }
    } else if (this.formularioCodt === null) {
      this.dialogError.set('Selecciona el texto del ejemplar.');
      return;
    }
    this.dialogError.set('');
    this.saveConfirmationOpen.set(true);
  }

  cancelarConfirmacion(): void {
    if (this.saving()) return;
    this.saveConfirmationOpen.set(false);
  }

  confirmarGuardado(): void {
    if (this.saving() || !this.saveConfirmationOpen()) return;

    const editando = this.editando;
    if (editando) {
      const nuevo = this.nuevoCodinv;
      if (nuevo === null || nuevo < 1) {
        this.saveConfirmationOpen.set(false);
        this.dialogError.set('Ingresa un número de inventario válido.');
        return;
      }
      this.saveConfirmationOpen.set(false);
      this.saving.set(true);
      this.dialogError.set('');
      this.ejemplares.cambiarNumero(editando.codinv, nuevo).subscribe({
        next: (ejemplar) => {
          this.saving.set(false);
          this.dialogOpen.set(false);
          this.successMessage.set(
            `El número de inventario del ejemplar se actualizó a ${ejemplar.codinv}.`,
          );
          this.successDialogOpen.set(true);
          this.cargarEjemplares();
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.dialogError.set(
            this.mensajeError(error, 'No se pudo modificar el número de inventario.'),
          );
        },
      });
      return;
    }

    if (this.formularioCodt === null) {
      this.saveConfirmationOpen.set(false);
      this.dialogError.set('Selecciona el texto del ejemplar.');
      return;
    }
    const request = { codt: this.formularioCodt };
    this.saveConfirmationOpen.set(false);
    this.saving.set(true);
    this.dialogError.set('');

    this.ejemplares.crear(request).subscribe({
      next: (ejemplar) => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.estadoDetalle = 'ACTIVOS';
        this.currentPage.set(0);
        this.successMessage.set(`El ejemplar ${ejemplar.codinv} se agregó correctamente.`);
        this.successDialogOpen.set(true);
        this.cargarEjemplares();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo guardar el ejemplar.'));
      },
    });
  }

  cambiarEstado(ejemplar: Ejemplar, activar: boolean): void {
    if (this.statusSaving()) return;
    const accion = activar ? 'habilitar' : 'dar de baja';
    this.pendingConfirmation.set({
      mensaje: `¿Seguro de ${accion} el ejemplar ${ejemplar.codinv}?`,
      acceptLabel: 'Aceptar',
      variant: 'person-status',
      confirmar: () => this.ejecutarCambioEstado(ejemplar, activar, accion),
    });
  }

  confirmarOperacion(): void {
    const confirmation = this.pendingConfirmation();
    if (!confirmation) return;
    this.pendingConfirmation.set(null);
    confirmation.confirmar();
  }

  cancelarOperacion(): void {
    this.pendingConfirmation.set(null);
  }

  private ejecutarCambioEstado(ejemplar: Ejemplar, activar: boolean, accion: string): void {
    this.statusSaving.set(true);
    this.ejemplares.cambiarEstado(ejemplar.codinv, activar).subscribe({
      next: () => {
        this.statusSaving.set(false);
        // La baja/habilitacion se refleja en la lista actual sin cambiar de seccion.
        this.cargarEjemplares();
      },
      error: (error: HttpErrorResponse) => {
        this.statusSaving.set(false);
        this.errorMessage.set(
          this.mensajeError(error, `No se pudo ${accion} el ejemplar ${ejemplar.codinv}.`),
        );
      },
    });
  }

  private calcularPaginas(pagina: number, total: number): number[] {
    if (total === 0) return [];
    const first = Math.max(0, Math.min(pagina - 2, total - 5));
    const last = Math.min(total, first + 5);
    return Array.from({ length: last - first }, (_, index) => first + index);
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar ejemplares.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
