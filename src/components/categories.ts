import { Droplets, TrafficCone, Waves, Zap, type LucideIcon } from 'lucide-react'
import type { Category } from '@/lib/reports'

export const CATEGORY_ICON: Record<Category, LucideIcon> = { flood: Waves, power: Zap, water: Droplets, road: TrafficCone }
