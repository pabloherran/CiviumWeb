import { TOKEN_STORAGE_KEY } from '../api/client'
import type { Incident } from '../types/incident'
import type { User, UserRole } from '../types/user'

/** Misma clave que usa AuthContext para guardar el usuario. */
const USER_STORAGE_KEY = 'urvium_portal_user'

export function makeUser(role: UserRole, overrides: Partial<User> = {}): User {
  return {
    id: `user-${role.toLowerCase()}`,
    email: `${role.toLowerCase()}@urvium.test`,
    name: `Usuario ${role}`,
    role,
    municipalityId: '28079',
    active: true,
    ...overrides,
  }
}

export function makeIncident(overrides: Partial<Incident> = {}): Incident {
  return {
    id: 'inc-1',
    title: 'Bache en la calzada',
    description: 'Un bache grande delante del número 3.',
    category: 'ROADWAY',
    status: 'OPEN',
    createdAt: 1_765_000_000_000,
    createdBy: 'user-citizen',
    municipalityId: '28079',
    assignedTo: null,
    assignedToName: null,
    ...overrides,
  }
}

/** Deja una sesión guardada, como si el usuario ya hubiera iniciado sesión antes. */
export function storeSession(user: User, token = 'token-de-prueba'): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token)
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
}

export function storedUser(): User | null {
  const raw = localStorage.getItem(USER_STORAGE_KEY)
  return raw ? (JSON.parse(raw) as User) : null
}
