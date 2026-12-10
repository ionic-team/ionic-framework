import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, ViewChild } from '@angular/core';
import { IonContent, IonLabel, Platform } from '@ionic/angular';

@Component({
  selector: 'app-rtl',
  templateUrl: './rtl.component.html',
  standalone: true,
  imports: [IonContent, IonLabel],
})
export class RtlComponent implements AfterViewInit {
  @ViewChild('rightLabel', { read: ElementRef }) rightLabel!: ElementRef<HTMLElement>;
  @ViewChild('leftLabel', { read: ElementRef }) leftLabel!: ElementRef<HTMLElement>;

  documentIsRTL?: boolean;
  rightLabelIsRTL?: boolean;
  leftLabelIsRTL?: boolean;

  constructor(private platform: Platform, private cdr: ChangeDetectorRef) {}

  ngAfterViewInit() {
    this.documentIsRTL = this.platform.isRTL();
    this.rightLabelIsRTL = this.platform.isRTL(this.rightLabel.nativeElement);
    this.leftLabelIsRTL = this.platform.isRTL(this.leftLabel.nativeElement);
    this.cdr.detectChanges();
  }
}
