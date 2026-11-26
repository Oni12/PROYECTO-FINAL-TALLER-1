import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import { etiquetaPrestamo, formatearFecha } from '../../../shared/utils/formato';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';
import { GestionUsuario, GestionUsuariosService } from '../../usuarios/services/gestion-usuarios.service';
import { Ejemplar, EjemplarService } from '../../ejemplares/services/ejemplares.service';
import {
  EstadoPrestamoFiltro,
  Prestamo,
  PrestamoRequest,
  PrestamoService,
} from '../services/prestamos.service';

interface FormularioPrestamo {
  usuarioCodper: number | null;
  ci: number | null;
  login: string;
  tipopres: number;
  fecha: string;
  fini: string;
  ffin: string;
  /** Una fila por ejemplar; null es la fila vacia del detalle. */
  ejemplares: Array<number | null>;
}

interface ConfirmacionPendiente {
  mensaje: string;
  confirmar: () => void;
}

/**
 * Pantalla B-12: gestion de prestamos.
 *
 * <p>La lista se filtra por rango de fechas, nombre del estudiante y estado.
 * Al elegir el boton # de una fila se refresca el detalle de prestamo con sus
 * ejemplares. Las acciones por fila son la baja (B) y el comprobante (V).</p>
 */
@Component({
  selector: 'app-prestamos-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './prestamos-page.component.html',
  styleUrl: './prestamos-page.component.css',
})
export class PrestamosPageComponent implements OnInit, OnDestroy {
  private readonly prestamos = inject(PrestamoService);
  private readonly usuariosService = inject(GestionUsuariosService);
  private readonly ejemplaresService = inject(EjemplarService);
  private listRequest?: Subscription;
  private optionsRequest?: Subscription;

