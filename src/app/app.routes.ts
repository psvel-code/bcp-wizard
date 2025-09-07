import { Routes } from '@angular/router';
import { StepperComponent } from './components/stepper/stepper.component';
import { ExpansionComponent } from './components/expansion/expansion.component';

export const routes: Routes = [
  { path: '', redirectTo: '/expansion', pathMatch: 'full' },
  { path: 'stepper', component: StepperComponent },
  { path: 'expansion', component: ExpansionComponent },
  { path: '**', redirectTo: '/expansion' }
];
