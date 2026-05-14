import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalService, ModalConfig } from '../../../services/modal.service';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div *ngIf="modalConfig" class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <!-- Icon/Type Indicator -->
        <div class="px-6 pt-6 flex items-center justify-center"
             [ngClass]="{
               'text-emerald-600': modalConfig.type === 'success',
               'text-red-600': modalConfig.type === 'error',
               'text-amber-600': modalConfig.type === 'warning',
               'text-blue-600': modalConfig.type === 'info',
               'text-slate-600': modalConfig.type === 'confirm'
             }">
          <span class="material-symbols-outlined text-6xl"
                [ngClass]="{
                  'text-emerald-600': modalConfig.type === 'success',
                  'text-red-600': modalConfig.type === 'error',
                  'text-amber-600': modalConfig.type === 'warning',
                  'text-blue-600': modalConfig.type === 'info',
                  'text-slate-600': modalConfig.type === 'confirm'
                }">
            {{ getIcon(modalConfig.type) }}
          </span>
        </div>

        <!-- Title -->
        <h2 class="text-2xl font-extrabold text-slate-900 mt-6 px-6 text-center">
          {{ modalConfig.title }}
        </h2>

        <!-- Message -->
        <p class="text-slate-600 text-center mt-3 px-6 font-medium leading-relaxed">
          {{ modalConfig.message }}
        </p>

        <!-- Buttons -->
        <div class="flex flex-col gap-3 p-6 mt-4">
          <button *ngIf="modalConfig.primaryButtonText"
                  (click)="onPrimaryClick()"
                  [ngClass]="{
                    'bg-emerald-600 hover:bg-emerald-700 text-white': modalConfig.type === 'success',
                    'bg-red-600 hover:bg-red-700 text-white': modalConfig.type === 'error',
                    'bg-amber-600 hover:bg-amber-700 text-white': modalConfig.type === 'warning',
                    'bg-blue-600 hover:bg-blue-700 text-white': modalConfig.type === 'info',
                    'bg-slate-900 hover:bg-slate-800 text-white': modalConfig.type === 'confirm'
                  }"
                  class="w-full py-3 rounded-xl font-bold transition-colors shadow-sm active:scale-95">
            {{ modalConfig.primaryButtonText }}
          </button>
          <button *ngIf="modalConfig.secondaryButtonText"
                  (click)="onSecondaryClick()"
                  class="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors">
            {{ modalConfig.secondaryButtonText }}
          </button>
        </div>

        <!-- Close Button -->
        <button *ngIf="modalConfig.closable"
                (click)="closeModal()"
                class="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 transition-colors">
          <span class="material-symbols-outlined">close</span>
        </button>
      </div>
    </div>
  `,
  styles: [`
    @keyframes fadeIn {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }

    @keyframes zoomIn {
      from {
        transform: scale(0.95);
      }
      to {
        transform: scale(1);
      }
    }

    :host ::ng-deep .animate-in {
      animation: fadeIn 0.2s ease-out, zoomIn 0.2s ease-out;
    }
  `]
})
export class ModalComponent implements OnInit {
  modalConfig: ModalConfig | null = null;

  constructor(private modalService: ModalService) {}

  ngOnInit(): void {
    this.modalService.modal$.subscribe((config: ModalConfig | null) => {
      this.modalConfig = config;
    });
  }

  getIcon(type: string): string {
    const icons: { [key: string]: string } = {
      'success': 'check_circle',
      'error': 'error',
      'warning': 'warning',
      'info': 'info',
      'confirm': 'help'
    };
    return icons[type] || 'info';
  }

  onPrimaryClick(): void {
    this.modalConfig?.onPrimaryClick?.();
  }

  onSecondaryClick(): void {
    this.modalConfig?.onSecondaryClick?.();
  }

  closeModal(): void {
    this.modalService.close();
  }
}
