import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription } from 'rxjs';

import { SeguridadService } from '../services/seguridad.service';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';

type TipoAsignacion = 'procesos' | 'menus' | 'roles';

type FiltroAsignacion = 'TODOS' | 'SI' | 'NO';

interface AsignacionConfig {
  titulo: string;
  padreLabel: string;
  padrePlural: string;
  padreTitulo: string;
  hijoLabel: string;
  hijoPlural: string;
  hijoPluralLower: string;
}

interface PadreItem {
  clave: string;
  etiqueta: string;
  detalle: string;
}

interface HijoItem {
  id: number;
  etiqueta: string;
  detalle: string;
}

interface PaginaBase {
  contenido: unknown[];
  totalElementos: number;
  totalPaginas: number;
}

const CONFIGURACIONES: Record<TipoAsignacion, AsignacionConfig> = {
  procesos: {
    titulo: 'Asignar Procesos a Menú',
    padreLabel: 'Menú',
    padrePlural: 'Menús',
    padreTitulo: 'Menús registrados',
    hijoLabel: 'Procesos',
    hijoPlural: 'Procesos',
    hijoPluralLower: 'procesos',
  },
  menus: {
    titulo: 'Asignar Menús a Rol',
    padreLabel: 'Rol',
    padrePlural: 'Roles',
    padreTitulo: 'Roles registrados',
    hijoLabel: 'Menús',
    hijoPlural: 'Menús',
    hijoPluralLower: 'menús',
  },
  roles: {
    titulo: 'Asignar Roles a Usuario',
    padreLabel: 'Usuario',
    padrePlural: 'Usuarios',
    padreTitulo: 'Usuarios registrados',
    hijoLabel: 'Roles',
    hijoPlural: 'Roles',
    hijoPluralLower: 'roles',
  },
};

/**
 * Pantallas B-17, B-18 y B-19: seleccion de un registro padre (radio) y
 * asignacion de hijos con casillas que se guardan al instante.
 */
/**
 * Pantalla compartida por B-17, B-18 y B-19.
 *
 * <p>La izquierda muestra el registro padre (menú, rol o usuario) con un radio y
 * la derecha una sola lista de hijos con casillas: marcada = asignado. Cada casilla
 * se guarda al instante y la respuesta del backend reemplaza la lista de asignados.
 * La lista mantiene siempre el mismo orden, se marque o no un elemento.
 * El tipo de asignacion se recibe por {@code data.tipo} en la ruta.</p>
 */
