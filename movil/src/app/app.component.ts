import { Component } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  barcodeOutline,
  bookOutline,
  calendarOutline,
  chevronDownOutline,
  libraryOutline,
  logInOutline,
  logOutOutline,
  refreshOutline,
} from 'ionicons/icons';

/**
 * Contenedor raiz de la aplicacion movil.
 * Registra los iconos usados por las pantallas para que funcionen sin conexion.
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonicModule],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `,
})
export class AppComponent {
  constructor() {
    addIcons({
      'alert-circle-outline': alertCircleOutline,
      'barcode-outline': barcodeOutline,
      'book-outline': bookOutline,
      'calendar-outline': calendarOutline,
      'chevron-down-outline': chevronDownOutline,
      'library-outline': libraryOutline,
      'log-in-outline': logInOutline,
      'log-out-outline': logOutOutline,
      'refresh-outline': refreshOutline,
    });
  }
}
