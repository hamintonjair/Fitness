import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WorkoutSet {
  id: string;
  weight: number;
  reps: number;
  completed: boolean;
}

interface ActiveWorkoutState {
  isActive: boolean;
  startTime: number | null;
  elapsedSeconds: number;
  currentExerciseName: string;
  sets: WorkoutSet[];
  
  startWorkout: (name: string) => void;
  updateSet: (id: string, updates: Partial<WorkoutSet>) => void;
  addSet: () => void;
  finishWorkout: () => void;
  incrementElapsed: () => void;
}

export const useWorkoutStore = create<ActiveWorkoutState>()(
  persist(
    (set) => ({
      isActive: false,
      startTime: null,
      elapsedSeconds: 0,
      currentExerciseName: '',
      sets: [],

      startWorkout: (name) => set({ 
        isActive: true, 
        startTime: Date.now(), 
        elapsedSeconds: 0,
        currentExerciseName: name,
        sets: [
          { id: '1', weight: 0, reps: 0, completed: false },
          { id: '2', weight: 0, reps: 0, completed: false }
        ]
      }),

      updateSet: (id, updates) => set((state) => ({
        sets: state.sets.map(s => s.id === id ? { ...s, ...updates } : s)
      })),

      addSet: () => set((state) => ({
        sets: [...state.sets, { 
          id: (state.sets.length + 1).toString(), 
          weight: state.sets[state.sets.length - 1]?.weight || 0, 
          reps: state.sets[state.sets.length - 1]?.reps || 0, 
          completed: false 
        }]
      })),

      incrementElapsed: () => set((state) => ({
        elapsedSeconds: state.elapsedSeconds + 1
      })),

      finishWorkout: () => set({ 
        isActive: false, 
        startTime: null, 
        elapsedSeconds: 0,
        sets: [], 
        currentExerciseName: '' 
      }),
    }),
    {
      name: 'flexflow-workout-cache',
    }
  )
);
