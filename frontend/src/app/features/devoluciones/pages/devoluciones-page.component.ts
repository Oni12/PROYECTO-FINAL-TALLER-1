import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import { etiquetaPrestamo, formatearFecha } from '../../../shared/utils/formato';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';
import {
  FiltroDevolucionPrestamo,
  Prestamo,
  PrestamoService,
} from '../../prestamos/services/prestamos.service';
import {
  Devolucion,
  DevolucionService,
  EstadoDevolucionFiltro,
} from '../services/devoluciones.service';

/** Radios de la pantalla B-13: prestamos con ejemplares pendientes o ya devueltos. */
type FiltroDevolucion = FiltroDevolucionPrestamo;

interface ConfirmacionPendiente {
  mensaje: string;
  confirmar: () => void;
}

/**
 * Pantallas B-13 (registrar devoluciones) y B-14 (anular devoluciones).
 *
 * <p>B-13 trabaja sobre los prestamos: la tabla superior muestra el catalogo de
 * prestamos con sus fechas y su estado, y al marcar el boton # se refresca el
 * [DETALLE DE PRESTAMO] con los ejemplares pendientes. Alli se marcan los
 * ejemplares que vuelven y se confirma con [Guardar Devolucion].</p>
 *
 * <p>B-14 reutiliza el mismo componente en modo "anular" y lista las
 * devoluciones registradas para darles de baja.</p>
 */
@Component({
  selector: 'app-devoluciones-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './devoluciones-page.component.html',
  styleUrl: './devoluciones-page.component.css',
})
export class DevolucionesPageComponent implements OnInit, OnDestroy {
  private readonly devoluciones = inject(DevolucionService);
  private readonly prestamos = inject(PrestamoService);
  private readonly route = inject(ActivatedRoute);
  private listaRequest?: Subscription;
  private devolucionesRequest?: Subscription;
  private anularRequest?: Subscription;

  readonly esAnulacion = this.route.snapshot.data['modo'] === 'anular';
  readonly titulo = this.esAnulacion ? 'Anular Devoluciones' : 'Gestión Devoluciones';

  // ===== B-13: prestamos y detalle =====
  private readonly prestamoItems = signal<Prestamo[]>([]);
  private readonly prestamoTotal = signal(0);
  private readonly prestamoPages = signal(0);
  private readonly prestamoPage = signal(0);
  private readonly prestamoSize = signal(0);
  private readonly detail = signal<Prestamo | null>(null);
  private readonly marcados = signal<number[]>([]);
  private readonly saveConfirmationOpen = signal(false);
  private readonly successOpen = signal(false);
  private readonly successMessage = signal('');

  readonly prestamoRows = this.prestamoItems.asReadonly();
  readonly totalPrestamos = this.prestamoTotal.asReadonly();
  readonly paginasPrestamos = this.prestamoPages.asReadonly();
  readonly paginaPrestamos = this.prestamoPage.asReadonly();
  readonly tamanoPrestamos = this.prestamoSize.asReadonly();
  readonly selectedPrestamo = this.detail.asReadonly();
  readonly isSaveConfirmationOpen = this.saveConfirmationOpen.asReadonly();
  readonly isSuccessDialogOpen = this.successOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();

  filtroDesde = '';
  filtroHasta = '';
  filtroEstudiante = '';
  private filtroAplicado = '';
  filtroCopp = '';
  private coppAplicado: number | null = null;
  filtroTipo: FiltroDevolucion = 'PRESTADOS';

  // ===== B-14: devoluciones registradas =====
  private readonly devolucionItems = signal<Devolucion[]>([]);
  private readonly devolucionTotal = signal(0);
  private readonly devolucionPages = signal(0);
  private readonly devolucionPage = signal(0);
  private readonly devolucionSize = signal(0);
  private readonly devolucionDetalle = signal<Devolucion | null>(null);

  readonly devolucionRows = this.devolucionItems.asReadonly();
  readonly totalDevoluciones = this.devolucionTotal.asReadonly();
  readonly paginasDevoluciones = this.devolucionPages.asReadonly();
  readonly paginaDevoluciones = this.devolucionPage.asReadonly();
  readonly tamanoDevoluciones = this.devolucionSize.asReadonly();
  readonly selectedDevolucion = this.devolucionDetalle.asReadonly();

  filtroDesdeAnular = '';
  filtroHastaAnular = '';
  filtroEstudianteAnular = '';
  private filtroAnularAplicado = '';
  estadoAnular: EstadoDevolucionFiltro = 'ACTIVOS';

