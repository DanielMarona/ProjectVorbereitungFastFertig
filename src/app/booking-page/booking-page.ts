import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Firestore, doc, getDoc, updateDoc } from '@angular/fire/firestore';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { collection, setDoc } from 'firebase/firestore';

@Component({
  selector: 'app-booking-page',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './booking-page.html',
  styleUrls: ['./booking-page.css']
})
export class BookingPageComponent implements OnInit {
  trainingId!: string;
  availableSlots: number = 0;
  availableSlotsArray: number[] = [];

  showForm = false;
  selectedSlots: number = 0;

  firstName = '';
  lastName = '';
  email = '';

  participants: { name: string; lastName: string }[] = [];
  currentStep = 0;
  showEmailInput = false;

  constructor(
    private route: ActivatedRoute,
    private firestore: Firestore
  ) {}

  nextStep() {
    if (this.participants[this.currentStep].name && this.participants[this.currentStep].lastName) {
      this.currentStep++;
    } else {
      alert('Please fill out both fields.');
    }
  }

  prevStep() {
    if (this.currentStep > 0) {
      this.currentStep--;
    }
  }

  finishParticipants() {
    const allFilled = this.participants.every(p => p.name && p.lastName);
    if (allFilled) {
      this.showEmailInput = true;
    } else {
      alert('Fill in all participants before continuing.');
    }
  }

  onSlotChange() {
    this.participants = Array.from({ length: this.selectedSlots }, () => ({
      name: '',
      lastName: ''
    }));

    this.currentStep = 0;
    this.showEmailInput = false;
  }

  async ngOnInit() {
    this.participants = Array.from({ length: this.selectedSlots }, () => ({
      name: '',
      lastName: ''
    }));

    this.trainingId = this.route.snapshot.paramMap.get('id')!;
    const docRef = doc(this.firestore, 'trainings', this.trainingId);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      this.availableSlots = docSnap.data()['numberOfParticipants'];
      this.availableSlotsArray = Array.from({ length: this.availableSlots }, (_, i) => i + 1);
    }
  }

  async submitForm() {
    if (!this.email) {
      alert('Please enter your email.');
      return;
    }

    const savedParticipantIds: string[] = [];

    const batch = this.participants.map(async participant => {
      const docRef = doc(collection(this.firestore, 'participants'));
      await setDoc(docRef, {
        name: participant.name,
        lastName: participant.lastName,
        email: this.email,
        trainingId: this.trainingId
      });
      savedParticipantIds.push(docRef.id);
    });

    await Promise.all(batch);

    const participantId = savedParticipantIds[0];
    console.log('Saved participants:', savedParticipantIds);
    console.log('First participant:', participantId);
    console.log('Email:', this.email);

    try {
      const response = await fetch('http://localhost:5001/tranings-selfservice/us-central1/sendEditLink', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ participantId, email: this.email })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      console.log('Email sent successfully');
    } catch (error) {
      console.error('Error sending email:', error);
      alert('Error sending email.');
      return;
    }

    const trainingRef = doc(this.firestore, 'trainings', this.trainingId);
    await updateDoc(trainingRef, {
      numberOfParticipants: this.availableSlots - this.selectedSlots
    });

    alert('Booking completed!');
  }
}
