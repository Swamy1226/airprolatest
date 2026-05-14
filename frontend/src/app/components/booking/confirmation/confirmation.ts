import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { BookingStateService } from '../../../services/booking-state.service';

@Component({
  selector: 'app-confirmation',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './confirmation.html',
  styleUrl: './confirmation.css'
})
export class Confirmation implements OnInit {
  flight: any;
  passengers: any[] = [];
  pnr: string = '';

  constructor(
    private bookingState: BookingStateService,
    private router: Router
  ) {}

  ngOnInit() {
    if (!this.bookingState.selectedFlight || !this.bookingState.passengers.length) {
      this.router.navigate(['/']);
      return;
    }
    
    this.flight = this.bookingState.selectedFlight;
    this.passengers = this.bookingState.passengers;
    this.pnr = this.flight.pnr || 'PNR-SUCCESS';
  }

  finish() {
    this.bookingState.clearState();
    this.router.navigate(['/']);
  }

  downloadTicket() {
    const lines = [
      'AIRPRO Booking Confirmation',
      `PNR: ${this.pnr}`,
      `Flight: ${this.flight.flightNumber}`,
      `Carrier: ${this.flight.carrierName}`,
      `Route: ${this.flight.origin} → ${this.flight.destination}`,
      `Date: ${this.flight.travelDate}`,
      `Departure: ${this.flight.departureTime}`,
      `Arrival: ${this.flight.arrivalTime}`,
      `Seat Category: ${this.flight.seatCategoryName || this.flight.seatCategory}`,
      `Passengers: ${this.passengers.length}`,
      ...this.passengers.map(p => `${p.title} ${p.firstName} ${p.lastName} - ${p.seat}`),
      '',
      'Thank you for booking with AIRPRO.'
    ];
    this.downloadPdf(`AIRPRO-${this.pnr}.pdf`, lines);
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

