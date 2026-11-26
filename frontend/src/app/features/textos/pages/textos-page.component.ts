import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, forkJoin } from 'rxjs';

import { CatalogoService } from '../../catalogos/services/catalogo.service';
import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import {
  EstadoTextoFiltro,
  Texto,
  TextoRequest,
  TextoService,
} from '../services/textos.service';

interface AutorOpcion {
  coda: number;
  nombreCompleto: string;
}

interface TipoOpcion {
  codtipo: number;
  nombre: string;
  sw: number;
}

interface FormularioTexto {
  titulo: string;
  resumen: string;
  isbn: string;
  edicion: number | null;
  fechapub: string;
  coda: number | null;
  code: number | null;
  autores: number[];
}

interface ConfirmacionPendiente {
  mensaje: string;
  confirmar: () => void;
}

const FORMULARIO_VACIO: FormularioTexto = {
  titulo: '',
  resumen: '',
  isbn: '',
  edicion: null,
  fechapub: '',
  coda: null,
  code: null,
  autores: [],
};

/**
 * Pantalla B-10: textos con area, editorial, autores, tipos y documento digital.
 * Los tipos digitales permiten adjuntar un archivo que se sube despues de
 * guardar el texto.
 */
@Component({
  selector: 'app-textos-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './textos-page.component.html',
  styleUrl: './textos-page.component.css',
})
export class TextosPageComponent implements OnInit, OnDestroy {
  private readonly textos = inject(TextoService);
  private readonly catalogos = inject(CatalogoService);
  private listRequest?: Subscription;
  private optionsRequest?: Subscription;