  // ===== Estado compartido =====
  private readonly loading = signal(true);
  private readonly saving = signal(false);
  private readonly anulling = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);

  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isAnulling = this.anulling.asReadonly();
  readonly error = this.errorMessage.asReadonly();
  readonly formError = this.dialogError.asReadonly();
  readonly confirmation = this.pendingConfirmation.asReadonly();

  ngOnInit(): void {
    if (this.esAnulacion) {
      this.cargarDevoluciones();
    } else {
      this.cargarPrestamos();
    }
  }

  ngOnDestroy(): void {
    this.listaRequest?.unsubscribe();
    this.devolucionesRequest?.unsubscribe();
    this.anularRequest?.unsubscribe();
  }

  // ================= B-13: listado de prestamos =================

  cargarPrestamos(): void {
    this.listaRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.listaRequest = this.prestamos
      .listar(
        this.filtroAplicado,
        'ACTIVOS',
        null,
        this.paginaPrestamos(),
        this.filtroDesde,
        this.filtroHasta,
        this.coppAplicado,
        this.filtroTipo,
      )
      .subscribe({
        next: (result) => {
          this.prestamoItems.set(result.contenido);
          this.prestamoTotal.set(result.totalElementos);
          this.prestamoPages.set(result.totalPaginas);
          this.prestamoPage.set(result.pagina);
          this.prestamoSize.set(result.tamano);
          this.loading.set(false);
          if (result.contenido.length === 0 && result.totalElementos > 0 && result.pagina > 0) {
            this.prestamoPage.set(Math.max(0, result.totalPaginas - 1));
            this.cargarPrestamos();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(
            this.mensajeError(error, 'No se pudo cargar la lista de préstamos.'),
          );
        },
      });
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtroEstudiante;
    this.prestamoPage.set(0);
    this.cargarPrestamos();
  }

  aplicarFechas(): void {
    this.errorMessage.set('');
    if (this.filtroDesde && this.filtroHasta && this.filtroDesde > this.filtroHasta) {
      this.errorMessage.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.prestamoPage.set(0);
    this.cargarPrestamos();
  }

  aplicarCopp(): void {
    const value = this.filtroCopp.trim();
    const parsed = value ? Number(value) : null;
    this.coppAplicado = parsed !== null && Number.isInteger(parsed) && parsed > 0 ? parsed : null;
    this.prestamoPage.set(0);
    this.cargarPrestamos();
  }

  cambiarTipoFiltro(tipo: FiltroDevolucion): void {
    this.filtroTipo = tipo;
    this.prestamoPage.set(0);
    this.cargarPrestamos();
  }

  irAPaginaPrestamos(pagina: number): void {
    if (pagina < 0 || pagina >= this.paginasPrestamos() || pagina === this.paginaPrestamos()) return;
    this.prestamoPage.set(pagina);
    this.cargarPrestamos();
  }

  get paginasPrestamosVisibles(): number[] {
    return calcularPaginas(this.paginaPrestamos(), this.paginasPrestamos());
  }

  seleccionarPrestamo(prestamo: Prestamo): void {
    this.detail.set(prestamo);
    this.marcados.set([]);
    this.dialogError.set('');
  }

  estaSeleccionado(prestamo: Prestamo): boolean {
    return this.selectedPrestamo()?.copp === prestamo.copp;
  }

  estaMarcado(codinv: number): boolean {
    return this.marcados().includes(codinv);
  }

  marcarEjemplar(codinv: number, marcado: boolean): void {
    if (marcado) {
      if (!this.estaMarcado(codinv)) this.marcados.set([...this.marcados(), codinv]);
    } else {
      this.marcados.set(this.marcados().filter((id) => id !== codinv));
    }
    this.dialogError.set('');
  }

  marcarTodos(): void {
    const prestamo = this.selectedPrestamo();
    if (!prestamo) return;
    this.marcados.set(
      prestamo.ejemplares.filter((ejemplar) => !ejemplar.devuelto).map((ejemplar) => ejemplar.codinv),
    );
  }

  get pendientesSeleccionados(): number {
    return this.marcados().length;
  }

  guardar(): void {
    if (this.isSaving() || this.isSaveConfirmationOpen()) return;
    if (!this.selectedPrestamo()) {
      this.dialogError.set('Selecciona un préstamo de la lista.');
      return;
    }
    if (this.marcados().length === 0) {
      this.dialogError.set('Marca al menos un ejemplar para devolver.');
      return;
    }
    this.dialogError.set('');
    this.saveConfirmationOpen.set(true);
  }

  cancelarConfirmacion(): void {
    if (this.isSaving()) return;
    this.saveConfirmationOpen.set(false);
  }

  confirmarGuardado(): void {
    if (this.isSaving() || !this.isSaveConfirmationOpen()) return;
    const prestamo = this.selectedPrestamo();
    if (!prestamo) return;

    this.saveConfirmationOpen.set(false);
    this.saving.set(true);
    this.dialogError.set('');

    this.devoluciones
      .crear({ copp: prestamo.copp, ejemplares: [...this.marcados()] })
      .subscribe({
        next: (devolucion) => {
          this.saving.set(false);
          this.detail.set(null);
          this.marcados.set([]);
          this.prestamoPage.set(0);
          this.successMessage.set(
            `La devolución N° ${devolucion.codd} del préstamo ${prestamo.copp} se registró correctamente.`,
          );
          this.successOpen.set(true);
          this.cargarPrestamos();
        },
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.dialogError.set(this.mensajeError(error, 'No se pudo registrar la devolución.'));
        },
      });
  }

  cerrarExito(): void {
    this.successOpen.set(false);
  }

  // ================= B-14: devoluciones registradas =================

  cargarDevoluciones(): void {
    this.devolucionesRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.devolucionesRequest = this.devoluciones
      .listar(
        null,
        this.estadoAnular,
        this.paginaDevoluciones(),
        this.filtroAnularAplicado,
        this.filtroDesdeAnular,
        this.filtroHastaAnular,
      )
      .subscribe({
        next: (result) => {
          this.devolucionItems.set(result.contenido);
          this.devolucionTotal.set(result.totalElementos);
          this.devolucionPages.set(result.totalPaginas);
          this.devolucionPage.set(result.pagina);
          this.devolucionSize.set(result.tamano);
          this.loading.set(false);
          if (result.contenido.length === 0 && result.totalElementos > 0 && result.pagina > 0) {
            this.devolucionPage.set(Math.max(0, result.totalPaginas - 1));
            this.cargarDevoluciones();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(
            this.mensajeError(error, 'No se pudo cargar la lista de devoluciones.'),
          );
        },
      });
  }

  aplicarBusquedaAnular(): void {
    this.filtroAnularAplicado = this.filtroEstudianteAnular;
    this.devolucionPage.set(0);
    this.cargarDevoluciones();
  }

  aplicarFechasAnular(): void {
    this.errorMessage.set('');
    if (
      this.filtroDesdeAnular &&
      this.filtroHastaAnular &&
      this.filtroDesdeAnular > this.filtroHastaAnular
    ) {
      this.errorMessage.set('La fecha inicial no puede ser posterior a la fecha final.');
      return;
    }
    this.devolucionPage.set(0);
    this.cargarDevoluciones();
  }

  seleccionarDevolucion(devolucion: Devolucion): void {
    this.devolucionDetalle.set(devolucion);
  }

  estaSeleccionadaDevolucion(devolucion: Devolucion): boolean {
    return this.selectedDevolucion()?.codd === devolucion.codd;
  }

  cambiarEstadoAnular(estado: EstadoDevolucionFiltro): void {
    this.estadoAnular = estado;
    this.devolucionPage.set(0);
    this.cargarDevoluciones();
  }

  irAPaginaDevoluciones(pagina: number): void {
    if (pagina < 0 || pagina >= this.paginasDevoluciones() || pagina === this.paginaDevoluciones()) {
      return;
    }
    this.devolucionPage.set(pagina);
    this.cargarDevoluciones();
  }

  get paginasDevolucionesVisibles(): number[] {
    return calcularPaginas(this.paginaDevoluciones(), this.paginasDevoluciones());
  }

  anular(devolucion: Devolucion): void {
    if (this.isAnulling()) return;
    this.pendingConfirmation.set({
      mensaje: `¿Seguro de anular la devolución ${devolucion.codd}?`,
      confirmar: () => this.ejecutarAnulacion(devolucion),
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

  private ejecutarAnulacion(devolucion: Devolucion): void {
    this.anulling.set(true);
    this.anularRequest?.unsubscribe();
    this.anularRequest = this.devoluciones.anular(devolucion.codd).subscribe({
      next: () => {
        this.anulling.set(false);
        this.devolucionDetalle.set(null);
        this.devolucionPage.set(0);
        this.cargarDevoluciones();
      },
      error: (error: HttpErrorResponse) => {
        this.anulling.set(false);
        this.errorMessage.set(this.mensajeError(error, 'No se pudo anular la devolución.'));
      },
    });
  }

  // ================= Etiquetas y formatos =================

  estadoLabel(prestamo: Prestamo): string {
    return etiquetaPrestamo(prestamo.estado, prestamo.pendiente, prestamo.vencido);
  }

  estadoDevolucionLabel(estado: number): string {
    return estado === 1 ? 'Activa' : 'Anulada';
  }

  tipoLabel(tipopres: number): string {
    return tipopres === 1 ? 'Domicilio' : tipopres === 2 ? 'Sala' : '—';
  }

  fechaVisible(fecha: string | null): string {
    return formatearFecha(fecha);
  }

  rangoPrestamosInicio(): number {
    return this.totalPrestamos() === 0 ? 0 : this.paginaPrestamos() * this.tamanoPrestamos() + 1;
  }

  rangoPrestamosFin(): number {
    return this.totalPrestamos() === 0
      ? 0
      : Math.min((this.paginaPrestamos() + 1) * this.tamanoPrestamos(), this.totalPrestamos());
  }

  rangoDevolucionesInicio(): number {
    return this.totalDevoluciones() === 0
      ? 0
      : this.paginaDevoluciones() * this.tamanoDevoluciones() + 1;
  }

  rangoDevolucionesFin(): number {
    return this.totalDevoluciones() === 0
      ? 0
      : Math.min(
          (this.paginaDevoluciones() + 1) * this.tamanoDevoluciones(),
          this.totalDevoluciones(),
        );
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar devoluciones.';
    if (error.status === 409) {
      return 'No se puede completar la operación: el ejemplar ya fue devuelto o prestado otra vez.';
    }
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
