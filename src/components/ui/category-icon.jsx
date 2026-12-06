import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Car,
  Cloud,
  CreditCard,
  Dumbbell,
  Film,
  Home,
  Landmark,
  Laptop,
  Music,
  Package,
  Plane,
  Receipt,
  ShoppingBag,
  Target,
  Utensils,
} from 'lucide-react'

const CATEGORY_ICON_MAP = {
  Food: Utensils,
  Transport: Car,
  Shopping: ShoppingBag,
  Entertainment: Film,
  Bills: Receipt,
  Salary: Briefcase,
  Music: Music,
  Software: Laptop,
  Fitness: Dumbbell,
  Education: BookOpen,
  'Cloud Storage': Cloud,
  Other: Package,
}

const GOAL_ICON_MAP = {
  target: Target,
  bank: Landmark,
  travel: Plane,
  car: Car,
  home: Home,
  tech: Laptop,
  '🎯': Target,
  '🏦': Landmark,
  '✈️': Plane,
  '🚗': Car,
  '🏠': Home,
  '💻': Laptop,
}

export function CategoryIcon({ category, type, size = 18 }) {
  const Icon = CATEGORY_ICON_MAP[category]
  if (Icon) return <Icon size={size} aria-hidden="true" />
  if (type === 'income') return <ArrowUpRight size={size} aria-hidden="true" />
  if (type === 'expense') return <ArrowDownRight size={size} aria-hidden="true" />
  return <CreditCard size={size} aria-hidden="true" />
}

export function GoalIcon({ icon, size = 20 }) {
  const Icon = GOAL_ICON_MAP[icon] || Target
  return <Icon size={size} aria-hidden="true" />
}

