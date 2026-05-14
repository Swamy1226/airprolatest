import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BookingStateService } from '../../../services/booking-state.service';
import { ModalService } from '../../../services/modal.service';

@Component({
  selector: 'app-passengers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './passengers.html',
  styleUrl: './passengers.css'
})
export class Passengers implements OnInit {
  flight: any;
  category: any;
  seats: string[] = [];
  passengers: any[] = [];

  contactMobile = '';
  contactEmail = '';

  totalFare = 0;
  showErrors = false;
  errorMessage = '';
  dobMin = '';
  dobMax = '';

  constructor(
    public bookingState: BookingStateService,
    private router: Router,
    private modalService: ModalService
  ) { }

  ngOnInit() {
    if (!this.bookingState.selectedSeatsList || this.bookingState.selectedSeatsList.length === 0) {
      this.router.navigate(['/']);
      return;
    }

    this.flight = this.bookingState.selectedFlight;
    this.category = this.bookingState.selectedSeatCategory;
    this.seats = this.bookingState.selectedSeatsList;

    // Initialize empty forms for each passenger
    this.passengers = this.seats.map((seat, index) => ({
      title: 'Mr.',
      firstName: '',
      lastName: '',
      gender: '',
      dob: '',
      age: '',
      idType: 'Aadhaar Card',
      idNumber: '',
      seat: seat,
      isPrimary: index === 0
    }));

    const today = new Date();
    this.dobMax = this.formatDateForInput(today);
    const oldestAllowed = new Date(today);
    oldestAllowed.setFullYear(oldestAllowed.getFullYear() - this.maxAllowedAge);
    this.dobMin = this.formatDateForInput(oldestAllowed);

    this.totalFare = this.bookingState.getTotalFare();
  }

  private maxAllowedAge = 110;

  private formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  calculateAge(index: number) {
    const dob = this.passengers[index].dob;
    if (!dob) {
      this.passengers[index].age = '';
      return;
    }

    const age = this.getAgeFromDob(dob);
    this.passengers[index].age = age !== null ? `${age} Yrs` : 'Invalid';
  }

  private getAgeFromDob(dob: string): number | null {
    const birthDate = new Date(dob);
    const today = new Date();

    if (isNaN(birthDate.getTime()) || birthDate > today) {
      return null;
    }

    let age = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 0 || age > this.maxAllowedAge) {
      return null;
    }

    return age;
  }

  isValidMobile(): boolean {
    return /^[6-9]\d{9}$/.test(this.contactMobile);
  }

  isValidEmail(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.contactEmail);
  }

  isDobValid(dob: string): boolean {
    return this.getAgeFromDob(dob) !== null;
  }

  isValidName(name: string): boolean {
    return /^[A-Za-z\s]+$/.test(name);
  }

  formatIdNumber(index: number, idType: string, event: any) {
    let value = event.target.value || '';
    if (idType === 'Aadhaar Card') {
      value = value.replace(/\D/g, '').substring(0, 12);
    } else if (idType === 'Passport') {
      value = value.replace(/[^A-Za-z0-9]/g, '').toUpperCase().substring(0, 15);
    }
    this.passengers[index].idNumber = value;
  }

  isValidId(idType: string, idNumber: string): boolean {
    if (!idNumber) return false;
    const normalized = idNumber.replace(/\s/g, '');
    if (idType === 'Aadhaar Card') {
      return /^\d{12}$/.test(normalized);
    } else if (idType === 'Passport') {
      return /^[A-Za-z0-9]{6,15}$/.test(normalized);
    }
    return true;
  }

  hasDuplicateIdentityDetails(): boolean {
    const seen = new Set<string>();
    for (let p of this.passengers) {
      if (!p.idNumber) continue;
      const normalized = p.idNumber.replace(/\s/g, '');
      const key = `${p.idType}:${normalized}`;
      if (seen.has(key)) {
        return true;
      }
      seen.add(key);
    }
    return false;
  }

  hasDuplicatePassengerEntries(): boolean {
    const seen = new Set<string>();
    for (let p of this.passengers) {
      const fingerprint = `${p.firstName?.trim().toUpperCase()}|${p.lastName?.trim().toUpperCase()}|${p.dob}|${p.gender}|${p.idType}|${p.idNumber?.replace(/\s/g, '')}`;
      if (seen.has(fingerprint)) {
        return true;
      }
      seen.add(fingerprint);
    }
    return false;
  }

  isPrimaryAdult(): boolean {
    if (this.passengers.length === 0) return false;
    const p = this.passengers[0];
    if (!p.dob) return false;
    const birthDate = new Date(p.dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    if (today.getMonth() < birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 18;
  }

  proceedToPayment() {
    this.showErrors = true;
    this.errorMessage = '';

    // Basic validation
    let valid = true;
    for (let p of this.passengers) {
      if (!p.firstName || !p.lastName || !p.dob || !p.gender || !p.idNumber) {
        valid = false;
        break;
      }
      if (!this.isValidName(p.firstName) || !this.isValidName(p.lastName)) {
        this.modalService.error('Name format invalid', 'Names may only include letters and spaces. Please correct the passenger name fields.');
        return;
      }
      if (!this.isDobValid(p.dob)) {
        this.modalService.error('Invalid date of birth', `Date of Birth must be correct, and passenger age must be between 0 and ${this.maxAllowedAge} years.`);
        return;
      }
      if (!this.isValidId(p.idType, p.idNumber)) {
        if (p.idType === 'Aadhaar Card') {
          this.modalService.error('Invalid Aadhaar number', 'Aadhaar must be exactly 12 digits. Only numbers are allowed.');
        } else if (p.idType === 'Passport') {
          this.modalService.error('Invalid passport number', 'Passport number must be 6 to 15 alphanumeric characters.');
        } else {
          this.modalService.error('Invalid ID number', `Invalid ${p.idType} number.`);
        }
        return;
      }
    }

    if (!valid) {
      this.modalService.error('Incomplete information', 'Please fill in all required passenger details before continuing.');
      return;
    }

    if (this.hasDuplicatePassengerEntries()) {
      this.modalService.error('Duplicate passenger details', 'Duplicate passenger details were detected. Each passenger must have unique information. Please correct the duplicate entries.');
      return;
    }

    if (this.hasDuplicateIdentityDetails()) {
      this.modalService.error('Duplicate ID details', 'Duplicate Aadhaar or Passport details were detected. Each passenger must have a unique government ID.');
      return;
    }

    if (!this.isPrimaryAdult()) {
      this.modalService.error('Primary passenger invalid', 'Primary passenger must be at least 18 years old.');
      return;
    }

    if (!this.isValidMobile() || !this.isValidEmail()) {
      this.modalService.error('Contact details invalid', 'Please provide a valid 10-digit mobile number and a valid email address.');
      return;
    }

    this.modalService.success('Passenger details saved', 'Passenger information has been validated successfully. Tap OK to continue to payment.', () => {
      this.bookingState.passengers = this.passengers;
      this.router.navigate(['/booking/payment']);
    });
  }
}