  private readonly items = signal<Texto[]>([]);
  private readonly totalItems = signal(0);
  private readonly totalPages = signal(0);
  private readonly currentPage = signal(0);
  private readonly pageSize = signal(0);
  private readonly loading = signal(true);
  private readonly saving = signal(false);
  private readonly statusSaving = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly dialogOpen = signal(false);
  private readonly saveConfirmationOpen = signal(false);
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);
  private readonly successDialogOpen = signal(false);
  private readonly successMessage = signal('');
  private readonly printing = signal<Texto | null>(null);

  readonly rows = this.items.asReadonly();
  readonly total = this.totalItems.asReadonly();
  readonly pageCount = this.totalPages.asReadonly();
  readonly page = this.currentPage.asReadonly();
  readonly tamano = this.pageSize.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly isStatusSaving = this.statusSaving.asReadonly();
  readonly printableTexto = this.printing.asReadonly();
  readonly today = new Date().toLocaleDateString('es-BO');
  readonly error = this.errorMessage.asReadonly();
  readonly formError = this.dialogError.asReadonly();
  readonly isDialogOpen = this.dialogOpen.asReadonly();
  readonly isSaveConfirmationOpen = this.saveConfirmationOpen.asReadonly();
  readonly confirmation = this.pendingConfirmation.asReadonly();
  readonly isSuccessDialogOpen = this.successDialogOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();

  filtro = '';
  estadoFiltro: EstadoTextoFiltro = 'ACTIVOS';
  codeFiltro: number | null = null;
  codaFiltro: number | null = null;
  codtipoFiltro: number | null = null;
  tipoCodtipo: number | null = null;
  autorParaAgregar: number | null = null;
  autorResaltado: number | null = null;
  pickerAutorVisible = false;
  private tiposOriginales: number[] = [];
  private tipoSinCambios = false;
  private filtroAplicado = '';
  formulario: FormularioTexto = { ...FORMULARIO_VACIO };
  documentos: Record<number, string | undefined> = {};
  pendientesArchivo: Record<number, File | undefined> = {};
  areas: { coda: number; nombre: string }[] = [];
  editoriales: { code: number; nombre: string }[] = [];
  autores: AutorOpcion[] = [];
  tipos: TipoOpcion[] = [];
  editando: Texto | null = null;

  ngOnInit(): void {
    this.cargarOpciones();
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
    this.optionsRequest?.unsubscribe();
    document.body.classList.remove('print-text-record');
  }

  private cargarOpciones(): void {
    this.optionsRequest?.unsubscribe();
    this.optionsRequest = forkJoin({
      areas: this.catalogos.listarTodos('areas', 'TODOS'),
      editoriales: this.catalogos.listarTodos('editoriales', 'TODOS'),
      autores: this.catalogos.listarTodos('autores', 'TODOS'),
      tipos: this.catalogos.listarTodos('tipos', 'TODOS'),
    }).subscribe({
      next: ({ areas, editoriales, autores, tipos }) => {
        this.areas = areas.map((item) => ({ coda: item.id, nombre: item.nombre }));
        this.editoriales = editoriales.map((item) => ({ code: item.id, nombre: item.nombre }));
        this.autores = autores.map((item) => ({
          coda: item.id,
          nombreCompleto: item.nombreCompleto,
        }));
        this.tipos = tipos.map((item) => ({
          codtipo: item.id,
          nombre: item.nombre,
          sw: item.sw ?? 0,
        }));
        if (this.dialogOpen() && !this.editando && this.tipoCodtipo === null) {
          this.tipoCodtipo =
            this.tipos.find((tipo) => tipo.sw === 0)?.codtipo ?? this.tipos[0]?.codtipo ?? null;
        }
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.mensajeError(error, 'No se pudieron cargar áreas, editoriales, autores o tipos.'),
        );
      },
    });
  }

  cargar(): void {
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.listRequest = this.textos
      .listar(this.filtroAplicado, this.estadoFiltro, this.currentPage(), {
        coda: this.codaFiltro,
        code: this.codeFiltro,
        codtipo: this.codtipoFiltro,
      })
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
          this.errorMessage.set(this.mensajeError(error, 'No se pudo cargar la lista de textos.'));
        },
      });
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtro;
    this.aplicarFiltros();
  }

  aplicarFiltros(): void {
    this.currentPage.set(0);
    this.cargar();
  }

  cambiarEstadoFiltro(estado: EstadoTextoFiltro): void {
    if (this.estadoFiltro === estado) return;
    this.estadoFiltro = estado;
    this.aplicarFiltros();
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

  abrirNuevo(): void {
    this.editando = null;
    this.formulario = { ...FORMULARIO_VACIO, autores: [] };
    this.tipoCodtipo =
      this.tipos.find((tipo) => tipo.sw === 0)?.codtipo ?? this.tipos[0]?.codtipo ?? null;
    this.tiposOriginales = [];
    this.tipoSinCambios = false;
    this.autorParaAgregar = null;
    this.autorResaltado = null;
    this.pickerAutorVisible = false;
    this.documentos = {};
    this.pendientesArchivo = {};
    this.dialogError.set('');
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  abrirEdicion(texto: Texto): void {
    this.editando = texto;
    this.formulario = {
      titulo: texto.titulo,
      resumen: texto.resumen ?? '',
      isbn: texto.isbn ?? '',
      edicion: texto.edicion,
      fechapub: this.fechaParaInput(texto.fechapub),
      coda: texto.coda,
      code: texto.code,
      autores: texto.autores.map((autor) => autor.coda),
    };
    this.tipoCodtipo = texto.tipos[0]?.codtipo ?? null;
    this.tiposOriginales = texto.tipos.map((tipo) => tipo.codtipo);
    this.tipoSinCambios = true;
    this.autorParaAgregar = null;
    this.autorResaltado = null;
    this.pickerAutorVisible = false;
    this.documentos = {};
    this.pendientesArchivo = {};
    for (const tipo of texto.tipos) {
      this.documentos[tipo.codtipo] = tipo.docum ?? '';
    }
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

  get autoresElegidos(): AutorOpcion[] {
    return this.formulario.autores
      .map((coda) => this.autores.find((autor) => autor.coda === coda))
      .filter((autor): autor is AutorOpcion => !!autor);
  }

  get autoresDisponibles(): AutorOpcion[] {
    return this.autores.filter((autor) => !this.formulario.autores.includes(autor.coda));
  }

  seleccionarAutorLista(coda: number): void {
    this.autorResaltado = coda;
  }

  mostrarPickerAutor(): void {
    if (this.autoresDisponibles.length === 0) return;
    this.pickerAutorVisible = !this.pickerAutorVisible;
    this.autorParaAgregar = null;
  }

  agregarAutor(): void {
    const coda = this.autorParaAgregar;
    if (coda === null || this.formulario.autores.includes(coda)) return;
    this.formulario.autores = [...this.formulario.autores, coda];
    this.autorResaltado = coda;
    this.autorParaAgregar = null;
    this.pickerAutorVisible = false;
  }

  quitarAutorResaltado(): void {
    if (this.autorResaltado === null) return;
    this.formulario.autores = this.formulario.autores.filter(
      (coda) => coda !== this.autorResaltado,
    );
    this.autorResaltado = null;
  }

  seleccionarTipo(codtipo: number): void {
    if (this.tipoCodtipo === codtipo) return;
    this.tipoCodtipo = codtipo;
    this.tipoSinCambios = false;
  }

  esDigitalSeleccionado(): boolean {
    return this.tipos.find((tipo) => tipo.codtipo === this.tipoCodtipo)?.sw === 1;
  }

  cambiarDocumento(codtipo: number, valor: string): void {
    this.documentos = { ...this.documentos, [codtipo]: valor };
  }

  seleccionarArchivo(codtipo: number, event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    this.pendientesArchivo = { ...this.pendientesArchivo, [codtipo]: archivo };
    if (archivo) {
      this.documentos = { ...this.documentos, [codtipo]: archivo.name };
    }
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

    const operation = this.editando
      ? this.textos.actualizar(this.editando.codt, request)
      : this.textos.crear(request);

    operation.subscribe({
      next: (texto) => {
        const archivos = Object.entries(this.pendientesArchivo ?? {})
          .filter(([, archivo]) => archivo instanceof File)
          .map(([codtipo, archivo]) =>
            this.textos.subirDocumento(texto.codt, Number(codtipo), archivo as File),
          );

        const finalizar = () => {
          this.saving.set(false);
          this.dialogOpen.set(false);
          this.currentPage.set(0);
          this.cargar();
          if (!this.editando) {
            this.successMessage.set(`El texto "${texto.titulo}" se agregó correctamente.`);
            this.successDialogOpen.set(true);
          }
        };

        if (!archivos.length) {
          finalizar();
          return;
        }

        forkJoin(archivos).subscribe({
          next: () => finalizar(),
          error: (error: HttpErrorResponse) => {
            this.saving.set(false);
            this.dialogError.set(
              this.mensajeError(error, 'El texto se guardó, pero no se pudo subir el documento.'),
            );
            this.cargar();
          },
        });
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo guardar el texto.'));
      },
    });
  }

  darDeBaja(texto: Texto): void {
    if (this.statusSaving() || texto.estado !== 1) return;
    this.pendingConfirmation.set({
      mensaje: `¿Seguro de dar de baja el texto ${texto.titulo}?`,
      confirmar: () => this.cambiarEstado(texto, false),
    });
  }

  habilitar(texto: Texto): void {
    this.cambiarEstado(texto, true);
  }

  private cambiarEstado(texto: Texto, activo: boolean): void {
    if (this.statusSaving()) return;
    this.statusSaving.set(true);
    this.errorMessage.set('');
    this.textos.cambiarEstado(texto.codt, activo).subscribe({
      next: () => {
        this.statusSaving.set(false);
        this.successMessage.set(
          activo
            ? `El texto "${texto.titulo}" se habilitó correctamente.`
            : `El texto "${texto.titulo}" se dio de baja correctamente.`,
        );
        this.successDialogOpen.set(true);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.statusSaving.set(false);
        this.errorMessage.set(
          this.mensajeError(error, 'No se pudo cambiar el estado del texto.'),
        );
      },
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

  fechaVisible(fecha: string | null): string {
    if (!fecha || fecha.length !== 8) return '—';
    return `${fecha.slice(6, 8)}/${fecha.slice(4, 6)}/${fecha.slice(0, 4)}`;
  }

  tiposTexto(texto: Texto): string {
    return texto.tipos.map((tipo) => tipo.tipoNombre).join(', ') || '—';
  }

  autoresTexto(texto: Texto): string {
    return texto.autores.map((autor) => autor.nombreCompleto).join(', ') || 'Sin autores';
  }

  imprimir(texto: Texto): void {
    this.printing.set(texto);
    document.body.classList.add('print-text-record');
    window.addEventListener(
      'afterprint',
      () => {
        document.body.classList.remove('print-text-record');
        this.printing.set(null);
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

  private tiposParaGuardar(): { codtipo: number; docum: string | null }[] {
    if (this.editando && this.tipoSinCambios && this.tiposOriginales.length) {
      return this.tiposOriginales.map((codtipo) => ({
        codtipo,
        docum: (this.documentos[codtipo] ?? '').trim() || null,
      }));
    }
    if (this.tipoCodtipo === null) return [];
    return [
      {
        codtipo: this.tipoCodtipo,
        docum: (this.documentos[this.tipoCodtipo] ?? '').trim() || null,
      },
    ];
  }

  private validarFormulario(): boolean {
    const titulo = this.formulario.titulo.trim();
    if (!titulo) {
      this.dialogError.set('El título del texto es obligatorio.');
      return false;
    }
    if (titulo.length > 150) {
      this.dialogError.set('El título admite hasta 150 caracteres.');
      return false;
    }
    if (this.formulario.resumen.trim().length > 1000) {
      this.dialogError.set('El resumen admite hasta 1000 caracteres.');
      return false;
    }
    if (this.formulario.isbn.trim().length > 20) {
      this.dialogError.set('El ISBN admite hasta 20 caracteres.');
      return false;
    }
    if (this.formulario.coda === null) {
      this.dialogError.set('Selecciona el área del texto.');
      return false;
    }
    if (this.formulario.code === null) {
      this.dialogError.set('Selecciona la editorial del texto.');
      return false;
    }
    if (this.formulario.edicion !== null) {
      const edicion = this.formulario.edicion;
      if (!Number.isInteger(edicion) || edicion < 1) {
        this.dialogError.set('La edición debe ser un número mayor o igual a 1.');
        return false;
      }
    }
    const tipos = this.tiposParaGuardar();
    if (tipos.length === 0) {
      this.dialogError.set('Selecciona el tipo de material del texto.');
      return false;
    }
    for (const item of tipos) {
      const tipo = this.tipos.find((opcion) => opcion.codtipo === item.codtipo);
      if (tipo?.sw === 1 && !item.docum) {
        this.dialogError.set(`El documento es obligatorio para el tipo ${tipo.nombre}.`);
        return false;
      }
      if ((item.docum?.length ?? 0) > 200) {
        this.dialogError.set('El nombre del documento admite hasta 200 caracteres.');
        return false;
      }
    }
    return true;
  }

  private crearSolicitud(): TextoRequest {
    return {
      titulo: this.formulario.titulo.trim(),
      resumen: this.formulario.resumen.trim(),
      isbn: this.formulario.isbn.trim(),
      edicion: this.formulario.edicion,
      fechapub: this.formulario.fechapub
        ? this.formulario.fechapub.replaceAll('-', '')
        : null,
      coda: this.formulario.coda ?? 0,
      code: this.formulario.code ?? 0,
      autores: [...this.formulario.autores],
      tipos: this.tiposParaGuardar(),
    };
  }

  private fechaParaInput(fecha: string | null): string {
    if (!fecha || fecha.length !== 8) return '';
    return `${fecha.slice(0, 4)}-${fecha.slice(4, 6)}-${fecha.slice(6, 8)}`;
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar textos.';
    if (error.status === 409) return 'No se puede eliminar el texto porque tiene registros asociados.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
