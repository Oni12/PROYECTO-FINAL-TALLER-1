import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import {
  CatalogoItem,
  CatalogoRequest,
  CatalogoService,
  CatalogoTipo,
  EstadoCatalogoFiltro,
} from '../services/catalogo.service';

interface CatalogoConfig {
  tipo: CatalogoTipo;
  titulo: string;
  eyebrow: string;
  singular: string;
  articulo: string;
  nuevoLabel: string;
  nuevoMensaje: string;
  filtroPlaceholder: string;
  hasApellidos: boolean;
  hasGenero: boolean;
  hasSw: boolean;
  hasPrint: boolean;
  maxNombre: number;
}

interface FormularioCatalogo {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  genero: 'F' | 'M' | '';
  sw: boolean;
}

interface ConfirmacionPendiente {
  mensaje: string;
  acceptLabel: string;
  cancelLabel: string;
  variant: 'default' | 'person-status';
  confirmar: () => void;
}

const CONFIGS: Record<CatalogoTipo, CatalogoConfig> = {
  areas: {
    tipo: 'areas',
    titulo: 'Gestión Áreas',
    eyebrow: 'GESTIÓN DE INVENTARIO',
    singular: 'área',
    articulo: 'el área',
    nuevoLabel: 'Nueva área',
    nuevoMensaje: 'una nueva área',
    filtroPlaceholder: 'Nombre del área',
    hasApellidos: false,
    hasGenero: false,
    hasSw: false,
    hasPrint: false,
    maxNombre: 40,
  },
  editoriales: {
    tipo: 'editoriales',
    titulo: 'Gestión Editoriales',
    eyebrow: 'GESTIÓN DE INVENTARIO',
    singular: 'editorial',
    articulo: 'la editorial',
    nuevoLabel: 'Nueva editorial',
    nuevoMensaje: 'una nueva editorial',
    filtroPlaceholder: 'Nombre de la editorial',
    hasApellidos: false,
    hasGenero: false,
    hasSw: false,
    hasPrint: false,
    maxNombre: 40,
  },
  tipos: {
    tipo: 'tipos',
    titulo: 'Gestión Tipos de Material',
    eyebrow: 'GESTIÓN DE INVENTARIO',
    singular: 'tipo de material',
    articulo: 'el tipo de material',
    nuevoLabel: 'Nuevo tipo',
    nuevoMensaje: 'un nuevo tipo de material',
    filtroPlaceholder: 'Nombre del tipo',
    hasApellidos: false,
    hasGenero: false,
    hasSw: true,
    hasPrint: false,
    maxNombre: 40,
  },
  autores: {
    tipo: 'autores',
    titulo: 'Gestión Autores',
    eyebrow: 'GESTIÓN DE INVENTARIO',
    singular: 'autor',
    articulo: 'el autor',
    nuevoLabel: 'Nuevo autor',
    nuevoMensaje: 'un nuevo autor',
    filtroPlaceholder: 'Nombre o apellidos',
    hasApellidos: true,
    hasGenero: true,
    hasSw: false,
    hasPrint: true,
    maxNombre: 60,
  },
};

const FORMULARIO_VACIO: FormularioCatalogo = {
  nombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  genero: '',
  sw: false,
};

/**
 * Pantalla compartida por los catalogos B-6 a B-9. El tipo de catalogo llega
 * por `data.tipo` en la ruta y ajusta titulos, columnas y formulario.
 */
@Component({
  selector: 'app-catalogo-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './catalogo-page.component.html',
  styleUrl: './catalogo-page.component.css',
})
export class CatalogoPageComponent implements OnInit, OnDestroy {
  private readonly service = inject(CatalogoService);
  private readonly route = inject(ActivatedRoute);
  private listRequest?: Subscription;
  private readonly tipo = (this.route.snapshot.data['tipo'] as CatalogoTipo | undefined) ?? 'areas';
  readonly config = CONFIGS[this.tipo];

