import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription, catchError, map, of, switchMap } from 'rxjs';

import { ConfirmationDialogComponent } from '../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { SuccessDialogComponent } from '../../../shared/components/success-dialog/success-dialog.component';
import {
  EstadoPersonalFiltro,
  GestionUsuario,
  GestionUsuarioRequest,
  GestionUsuariosService,
  TipoPersonalFiltro,
} from '../services/gestion-usuarios.service';

interface DatosFormulario {
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  ci: string;
  genero: 'F' | 'M' | '';
  tipoPersonal: 'A' | 'P';
  telefonos: string[];
}

const FORMULARIO_VACIO: DatosFormulario = {
  nombre: '',
  apellidoPaterno: '',
  apellidoMaterno: '',
  ci: '',
  genero: '',
  tipoPersonal: 'A',
  telefonos: [],
};

interface ConfirmacionPendiente {
  mensaje: string;
  acceptLabel: string;
  cancelLabel: string;
  variant: 'default' | 'person-status';
  confirmar: () => void;
}

/**
 * Pantalla B-4: personas, datos personales, foto, estado y credenciales de
 * acceso. Solo accesible para ADMINISTRADOR.
 */
@Component({
  selector: 'app-gestion-usuarios-page',
  standalone: true,
  imports: [ConfirmationDialogComponent, FormsModule, SuccessDialogComponent],
  templateUrl: './gestion-usuarios-page.component.html',
  styleUrl: './gestion-usuarios-page.component.css',
})
export class GestionUsuariosPageComponent implements OnInit, OnDestroy {
  private readonly service = inject(GestionUsuariosService);
  private listRequest?: Subscription;
  private photoRequests = new Subscription();
  private readonly photoUrls = signal<Record<number, string>>({});
  private readonly people = signal<GestionUsuario[]>([]);
  private readonly totalItems = signal(0);
  private readonly totalPages = signal(0);
  private readonly currentPage = signal(0);
  private readonly loading = signal(true);
  private readonly saving = signal(false);
  private readonly intentoGuardado = signal(false);
  private readonly errorMessage = signal('');
  private readonly dialogError = signal('');
  private readonly dialogOpen = signal(false);
  private readonly saveConfirmationOpen = signal(false);
  private readonly deleteConfirmationOpen = signal(false);
  private readonly deleteTarget = signal<GestionUsuario | null>(null);
  private readonly pendingConfirmation = signal<ConfirmacionPendiente | null>(null);
  private readonly deleting = signal(false);
  private readonly accessDialogOpen = signal(false);
  private readonly accessSaving = signal(false);
  private readonly accessErrorMessage = signal('');
  private readonly accessPerson = signal<GestionUsuario | null>(null);
  private readonly printPerson = signal<GestionUsuario | null>(null);
  private readonly successDialogOpen = signal(false);
  private readonly successMessage = signal('');

