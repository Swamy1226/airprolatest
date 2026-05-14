import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { Confirmation } from './confirmation';
import { BookingStateService } from '../../../services/booking-state.service';

class MockBookingStateService {
  selectedFlight = {
    flightNumber: 'TEST123',
    carrierName: 'AIRPRO',
    origin: 'BOM',
    destination: 'DEL',
    departureTime: '10:00',
    arrivalTime: '12:00',
    travelDate: '2026-10-10',
    pnr: 'PNR123',
    seatCategoryName: 'Economy'
  };
  passengers = [
    { title: 'Mr', firstName: 'Test', lastName: 'User', seat: '12A', age: '30 Yrs', idType: 'PASSPORT' }
  ];
}

describe('Confirmation', () => {
  let component: Confirmation;
  let fixture: ComponentFixture<Confirmation>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Confirmation, RouterTestingModule],
      providers: [{ provide: BookingStateService, useClass: MockBookingStateService }],
    }).compileComponents();

    fixture = TestBed.createComponent(Confirmation);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