@Component({
  selector: 'app-asignacion-page',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './asignacion-page.component.html',
  styleUrl: './asignacion-page.component.css',
})
export class AsignacionPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly seguridad = inject(SeguridadService);

  private padresRequest?: Subscription;
  private hijosRequest?: Subscription;
  private asignadosRequest?: Subscription;

  readonly tipo = String(this.route.snapshot.data['tipo'] ?? 'procesos') as TipoAsignacion;
  readonly config = CONFIGURACIONES[this.tipo] ?? CONFIGURACIONES.procesos;

  readonly padres = signal<PadreItem[]>([]);
  readonly hijos = signal<HijoItem[]>([]);
  readonly asignados = signal<Set<number>>(new Set());
  readonly seleccionado = signal<PadreItem | null>(null);
  readonly guardando = signal<Set<number>>(new Set());
  readonly cargandoPadres = signal(false);
  readonly cargandoHijos = signal(false);
  readonly cargandoAsignados = signal(false);
  readonly errorPadres = signal('');
  readonly errorHijos = signal('');
  readonly errorGuardado = signal('');

  readonly padrePagina = signal(0);
  readonly padreTotal = signal(0);
  readonly padrePageCount = signal(0);

  readonly hijoPagina = signal(0);
  readonly hijoPageSize = 10;

  filtroPadres = '';
  filtroHijos = '';
  filtroAsignacion: FiltroAsignacion = 'TODOS';

  private filtroPadresAplicado = '';
  private filtroHijosAplicado = '';

  ngOnInit(): void {
    this.cargarPadres();
    this.cargarHijos();
  }

  ngOnDestroy(): void {
    this.padresRequest?.unsubscribe();
    this.hijosRequest?.unsubscribe();
    this.asignadosRequest?.unsubscribe();
  }

  /** Hijos que cumplen el filtro de texto y el estado (Todos / SI / NO asignados). */
  get hijosFiltrados(): HijoItem[] {
    const termino = this.filtroHijosAplicado.trim().toLowerCase();
    const asignados = this.asignados();
    return this.hijos().filter((hijo) => {
      if (this.filtroAsignacion === 'SI' && !asignados.has(hijo.id)) return false;
      if (this.filtroAsignacion === 'NO' && asignados.has(hijo.id)) return false;
      if (!termino) return true;
      return (
        hijo.etiqueta.toLowerCase().includes(termino) ||
        hijo.detalle.toLowerCase().includes(termino)
      );
    });
  }

  get hijosVisibles(): HijoItem[] {
    const inicio = this.hijoPagina() * this.hijoPageSize;
    return this.hijosFiltrados.slice(inicio, inicio + this.hijoPageSize);
  }

  get hijoPageCount(): number {
    return Math.max(1, Math.ceil(this.hijosFiltrados.length / this.hijoPageSize));
  }

  get padrePaginas(): number[] {
    const paginas = calcularPaginas(this.padrePagina(), this.padrePageCount());
    return paginas.length > 0 ? paginas : [0];
  }

  get hijoPaginas(): number[] {
    const paginas = calcularPaginas(this.hijoPagina(), this.hijoPageCount);
    return paginas.length > 0 ? paginas : [0];
  }

  aplicarBusquedaPadres(): void {
    this.filtroPadresAplicado = this.filtroPadres;
    this.padrePagina.set(0);
    this.cargarPadres();
  }

  aplicarBusquedaHijos(): void {
    this.filtroHijosAplicado = this.filtroHijos;
    this.hijoPagina.set(0);
  }

  cambiarFiltroAsignacion(valor: FiltroAsignacion): void {
    if (this.filtroAsignacion === valor) return;
    this.filtroAsignacion = valor;
    this.hijoPagina.set(0);
  }

  irAPaginaPadres(pagina: number): void {
    if (pagina < 0 || pagina >= this.padrePageCount() || pagina === this.padrePagina()) return;
    this.padrePagina.set(pagina);
    this.cargarPadres();
  }

  irAPaginaHijos(pagina: number): void {
    if (pagina < 0 || pagina >= this.hijoPageCount || pagina === this.hijoPagina()) return;
    this.hijoPagina.set(pagina);
  }

  seleccionarPadre(padre: PadreItem): void {
    if (this.seleccionado()?.clave === padre.clave) return;
    this.seleccionado.set(padre);
    this.asignados.set(new Set());
    this.errorGuardado.set('');
    this.hijoPagina.set(0);
    this.cargarAsignados(padre);
  }

  estaAsignado(hijo: HijoItem): boolean {
    return this.asignados().has(hijo.id);
  }

  estaGuardando(hijo: HijoItem): boolean {
    return this.guardando().has(hijo.id);
  }

  cambiarAsignacion(hijo: HijoItem, asignado: boolean): void {
    const padre = this.seleccionado();
    if (!padre || this.guardando().has(hijo.id)) return;

    this.guardando.set(new Set(this.guardando()).add(hijo.id));
    this.errorGuardado.set('');

    const operacion = this.operacion(padre.clave, hijo.id, asignado);
    if (!operacion) return;

    operacion.subscribe({
      next: (ids) => {
        this.asignados.set(new Set(ids));
        this.guardando.set(this.sinClave(this.guardando(), hijo.id));
        this.ajustarPaginaHijos();
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(this.sinClave(this.guardando(), hijo.id));
        this.errorGuardado.set(
          this.mensajeError(error, `No se pudo actualizar la asignación de ${this.config.hijoPluralLower}.`),
        );
      },
    });
  }

  /** Si el filtro SI/NO deja la pagina actual fuera de rango, retrocede una pagina. */
  private ajustarPaginaHijos(): void {
    const ultima = Math.max(0, this.hijoPageCount - 1);
    if (this.hijoPagina() > ultima) this.hijoPagina.set(ultima);
  }

  private operacion(clave: string, hijoId: number, asignado: boolean) {
    switch (this.tipo) {
      case 'procesos':
        return this.seguridad.asignarProceso(Number(clave), hijoId, asignado);
      case 'menus':
        return this.seguridad.asignarMenu(Number(clave), hijoId, asignado);
      default:
        return this.seguridad.asignarRolAUsuario(clave, hijoId, asignado);
    }
  }

  private cargarPadres(): void {
    this.padresRequest?.unsubscribe();
    this.cargandoPadres.set(true);
    this.errorPadres.set('');

    const pagina = this.padrePagina();
    const filtro = this.filtroPadresAplicado;

    const consulta: Observable<PaginaBase> =
      this.tipo === 'procesos'
        ? this.seguridad.listarMenus(filtro, 'ACTIVOS', pagina)
        : this.tipo === 'menus'
          ? this.seguridad.listarRoles(filtro, 'ACTIVOS', pagina)
          : this.seguridad.listarUsuarios(filtro, pagina);

    this.padresRequest = consulta.subscribe({
      next: (respuesta) => {
        this.padres.set(this.mapearPadres(respuesta.contenido));
        this.padreTotal.set(respuesta.totalElementos);
        this.padrePageCount.set(respuesta.totalPaginas);
        this.cargandoPadres.set(false);

        if (
          this.seleccionado() === null &&
          !this.cargandoHijos() &&
          respuesta.contenido.length > 0
        ) {
          const primero = this.padres()[0];
          if (primero) this.seleccionarPadre(primero);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.cargandoPadres.set(false);
        this.errorPadres.set(this.mensajeError(error, 'No se pudieron cargar los registros.'));
      },
    });
  }

  private mapearPadres(contenido: readonly unknown[]): PadreItem[] {
    if (this.tipo === 'procesos') {
      return (contenido as { codm: number; nombre: string; totalProcesos: number }[]).map(
        (item) => ({
          clave: String(item.codm),
          etiqueta: item.nombre,
          detalle: this.contar(item.totalProcesos, 'proceso', 'procesos'),
        }),
      );
    }
    if (this.tipo === 'menus') {
      return (contenido as { codr: number; nombre: string; totalMenus: number }[]).map(
        (item) => ({
          clave: String(item.codr),
          etiqueta: item.nombre,
          detalle: this.contar(item.totalMenus, 'menú', 'menús'),
        }),
      );
    }
    return (contenido as { login: string; nombreCompleto: string; totalRoles: number }[]).map(
      (item) => ({
        clave: item.login,
        etiqueta: item.nombreCompleto,
        detalle: item.login,
      }),
    );
  }

  /** "1 menú" / "3 menús", para que el detalle no diga "1 menús". */
  private contar(cantidad: number, singular: string, plural: string): string {
    return `${cantidad} ${cantidad === 1 ? singular : plural}`;
  }

  private cargarHijos(): void {
    this.hijosRequest?.unsubscribe();
    this.cargandoHijos.set(true);
    this.errorHijos.set('');

    const consulta: Observable<unknown[]> =
      this.tipo === 'procesos'
        ? this.seguridad.listarTodosLosProcesos()
        : this.tipo === 'menus'
          ? this.seguridad.listarTodosLosMenus()
          : this.seguridad.listarTodosLosRoles();

    this.hijosRequest = consulta.subscribe({
      next: (contenido) => {
        this.hijos.set(this.mapearHijos(contenido));
        this.cargandoHijos.set(false);

        if (this.seleccionado()) {
          this.cargarAsignados(this.seleccionado()!);
        } else if (this.padres().length > 0) {
          this.seleccionarPadre(this.padres()[0]);
        }
      },
      error: (error: HttpErrorResponse) => {
        this.cargandoHijos.set(false);
        this.errorHijos.set(this.mensajeError(error, `No se pudieron cargar los ${this.config.hijoPluralLower}.`));
      },
    });
  }

  private mapearHijos(contenido: readonly unknown[]): HijoItem[] {
    if (this.tipo === 'procesos') {
      return (contenido as { codp: number; nombre: string; enlace: string }[]).map((item) => ({
        id: item.codp,
        etiqueta: item.nombre,
        detalle: item.enlace,
      }));
    }
    if (this.tipo === 'menus') {
      return (contenido as { codm: number; nombre: string; totalProcesos: number }[]).map(
        (item) => ({
          id: item.codm,
          etiqueta: item.nombre,
          detalle: this.contar(item.totalProcesos, 'proceso', 'procesos'),
        }),
      );
    }
    return (contenido as { codr: number; nombre: string; totalUsuarios: number }[]).map(
      (item) => ({
        id: item.codr,
        etiqueta: item.nombre,
        detalle: this.contar(item.totalUsuarios, 'usuario', 'usuarios'),
      }),
    );
  }

  private cargarAsignados(padre: PadreItem): void {
    this.asignadosRequest?.unsubscribe();
    this.cargandoAsignados.set(true);
    this.errorGuardado.set('');

    const consulta =
      this.tipo === 'procesos'
        ? this.seguridad.procesosDeMenu(Number(padre.clave))
        : this.tipo === 'menus'
          ? this.seguridad.menusDeRol(Number(padre.clave))
          : this.seguridad.rolesDeUsuario(padre.clave);

    this.asignadosRequest = consulta.subscribe({
      next: (ids) => {
        this.cargandoAsignados.set(false);
        this.asignados.set(new Set(ids));
      },
      error: (error: HttpErrorResponse) => {
        this.cargandoAsignados.set(false);
        this.errorGuardado.set(
          this.mensajeError(error, `No se pudieron cargar los ${this.config.hijoPluralLower} asignados.`),
        );
      },
    });
  }

  private sinClave(conjunto: Set<number>, clave: number): Set<number> {
    const copia = new Set(conjunto);
    copia.delete(clave);
    return copia;
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para realizar asignaciones.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
