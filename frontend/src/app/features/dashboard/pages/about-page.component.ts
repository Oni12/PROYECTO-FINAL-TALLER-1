import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';

interface AboutSection {
  title: string;
  text: string;
}

const ABOUT_SECTIONS: Record<string, AboutSection> = {
  mision: {
    title: 'Nuestra misión',
    text: 'Facilitar la organización y el acceso a la información bibliográfica, apoyando el aprendizaje y la investigación de estudiantes, docentes y personal universitario.',
  },
  vision: {
    title: 'Nuestra visión',
    text: 'Contribuir a una biblioteca universitaria accesible, ordenada y cercana a las necesidades de su comunidad.',
  },
  proposito: {
    title: 'Nuestro propósito',
    text: 'Reunir en una sola plataforma la información y los procesos que apoyan la gestión bibliotecaria, desde la administración de usuarios hasta la consulta de sus recursos.',
  },
};

/**
 * Pagina "Quienes somos" con mision, vision y proposito.
 */
@Component({
  selector: 'app-about-page',
  standalone: true,
  templateUrl: './about-page.component.html',
  styleUrl: './about-page.component.css',
})
export class AboutPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly section = signal(ABOUT_SECTIONS['mision']);

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.section.set(ABOUT_SECTIONS[params.get('section') ?? ''] ?? ABOUT_SECTIONS['mision']);
    });
  }
}
