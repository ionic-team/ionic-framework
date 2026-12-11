import { Injectable, signal } from '@angular/core';

/**
 * Changed by the details page and rendered by the main page.
 */
@Injectable({ providedIn: 'root' })
export class SwipeBackChangeDetectionService {
  count = signal(0);
}
