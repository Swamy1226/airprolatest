import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface ModalConfig {
  type: 'success' | 'error' | 'warning' | 'info' | 'confirm';
  title: string;
  message: string;
  primaryButtonText?: string;
  secondaryButtonText?: string;
  onPrimaryClick?: () => void;
  onSecondaryClick?: () => void;
  closable?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ModalService {
  private modalSubject = new BehaviorSubject<ModalConfig | null>(null);
  public modal$ = this.modalSubject.asObservable();

  constructor() { }

  show(config: ModalConfig): void {
    this.modalSubject.next(config);
  }

  close(): void {
    this.modalSubject.next(null);
  }

  success(title: string, message: string, onClose?: () => void): void {
    this.show({
      type: 'success',
      title,
      message,
      primaryButtonText: 'OK',
      onPrimaryClick: () => {
        this.close();
        onClose?.();
      },
      closable: true
    });
  }

  error(title: string, message: string, onClose?: () => void): void {
    this.show({
      type: 'error',
      title,
      message,
      primaryButtonText: 'OK',
      onPrimaryClick: () => {
        this.close();
        onClose?.();
      },
      closable: true
    });
  }

  warning(title: string, message: string, onClose?: () => void): void {
    this.show({
      type: 'warning',
      title,
      message,
      primaryButtonText: 'OK',
      onPrimaryClick: () => {
        this.close();
        onClose?.();
      },
      closable: true
    });
  }

  info(title: string, message: string, onClose?: () => void): void {
    this.show({
      type: 'info',
      title,
      message,
      primaryButtonText: 'OK',
      onPrimaryClick: () => {
        this.close();
        onClose?.();
      },
      closable: true
    });
  }

  confirm(title: string, message: string, onConfirm: () => void, onCancel?: () => void): void {
    this.show({
      type: 'confirm',
      title,
      message,
      primaryButtonText: 'Confirm',
      secondaryButtonText: 'Cancel',
      onPrimaryClick: () => {
        this.close();
        onConfirm();
      },
      onSecondaryClick: () => {
        this.close();
        onCancel?.();
      },
      closable: true
    });
  }
}
