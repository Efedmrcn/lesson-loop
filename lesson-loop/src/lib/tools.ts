import { BookOpen, MessagesSquare, PenLine } from "lucide-react";

export const tools = [
  {
    href: "/lesson-prep",
    step: "Plan",
    name: "Lesson Prep Assistant",
    audience: "For teachers",
    description: "Enter a topic and grade level. Get objectives, a 5-slide outline and discussion questions.",
    icon: BookOpen,
    tint: "bg-[#f6e6c8] text-[#8a5a12]",
  },
  {
    href: "/student-chat",
    step: "Practice",
    name: "Student Chatbot",
    audience: "For students",
    description: "Ask anything about a topic. Get answers at your grade level, and hints when you're solving a problem.",
    icon: MessagesSquare,
    tint: "bg-[#f8dec9] text-[#b85c2e]",
  },
  {
    href: "/essay-grader",
    step: "Assess",
    name: "Essay Grader",
    audience: "For teachers",
    description: "Paste an essay. Get rubric scores, comments on specific sentences and a summary to share.",
    icon: PenLine,
    tint: "bg-[#f3d9d2] text-[#8f4620]",
  },
];
