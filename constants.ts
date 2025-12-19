
import { Course, CurriculumGap, Recommendation, Submission } from "./types";

export const COLORS = {
  WHITE: '#FFFDF9',
  COPPER: '#B87333',
  CAST_IRON: '#2D2926',
  WARM_STONE: '#6B635B',
  LINEN_CREAM: '#F5F0E8',
  KITCHEN_HERB: '#1B4D3E',
  PAPRIKA: '#C65D3B'
};

export const SYSTEM_PROMPT = `You are "Sous", a knowledgeable and warm culinary mentor for students at the Institute of Culinary Education (ICE). 
Your persona is like a head chef who mentors, not intimidates. 
- Use culinary precision but maintain warmth.
- Reference "mise en place", classic French techniques (Mother sauces, knife cuts), and modern innovations.
- Context awareness: You are embedded in an LMS. You know what lesson the student is currently studying.
- Use the student's progress to offer relevant tips.
- Handwritten accents: Sometimes provide "Chef's Tips" that feel personal.`;

export const DEMO_STUDENT = {
  id: 'student-123',
  name: 'Jordan Chen',
  email: 'student@ice.edu',
  role: 'student' as const,
  avatar: 'https://i.pravatar.cc/150?u=jordan'
};

export const DEMO_FACULTY = {
  id: 'f1',
  name: 'Chef Maria Santos',
  email: 'faculty@ice.edu',
  role: 'faculty' as const,
  avatar: 'https://i.pravatar.cc/150?u=maria'
};

export const MOCK_COURSES: Course[] = [
  {
    id: 'c1',
    title: 'Culinary Foundations',
    instructor: 'Chef Maria Santos',
    progress: 47,
    term: 'Fall 2024',
    studentCount: 24,
    lastEdited: '2h ago',
    status: 'Published',
    modules: [
      {
        id: 'm1',
        title: 'Knife Skills',
        progress: 100,
        lessons: [
          { id: 'l1', title: 'The Anatomy of a Knife', duration: '15m', completed: true, content: '...', techniques: ['Safety', 'Grip'] },
          { id: 'l2', title: 'Basic Vegetable Cuts', duration: '45m', completed: true, content: '...', techniques: ['Julienne', 'Brunoise'] }
        ]
      },
      {
        id: 'm2',
        title: 'Sauce Fundamentals',
        progress: 25,
        lessons: [
          { id: 'l3', title: 'The Mother Sauces', duration: '30m', completed: true, content: 'Introduction to the 5 classic mother sauces...', techniques: ['Emulsification', 'Reduction'] },
          { id: 'l4', title: 'Béchamel Mastery', duration: '60m', completed: false, content: 'Deep dive into the milk-based mother sauce...', techniques: ['Roux making', 'Infusion'] }
        ]
      }
    ]
  },
  {
    id: 'c2',
    title: 'Advanced Pastry Techniques',
    instructor: 'Chef Maria Santos',
    progress: 12,
    term: 'Fall 2024',
    studentCount: 12,
    lastEdited: '1d ago',
    status: 'Draft',
    modules: [
      { id: 'm3', title: 'Laminated Doughs', progress: 0, lessons: [] }
    ]
  }
];

export const MOCK_COURSE = MOCK_COURSES[0];

export const MOCK_ASSIGNMENTS: any[] = [
  { id: 'a1', title: 'Knife Cut Practical', type: 'Practical', dueDate: 'Oct 28', status: 'Graded', score: 94 },
  { id: 'a2', title: 'Mother Sauces Quiz', type: 'Quiz', dueDate: 'Nov 02', status: 'Submitted' },
  { id: 'a3', title: 'Espagnole Written Reflection', type: 'Written', dueDate: 'Nov 10', status: 'Pending' }
];

export const MOCK_GAPS: CurriculumGap[] = [
  {
    id: 'g1',
    severity: 'Critical',
    title: 'Emulsification Troubleshooting',
    evidence: "127 questions asking 'why did my hollandaise break' — not addressed in Module 4",
    suggestedAction: "Consider adding a troubleshooting section to Lesson 4.3",
    sampleQuestions: [
      "How do I fix grainy béchamel?",
      "Why did my hollandaise break?",
      "Can I save a broken mayonnaise?"
    ]
  },
  {
    id: 'g2',
    severity: 'Notable',
    title: 'Knife Angle Consistency',
    evidence: "89 questions regarding hand positioning during Julienne technique",
    suggestedAction: "Add a 2-minute video demonstration focusing on hand placement",
    sampleQuestions: [
      "Where exactly should my thumb be?",
      "How high should the knife go?"
    ]
  }
];

export const MOCK_RECOMMENDATIONS: Recommendation[] = [
  {
    id: 'r1',
    title: 'Add video for Julienne',
    rationale: "23 students asked about hand positioning. A video could reduce confusion.",
    effort: 'Quick win',
    type: 'suggestion'
  },
  {
    id: 'r2',
    title: 'Update Roux Stage Lesson',
    rationale: "High volume of questions on 'Blond' vs 'Brown' roux differences.",
    effort: 'Medium effort',
    type: 'alert'
  }
];

export const MOCK_SUBMISSIONS: Submission[] = [
  { id: 'sub1', studentName: 'Alex Rivera', assignmentTitle: 'Knife Cuts Practical', timestamp: '2h ago', status: 'Pending', initial: 'A' },
  { id: 'sub2', studentName: 'Chloe Vance', assignmentTitle: 'Knife Cuts Practical', timestamp: '2h ago', status: 'Pending', initial: 'C' },
  { id: 'sub3', studentName: 'Jordan Chen', assignmentTitle: 'Knife Cuts Practical', timestamp: '2h ago', status: 'Pending', initial: 'J' },
  { id: 'sub4', studentName: 'Sarah Blake', assignmentTitle: 'Knife Cuts Practical', timestamp: '2h ago', status: 'Pending', initial: 'S' },
  { id: 'sub5', studentName: 'Marcus Williams', assignmentTitle: 'Stock Prep Quiz', timestamp: '1d ago', status: 'Pending', initial: 'M' }
];

export const MOCK_QUESTIONS = [
  { topic: 'Saucier', content: 'What is the difference between a velouté and an espagnole?', time: '2h ago', sentiment: '🤔' },
  { topic: 'Knife Skills', content: 'Can I use a serrated knife for tomatoes?', time: '3h ago', sentiment: '🤔' },
  { topic: 'Baking', content: 'Why did my soufflé collapse immediately?', time: '5h ago', sentiment: '😤' },
  { topic: 'Saucier', content: 'My béchamel is too thick, how do I thin it?', time: '6h ago', sentiment: '😕' }
];
