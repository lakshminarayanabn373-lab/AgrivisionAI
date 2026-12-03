export type Role = 'farmer' | 'specialist' | 'admin'
export interface User { id: string; name: string; email: string; role: Role; language: 'en' | 'kn' }
