import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, Subject, tap } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = 'http://localhost:8081/auth';
  private currentUserSubject = new BehaviorSubject<any>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  public showLoginPrompt = new Subject<void>();

  constructor(private http: HttpClient) {
    this.checkSession();
  }

  isLoggedIn(): boolean {
    return !!this.currentUserSubject.value;
  }

  get currentUserValue(): any {
    return this.currentUserSubject.value;
  }

  login(credentials: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, credentials).pipe(
      tap((res: any) => {
        if (res.status === 200 && res.data) {
          this.setSession(res.data);
        }
      })
    );
  }

  register(userData: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/register`, userData);
  }

  logout() {
    // Clear JWT token
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('airpro_session');
    
    // Clear all localStorage
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith('airpro') || key.startsWith('booked') || key.startsWith('booking'))) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
    
    // Clear sessionStorage
    sessionStorage.clear();
    
    // Reset user state
    this.currentUserSubject.next(null);
  }

  updatePassword(data: any): Observable<any> {
    return this.http.put(`http://localhost:8080/api/users/update-password`, data);
  }

  private setSession(token: string) {
    localStorage.setItem('jwt_token', token);
    
    // Simple decode of JWT payload
    try {
      const payloadBase64 = token.split('.')[1];
      const payloadStr = atob(payloadBase64.replace(/-/g, '+').replace(/_/g, '/'));
      const payload = JSON.parse(payloadStr);
      
      const user = {
        name: payload.name || payload.sub,
        email: payload.sub,
        role: payload.role
      };
      
      localStorage.setItem('airpro_session', JSON.stringify(user));
      this.currentUserSubject.next(user);
    } catch (e) {
      console.error('Invalid token format');
    }
  }

  private checkSession() {
    const session = localStorage.getItem('airpro_session');
    if (session) {
      this.currentUserSubject.next(JSON.parse(session));
    }
  }
}