  private readonly items = signal<Prestamo[]>([]);
  private readonly totalItems = signal(0);
  private readonly totalPages = signal(0);
  private readonly currentPage = signal(0);
  private readonly pageSize = signal(0);
  private readonly loading = signal(true);
  private readonly saving = signal(false);
  private readonly anulling = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly dialogOpen = signal(false);
  private readonly saveConfirmationOpen = signal(false);
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);
  private readonly detail = signal<Prestamo | null>(null);
  private readonly printing = signal<Prestamo | null>(null);
  private readonly successDialogOpen = signal(false);
  private readonly successMessage = signal('');

  readonly rows = this.items.asReadonly();
  readonly total = this.totalItems.asReadonly();
  readonly pageCount = this.totalPages.asReadonly();
  readonly page = this.currentPage.asReadonly();
  readonly tamano = this.pageSize.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isAnulling = this.anulling.asReadonly();
  readonly error = this.errorMessage.asReadonly();
  readonly formError = this.dialogError.asReadonly();
  readonly isDialogOpen = this.dialogOpen.asReadonly();
  readonly isSaveConfirmationOpen = this.saveConfirmationOpen.asReadonly();
  readonly confirmation = this.pendingConfirmation.asReadonly();
  readonly selectedPrestamo = this.detail.asReadonly();
  readonly printablePrestamo = this.printing.asReadonly();
  readonly isSuccessDialogOpen = this.successDialogOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();

  filtro = '';
  private filtroAplicado = '';
  filtroDesde = '';
  filtroHasta = '';
  estadoFiltro: EstadoPrestamoFiltro = 'ACTIVOS';
  usuarios: GestionUsuario[] = [];
  ejemplares: Ejemplar[] = [];
  formulario: FormularioPrestamo = this.formularioVacio();

  ngOnInit(): void {
    this.cargarOpciones();
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
    this.optionsRequest?.unsubscribe();
  }

  private cargarOpciones(): void {
    this.optionsRequest?.unsubscribe();
    this.optionsRequest = forkJoin({
      usuarios: this.usuariosService.listarTodos(),
      ejemplares: this.ejemplaresService.listarActivos(),
    }).subscribe({
      next: ({ usuarios, ejemplares }) => {
        this.usuarios = usuarios.filter(
          (usuario) => usuario.ci !== null && Boolean(usuario.login),
        );
        this.ejemplares = ejemplares;
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.mensajeError(error, 'No se pudieron cargar usuarios o ejemplares activos.'),
        );
      },
    });
  }

  cargar(): void {
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.prestamos
      .listar(
        this.filtroAplicado,
        this.estadoFiltro,
        null,
        this.currentPage(),
        this.filtroDesde,
        this.filtroHasta,
      )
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
            this.cargar();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.mensajeError(error, 'No se pudo cargar la lista de préstamos.'));
        },
      });
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtro;
    this.currentPage.set(0);
    this.cargar();
  }

  aplicarFechas(): void {
    this.errorMessage.set('');
    if (this.filtroDesde && this.filtroHasta && this.filtroDesde > this.filtroHasta) {
      this.errorMessage.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.currentPage.set(0);
    this.cargar();
  }

  limpiarFiltros(): void {
    this.filtro = '';
    this.filtroAplicado = '';
    this.filtroDesde = '';
    this.filtroHasta = '';
    this.currentPage.set(0);
    this.cargar();
  }

  cambiarEstadoFiltro(estado: EstadoPrestamoFiltro): void {
    this.estadoFiltro = estado;
    this.currentPage.set(0);
    this.cargar();
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.totalPages() || pagina === this.currentPage()) return;
    this.currentPage.set(pagina);
    this.cargar();
  }

  get paginasVisibles(): number[] {
    return calcularPaginas(this.currentPage(), this.totalPages());
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    this.detail.set(prestamo);
  }

  estaSeleccionado(prestamo: Prestamo): boolean {
    return this.selectedPrestamo()?.copp === prestamo.copp;
  }

  abrirNuevo(): void {
    this.formulario = this.formularioVacio();
    this.dialogError.set('');
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  cerrarDialogo(): void {
    if (this.saving()) return;
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(false);
  }

  seleccionarUsuario(codper: number | null): void {
    this.formulario.usuarioCodper = codper;
    const usuario = this.usuarios.find((item) => item.codper === codper);
    this.formulario.ci = usuario?.ci ?? null;
    this.formulario.login = usuario?.login ?? '';
  }

  /** Agrega una fila vacia al detalle de ejemplares. */
  agregarFila(): void {
    this.formulario.ejemplares = [...this.formulario.ejemplares, null];
  }

  /** Quita la fila indicada; siempre queda al menos una fila. */
  quitarFila(index: number): void {
    const filas = this.formulario.ejemplares.filter((_, position) => position !== index);
    this.formulario.ejemplares = filas.length ? filas : [null];
  }

  cambiarEjemplar(index: number, codinv: number | null): void {
    this.formulario.ejemplares = this.formulario.ejemplares.map((fila, position) =>
      position === index ? codinv : fila,
    );
  }

  /** Ejemplares LIBRES que todavia no se eligieron en otra fila del detalle. */
  ejemplaresLibres(index: number): Ejemplar[] {
    return this.ejemplares.filter(
      (ejemplar) =>
        this.esEjemplarLibre(ejemplar) &&
        !this.formulario.ejemplares.some(
          (fila, position) => position !== index && fila === ejemplar.codinv,
        ),
    );
  }

  get hayEjemplaresLibres(): boolean {
    return this.ejemplares.some((ejemplar) => this.esEjemplarLibre(ejemplar));
  }

  /**
   * Un ejemplar esta libre si el servicio lo marca como disponible. Si la
   * respuesta no trae el campo (backend anterior) se considera libre y el
   * servidor vuelve a validar la disponibilidad al guardar.
   */
  private esEjemplarLibre(ejemplar: Ejemplar): boolean {
    return ejemplar.disponible !== false;
  }

  guardar(): void {
    if (this.saving() || this.saveConfirmationOpen()) return;
    if (!this.validarFormulario()) return;
    this.dialogError.set('');
    this.saveConfirmationOpen.set(true);
  }

  cancelarConfirmacion(): void {
    if (this.saving()) return;
    this.saveConfirmationOpen.set(false);
  }

  confirmarGuardado(): void {
    if (this.saving() || !this.saveConfirmationOpen()) return;
    if (!this.validarFormulario()) {
      this.saveConfirmationOpen.set(false);
      return;
    }
    const request = this.crearSolicitud();
    this.saveConfirmationOpen.set(false);
    this.saving.set(true);
    this.dialogError.set('');

    this.prestamos.crear(request).subscribe({
      next: (prestamo) => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.detail.set(prestamo);
        this.estadoFiltro = 'ACTIVOS';
        this.currentPage.set(0);
        this.successMessage.set(`El préstamo ${prestamo.copp} se registró correctamente.`);
        this.successDialogOpen.set(true);
        this.cargar();
        this.cargarOpciones();
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo registrar el préstamo.'));
      },
    });
  }

  cerrarExito(): void {
    this.successDialogOpen.set(false);
  }

  anular(prestamo: Prestamo): void {
    if (this.anulling()) return;
    this.pendingConfirmation.set({
      mensaje: `¿Seguro de dar de baja el préstamo ${prestamo.copp}?`,
      confirmar: () => this.ejecutarAnulacion(prestamo),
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

  imprimir(prestamo: Prestamo): void {
    this.printing.set(prestamo);
    document.body.classList.add('print-prestamo-record');
    window.addEventListener(
      'afterprint',
      () => {
        document.body.classList.remove('print-prestamo-record');
        this.printing.set(null);
      },
      { once: true },
    );
    window.setTimeout(() => window.print(), 80);
  }

  /** "1 = domicilio, 2 = sala" segun el diccionario de datos. */
  tipoLabel(tipopres: number): string {
    return tipopres === 1 ? 'Domicilio' : tipopres === 2 ? 'Sala' : '—';
  }

  estadoLabel(prestamo: Prestamo): string {
    return etiquetaPrestamo(prestamo.estado, prestamo.pendiente, prestamo.vencido);
  }

  fechaVisible(fecha: string | null): string {
    return formatearFecha(fecha);
  }

  get today(): string {
    return new Date().toLocaleDateString('es-BO');
  }

  rangoInicio(): number {
    return this.total() === 0 ? 0 : this.page() * this.tamano() + 1;
  }

  rangoFin(): number {
    return this.total() === 0 ? 0 : Math.min((this.page() + 1) * this.tamano(), this.total());
  }

  private validarFormulario(): boolean {
    if (this.formulario.ci === null || !this.formulario.login) {
      this.dialogError.set('Selecciona un estudiante con acceso al sistema.');
      return false;
    }
    if (!this.formulario.fecha) {
      this.dialogError.set('Ingresa la fecha del préstamo.');
      return false;
    }
    if (!this.formulario.fini || !this.formulario.ffin) {
      this.dialogError.set('Ingresa la fecha inicial y la fecha final.');
      return false;
    }
    if (this.formulario.fini > this.formulario.ffin) {
      this.dialogError.set('La fecha inicial no puede ser posterior a la fecha final.');
      return false;
    }
    if (this.formulario.ejemplares.every((fila) => fila === null)) {
      this.dialogError.set('Selecciona al menos un ejemplar.');
      return false;
    }
    return true;
  }

  private crearSolicitud(): PrestamoRequest {
    return {
      ci: this.formulario.ci ?? 0,
      login: this.formulario.login,
      tipopres: this.formulario.tipopres,
      fecha: this.formulario.fecha.replaceAll('-', ''),
      fini: this.formulario.fini.replaceAll('-', ''),
      ffin: this.formulario.ffin.replaceAll('-', ''),
      ejemplares: this.formulario.ejemplares.filter(
        (fila): fila is number => fila !== null,
      ),
    };
  }

  private ejecutarAnulacion(prestamo: Prestamo): void {
    this.anulling.set(true);
    this.prestamos.anular(prestamo.copp).subscribe({
      next: (actualizado) => {
        this.anulling.set(false);
        // La baja se refleja en la lista actual sin cambiar de sección ni de página.
        if (this.estaSeleccionado(prestamo)) this.detail.set(actualizado);
        this.cargar();
        this.cargarOpciones();
      },
      error: (error: HttpErrorResponse) => {
        this.anulling.set(false);
        this.errorMessage.set(this.mensajeError(error, 'No se pudo anular el préstamo.'));
      },
    });
  }

  private formularioVacio(): FormularioPrestamo {
    return {
      usuarioCodper: null,
      ci: null,
      login: '',
      tipopres: 2,
      fecha: this.fechaInput(new Date()),
      fini: this.fechaInput(new Date()),
      ffin: this.fechaInput(this.sumarDias(new Date(), 7)),
      ejemplares: [null],
    };
  }

  private sumarDias(fecha: Date, dias: number): Date {
    const copia = new Date(fecha);
    copia.setDate(copia.getDate() + dias);
    return copia;
  }

  private fechaInput(fecha: Date): string {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar préstamos.';
    if (error.status === 409) {
      return 'El préstamo tiene devoluciones activas o el ejemplar ya no puede prestarse.';
    }
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
