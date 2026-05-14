import { Component, EventEmitter, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { ModalService } from '../../services/modal.service';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css'
})
export class Auth {
  @Output() closeModal = new EventEmitter<void>();

  activeTab: 'login' | 'signup' = 'login';
  activeRole: 'customer' | 'admin' = 'customer';

  loginData = { email: '', password: '', rememberMe: false };
  signupData = { name: '', email: '', password: '', confirm: '' };
  
  errorMsg = '';

  constructor(
    private authService: AuthService,
    private router: Router,
    private modalService: ModalService
  ) {}

  onClose() {
    this.closeModal.emit();
  }

  setTab(tab: 'login' | 'signup') {
    this.activeTab = tab;
    this.errorMsg = '';
  }

  setRole(role: 'customer' | 'admin') {
    this.activeRole = role;
  }

  handleLogin() {
    this.errorMsg = '';
    this.authService.login({ email: this.loginData.email, password: this.loginData.password }).subscribe({
      next: (res) => {
        if (res.status !== 200) {
          this.errorMsg = res.message || 'Login failed';
        } else {
          const user = this.authService.currentUserValue;
          if (user) {
            if ((this.activeRole === 'admin' && user.role !== 'ADMIN') ||
                (this.activeRole === 'customer' && user.role !== 'USER')) {
              this.errorMsg = "Invalid role selection for this account.";
              this.authService.logout();
            } else {
              this.modalService.success('Login Successful', 'You are now logged in.', () => {
                this.closeModal.emit();
                if (user.role === 'ADMIN') {
                  this.router.navigate(['/admin/dashboard']);
                }
              });
            }
          } else {
            this.errorMsg = 'Login failed. Please try again.';
          }
        }
      },
      error: (err) => {
        if (err.error && err.error.message) {
          this.errorMsg = err.error.message;
        } else {
          this.errorMsg = "Invalid email or password.";
        }
      }
    });
  }

  handleSignup() {
    this.errorMsg = '';
    
    if (!this.signupData.name || !this.signupData.email || !this.signupData.password || !this.signupData.confirm) {
      this.errorMsg = "Please fill in all fields.";
      return;
    }

    const nameRegex = /^[A-Za-z\s]+$/;
    if (!nameRegex.test(this.signupData.name)) {
      this.errorMsg = "Name must contain only letters and spaces.";
      return;
    }

    if (this.signupData.password !== this.signupData.confirm) {
      this.errorMsg = "Passwords do not match";
      return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(this.signupData.email)) {
      this.errorMsg = "Please enter a valid email address.";
      return;
    }
    
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(this.signupData.password)) {
      this.errorMsg = "Password must be at least 8 characters long and include an uppercase letter, lowercase letter, number, and special character.";
      return;
    }
    
    this.authService.register({
      email: this.signupData.email,
      password: this.signupData.password,
      role: 'ROLE_USER',
      name: this.signupData.name
    }).subscribe({
      next: (res) => {
        if (res.status === 200) {
          this.modalService.success('Registration Successful', 'Your account has been created. You can now log in.', () => {
            this.setTab('login');
          });
        } else {
          this.errorMsg = res.message || 'Registration failed';
        }
      },
      error: (err) => {
        if (err.error && err.error.message) {
          this.errorMsg = err.error.message;
        } else {
          this.errorMsg = 'Network error or email already exists. Please try again.';
        }
      }
    });
  }
}
