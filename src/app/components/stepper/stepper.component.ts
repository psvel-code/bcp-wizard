import { Component, ViewChild, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatStepperModule } from '@angular/material/stepper';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { DatePipe } from '@angular/common';
import { MatExpansionModule } from '@angular/material/expansion';

@Component({
  selector: 'app-stepper',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule,
    MatButtonModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatIconModule,
    MatStepperModule,
    MatCardModule,
    MatChipsModule,
    DatePipe,
    MatExpansionModule
  ],
  templateUrl:'./stepper.component.html',
  styleUrls: ['./stepper.component.scss']
})
export class StepperComponent {
  @ViewChild('stepper') stepper: any;
  bcpForm: FormGroup;
  editMode = false;
  skippedSteps = new Set<number>();
  savedPlans: any[] = [];
  activeStepIndex: number = 0;

  hardcodedSites = ['New York HQ', 'London Office', 'Singapore Branch', 'Mumbai Center', 'Toronto Hub'];
  hardcodedRoster = [
    { name: 'John Doe', email: 'john.doe@company.com' },
    { name: 'Jane Smith', email: 'jane.smith@company.com' },
    { name: 'Mike Johnson', email: 'mike.johnson@company.com' },
    { name: 'Sarah Wilson', email: 'sarah.wilson@company.com' }
  ];
  dependencyTypes = ['Upstream', 'IT', 'Equipment', 'External'];

  constructor(private fb: FormBuilder, private http: HttpClient, private changeDetectorRef: ChangeDetectorRef) {
    this.bcpForm = this.fb.group({
      name: ['', Validators.required],
      businessUnit: [''],
      subBusinessUnit: [''],
      service: this.fb.group({
        name: ['', Validators.required],
        description: ['']
      }),
      processes: this.fb.array([]),
      criticality: this.fb.group({
        unit: ['days', Validators.required],
        value: [1, [Validators.required, Validators.min(1)]]
      }),
      headcount: [0, [Validators.min(0)]],
      dependencies: this.fb.array([]),
      notifications: this.fb.array([this.createNotification()]),
      risks: ['']
    });

    this.addProcess();
    this.loadSavedPlans();
  }

  ngOnInit() {
    this.loadSavedPlans();
  }

  get processes(): FormArray {
    return this.bcpForm.get('processes') as FormArray;
  }

  get dependencies(): FormArray {
    return this.bcpForm.get('dependencies') as FormArray;
  }

  get notifications(): FormArray {
    return this.bcpForm.get('notifications') as FormArray;
  }

