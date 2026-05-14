import { Component, OnInit, HostListener } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Auth } from './components/auth/auth';
import { ModalComponent } from './components/shared/modal/modal.component';
import { AuthService } from './services/auth';
import { ServerStatusService } from './services/server-status.service';
import { ModalService } from './services/modal.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, Auth, ModalComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  title = 'airpro-angular';
  
  isProfileOpen = false;
  isAuthModalOpen = false;
  isLoggedIn = false;
  currentUser: any = null;
  isAdminRoute = false;
  isServerDown = false;

  constructor(
    private authService: AuthService, 
    private router: Router, 
    private serverStatus: ServerStatusService,
    private modalService: ModalService
  ) {}

  @HostListener('document:click')
  closeProfileDropdown() {
    this.isProfileOpen = false;
  }

  ngOnInit() {
    this.serverStatus.isServerDown$.subscribe(isDown => {
      this.isServerDown = isDown;
    });

    this.authService.currentUser$.subscribe(user => {
      this.isLoggedIn = !!user;
      this.currentUser = user;
      if (user) {
        this.isAuthModalOpen = false;
      }
    });

    if (!this.isLoggedIn) {
      this.isAuthModalOpen = true;
    }

    this.authService.showLoginPrompt.subscribe(() => {
      this.isAuthModalOpen = true;
      this.isProfileOpen = false;
    });

    this.router.events.subscribe(event => {
      if (event && event.constructor.name === 'NavigationEnd') {
        const navEvent = event as any;
        this.isAdminRoute = navEvent.urlAfterRedirects.startsWith('/admin');
        this.isProfileOpen = false;
      }
    });
  }

  toggleProfile(event?: Event) {
    if (event) {
      event.stopPropagation();
    }
    if (!this.isLoggedIn) {
      this.isAuthModalOpen = true;
    } else {
      this.isProfileOpen = !this.isProfileOpen;
    }
  }

  closeProfile() {
    this.isProfileOpen = false;
  }

  closeAuthModal() {
    this.isAuthModalOpen = false;
  }
  
  logout() {
    this.modalService.confirm(
      'Logout',
      'Are you sure you want to logout?',
      () => {
        this.authService.logout();
        this.isProfileOpen = false;
        this.isAuthModalOpen = false;
        this.router.navigate(['/login']).then(() => {
          // Reload to fully reset app state
          window.location.href = '/';
        });
      }
    );
  }
}

