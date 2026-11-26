import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Subscription, forkJoin } from 'rxjs';

import { CatalogoItem, CatalogoService } from '../../catalogos/services/catalogo.service';
import { ConsultaService, EjemplarDigital } from '../services/consultas.service';
import { formatearFecha, esEnlaceExterno as esEnlaceExternoDocum } from '../../../shared/utils/formato';
import { paginasVisibles as calcularPaginas } from '../../../shared/utils/paginacion';

/**
 * Pantalla B-20: busqueda de ejemplares digitales.
 *
 * <p>Los cinco filtros son opcionales: titulo y autor se ejecutan con Enter,
 * area/editorial/tipo al cambiar la opcion. Cada resultado enlaza al visor
 * B-20.1 ({@code /visor/:codt/:codtipo}) y el paginador muestra 10 por pagina.</p>
 */
@Component({
  selector: 'app-consultas-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './consultas-page.component.html',
  styleUrl: './consultas-page.component.css',
})
export class ConsultasPageComponent implements OnInit, OnDestroy {
  private readonly consultas = inject(ConsultaService);
  private readonly catalogos = inject(CatalogoService);

  private busquedaRequest?: Subscription;
  private catalogosRequest?: Subscription;

  readonly ejemplares = signal<EjemplarDigital[]>([]);
  readonly total = signal(0);
  readonly pageCount = signal(0);
  readonly page = signal(0);
  readonly pageSize = signal(10);
  readonly loading = signal(false);
  readonly errorMessage = signal('');

  titulo = '';
  autor = '';
  coda: number | null = null;
  code: number | null = null;
  codtipo: number | null = null;

  areas: CatalogoItem[] = [];
  editoriales: CatalogoItem[] = [];
  tipos: CatalogoItem[] = [];

  ngOnInit(): void {
    this.cargarCatalogos();
    this.buscar();
  }

  ngOnDestroy(): void {
    this.busquedaRequest?.unsubscribe();
    this.catalogosRequest?.unsubscribe();
  }

  get paginas(): number[] {
    const paginas = calcularPaginas(this.page(), this.pageCount());
    return paginas.length > 0 ? paginas : [0];
  }

  buscar(): void {
    this.page.set(0);
    this.cargar();
  }

  irAPagina(pagina: number): void {
    if (pagina < 0 || pagina >= this.pageCount() || pagina === this.page()) return;
    this.page.set(pagina);
    this.cargar();
  }

  fechaVisible(fecha: string | null): string {
    return formatearFecha(fecha);
  }

  /** Los documentos cargados como URL se abren directo; los archivos van al visor B-20.1. */
  esEnlaceExterno(docum: string | null): boolean {
    return esEnlaceExternoDocum(docum);
  }

  private cargar(): void {
    this.busquedaRequest?.unsubscribe();
    this.loading.set(true);
    this.errorMessage.set('');

    this.busquedaRequest = this.consultas
      .ejemplaresDigitales({
        titulo: this.titulo,
        autor: this.autor,
        coda: this.coda,
        code: this.code,
        codtipo: this.codtipo,
        pagina: this.page(),
      })
      .subscribe({
        next: (pagina) => {
          this.ejemplares.set(pagina.contenido);
          this.total.set(pagina.totalElementos);
          this.pageCount.set(pagina.totalPaginas);
          this.pageSize.set(pagina.tamano);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.loading.set(false);
          this.errorMessage.set(
            this.mensajeError(error, 'No se pudieron buscar los ejemplares digitales.'),
          );
        },
      });
  }

  private cargarCatalogos(): void {
    this.catalogosRequest?.unsubscribe();
    this.catalogosRequest = forkJoin({
      areas: this.catalogos.listarTodos('areas', 'ACTIVOS'),
      editoriales: this.catalogos.listarTodos('editoriales', 'ACTIVOS'),
      tipos: this.catalogos.listarTodos('tipos', 'ACTIVOS'),
    }).subscribe({
      next: ({ areas, editoriales, tipos }) => {
        this.areas = areas;
        this.editoriales = editoriales;
        this.tipos = tipos;
      },
      error: () => undefined,
    });
  }

  private mensajeError(error: HttpErrorResponse, fallback: string): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 403) return 'Tu cuenta no tiene permiso para consultar esta información.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return fallback;
  }
}