  createNotification(): FormGroup {
    return this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]]
    });
  }

  addProcess() {
    const processGroup = this.fb.group({
      name: ['', Validators.required],
      sites: [[]],
      owners: this.fb.group({
        primaryRoster: [''],
        backupRoster: [''],
        primary: this.fb.group({
          name: [''],
          email: ['']
        }),
        backup: this.fb.group({
          name: [''],
          email: ['']
        })
      })
    });
    this.processes.push(processGroup);
  }

  removeProcess(index: number) {
    if (this.processes.length > 1) {
      this.processes.removeAt(index);
    }
  }

  addDependency() {
    this.dependencies.push(this.fb.group({
      type: ['', Validators.required],
      name: ['', Validators.required]
    }));
  }

  removeDependency(index: number) {
    this.dependencies.removeAt(index);
  }

  addNotification() {
    this.notifications.push(this.createNotification());
  }

  removeNotification(index: number) {
    this.notifications.removeAt(index);
  }

  updateOwner(event: any, ownerType: 'primary' | 'backup', processIndex: number) {
    const selectedOwner = event.value;
    if (selectedOwner) {
      const processGroup = this.processes.at(processIndex) as FormGroup;
      const ownersGroup = processGroup.get('owners') as FormGroup;
      const targetGroup = ownersGroup.get(ownerType) as FormGroup;
      targetGroup.patchValue({
        name: selectedOwner.name,
        email: selectedOwner.email
      });
    }
  }

  setActiveStep(index: number) {
    this.activeStepIndex = index;
    this.changeDetectorRef.detectChanges();
  }

  isPanelExpanded(index: number): boolean {
    return this.activeStepIndex === index;
  }

  getActiveStepIndex(): number {
    return this.stepper?.selectedIndex || 0;
  }

  isStepValid(stepIndex: number): boolean {
    switch (stepIndex) {
      case 0:
        return (this.bcpForm.get('name')?.valid ?? false) &&
          (this.bcpForm.get('service.name')?.valid ?? false) &&
          this.processes.length > 0 &&
          this.processes.controls.every(control => control.get('name')?.valid ?? false) &&
          this.processes.controls.every(control => {
            const owners = control.get('owners') as FormGroup;
            return (owners.get('primaryRoster')?.value || (owners.get('primary.name')?.value && owners.get('primary.email')?.value));
          });
      case 1:
        return this.skippedSteps.has(1) ||
          (this.bcpForm.get('criticality.value')?.valid ?? false) &&
          (this.bcpForm.get('criticality.unit')?.valid ?? false);
      case 2:
        return this.notifications.length > 0 &&
          this.notifications.controls.every(control =>
            control.get('name')?.valid && control.get('email')?.valid);
      case 3:
        return true;
      default:
        return true;
    }
  }

  isStepComplete(stepIndex: number): boolean {
    return this.skippedSteps.has(stepIndex) || this.isStepValid(stepIndex);
  }

  isFormValid(): boolean {
    return this.isStepValid(0) &&
      (this.isStepValid(1) || this.skippedSteps.has(1)) &&
      this.isStepValid(2);
  }

  getCriticalityDisplay(): string {
    const crit = this.bcpForm.value.criticality;
    if (this.skippedSteps.has(1)) return 'Skipped';
    if (!crit?.value) return 'Not specified';
    return `Within ${crit.value} ${crit.unit}`;
  }

  getOwnerDisplay(owner: any): string {
    if (!owner) return 'Not assigned';
    if (owner.name && owner.email) {
      return `${owner.name} (${owner.email})`;
    }
    return 'Not assigned';
  }

  toggleEditMode() {
    this.editMode = !this.editMode;
    this.changeDetectorRef.detectChanges();
  }

  loadSavedPlans() {
    this.http.get<any[]>('https://bcp-backend.onrender.com/api/bcp').subscribe({
      next: (plans) => this.savedPlans = plans,
      error: (error) => console.error('Error loading plans:', error)
    });
  }

  loadDraft(plan: any) {
    this.bcpForm.patchValue(plan);
    this.skippedSteps = new Set(plan.skippedSteps || []);
    this.loadSavedPlans();
  }

  viewPlan(plan: any) {
    alert(`Viewing ${plan.name} (Status: ${plan.status})\nDetails: ${JSON.stringify(plan, null, 2)}`);
  }

  editPlan(plan: any) {
    this.bcpForm.patchValue(plan);
    this.skippedSteps = new Set(plan.skippedSteps || []);
    this.loadSavedPlans();
  }

  deletePlan(plan: any) {
    if (confirm(`Are you sure you want to delete ${plan.name}?`)) {
      this.http.delete(`https://bcp-backend.onrender.com/api/bcp/${plan._id}`).subscribe({
        next: () => {
          console.log('Plan deleted:', plan.name);
          alert('Plan deleted successfully!');
          this.loadSavedPlans();
        },
        error: (error) => {
          console.error('Error deleting plan:', error);
          alert('Error deleting plan. Please try again.');
        }
      });
    }
  }

  saveDraft() {
    const draftData = {
      ...this.bcpForm.value,
      skippedSteps: Array.from(this.skippedSteps),
      lastModified: new Date().toISOString(),
      status: 'draft'
    };

    this.http.post('https://bcp-backend.onrender.com/api/bcp', draftData).subscribe({
      next: (response) => {
        console.log('Draft saved:', response);
        alert('Draft saved successfully!');
        this.loadSavedPlans();
      },
      error: (error) => {
        console.error('Error saving draft:', error);
        alert('Error saving draft. Please try again.');
      }
    });
  }

  generateResponseCard() {
    if (!this.isFormValid()) {
      alert('Please complete all mandatory fields before generating response card.');
      return;
    }

    const responseData = {
      ...this.bcpForm.value,
      skippedSteps: Array.from(this.skippedSteps),
      completedAt: new Date().toISOString(),
      status: 'completed'
    };

    this.http.post('https://bcp-backend.onrender.com/api/bcp', responseData).subscribe({
      next: (response) => {
        console.log('BCP saved successfully:', response);
        alert('Response card generated successfully!');
        this.bcpForm.reset();
        this.skippedSteps.clear();
        this.loadSavedPlans();
      },
      error: (error) => {
        console.error('Error saving BCP:', error);
        alert('Error generating response card. Please try again.');
      }
    });
  }
}