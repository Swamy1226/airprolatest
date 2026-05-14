import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BookingService } from '../../../services/booking';
import { AuthService } from '../../../services/auth';
import { Router } from '@angular/router';
import { ModalService } from '../../../services/modal.service';

@Component({
  selector: 'app-user-bookings',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-bookings.html'
})
export class UserBookings implements OnInit {
  bookings: any[] = [];
  loading = true;
  alertMessage = '';
  alertType: 'error' | 'success' | 'info' = 'error';

  constructor(
    private bookingService: BookingService,
    public authService: AuthService,
    private router: Router,
    private modalService: ModalService
  ) {}

  ngOnInit() {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/']);
      return;
    }
    this.loadMyBookings();
  }

  loadMyBookings() {
    this.bookingService.getMyBookings().subscribe({
      next: (res: any) => {
        if (res.status === 200 || res.data) {
          // Sort bookings by bookingTime descending
          this.bookings = res.data.sort((a: any, b: any) => {
            return new Date(b.bookingTime).getTime() - new Date(a.bookingTime).getTime();
          });
        }
        this.loading = false;
      },
      error: (err: any) => {
        console.error("Error loading bookings", err);
        this.loading = false;
      }
    });
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/']);
  }

  confirmingCancelId: number | null = null;

  showRefundPopup(booking: any) {
    const totalAmount = booking.totalAmount;
    const refundAmount = Math.round(totalAmount * 0.6); // 60% refund

    this.modalService.confirm(
      'Confirm Cancellation',
      `You will receive a refund of ₹${refundAmount} (60% of ₹${totalAmount}). The refund will be processed in 7-10 business days.`,
      () => {
        this.cancelBooking(booking);
      },
      () => {
        this.confirmingCancelId = null;
      }
    );
  }

  cancelBooking(booking: any) {
    this.bookingService.cancelBooking(booking.id).subscribe({
      next: (res: any) => {
        if (res.status === 200) {
          // Clear local storage visual seat caches so seats appear restored in the seat map
          const keysToRemove = [];
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('booked_seats_')) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach(k => localStorage.removeItem(k));
          
          this.confirmingCancelId = null;
          this.loadMyBookings();
        }
      },
      error: (err: any) => {
        this.showAlert("Failed to cancel booking: " + (err.error?.message || "Unknown error"), 'error');
        this.confirmingCancelId = null;
      }
    });
  }

  showAlert(message: string, type: 'error' | 'success' | 'info' = 'error') {
    this.alertMessage = message;
    this.alertType = type;
    setTimeout(() => {
      this.alertMessage = '';
    }, 6000);
  }

  getCityCode(city: any): string {
    return city ? String(city).substring(0, 3).toUpperCase() : '';
  }

  downloadBooking(booking: any) {
    const lines = [
      'AIRPRO Booking Details',
      `Booking Reference: ${booking.bookingRef || booking.id}`,
      `PNR: ${booking.bookingRef || booking.id}`,
      `Status: ${booking.status}`,
      `Flight: ${booking.flightNumber || booking.flight || ''}`,
      `Route: ${booking.origin} → ${booking.destination}`,
      `Date: ${booking.travelDate}`,
      `Departure: ${booking.departureTime}`,
      `Arrival: ${booking.arrivalTime}`,
      `Class: ${booking.seatCategoryName || booking.seatCategory}`,
      `Passengers: ${booking.seatsBooked}`,
      `Total Paid: ₹${booking.totalAmount}`,
      '',
      'Thank you for traveling with AIRPRO.'
    ];
    this.downloadPdf(`AIRPRO-${booking.bookingRef || booking.id}.pdf`, lines);
  }

  private downloadPdf(filename: string, lines: string[]) {
    const escapedLines = lines.map(line => this.escapePdfText(line));
    const content = `BT /F1 12 Tf 40 760 Td\n${escapedLines.map(line => `(${line}) Tj\nT*`).join('')}ET`;
    const contentBytes = new TextEncoder().encode(content);
    const stream = `<< /Length ${contentBytes.length} >>\nstream\n${content}\nendstream\n`;

    const objects = [
      `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`,
      `2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n`,
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n`,
      `4 0 obj\n${stream}endobj\n`,
      `5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`
    ];

    const header = '%PDF-1.3\n';
    let offset = header.length;
    const offsets = objects.map(obj => {
      const current = offset;
      offset += new TextEncoder().encode(obj).length;
      return current;
    });

    const xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
    const trailer = `trailer << /Root 1 0 R /Size ${objects.length + 1} >>\nstartxref\n${offset}\n%%EOF`;
    const pdf = `${header}${objects.join('')}${xref}${trailer}`;

    const blob = new Blob([pdf], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  private escapePdfText(text: string) {
    return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  }
}

