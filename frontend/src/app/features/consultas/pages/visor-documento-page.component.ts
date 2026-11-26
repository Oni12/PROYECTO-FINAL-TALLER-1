import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';

import { TextoService } from '../../textos/services/textos.service';
import { esEnlaceExterno as esEnlaceExternoDocum, formatearFecha } from '../../../shared/utils/formato';

/**
 * B-20.1: visualizacion del ejemplar digital elegido en la busqueda.
 *
 * <p>Primero se lee la ficha del texto para mostrar el origen (titulo, autores,
 * editorial, fecha, area y tipo) y luego se abre el documento: si es un archivo
 * subido se descarga como blob y se muestra en el visor; si es una URL externa
 * se carga directamente.</p>
 */
@Component({
  selector: 'app-visor-documento-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './visor-documento-page.component.html',
  styleUrl: './visor-documento-page.component.css',
})
export class VisorDocumentoPageComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly textos = inject(TextoService);
  private readonly sanitizer = inject(DomSanitizer);
  private fichaRequest?: Subscription;
  private documentoRequest?: Subscription;

  readonly cargando = signal(true);
  readonly error = signal('');
  readonly nombre = signal('');
  readonly url = signal<string | null>(null);
  /**
   * Angular rechaza las URL `blob:` en el contexto RESOURCE_URL del iframe
   * (NG0904). Se marcan como recurso confiable porque el blob lo genera esta
   * misma pantalla a partir de la descarga autenticada del documento.
   */
  readonly urlSegura = computed<SafeResourceUrl | null>(() => {
    const actual = this.url();
    return actual ? this.sanitizer.bypassSecurityTrustResourceUrl(actual) : null;
  });
  readonly esImagen = signal(false);
  readonly externo = signal(false);

  readonly titulo = signal('');
  readonly autores = signal('');
  readonly area = signal('');
  readonly editorial = signal('');
  readonly fecha = signal('');
  readonly tipoNombre = signal('');

  readonly codt = Number(this.route.snapshot.paramMap.get('codt'));
  readonly codtipo = Number(this.route.snapshot.paramMap.get('codtipo'));

  ngOnInit(): void {
    this.fichaRequest = this.textos.obtener(this.codt).subscribe({
      next: (texto) => {
        this.titulo.set(texto.titulo);
        this.autores.set(texto.autores.map((autor) => autor.nombreCompleto).join(', '));
        this.area.set(texto.areaNombre ?? '');
        this.editorial.set(texto.editorialNombre ?? '');
        this.fecha.set(formatearFecha(texto.fechapub));

        const tipo = texto.tipos.find((item) => item.codtipo === this.codtipo);
        this.tipoNombre.set(tipo?.tipoNombre ?? '');
        const docum = tipo?.docum ?? null;

        if (!docum) {
          this.cargando.set(false);
          this.error.set('El documento solicitado no está disponible.');
          return;
        }

        if (esEnlaceExternoDocum(docum)) {
          this.externo.set(true);
          this.url.set(docum);
          this.esImagen.set(/\.(png|jpe?g|gif|webp|bmp|svg)(\?.*)?$/i.test(docum));
          this.nombre.set(docum.split('/').pop() ?? `documento-${this.codt}-${this.codtipo}`);
          this.cargando.set(false);
          return;
        }

        this.cargarArchivo();
      },
      error: (error: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(this.mensajeError(error));
      },
    });
  }

  ngOnDestroy(): void {
    this.fichaRequest?.unsubscribe();
    this.documentoRequest?.unsubscribe();
    const actual = this.url();
    if (actual?.startsWith('blob:')) URL.revokeObjectURL(actual);
  }

  private cargarArchivo(): void {
    this.documentoRequest = this.textos.descargarDocumento(this.codt, this.codtipo).subscribe({
      next: (respuesta) => {
        const blob = respuesta.body;
        if (!blob) {
          this.cargando.set(false);
          this.error.set('El documento solicitado no está disponible.');
          return;
        }
        this.esImagen.set(blob.type.startsWith('image/'));
        this.url.set(URL.createObjectURL(blob));
        this.nombre.set(
          this.nombreDesdeCabecera(respuesta.headers.get('Content-Disposition')) ??
            `documento-${this.codt}-${this.codtipo}`,
        );
        this.cargando.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.cargando.set(false);
        this.error.set(this.mensajeError(error));
      },
    });
  }

  private nombreDesdeCabecera(cabecera: string | null): string | null {
    if (!cabecera) return null;
    const extendido = /filename\*=UTF-8''([^;]+)/i.exec(cabecera);
    if (extendido) {
      try {
        return decodeURIComponent(extendido[1]);
      } catch {
        return extendido[1];
      }
    }
    const simple = /filename="?([^";]+)"?/i.exec(cabecera);
    return simple ? simple[1] : null;
  }

  private mensajeError(error: HttpErrorResponse): string {
    const message = error.error?.message;
    if (typeof message === 'string' && message.trim()) return message;
    if (error.status === 404) return 'El documento solicitado no está disponible.';
    if (error.status === 403) return 'Tu cuenta no tiene permiso para ver este documento.';
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    return 'No se pudo abrir el documento.';
  }
}