  private readonly items = signal<CatalogoItem[]>([]);
  private readonly totalItems = signal(0);
  private readonly totalPages = signal(0);
  private readonly currentPage = signal(0);
  private readonly pageSize = signal(0);
  private readonly loading = signal(true);
  private readonly saving = signal(false);
  private readonly intentoGuardado = signal(false);
  private readonly statusSaving = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly dialogOpen = signal(false);
  private readonly saveConfirmationOpen = signal(false);
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);
  private readonly printItem = signal<CatalogoItem | null>(null);
  private readonly successDialogOpen = signal(false);
  private readonly successMessage = signal('');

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
  readonly printableItem = this.printItem.asReadonly();
  readonly isSuccessDialogOpen = this.successDialogOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();
  readonly today = new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  filtro = '';
  private filtroAplicado = '';
  estadoFiltro: EstadoCatalogoFiltro = 'ACTIVOS';
  formulario: FormularioCatalogo = { ...FORMULARIO_VACIO };
  editando: CatalogoItem | null = null;

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
    document.body.classList.remove('print-author-record');
  }

  cargar(): void {
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.service
      .listar(this.config.tipo, this.filtroAplicado, this.estadoFiltro, this.currentPage())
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
          this.errorMessage.set(
            this.mensajeError(error, `No se pudo cargar la lista de ${this.config.singular}s.`),
          );
        },
      });
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtro;
    this.currentPage.set(0);
    this.cargar();
  }

  cambiarEstadoFiltro(estado: EstadoCatalogoFiltro): void {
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
    const total = this.totalPages();
    if (total === 0) return [];
    const first = Math.max(0, Math.min(this.currentPage() - 2, total - 5));
    const last = Math.min(total, first + 5);
    return Array.from({ length: last - first }, (_, index) => first + index);
  }

  nombreEnTabla(item: CatalogoItem): string {
    if (!this.config.hasApellidos) return item.nombre;
    const apellidos = [item.apellidoPaterno, item.apellidoMaterno]
      .filter((apellido): apellido is string => Boolean(apellido?.trim()))
      .join(' ');
    return apellidos ? `${apellidos}, ${item.nombre}` : item.nombre;
  }

  generoLabel(genero: string | null): string {
    const value = genero?.toUpperCase();
    return value === 'F' ? 'Femenino' : value === 'M' ? 'Masculino' : 'Sin especificar';
  }

  abrirNuevo(): void {
    this.editando = null;
    this.formulario = { ...FORMULARIO_VACIO };
    this.dialogError.set('');
    this.intentoGuardado.set(false);
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  abrirEdicion(item: CatalogoItem): void {
    this.editando = item;
    this.formulario = {
      nombre: item.nombre,
      apellidoPaterno: item.apellidoPaterno ?? '',
      apellidoMaterno: item.apellidoMaterno ?? '',
      genero: item.genero?.toUpperCase() === 'M' ? 'M' : item.genero?.toUpperCase() === 'F' ? 'F' : '',
      sw: item.sw === 1,
    };
    this.dialogError.set('');
    this.intentoGuardado.set(false);
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  cerrarDialogo(): void {
    if (this.saving()) return;
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(false);
    this.intentoGuardado.set(false);
  }

  cerrarExito(): void {
    this.successDialogOpen.set(false);
  }

  /** Limpia el error del dialogo en cuanto el usuario corrige el nombre. */
  actualizarNombre(valor: string): void {
    this.formulario.nombre = valor;
    if (this.dialogError()) this.dialogError.set('');
  }

  get tituloDialogo(): string {
    return this.editando
      ? `Modificar datos de ${this.config.articulo}`
      : `Adicionar ${this.config.nuevoMensaje}`;
  }

  get mensajeConfirmacionGuardado(): string {
    return this.editando
      ? `¿Seguro de modificar los datos de ${this.config.articulo}?`
      : `¿Seguro que desea agregar ${this.config.nuevoMensaje}?`;
  }

  guardar(): void {
    if (this.saving() || this.saveConfirmationOpen()) return;
    this.intentoGuardado.set(true);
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

    const operation = this.editando
      ? this.service.actualizar(this.config.tipo, this.editando.id, request)
      : this.service.crear(this.config.tipo, request);

    operation.subscribe({
      next: () => {
        const eraAlta = this.editando === null;
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.dialogError.set('');
        this.editando = null;
        if (eraAlta) {
          // Si la lista seguia filtrada (por ejemplo en Bajas o con una busqueda
          // anterior) el registro nuevo no aparecia y parecia que no se guardo.
          this.filtro = '';
          this.filtroAplicado = '';
          this.estadoFiltro = 'ACTIVOS';
        }
        this.currentPage.set(0);
        this.cargar();
        if (eraAlta) {
          this.successMessage.set(`Se agregó ${this.config.articulo} correctamente.`);
          this.successDialogOpen.set(true);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.dialogError.set(this.mensajeError(error, `No se pudo guardar ${this.config.articulo}.`));
      },
    });
  }

  cambiarEstado(item: CatalogoItem, activar: boolean): void {
    if (this.statusSaving()) return;
    const accion = activar ? 'habilitar' : 'eliminar';
    this.solicitarConfirmacion(
      `¿Seguro de ${accion} ${this.config.articulo} ${item.nombreCompleto}?`,
      () => this.ejecutarCambioEstado(item, activar, accion),
      'Aceptar',
      'Cancelar',
      'person-status',
    );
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

  imprimir(item: CatalogoItem): void {
    this.printItem.set(item);
    document.body.classList.add('print-author-record');
    window.addEventListener(
      'afterprint',
      () => {
        document.body.classList.remove('print-author-record');
        this.printItem.set(null);
      },
      { once: true },
    );
    window.setTimeout(() => window.print(), 80);
  }

  rangoInicio(): number {
    return this.total() === 0 ? 0 : this.page() * this.tamano() + 1;
  }

  rangoFin(): number {
    return this.total() === 0 ? 0 : Math.min((this.page() + 1) * this.tamano(), this.total());
  }

  campoObligatorioInvalido(campo: 'nombre' | 'apellidos' | 'genero'): boolean {
    if (!this.intentoGuardado()) return false;
    switch (campo) {
      case 'nombre':
        return this.formulario.nombre.trim() === '';
      case 'apellidos':
        return (
          this.config.hasApellidos &&
          this.formulario.apellidoPaterno.trim() === '' &&
          this.formulario.apellidoMaterno.trim() === ''
        );
      case 'genero':
        return this.config.hasGenero && this.formulario.genero === '';
    }
  }

  private hayCamposObligatoriosVacios(): boolean {
    return (
      this.formulario.nombre.trim() === '' ||
      (this.config.hasApellidos &&
        this.formulario.apellidoPaterno.trim() === '' &&
        this.formulario.apellidoMaterno.trim() === '') ||
      (this.config.hasGenero && this.formulario.genero === '')
    );
  }

  private validarFormulario(): boolean {
    const nombre = this.formulario.nombre.trim();
    if (this.hayCamposObligatoriosVacios()) {
      this.dialogError.set('');
      return false;
    }
    if (nombre.length > this.config.maxNombre) {
      this.dialogError.set(`El nombre admite hasta ${this.config.maxNombre} caracteres.`);
      return false;
    }
    if (this.formulario.apellidoPaterno.trim().length > 40) {
      this.dialogError.set('El apellido paterno admite hasta 40 caracteres.');
      return false;
    }
    if (this.formulario.apellidoMaterno.trim().length > 40) {
      this.dialogError.set('El apellido materno admite hasta 40 caracteres.');
      return false;
    }
    return true;
  }

  private crearSolicitud(): CatalogoRequest {
    return {
      nombre: this.formulario.nombre,
      apellidoPaterno: this.formulario.apellidoPaterno,
      apellidoMaterno: this.formulario.apellidoMaterno,
      genero: this.formulario.genero,
      sw: this.formulario.sw ? 1 : 0,
    };
  }

  private ejecutarCambioEstado(item: CatalogoItem, activar: boolean, accion: string): void {
    this.statusSaving.set(true);
    this.service.cambiarEstado(this.config.tipo, item.id, activar).subscribe({
      next: () => {
        this.statusSaving.set(false);
        this.estadoFiltro = activar ? 'ACTIVOS' : 'BAJAS';
        this.currentPage.set(0);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.statusSaving.set(false);
        this.errorMessage.set(
          this.mensajeError(error, `No se pudo ${accion} ${this.config.articulo}.`),
        );
      },
    });
  }

  private solicitarConfirmacion(
    mensaje: string,
    confirmar: () => void,
    acceptLabel: string,
    cancelLabel: string,
    variant: ConfirmacionPendiente['variant'] = 'default',
  ): void {
    this.pendingConfirmation.set({ mensaje, acceptLabel, cancelLabel, variant, confirmar });
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar el inventario.';
    if (error.status === 409) {
      return 'No se puede realizar la operación porque el registro está siendo utilizado.';
    }
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