  readonly rows = this.people.asReadonly();
  readonly total = this.totalItems.asReadonly();
  readonly pageCount = this.totalPages.asReadonly();
  readonly page = this.currentPage.asReadonly();
  readonly isLoading = this.loading.asReadonly();
  readonly isSaving = this.saving.asReadonly();
  readonly error = this.errorMessage.asReadonly();
  readonly formError = this.dialogError.asReadonly();
  readonly isDialogOpen = this.dialogOpen.asReadonly();
  readonly isSaveConfirmationOpen = this.saveConfirmationOpen.asReadonly();
  readonly isDeleteConfirmationOpen = this.deleteConfirmationOpen.asReadonly();
  readonly deletePerson = this.deleteTarget.asReadonly();
  readonly confirmation = this.pendingConfirmation.asReadonly();
  readonly isDeleting = this.deleting.asReadonly();
  readonly isAccessDialogOpen = this.accessDialogOpen.asReadonly();
  readonly isAccessSaving = this.accessSaving.asReadonly();
  readonly accessError = this.accessErrorMessage.asReadonly();
  readonly accessTarget = this.accessPerson.asReadonly();
  readonly printablePerson = this.printPerson.asReadonly();
  readonly isSuccessDialogOpen = this.successDialogOpen.asReadonly();
  readonly successText = this.successMessage.asReadonly();
  readonly today = new Intl.DateTimeFormat('es-BO', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  filtro = '';
  private filtroAplicado = '';
  tipoFiltro: TipoPersonalFiltro = 'TODOS';
  estadoFiltro: EstadoPersonalFiltro = 'ACTIVOS';
  formulario: DatosFormulario = { ...FORMULARIO_VACIO };
  editando: GestionUsuario | null = null;
  fotoSeleccionada: File | null = null;
  loginAcceso = '';
  passwordAcceso = '';
  repetirPasswordAcceso = '';

  ngOnInit(): void {
    this.cargar();
  }

  ngOnDestroy(): void {
    this.listRequest?.unsubscribe();
    this.limpiarFotos();
    document.body.classList.remove('print-user-record');
  }

  cargar(): void {
    this.listRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');
    this.limpiarFotos();
    this.listRequest = this.service
      .listar(this.filtroAplicado, this.tipoFiltro, this.estadoFiltro, this.currentPage())
      .subscribe({
        next: (result) => {
          this.people.set(result.contenido);
          this.totalItems.set(result.totalElementos);
          this.totalPages.set(result.totalPaginas);
          this.currentPage.set(result.pagina);
          this.loading.set(false);
          this.cargarFotos(result.contenido);
          if (result.contenido.length === 0 && result.totalElementos > 0 && result.pagina > 0) {
            this.currentPage.set(Math.max(0, result.totalPaginas - 1));
            this.cargar();
          }
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(this.mensajeError(error, 'No se pudo cargar la lista de personas.'));
        },
      });
  }

  aplicarBusqueda(): void {
    this.filtroAplicado = this.filtro;
    this.currentPage.set(0);
    this.cargar();
  }

  cambiarTipo(tipo: TipoPersonalFiltro): void {
    this.tipoFiltro = tipo;
    this.currentPage.set(0);
    this.cargar();
  }

  cambiarEstadoFiltro(estado: EstadoPersonalFiltro): void {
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

  fotoUrl(persona: GestionUsuario): string {
    return this.photoUrls()[persona.codper] ?? 'avatar.png';
  }

  nombreFotoJpg(): string {
    const filename = this.fotoSeleccionada?.name ?? this.editando?.foto ?? '';
    if (!filename) return '';
    const baseName = filename.replace(/\.(?:jpe?g|png)$/i, '');
    return `${baseName}.jpg`;
  }

  nombreTipo(tipo: string | null): string {
    return tipo?.toUpperCase() === 'A' ? 'Administrativo' : tipo?.toUpperCase() === 'P' ? 'Público' : 'Sin especificar';
  }

  nombreEnTabla(persona: GestionUsuario): string {
    const apellidos = [persona.apellidoPaterno, persona.apellidoMaterno]
      .filter((apellido): apellido is string => Boolean(apellido?.trim()))
      .join(' ');
    return apellidos ? `${apellidos}, ${persona.nombre}` : persona.nombre;
  }

  abrirNuevo(): void {
    this.editando = null;
    this.formulario = { ...FORMULARIO_VACIO, telefonos: [] };
    this.fotoSeleccionada = null;
    this.dialogError.set('');
    this.intentoGuardado.set(false);
    this.saveConfirmationOpen.set(false);
    this.dialogOpen.set(true);
  }

  abrirEdicion(persona: GestionUsuario): void {
    this.editando = persona;
    this.fotoSeleccionada = null;
    this.formulario = {
      nombre: persona.nombre,
      apellidoPaterno: persona.apellidoPaterno ?? '',
      apellidoMaterno: persona.apellidoMaterno ?? '',
      ci: persona.ci === null ? '' : String(persona.ci),
      genero: persona.genero?.toUpperCase() === 'M' ? 'M' : 'F',
      tipoPersonal: persona.tipoPersonal?.toUpperCase() === 'P' ? 'P' : 'A',
      telefonos: [...(persona.telefonos ?? [])],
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
    this.fotoSeleccionada = null;
    this.intentoGuardado.set(false);
  }

  cerrarExito(): void {
    this.successDialogOpen.set(false);
  }

  agregarTelefono(): void {
    this.formulario.telefonos = [...this.formulario.telefonos, ''];
  }

  quitarTelefono(indice: number): void {
    this.formulario.telefonos = this.formulario.telefonos.filter((_, index) => index !== indice);
  }

  seleccionarFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (!file) return;

    this.fotoSeleccionada = null;
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      this.dialogError.set('Selecciona una imagen JPG o PNG.');
      input.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.dialogError.set('La imagen no puede superar los 5 MB.');
      input.value = '';
      return;
    }

    this.fotoSeleccionada = file;
    this.dialogError.set('');
  }

  campoObligatorioInvalido(campo: 'ci' | 'nombre' | 'apellidos' | 'genero'): boolean {
    if (!this.intentoGuardado()) return false;
    switch (campo) {
      case 'ci':
        return this.formulario.ci.trim() === '';
      case 'nombre':
        return this.formulario.nombre.trim() === '';
      case 'apellidos':
        return (
          this.formulario.apellidoPaterno.trim() === '' &&
          this.formulario.apellidoMaterno.trim() === ''
        );
      case 'genero':
        return this.formulario.genero === '';
    }
  }

  guardar(): void {
    if (this.saving() || this.saveConfirmationOpen()) return;
    this.intentoGuardado.set(true);
    if (this.hayCamposObligatoriosVacios()) {
      this.dialogError.set('');
      return;
    }
    const request = this.crearSolicitud();
    if (!request) return;
    if (!Number.isInteger(request.ci) || request.ci <= 0) {
      this.dialogError.set('Ingresa una cédula válida.');
      return;
    }
    if (request.telefonos.some((numero) => numero.length > 20)) {
      this.dialogError.set('Cada número telefónico puede tener hasta 20 caracteres.');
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
    const request = this.crearSolicitud();
    if (!request) {
      this.saveConfirmationOpen.set(false);
      this.dialogError.set('Selecciona el género de la persona.');
      return;
    }
    this.saveConfirmationOpen.set(false);
    this.guardarSolicitud(request);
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

  private guardarSolicitud(request: GestionUsuarioRequest): void {
    this.saving.set(true);
    this.dialogError.set('');
    const photo = this.fotoSeleccionada;
    const savePerson = this.editando
      ? this.service.actualizar(this.editando.codper, request)
      : this.service.crear(request);

    savePerson.pipe(
      switchMap((persona) => {
        if (!photo) return of({ persona, fotoNoGuardada: false });
        return this.service.guardarFoto(persona.codper, photo).pipe(
          map(() => ({ persona, fotoNoGuardada: false })),
          catchError(() => of({ persona, fotoNoGuardada: true })),
        );
      }),
    ).subscribe({
      next: ({ persona }) => {
        this.saving.set(false);
        this.dialogOpen.set(false);
        this.fotoSeleccionada = null;
        this.cargar();
        if (!this.editando) {
          this.successMessage.set(`Se agregó a ${persona.nombreCompleto} correctamente.`);
          this.successDialogOpen.set(true);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.dialogError.set(this.mensajeError(error, 'No se pudo guardar la persona.'));
      },
    });
  }

  private hayCamposObligatoriosVacios(): boolean {
    return (
      this.formulario.ci.trim() === '' ||
      this.formulario.nombre.trim() === '' ||
      (this.formulario.apellidoPaterno.trim() === '' &&
        this.formulario.apellidoMaterno.trim() === '') ||
      this.formulario.genero === ''
    );
  }

  private crearSolicitud(): GestionUsuarioRequest | null {
    if (!this.formulario.genero) return null;
    const request: GestionUsuarioRequest = {
      nombre: this.formulario.nombre.trim(),
      apellidoPaterno: this.formulario.apellidoPaterno.trim(),
      apellidoMaterno: this.formulario.apellidoMaterno.trim(),
      ci: Number(this.formulario.ci),
      genero: this.formulario.genero,
      tipoPersonal: this.formulario.tipoPersonal,
      telefonos: [...new Set(this.formulario.telefonos.map((numero) => numero.trim()).filter(Boolean))],
    };
    return request;
  }

  cambiarEstado(persona: GestionUsuario): void {
    const activar = persona.estado !== 1;
    const accion = activar ? 'habilitar' : 'dar de baja';
    this.solicitarConfirmacion(
      activar ? 'Seguro de Habilitar a la Persona ?' : `¿Quieres ${accion} a ${persona.nombreCompleto}?`,
      () => this.ejecutarCambioEstado(persona, activar, accion),
      'Aceptar',
      'Cancelar',
      activar ? 'person-status' : 'default',
    );
  }

  private ejecutarCambioEstado(persona: GestionUsuario, activar: boolean, accion: string): void {
    this.service.cambiarEstado(persona.codper, activar).subscribe({
      next: () => {
        this.estadoFiltro = activar ? 'ACTIVOS' : 'BAJAS';
        this.currentPage.set(0);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(this.mensajeError(error, `No se pudo ${accion} a la persona.`));
      },
    });
  }

  abrirConfirmacionEliminacion(persona: GestionUsuario): void {
    if (persona.estado !== 1 || this.deleting()) return;
    this.errorMessage.set('');
    this.deleteTarget.set(persona);
    this.deleteConfirmationOpen.set(true);
  }

  cancelarEliminacion(): void {
    if (this.deleting()) return;
    this.deleteConfirmationOpen.set(false);
    this.deleteTarget.set(null);
  }

  confirmarEliminacion(): void {
    const persona = this.deleteTarget();
    if (!persona || this.deleting()) return;

    this.deleting.set(true);
    this.service.cambiarEstado(persona.codper, false).subscribe({
      next: () => {
        this.deleting.set(false);
        this.deleteConfirmationOpen.set(false);
        this.deleteTarget.set(null);
        this.estadoFiltro = 'BAJAS';
        this.currentPage.set(0);
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.deleting.set(false);
        this.errorMessage.set(this.mensajeError(error, 'No se pudo dar de baja a la persona.'));
        this.cancelarEliminacion();
      },
    });
  }

  abrirAcceso(persona: GestionUsuario): void {
    this.accessPerson.set(persona);
    this.loginAcceso = persona.login ?? '';
    this.passwordAcceso = '';
    this.repetirPasswordAcceso = '';
    this.accessErrorMessage.set('');
    this.accessDialogOpen.set(true);
  }

  cerrarAcceso(): void {
    if (this.accessSaving()) return;
    this.accessDialogOpen.set(false);
    this.accessPerson.set(null);
    this.passwordAcceso = '';
    this.repetirPasswordAcceso = '';
  }

  limpiarErrorAcceso(): void {
    if (this.accessErrorMessage()) this.accessErrorMessage.set('');
  }

  guardarAcceso(): void {
    const persona = this.accessPerson();
    if (!persona || this.accessSaving()) return;

    if (this.passwordAcceso.trim().length === 0 || this.passwordAcceso.length < 8 || this.passwordAcceso.length > 128) {
      this.accessErrorMessage.set('La contraseña debe tener entre 8 y 128 caracteres.');
      return;
    }
    if (this.passwordAcceso !== this.repetirPasswordAcceso) {
      this.accessErrorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    const login = this.loginAcceso.trim().toLowerCase();
    if (!login || login.length > 15) {
      this.accessErrorMessage.set('El nombre de usuario es obligatorio y admite hasta 15 caracteres.');
      return;
    }
    const password = this.passwordAcceso;
    this.solicitarConfirmacion(
      `¿Confirmas guardar los datos de acceso de ${persona.nombreCompleto}?`,
      () => this.confirmarGuardadoAcceso(persona, login, password),
      'Aceptar',
      'Cancelar',
    );
  }

  private confirmarGuardadoAcceso(
    persona: GestionUsuario,
    login: string,
    password: string,
  ): void {
    this.accessSaving.set(true);
    this.accessErrorMessage.set('');
    this.service.guardarAcceso(persona.codper, { login, password }).subscribe({
      next: () => {
        this.accessSaving.set(false);
        this.accessDialogOpen.set(false);
        this.accessPerson.set(null);
        this.passwordAcceso = '';
        this.repetirPasswordAcceso = '';
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.accessSaving.set(false);
        this.accessErrorMessage.set(this.mensajeError(error, 'No se pudieron guardar los datos de acceso.'));
      },
    });
  }

  imprimir(persona: GestionUsuario): void {
    this.printPerson.set(persona);
    document.body.classList.add('print-user-record');
    window.addEventListener('afterprint', () => {
      document.body.classList.remove('print-user-record');
      this.printPerson.set(null);
    }, { once: true });
    window.setTimeout(() => window.print(), 80);
  }

  rangoInicio(): number {
    return this.total() === 0 ? 0 : this.page() * 15 + 1;
  }

  rangoFin(): number {
    return Math.min((this.page() + 1) * 15, this.total());
  }

  private cargarFotos(personas: GestionUsuario[]): void {
    for (const persona of personas) {
      if (!persona.foto) continue;
      const request = this.service.obtenerFoto(persona.codper).subscribe({
        next: (blob) => {
          const url = URL.createObjectURL(blob);
          this.photoUrls.update((urls) => ({ ...urls, [persona.codper]: url }));
        },
        error: () => {
          this.photoUrls.update((urls) => {
            const next = { ...urls };
            delete next[persona.codper];
            return next;
          });
        },
      });
      this.photoRequests.add(request);
    }
  }

  private limpiarFotos(): void {
    this.photoRequests.unsubscribe();
    this.photoRequests = new Subscription();
    for (const url of Object.values(this.photoUrls())) URL.revokeObjectURL(url);
    this.photoUrls.set({});
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para gestionar usuarios.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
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
}
