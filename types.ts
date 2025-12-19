
export type Role = 'student' | 'faculty';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  context?: string; // e.g. "Lesson: Mother Sauces"
}

export interface Lesson {
  id: string;
  title: string;
  duration: string;
  completed: boolean;
  content: string;
  videoUrl?: string;
  techniques: string[];
}

export interface Module {
  id: string;
  title: string;
  lessons: Lesson[];
  progress: number;
}

export interface Course {
  id: string;
  title: string;
  instructor: string;
  progress: number;
  modules: Module[];
  term?: string;
  studentCount?: number;
  lastEdited?: string;
  status?: 'Draft' | 'Published' | 'Archived';
}

export interface Assignment {
  id: string;
  title: string;
  type: 'Quiz' | 'Practical' | 'Written';
  dueDate: string;
  status: 'Pending' | 'Submitted' | 'Graded';
  score?: number;
}

export interface CurriculumGap {
  id: string;
  severity: 'Critical' | 'Notable' | 'Minor';
  title: string;
  evidence: string;
  suggestedAction: string;
  sampleQuestions: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  rationale: string;
  effort: 'Quick win' | 'Medium effort' | 'Major addition';
  type: 'suggestion' | 'alert';
}

export interface Submission {
  id: string;
  studentName: string;
  assignmentTitle: string;
  timestamp: string;
  status: 'Pending' | 'Completed';
  score?: number;
  initial: string;
}
