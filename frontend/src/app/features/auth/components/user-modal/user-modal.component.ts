import { Component, EventEmitter, Input, Output, inject } from '@angular/core';

import { AuthSession } from '../../../../core/models/auth.models';
import { AuthService } from '../../../../core/services/auth.service';

/**
 * Dialogo B-3.1: inicio de sesion con usuario y clave. Al autenticar, el
 * `AuthService` deja la sesion lista y el layout muestra los menus del rol.
 */
@Component({
  selector: 'app-user-modal',
  standalone: true,
  templateUrl: './user-modal.component.html',
  styleUrl: './user-modal.component.css',
})
export class UserModalComponent {
  private readonly authService = inject(AuthService);

  @Input() session: AuthSession | null = null;
  @Input() avatarImage = 'avatar.png';

  @Output() readonly loginRequested = new EventEmitter<void>();
  @Output() readonly logoutRequested = new EventEmitter<void>();
  @Output() readonly avatarImageChange = new EventEmitter<string>();
  @Output() readonly closed = new EventEmitter<void>();

  photoOpen = false;
  selectedPhotoName = '';
  private selectedPhotoFile: File | null = null;
  isSavingPhoto = false;
  photoError = '';

  get displayName(): string {
    return this.session?.perfil.nombreCompleto ?? 'Invitado';
  }

  openPhotoDialog(): void {
    this.photoOpen = true;
    this.selectedPhotoFile = null;
    this.selectedPhotoName = '';
    this.photoError = '';
  }

  selectPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const [file] = input.files ?? [];

    if (!file) {
      return;
    }

    this.photoError = '';
    const extension = file.name.toLowerCase().split('.').pop() ?? '';
    if (!['jpg', 'jpeg', 'png'].includes(extension)) {
      this.selectedPhotoFile = null;
      this.selectedPhotoName = '';
      this.photoError = 'Selecciona una imagen JPG, JPEG o PNG.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.selectedPhotoFile = null;
      this.selectedPhotoName = '';
      this.photoError = 'La imagen no puede superar los 5 MB.';
      return;
    }
    if ([...file.name].length > 40) {
      this.selectedPhotoFile = null;
      this.selectedPhotoName = '';
      this.photoError = 'El nombre original no puede superar los 40 caracteres.';
      return;
    }

    this.selectedPhotoFile = file;
    this.selectedPhotoName = file.name;
  }

  applyPhoto(): void {
    if (!this.session || !this.selectedPhotoFile || this.isSavingPhoto) {
      return;
    }

    this.isSavingPhoto = true;
    this.photoError = '';
    this.authService.updateProfilePhoto(this.selectedPhotoFile).subscribe({
      next: (photo) => {
        this.avatarImageChange.emit(photo);
        this.isSavingPhoto = false;
        this.cancelPhoto();
      },
      error: () => {
        this.isSavingPhoto = false;
        this.photoError = 'No se pudo guardar la foto. Inténtalo de nuevo.';
      },
    });
  }

  cancelPhoto(): void {
    this.photoOpen = false;
    this.selectedPhotoFile = null;
    this.selectedPhotoName = '';
    this.photoError = '';
  }
}
